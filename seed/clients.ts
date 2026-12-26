import { createPgAdapter } from "@repo/backend/prisma";
import { PrismaClient as CoursesClient } from "../apps/api/src/courses/prisma/generated/client";
import { PrismaClient as IamClient } from "../apps/api/src/iam/prisma/generated/client";
import { PrismaClient as PurchasesClient } from "../apps/api/src/purchases/prisma/generated/client";
import { PrismaClient as UploadsClient } from "../apps/uploads/generated/prisma/client";

const adapterOf = (name: string) => createPgAdapter(name, process.env[name]);

export const iam = new IamClient({ adapter: adapterOf("IAM_DATABASE_URL") });

export const courses = new CoursesClient({
  adapter: adapterOf("COURSES_DATABASE_URL"),
});

export const purchases = new PurchasesClient({
  adapter: adapterOf("PURCHASES_DATABASE_URL"),
});

export const uploads = new UploadsClient({
  adapter: adapterOf("UPLOADS_DATABASE_URL"),
});

export async function disconnectAll(): Promise<void> {
  await Promise.all(
    [iam, courses, purchases, uploads].map((client) => client.$disconnect()),
  );
}
