import { PasswordService } from "../../apps/api/src/iam/modules/auth/password.service";
import { Role } from "../../apps/api/src/iam/prisma/generated/enums";
import { iam } from "../clients";

/** The same as the examples of `LoginDto` in the API docs. */
const DEMO_PASSWORD = "a1234567";

export async function seedDemoUsers(): Promise<{
  studentId: string;
  teacherId: string;
}> {
  const hashed_password = await new PasswordService().hash(DEMO_PASSWORD);

  const seedUser = async (email: string, name: string, role: Role) => {
    const { id } = await iam.user.upsert({
      where: { email },
      update: {},
      create: { email, name, role, hashed_password, confirmed: true },
    });
    console.log(`Seeded the ${role} ${email}`);
    return id;
  };

  return {
    studentId: await seedUser(
      "student@beltacourses.com",
      "Demo Student",
      Role.student,
    ),
    teacherId: await seedUser(
      "teacher@beltacourses.com",
      "Demo Teacher",
      Role.teacher,
    ),
  };
}
