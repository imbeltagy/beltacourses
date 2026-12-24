- One **system wallet** holding the platform's share.
- One **wallet per user** (teacher earnings, student refunds). A user who never received money has an empty wallet.
- Balance can be read by its owner and by authorized admins.
- Every balance change is an immutable **ledger entry**, never a bare update. The balance is derived from the entries.
- An authorized admin can record a transaction by hand or revert one. Both need a reason. The reason and which
  admin did it are recorded. A transaction recorded by hand cannot push a balance below zero.
- When the wallets are unavailable, their pages show an error and nothing can be bought. The rest of the platform keeps
  working.
