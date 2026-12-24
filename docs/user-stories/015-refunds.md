A student requests a refund for a purchase, with a reason. An authorized reviewer approves or rejects it.

- There is no deadline and no maximum progress. The reviewer sees the date and the progress, and decides.
- One open request per purchase. After a rejection the student can ask again.
- A rejection needs a reason, which the student gets by email.
- After a refund the student can buy the course again and finds their earlier progress.
- Until the wallets exist (010), an approval only marks the purchase as refunded and removes the course. The
  student's page promises no money.

### On approval (one atomic operation)

- The amount is credited to the **student wallet**.
- The teacher's share is deducted from the **teacher wallet**.
- The platform's share is deducted from the **system wallet**.
- The course is removed from the student's owned list.

A rejected request changes nothing.

Whether the system fee is fully refunded is still undecided.

## What can be refunded

Only a completed purchase that was paid for. A free course is not refunded, because nothing was paid.
