import "server-only";
import { cookies } from "next/headers";

import type { Units } from "./recipe/size";

export const getUnits = async (): Promise<Units> => ((await cookies()).get("units")?.value === "metric" ? "metric" : "us");
