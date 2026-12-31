import type { MemberRef } from "./member";

export type Comment = { id: string; author: MemberRef; body: string; createdAt: string };
