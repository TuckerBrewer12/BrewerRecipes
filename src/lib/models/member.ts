export type Member = {
  id: string;
  name: string;
  phone: string;
  is_admin: boolean;
  large_text: boolean;
};

export type MemberRef = Pick<Member, "id" | "name">;
