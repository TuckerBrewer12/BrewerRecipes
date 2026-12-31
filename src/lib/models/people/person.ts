export type Person = {
  id: string;
  name: string;
  memberId: string | null;
};

export type PersonRef = Pick<Person, "id" | "name">;
