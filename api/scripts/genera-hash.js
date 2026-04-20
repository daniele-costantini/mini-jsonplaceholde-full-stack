import bcrypt from "bcrypt";

const passwords = ["password123"];

for (const pwd of passwords) {
  const hash = await bcrypt.hash(pwd, 10);
  console.log(`${pwd} → ${hash}`);
}