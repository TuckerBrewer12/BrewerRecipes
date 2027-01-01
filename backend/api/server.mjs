// The backend's front door. It speaks the part of the Supabase API the app uses, so the app only
// needs a different SUPABASE_URL and key: /rest/v1 goes to PostgREST, /storage/v1 is files on disk.
// Every request needs the service key or one made by key.sh, except opening a signed photo link.
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { createReadStream } from "node:fs";
import { link, mkdir, readdir, readFile, rename, rm, stat, writeFile } from "node:fs/promises";
import http from "node:http";
import path from "node:path";
import { pipeline } from "node:stream/promises";

import { DeployError, listDeploys, showDeploy, startDeploy } from "./deploys.mjs";

const { SERVICE_KEY, JWT_SECRET, REST_URL } = process.env;
const KEYS = process.env.KEYS_DIR ?? "/keys";
const SECRETS = process.env.SECRETS_DIR ?? "/home/node/secrets";
const ROOT = process.env.PHOTOS_DIR ?? "/home/node/photos";
const MAX_UPLOAD = 25 * 1024 * 1024;
const MAX_SECRET = 10 * 1024;
const DEPLOY_TOKEN = "VERCEL_TOKEN";
const TYPES = { ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp", ".heic": "image/heic" };

class Refused extends Error {
  constructor(status, error, message) {
    super(message);
    Object.assign(this, { status, error });
  }
}

const same = (a, b) => {
  const [x, y] = [a, b].map((v) => createHmac("sha256", JWT_SECRET).update(String(v)).digest());
  return timingSafeEqual(x, y);
};
const sign = (key, expires) => createHmac("sha256", JWT_SECRET).update(`photo:${expires}:${key}`).digest("base64url");

function json(res, status, body) {
  res.writeHead(status, { "content-type": "application/json" }).end(JSON.stringify(body));
}

/** Where "bucket/path" lives on disk. Refuses anything that could leave its bucket. */
function fileFor(key) {
  const parts = key.split("/");
  if (parts.length < 2 || parts.some((p) => !/^[\w-][\w.-]*$/.test(p))) throw new Refused(400, "InvalidKey", `Invalid key: ${key}`);
  return path.join(ROOT, ...parts);
}

async function readBody(req, limit = MAX_UPLOAD) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > limit) throw new Refused(413, "Payload too large", `Over the limit of ${limit} bytes`);
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

/** supabase-js sends a Blob as a form, and a Buffer as the plain body. */
async function readUpload(req) {
  const body = await readBody(req);
  const type = req.headers["content-type"] ?? "";
  if (!type.startsWith("multipart/form-data")) return body;
  const form = await new Response(body, { headers: { "content-type": type } }).formData();
  const file = [...form.values()].find((v) => typeof v !== "string");
  if (!file) throw new Refused(400, "InvalidRequest", "No file in the form");
  return Buffer.from(await file.arrayBuffer());
}

/** Written beside its final name first, so a crash never leaves half a photo. */
async function save(key, bytes, replace) {
  const file = fileFor(key);
  await mkdir(path.dirname(file), { recursive: true });
  const part = `${file}.${crypto.randomUUID()}.part`;
  try {
    await writeFile(part, bytes, { flush: true });
    if (replace) await rename(part, file);
    else await link(part, file); // fails if the name is taken
  } catch (e) {
    if (e.code === "EEXIST") throw new Refused(409, "Duplicate", "The resource already exists");
    throw e;
  } finally {
    await rm(part, { force: true });
  }
}

async function send(res, key, cache) {
  const file = fileFor(key);
  const info = await stat(file).catch(() => null);
  if (!info?.isFile()) throw new Refused(404, "not_found", "Object not found");
  res.writeHead(200, {
    "content-type": TYPES[path.extname(file).toLowerCase()] ?? "application/octet-stream",
    "content-length": info.size,
    "cache-control": cache,
    "x-content-type-options": "nosniff",
  });
  await pipeline(createReadStream(file), res);
}

function signedPath(key, seconds) {
  const expires = Math.floor(Date.now() / 1000) + seconds;
  return `/object/sign/${key}?token=${expires}.${sign(key, expires)}`;
}

