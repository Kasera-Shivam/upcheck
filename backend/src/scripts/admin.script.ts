import { eq } from "drizzle-orm";
import db from "../db";
import { admins } from "../db/schema";
import { hashPassword } from "../utils/crypto";

async function seedAdmin() {
  const email = (process.env.ADMIN_EMAIL || "admin@upcheck.local")
    .trim()
    .toLowerCase();
  const password = process.env.ADMIN_PASSWORD || "Admin@12345";
  const name = (process.env.ADMIN_NAME || "UpCheck Admin").trim();

  const passwordHash = await hashPassword(password);

  const [existing] = await db
    .select({ id: admins.id })
    .from(admins)
    .where(eq(admins.email, email))
    .limit(1);

  if (existing) {
    await db
      .update(admins)
      .set({
        name,
        passwordHash,
        isActive: true,
        updatedAt: new Date(),
      })
      .where(eq(admins.id, existing.id));
    console.log(`Admin updated: ${email}`);
  } else {
    await db.insert(admins).values({
      name,
      email,
      passwordHash,
      isActive: true,
    });
    console.log(`Admin created: ${email}`);
  }
}

await seedAdmin();
process.exit(0);
