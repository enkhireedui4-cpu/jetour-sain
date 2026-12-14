import bcrypt from "bcryptjs";

const password = process.env.NEW_ADMIN_PASSWORD ?? "";
if (password.length < 12) {
  console.error("NEW_ADMIN_PASSWORD орчны хувьсагчид 12+ тэмдэгттэй нууц үг өгнө үү.");
  process.exit(1);
}
const hash = bcrypt.hashSync(password, 12);
console.log("Hosting (Vercel) — ADMIN_PASSWORD_HASH:");
console.log(hash);
console.log("\n.env — ADMIN_PASSWORD_HASH:");
console.log(hash.split("$").join("\\$")); // split/join: `$`-ийг орлуулах загвар гэж тайлбарлахгүй
