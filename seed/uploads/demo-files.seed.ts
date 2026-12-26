import { FileVisibility } from "../../apps/uploads/generated/prisma/enums";
import { uploads } from "../clients";
import { demoThumbnailUrl, FREE_COURSE, PAID_COURSE } from "../demo-data";

/** The rows behind the thumbnails. Nothing is stored in the bucket. */
export async function seedDemoFiles(): Promise<void> {
  for (const { thumbnail_id: id } of [FREE_COURSE, PAID_COURSE]) {
    await uploads.fileMetadata.upsert({
      where: { id },
      update: {},
      create: {
        id,
        key: `public/demo/${id}.png`,
        visibility: FileVisibility.public,
        url: demoThumbnailUrl(),
        name: "demo.png",
        size: 0,
        mime_type: "image/png",
        bucket: process.env.S3_BUCKET ?? "",
        linked_at: new Date(),
      },
    });
  }
  console.log("Seeded the files of the demo courses");
}
