Students pay for a single course with **Stripe**.

- Access is granted only after the **webhook** confirms the payment, and webhook handling is idempotent.
- On confirmation: the course is added to the owned list, a transaction is stored, and the amount is split between the **teacher wallet** and the **system wallet** using the configured system fee.
- Failed or abandoned payments grant nothing.
- A student needs a confirmed email to purchase (036).

## Pending purchase

- "Buy" creates a **pending** purchase. The price and the split stay fixed for **30 minutes**.
- Buying the same course again in that time opens the same purchase. A student who came back by mistake can
  continue to the payment from the course page or from their purchases.
- After 30 minutes it has **expired**. "Buy" then creates a new purchase at the current price.
- If the payment is confirmed after that, the student still gets the course.
- A course the person can already watch cannot be bought.

## Free courses

A free course is added with one click. It never goes to the payment page.

## Split

The split is stored with the purchase and never calculated again, so a later change of a fee or a share does not
touch it. See 038.

## Paying with the wallet

A student whose wallet is not empty can tick **"Deduct from wallet balance"** and pay only the rest with the provider.

- The wallet part is reserved when the student clicks "Buy", so it cannot be spent twice. It returns to the wallet when
  the purchase expires.
- If the wallet covers the whole price, there is no payment page.

## Payment fees

The platform pays the fee of the payment provider. It never lowers what the teacher or the academy gets.

## Before Stripe is connected

A "Complete purchase" button stands in for the payment, and no money moves. **Nothing goes to production before
the real payment (T-011) is done**, because every paid course is free until then.

## Reservation

The reservation also holds when the course is closed or its price changes: the open purchase can still be completed,
at the stored price.
