# Purchases

- **Implements:** `012`, `015`, `038`, and the split of `024`, without money movement
- **Status:** Accepted, being built. Only the platform fees are built. Stripe (T-011) and the
  ledger (T-009) come later.
- **Builds on:** [09](./09-finance-service.md), [12](./12-services-and-modules.md), [13](./13-courses.md)

One module, `apps/api/src/purchases`.

## Model

- `purchases`: `number`, `student_id`, `course_id`, `course_title`, `author_id?`, `academy_id?`, `status` (`pending`,
  `completed`, `expired`, `refunded`), `price_cents`, `platform_fee_percent`, `teacher_share_percent?`,
  `platform_cents`, `teacher_cents`, `academy_cents`, `expires_at`, `completed_at?`, `refunded_at?`.
- `refund_requests`: `purchase_id`, `reason`, `status` (`pending`, `approved`, `rejected`), `decision_reason?`,
  `decided_by?`, `decided_at?`.
- `platform_fees`: one row per seller type (`teacher`, `academy`) with `percent`.
- A partial unique index allows one `pending` or `completed` purchase per student and course.

## Platform fees

`GET /platform-fees` for any signed-in user, so a seller sees the split, and `PATCH /platform-fees` (`fees:update`) for admins. The migration starts both
rows at 20. A percent is a whole number from 0 to 100, as a teacher share is: the stories ask for no fractions, and a
split of cents then rounds only once per part. A finer percent is a migration to a decimal column.

## Split

Calculated once, when the purchase is created:

```
platform = round(price × fee)
teacher  = own course: the rest | academy course: round(rest × share)
academy  = what is left
```

The three always add up to the price. A course made by academy staff has no teacher part.

## Life of a purchase

1. **Buy** returns the open pending purchase, or creates one for 30 minutes. A free course is completed at once.
2. An expired pending purchase is marked `expired` when it is met: on the next "Buy", or when it is read.
3. **Complete** is the stand-in for the Stripe webhook, and T-011 removes its endpoint. The transition itself stays.
4. Completing emits `purchase.completed`, and the courses module adds the owned course. Refunding emits
   `purchase.refunded`, and it is removed.

T-011 must give the Stripe session the same 30 minutes, and accept a payment confirmed after `expires_at`.
