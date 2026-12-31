import type { MemberRef } from "../people/member";

export type Comment = {
  id: string;
  author: MemberRef;
  body: string;
  createdAt: string;
};
