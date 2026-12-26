import { AcademyRole } from "../../apps/api/src/iam/prisma/generated/enums";
import { iam } from "../clients";
import { DEMO_ACADEMY_ID } from "../demo-data";

export async function seedDemoAcademy(ownerId: string): Promise<void> {
  await iam.academy.upsert({
    where: { id: DEMO_ACADEMY_ID },
    update: {},
    create: {
      id: DEMO_ACADEMY_ID,
      name: "Demo Academy",
      description: "An academy to try the app with.",
      members: { create: { user_id: ownerId, role: AcademyRole.owner } },
    },
  });
  console.log("Seeded the demo academy");
}
