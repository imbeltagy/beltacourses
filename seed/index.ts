import "./env";
import { disconnectAll } from "./clients";
import { seedDemoCourses } from "./courses/demo-courses.seed";
import { seedDemoOwnedCourse } from "./courses/demo-owned-course.seed";
import { seedDemoAcademy } from "./iam/demo-academy.seed";
import { seedDemoUsers } from "./iam/demo-users.seed";
import { seedSuperAdmin } from "./iam/super-admin.seed";
import { seedDemoPurchase } from "./purchases/demo-purchase.seed";
import { seedDemoFiles } from "./uploads/demo-files.seed";

/** Every step may run again: it adds what is missing and changes nothing else. */
async function main(): Promise<void> {
  await seedSuperAdmin();

  if (process.env.NODE_ENV === "production") {
    console.log("Skipped the demo data: NODE_ENV is production.");
    return;
  }
  const { studentId, teacherId } = await seedDemoUsers();
  await seedDemoAcademy(teacherId);
  await seedDemoFiles();
  await seedDemoCourses(teacherId);
  const purchaseId = await seedDemoPurchase({ studentId, teacherId });
  if (purchaseId) await seedDemoOwnedCourse(purchaseId, studentId);
}

main()
  .catch((error: unknown) => {
    console.error("Seeding failed:", error);
    process.exitCode = 1;
  })
  .finally(disconnectAll);
