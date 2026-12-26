import { courses } from "../clients";
import { PAID_COURSE } from "../demo-data";

/** What the courses module saves when it handles `purchase.completed`. */
export async function seedDemoOwnedCourse(
  purchase_id: string,
  user_id: string,
): Promise<void> {
  await courses.ownedCourse.upsert({
    where: { purchase_id },
    update: {},
    create: { purchase_id, user_id, course_id: PAID_COURSE.id },
  });
  console.log("Seeded the course the demo student owns");
}
