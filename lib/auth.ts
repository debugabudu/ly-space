import bcrypt from "bcryptjs";
import { getSession } from "@/lib/session";

export async function loginWithPassword(password: string): Promise<boolean> {
  const hash = process.env.SITE_PASSWORD_HASH;
  if (!hash) {
    throw new Error("SITE_PASSWORD_HASH is not configured");
  }

  const valid = await bcrypt.compare(password, hash);
  if (!valid) {
    return false;
  }

  const session = await getSession();
  session.isLoggedIn = true;
  await session.save();
  return true;
}
