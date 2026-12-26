import { CourseStatus } from "../../apps/api/src/courses/prisma/generated/enums";
import { courses } from "../clients";
import { demoThumbnailUrl, FREE_COURSE, PAID_COURSE } from "../demo-data";

export async function seedDemoCourses(authorId: string): Promise<void> {
  for (const course of [FREE_COURSE, PAID_COURSE]) {
    await seedCourse(course, authorId);
  }
  console.log("Seeded the demo courses");
}

async function seedCourse(
  course: typeof FREE_COURSE,
  author_id: string,
): Promise<void> {
  const exists = await courses.course.count({ where: { id: course.id } });
  if (exists) return;

  await courses.course.create({
    data: {
      ...course,
      author_id,
      thumbnail_url: demoThumbnailUrl(),
      description: "A course to try the app with.",
      introduction: "## What you will learn\n\nHow a course looks here.",
      status: CourseStatus.published,
      published_at: new Date(),
      modules: {
        create: {
          title: "First module",
          position: 0,
          lectures: {
            create: ["Welcome", "Next steps"].map((title, position) => ({
              title,
              position,
              course_id: course.id,
              content: `# ${title}\n\nSome text to read.`,
              is_demo: position === 0,
            })),
          },
        },
      },
    },
  });
}
