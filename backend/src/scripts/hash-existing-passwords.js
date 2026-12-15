import dotenv from "dotenv";
import bcrypt from "bcryptjs";
import pool from "../config/db.js";

dotenv.config();

const BCRYPT_HASH = /^\$2[aby]\$\d{2}\$/;

try {
  const [users] = await pool.execute("SELECT user_id, user_pass FROM users");
  let updated = 0;

  for (const user of users) {
    if (BCRYPT_HASH.test(user.user_pass)) continue;
    const hash = await bcrypt.hash(user.user_pass, 12);
    await pool.execute(
      "UPDATE users SET user_pass = ? WHERE user_id = ?",
      [hash, user.user_id]
    );
    updated += 1;
    console.log(`Password hashed for user_id=${user.user_id}`);
  }

  console.log(`Password migration complete. Updated ${updated} account(s).`);
} catch (error) {
  console.error("Password migration failed:", error);
  process.exitCode = 1;
} finally {
  await pool.end();
}