async function storage(req, res, route, url) {
  const [, action, rest] = route.match(/^object\/(?:(sign|authenticated)\/)?(.+)$/) ?? [];
  if (!rest) throw new Refused(404, "not_found", "No such storage route");
  // Supabase's other calls. Without this, list() would be saved as a photo called list/<bucket>.
  if (!action && /^(list|list-v2|move|copy|info|public|upload)(\/|$)/.test(rest)) throw new Refused(501, "NotImplemented", "This backend can't do that with photos");
  const isRead = req.method === "GET";

  if (action === "sign" && isRead) {
    const [expires, mac] = (url.searchParams.get("token") ?? "").split(".");
    if (!mac || !same(mac, sign(rest, expires))) throw new Refused(400, "InvalidJWT", "Bad photo link");
    const left = Number(expires) - Math.floor(Date.now() / 1000);
    if (left <= 0) throw new Refused(400, "InvalidJWT", "This photo link has expired");
    return send(res, rest, `private, max-age=${left}`);
  }

  await requireKey(req);
  if (isRead) return send(res, rest, "no-store");
  if (action === "sign") {
    const { expiresIn, paths } = JSON.parse(await readBody(req));
    if (!(expiresIn > 0)) throw new Refused(400, "InvalidRequest", "expiresIn must be positive");
    const signOne = async (key) => {
      const found = await stat(fileFor(key)).then((s) => s.isFile(), () => false);
      return found ? signedPath(key, Math.floor(expiresIn)) : null;
    };
    if (!paths) {
      const signedURL = await signOne(rest);
      if (!signedURL) throw new Refused(404, "not_found", "Object not found");
      return json(res, 200, { signedURL });
    }
    return json(res, 200, await Promise.all(paths.map(async (p) => {
      const signedURL = await signOne(`${rest}/${p}`).catch(() => null);
      return { path: p, signedURL, error: signedURL ? null : "Either the object does not exist or you do not have access to it" };
    })));
  }
  if (req.method === "POST" || req.method === "PUT") {
    fileFor(rest); // refuse a bad name before reading the file
    await save(rest, await readUpload(req), req.method === "PUT" || req.headers["x-upsert"] === "true");
    return json(res, 200, { Key: rest, Id: rest });
  }
  if (req.method === "DELETE") {
    const { prefixes } = JSON.parse(await readBody(req));
    const files = prefixes.map((p) => [p, fileFor(`${rest}/${p}`)]);
    await Promise.all(files.map(([, file]) => rm(file, { force: true })));
    return json(res, 200, files.map(([name]) => ({ name })));
  }
  throw new Refused(405, "MethodNotAllowed", "Method not allowed");
}

/** Says whose key it is. supabase-js sends it in both headers, and Hornet's public addresses drop Authorization. */
async function requireKey(req) {
  const sent = [req.headers.apikey, req.headers.authorization?.replace(/^Bearer /i, "")].filter(Boolean);
  if (sent.some((key) => same(key, SERVICE_KEY))) return "app";
  // One file per extra key, holding its SHA-256. Read each time, so removing one works at once.
  const hashes = sent.map((key) => createHash("sha256").update(key).digest("hex"));
  for (const name of await readdir(KEYS)) {
    if (!name.endsWith(".sha256")) continue;
    const known = (await readFile(path.join(KEYS, name), "utf8")).trim();
    if (hashes.some((hash) => same(hash, known))) return "person";
  }
  throw new Refused(401, "Unauthorized", "Invalid key");
}

