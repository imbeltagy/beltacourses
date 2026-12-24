- The **teacher** chooses the course currency when publishing.
- The **student** chooses a viewing currency, defaulting from their region.
- "Buy" shows the price in the student's currency and fixes the rate for as long as the purchase is pending. The student
  pays exactly that amount, even if the rate changes meanwhile.
- The payment is converted to the course currency at the fixed rate, and the seller always gets the course price.
- A refund returns the course currency to the wallet. The student can convert it before withdrawing.
- Catalogue responses show the converted price plus the original currency and the rate used.
- Transactions store their currency.
- Wallets hold an **amount per currency**, only non-zero ones are kept, and an amount may go **negative**.
