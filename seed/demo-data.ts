/** Ids that rows of different databases share. */
export const DEMO_ACADEMY_ID = "00000000-0000-4000-8000-0000000000a1";

export const DEMO_PURCHASE_ID = "00000000-0000-4000-8000-0000000000f1";

export const FREE_COURSE = {
  id: "00000000-0000-4000-8000-0000000000c1",
  thumbnail_id: "00000000-0000-4000-8000-0000000000d1",
  title: "Demo: Getting started",
  price_cents: 0,
};

export const PAID_COURSE = {
  id: "00000000-0000-4000-8000-0000000000c2",
  thumbnail_id: "00000000-0000-4000-8000-0000000000d2",
  title: "Demo: Going further",
  price_cents: 5000,
};

/** Served by `apps/files`, so the demo needs no bucket. */
export function demoThumbnailUrl(): string {
  const base =
    process.env.NEXT_PUBLIC_STATIC_IMAGES_URL ?? "http://localhost:3004";
  return new URL("/assets/logo/logo-lg-300.png", base).href;
}
