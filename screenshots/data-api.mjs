// The site calls /rest/v1/..., as on Supabase. The PostgREST container answers at /...
import http from "node:http";

http
  .createServer((req, res) => {
    const up = http.request(process.env.REST_URL + req.url.replace(/^\/rest\/v1/, ""), { method: req.method, headers: req.headers }, (answer) => {
      res.writeHead(answer.statusCode, answer.headers);
      answer.pipe(res);
    });
    up.on("error", () => res.writeHead(502).end());
    req.pipe(up);
  })
  .listen(7130);
