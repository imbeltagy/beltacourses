import { PasswordService } from "../../apps/api/src/iam/modules/auth/password.service";
import { Role } from "../../apps/api/src/iam/prisma/generated/enums";
import { iam } from "../clients";

export async function seedSuperAdmin(): Promise<void> {
  const email = process.env.SUPER_ADMIN_EMAIL;
  const password = process.env.SUPER_ADMIN_PASSWORD;
  if (!email || !password) {
    console.log(
      "Skipped the super admin: SUPER_ADMIN_EMAIL or SUPER_ADMIN_PASSWORD is not set.",
    );
    return;
  }

  await iam.user.upsert({
    where: { email },
    update: {},
    create: {
      email,
      hashed_password: await new PasswordService().hash(password),
      name: process.env.SUPER_ADMIN_NAME ?? "Super Admin",
      role: Role.super_admin,
      confirmed: true,
    },
  });
  console.log(`Seeded the super admin ${email}`);
}
