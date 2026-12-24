# Purchases

- **Implements:** `012`, `015`, `038`, and the split of `024`, without money movement
- **Status:** Accepted. The API, the client pages and the admin pages are built. Stripe (T-011) and the money movement
  on the built ledger (T-050) come later.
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

## In the client app

| Route                      | Page                                                                          |
| -------------------------- | ----------------------------------------------------------------------------- |
| `/courses/[id]`            | Buy, get for free, or continue to the payment of a reservation                |
| `/purchases/[id]/checkout` | The order. Until T-011 its button completes the purchase and says so          |
| `/purchases`               | The list, with a drawer (`?purchase=`) that holds the details and the refunds |

- A free course is completed by the first request and never reaches the checkout.
- A page that shows a reservation asks again once it has run out.
- An own purchase carries the thumbnail, the sellers and the status of its latest refund request.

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

## API

| Endpoint                                      | Who                           |
| --------------------------------------------- | ----------------------------- |
| `POST /courses/:courseId/purchase`            | client roles, confirmed email |
| `GET /courses/:courseId/purchase` (pending)   | client roles                  |
| `GET /my-purchases`, `GET /my-purchases/:id`  | client roles, their own       |
| `POST /my-purchases/:id/complete`             | the buyer                     |
| `POST /my-purchases/:id/refund-requests`      | the buyer                     |
| `GET /purchases`, `GET /purchases/:id`        | admins, `purchases:read`      |
| `GET /refund-requests`, `GET …/:id`           | admins, `refunds:read`        |
| `POST /refund-requests/:id/approve`, `reject` | admins, `refunds:decide`      |

## Admin pages

- `/purchases` (`purchases:read`) lists the sales, with the stored split in a drawer. `/refunds` (`refunds:read`) has a
  tab per status, and deciding needs `refunds:decide`.
- An approval says only that the student loses the course and the purchase is marked as refunded.
- When another admin was faster (`REFUND_ALREADY_DECIDED`), the drawer closes and the lists are loaded again.
- Staff get the thumbnail, the names of the sellers and the status of the latest refund request, as a buyer does. The
  search takes a course title or a purchase number (`BC-7` or `7`), and `created_from` and `created_to` are whole days
  in UTC, as the dates are shown. A time of day, such as the end of a reservation, is in the reader's own time zone.

## Rules of the build

- Buying, completing, asking for a refund and approving one take an advisory lock of the student and the course, so
  double clicks and two tabs wait for each other. The partial unique indexes stay as the guard.
- A course the person wrote or runs cannot be bought (`COURSE_ALREADY_OWNED`). A draft or closed one is
  `COURSE_NOT_FOR_SALE`. An open pending purchase is given back before these checks.
- **The reservation holds.** A pending purchase keeps its price and split, and can be completed after the course was
  closed or its price changed.
- Completing an expired purchase expires a newer pending one of the same course. It is refused when another one is
  completed.
- **Known edge:** an expired purchase does not keep a course from going back to draft or being deleted. If its payment
  arrives after that, the buyer is still recorded as the owner; a deleted course is not listed.
- A refund request is for a completed purchase with a price above zero (`REFUND_NOT_ALLOWED`). Of two decisions at
  once, one wins and the other is `REFUND_ALREADY_DECIDED`.
- A rejection is emailed in the language of the admin's `Accept-Language`, as other emails about another person are.
- The purchases module asks `CoursesFacade` for the facts of a course, and courses asks `PurchasesFacade` whether it
  has sales and for the last paid purchase of a viewer. The second facade sits in its own small module, so the two modules do not need each other in a circle.

## Back to draft and delete

Courses asks `PurchasesFacade.hasSales` while it holds the lock of the course row: a purchase that is completed,
refunded, or pending and not expired. Neither module reads the other's tables, so buying closes the gap itself:

1. Save the pending purchase and commit.
2. Ask courses whether the course is still published. The question takes a shared lock of the course row without
   waiting (`FOR SHARE NOWAIT`). While the row is locked it is asked again, and after a few tries the answer is
   `COURSE_STATUS_CONFLICT`.
3. If the answer is not "published", remove the purchase and refuse.

A return to draft that did not see the purchase holds the lock, so step 2 is answered only after it, with a draft. One
that starts after step 1 sees the purchase and is refused. A buyer never waits for the lock while holding a
connection: the change holding it needs a second one for `hasSales`, and waiting buyers would empty the pool. A crash
between 1 and 3 leaves a pending purchase that expires.

## For the webhook (T-011)

- It calls `PurchasesService.confirmPayment(purchaseId)`. A repeated confirmation of a completed or refunded purchase
  changes nothing. The student's own endpoint answers a refunded one with `PURCHASE_STATUS_CONFLICT`.
- Two paid sessions can exist for one student and course, for example after an expired purchase was replaced.
  `confirmPayment` then refuses the second with `COURSE_ALREADY_OWNED`. T-011 needs a "paid, to be returned" path for
  it, and must not let the provider retry forever.
- The provider reference and the paid date are columns that T-011 adds.

## With the ledger (later)

T-050 adds the money movement, as described in [09](./09-finance-service.md#later-modules):

- Completing a purchase sends the deposit and the split as one list, so both succeed or both fail. The purchase stores
  the exact request, and the outbox repeats it until the ledger accepts it.
- The purchase stores the part paid from the wallet, and with T-022 the fixed rate and both amounts.
- A refund reverts the split and leaves the deposit.
- While the ledger is down, "Buy" is refused with `LEDGER_UNAVAILABLE`.