/** Keys for other services. Anyone with a key can set one or see the names. Only the app can read one back. */
async function secrets(req, res, name) {
  const who = await requireKey(req);
  if (!name && req.method === "GET") return json(res, 200, { names: (await readdir(SECRETS)).filter((n) => !n.includes(".")) });
  if (!/^[A-Z][A-Z0-9_]{0,63}$/.test(name)) throw new Refused(400, "InvalidName", "Use a name like ANTHROPIC_API_KEY");
  // Used only in here. Deployed code holds the app's key, so the app must not get this one either.
  if (name === DEPLOY_TOKEN && (who !== "app" || req.method === "GET")) throw new Refused(403, "Forbidden", `${name} can't be read, and only the main key can change it`);
  const file = path.join(SECRETS, name);
  if (req.method === "GET") {
    if (who !== "app") throw new Refused(403, "Forbidden", "Only the app can read a secret");
    const value = await readFile(file, "utf8").catch(() => null);
    if (value === null) throw new Refused(404, "not_found", `${name} is not set`);
    res.setHeader("cache-control", "no-store");
    return json(res, 200, { value });
  }
  if (req.method === "PUT") {
    const value = (await readBody(req, MAX_SECRET)).toString("utf8").trim();
    if (!value) throw new Refused(400, "InvalidRequest", "The value is empty");
    const part = `${file}.${crypto.randomUUID()}.part`;
    await writeFile(part, value, { mode: 0o600, flush: true });
    await rename(part, file);
    return json(res, 200, { saved: name });
  }
  if (req.method === "DELETE") {
    await rm(file, { force: true });
    return json(res, 200, { removed: name });
  }
  throw new Refused(405, "MethodNotAllowed", "Method not allowed");
}

async function deploys(req, res, id) {
  await requireKey(req);
  const token = await readFile(path.join(SECRETS, DEPLOY_TOKEN), "utf8").catch(() => null);
  if (!token) throw new Refused(503, "NotConnected", "No Vercel account is connected yet");
  try {
    if (!id && req.method === "POST") return json(res, 200, await startDeploy(token, JSON.parse(await readBody(req, MAX_SECRET))?.branch));
    if (!id && req.method === "GET") return json(res, 200, await listDeploys(token));
    if (/^dpl_\w+$/.test(id) && req.method === "GET") return json(res, 200, await showDeploy(token, id));
  } catch (e) {
    if (e instanceof DeployError) throw new Refused(e.status, "DeployFailed", e.message);
    throw e;
  }
  throw new Refused(404, "not_found", "No such deploy route");
}

const keepAlive = new http.Agent({ keepAlive: true });
function forward(req, res, target) {
  const { host, connection, ...headers } = req.headers;
  headers.authorization = `Bearer ${SERVICE_KEY}`; // already checked, and PostgREST reads only this header
  return new Promise((resolve, reject) => {
    const up = http.request(target, { method: req.method, headers, agent: keepAlive }, (answer) => {
      res.writeHead(answer.statusCode, answer.headers);
      pipeline(answer, res).then(resolve, reject);
    });
    up.setTimeout(30_000, () => up.destroy(new Error("PostgREST took over 30 seconds")));
    up.on("error", reject);
    pipeline(req, up).catch(reject);
  });
}

http
  .createServer({ maxHeaderSize: 64 * 1024 }, async (req, res) => {
    try {
      const url = new URL(req.url, "http://backend");
      if (url.pathname === "/health") {
        const db = await fetch(`${REST_URL}/members?select=id&limit=1`, {
          headers: { authorization: `Bearer ${SERVICE_KEY}` },
          signal: AbortSignal.timeout(3000),
        }).then((r) => r.ok, () => false);
        return json(res, db ? 200 : 503, { ok: db });
      }
      if (url.pathname.startsWith("/rest/v1/")) {
        await requireKey(req);
        return await forward(req, res, `${REST_URL}${url.pathname.slice("/rest/v1".length)}${url.search}`);
      }
      if (/^\/secrets(\/|$)/.test(url.pathname)) return await secrets(req, res, url.pathname.slice("/secrets/".length));
      if (/^\/deploys(\/|$)/.test(url.pathname)) return await deploys(req, res, url.pathname.slice("/deploys/".length));
      if (url.pathname.startsWith("/storage/v1/")) {
        return await storage(req, res, decodeURIComponent(url.pathname.slice("/storage/v1/".length)), url);
      }
      throw new Refused(404, "not_found", "Not found");
    } catch (e) {
      const known = e instanceof Refused ? e : e instanceof SyntaxError || e instanceof URIError ? new Refused(400, "InvalidRequest", "Bad request") : null;
      if (!known) console.error(req.method, req.url.split("?")[0], e);
      if (res.headersSent) return res.destroy();
      const { status, error, message } = known ?? { status: 502, error: "Unavailable", message: "The backend could not answer" };
      if (!req.complete) res.setHeader("connection", "close"); // the rest of a refused upload is still on its way
      json(res, status, { statusCode: String(status), error, message });
    }
  })
  .listen(7130, () => console.log("Backend listening on 7130"));
