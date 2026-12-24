/** How a sale is divided, in cents. The same rounding as the API: fee first, then the teacher's share. */
export function splitSale(
  priceCents: number,
  feePercent: number,
  teacherPercent = 0,
) {
  const platform = Math.round((priceCents * feePercent) / 100);
  const rest = priceCents - platform;
  const teacher = Math.round((rest * teacherPercent) / 100);

  return { platform, rest, teacher, academy: rest - teacher };
}
