import fs from "node:fs";
import path from "node:path";
import bcrypt from "bcryptjs";

function loadSitePasswordHash(): string | undefined {
  const envPath = path.join(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) {
    return undefined;
  }

  const line = fs
    .readFileSync(envPath, "utf8")
    .split("\n")
    .find((row) => row.startsWith("SITE_PASSWORD_HASH="));

  if (!line) {
    return undefined;
  }

  const raw = line.slice("SITE_PASSWORD_HASH=".length).trim();
  return raw.replace(/\\$/g, "$");
}

async function main() {
  const hash = loadSitePasswordHash();
  const password = process.argv[2] ?? "";

  console.log("SITE_PASSWORD_HASH length:", hash?.length ?? 0);
  console.log("starts with $2b$12$:", hash?.startsWith("$2b$12$") ?? false);
  console.log(
    "compare:",
    password && hash
      ? await bcrypt.compare(password, hash)
      : "(pass password as argv[2])",
  );
}

main();
