export type Member = {
  id: string;
  name: string;
  phone: string;
  isAdmin: boolean;
  largeText: boolean;
};

export type MemberRef = Pick<Member, "id" | "name">;
