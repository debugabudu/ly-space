import bcrypt from "bcryptjs";

async function main() {
  const password = process.argv[2];

  if (!password) {
    console.error("用法: pnpm auth:hash <你的站点口令>");
    console.error("示例: pnpm auth:hash 'my-long-passphrase'");
    process.exit(1);
  }

  const hash = await bcrypt.hash(password, 12);
  const escaped = hash.replace(/\$/g, "\\$");

  console.log("\n将下面一行写入 .env.local（注意 \\$ 转义，不要加引号）：\n");
  console.log(`SITE_PASSWORD_HASH=${escaped}`);
  console.log("\n验证: pnpm auth:verify <你的站点口令>\n");
}

main();
