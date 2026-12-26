import { PurchaseStatus } from "../../apps/api/src/purchases/prisma/generated/enums";
import { purchases } from "../clients";
import { DEMO_PURCHASE_ID, PAID_COURSE } from "../demo-data";

const PLATFORM_FEE_PERCENT = 20;

/** Answers the id, or `null` when the student has bought the course in the app already. */
export async function seedDemoPurchase({
  studentId,
  teacherId,
}: {
  studentId: string;
  teacherId: string;
}): Promise<string | null> {
  const { id: course_id, title, price_cents } = PAID_COURSE;
  const other = await purchases.purchase.findFirst({
    where: {
      id: { not: DEMO_PURCHASE_ID },
      student_id: studentId,
      course_id,
      status: { in: [PurchaseStatus.pending, PurchaseStatus.completed] },
    },
  });
  if (other) return null;

  const platform_cents = (price_cents * PLATFORM_FEE_PERCENT) / 100;
  const now = new Date();

  await purchases.purchase.upsert({
    where: { id: DEMO_PURCHASE_ID },
    update: {},
    create: {
      id: DEMO_PURCHASE_ID,
      status: PurchaseStatus.completed,
      student_id: studentId,
      author_id: teacherId,
      course_id,
      course_title: title,
      price_cents,
      platform_fee_percent: PLATFORM_FEE_PERCENT,
      platform_cents,
      teacher_cents: price_cents - platform_cents,
      academy_cents: 0,
      expires_at: now,
      completed_at: now,
    },
  });
  console.log("Seeded the demo purchase");
  return DEMO_PURCHASE_ID;
}
