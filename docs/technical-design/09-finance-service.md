# Finance and the ledger

- **Implements:** `010-wallets`, and the money movement of `012`, `013`, `015` and `020`
- **Status:** The ledger module (T-009) is built, API only. No other module uses it yet, and it has no screens. The
  parts under [Later modules](#later-modules) are decided in outline and get their own plan.
- **Builds on:** [12](./12-services-and-modules.md), [14](./14-purchases.md)

Finance is a set of modules inside `apps/api`, not an app of its own: the ledger, purchases, billing, payouts and
exchange. The ledger is built first, and the others are built on top of it.

## The ledger module

`apps/api/src/ledger` is the only code that talks to [Formance Ledger](https://github.com/formancehq/ledger). It
records transactions, reverts them, and reads balances. It does not know what an account address or a metadata key
means: the calling module decides both.

- Formance is the only source of truth for balances and money transactions. Nothing else stores a copy, so nothing
  can drift.
- Business records, such as a purchase or a payout, stay in the module that owns them. They store the `reference` of
  their transactions.
- The module has no tables, so it has no datasource.
- Other modules call `LedgerFacade`. If the module becomes its own app, the facade makes HTTP calls instead and its
  callers do not change.

## One ledger

There is one ledger for everything. It has no status and no visible name.

- `FORMANCE_URL` and `FORMANCE_LEDGER` hold the address of Formance and the name of the ledger.
- `pnpm --filter api run ledger:create` creates the ledger. It is safe to run twice.
- **The API never creates a ledger.** When it starts, it checks that the named ledger exists and throws if it does not.
  A typing mistake in the variable therefore cannot start a second, empty ledger.

A ledger per year was rejected. A new ledger starts with every balance at zero, and Formance cannot revert a
transaction of another ledger. Yearly reports filter by date.

## Transactions

A caller sends a list of transactions:

| Field       | Meaning                                                          |
| ----------- | ---------------------------------------------------------------- |
| `reference` | the caller's unique id for this transaction, such as `BC-10495`  |
| `postings`  | one or more of `source`, `destination`, `asset`, `amount`        |
| `metadata`  | string pairs, see [Metadata](#metadata)                          |
| `overdraft` | the sources that may go below zero. Empty unless the caller asks |

- **All or nothing.** The list is sent as one Formance bulk request with `atomic=true`. If one transaction fails, none
  is saved, so there is nothing to undo.
- **Negative balances.** A posting fails when its source does not hold enough, unless the caller lists that source in
  `overdraft`. `world`, the account for everything outside the system, can always go negative. Formance's `force`
  covers every source of a transaction, so the adapter writes a Numscript that allows it for the listed ones only.
- Callers never send Numscript, the script language of Formance.
- The module checks the format of an address, the asset and the amount.
- **It refuses what Formance would answer with a 500**, or the outbox would repeat it forever: more than 100
  transactions in a list, a reference or an address longer than 255 characters, and a NUL character (`\u0000`) in a
  reference, a reason or a metadata value.

### Idempotency

The adapter sends `reference` both as the Formance transaction reference and as its `Idempotency-Key`. A revert uses
`revert:<transaction id>`.

- The same request sent again returns the first transaction and moves no money.
- The same `reference` with different data is refused.
- When the same request is sent twice at the same moment, Formance refuses the second with a conflict. The adapter then
  sends it once more and gets the first transaction.
- A `reference` cannot start with `revert:`, because it would take the key of a revert.
- Metadata is part of the data. **A caller saves the exact request before it sends it** and repeats it unchanged. A new
  timestamp in the metadata of a retry makes it a different request.

### Reverting

A revert is a new transaction with every posting turned around. Formance reverts a whole transaction, never a part of
it, and only once.

- The same revert sent again returns the first one. With other data, such as another reason, it fails with
  `LEDGER_ALREADY_REVERTED`.
- It fails if an account no longer holds the money, unless the caller sets `force`. A refund sets it, because the
  seller may already have withdrawn.
- `reverts` is the id of the original transaction. Formance stores it in the metadata of the revert.
- `reverted_by` is the id of the revert. It is looked up when the original is read and is not stored: the id exists
  only after the revert is saved, so storing it would need a second write that could fail.

### Metadata

Metadata is a set of string pairs in snake_case, such as `course_id`, `purchase_id` and `fx_rate`. It can be added
when the transaction is created, and added or changed later.

A key that is not in snake_case is refused. The keys `created_by`, `reason`, `reverts`, `reverted_by` and everything
under `com.formance.` are reserved. The module sets them, and refuses them from a caller.

## Assets and amounts

An asset is a currency and its number of decimals. The allowed ones are an enum, and any other is refused. It starts
with `USD/2`. `EGP/2` is added with exchange. The precision of an asset never changes after its first transaction.

Amounts are integers in the smallest unit: `1999` in `USD/2` is $19.99.

Two decimals were chosen over five after a test with a 20% platform fee:

| Case                                    | `USD/2`                           | `USD/5`                                  |
| --------------------------------------- | --------------------------------- | ---------------------------------------- |
| $19.99, 70% share for the teacher       | 4.00 + 11.19 + 4.80               | 3.99800 + 11.19440 + 4.79760             |
| $19.99 with a 15% discount              | 16.99                             | 16.99150, which no card can be charged   |
| 100,000 random sales, about $10 million | teachers off by $17.35 in total   | exact                                    |
| What a wallet can hold                  | only amounts that can be paid out | parts of a cent that nobody can withdraw |

The parts of a split add up to the price in both.

## HTTP endpoints

For admins only. Super admins can always use them, and other admins need the permission. App tokens may be accepted
later (T-047).

| Endpoint                                  | Permission                  |
| ----------------------------------------- | --------------------------- |
| `GET /ledger/transactions`                | `ledger:read`               |
| `GET /ledger/transactions/:id`            | `ledger:read`               |
| `GET /ledger/accounts/:address`           | `ledger:read`               |
| `POST /ledger/transactions`               | `ledger:create_transaction` |
| `POST /ledger/transactions/:id/revert`    | `ledger:revert_transaction` |
| `PATCH /ledger/transactions/:id/metadata` | `ledger:update_metadata`    |

- The list filters by account, reference, metadata and date. It is paged with Formance's cursors, next and previous,
  and not with the page numbers used elsewhere in this API: `page_size` and `cursor` in, `meta.next` and
  `meta.previous` out.
- `from` is inclusive and `to` is not. A metadata filter is `metadata=type:sale`, repeated for more keys.
  All of them must match, and the same key twice is refused.
- The list also returns the total, which Formance counts in a second request. A cursor cannot be used for the count, so
  the client sends its filters again with every cursor.
- **A cursor works only with the filters of its own list.** Formance's cursor holds the filters and is not signed, so
  the module compares it with what Formance writes for the filters of the request, and refuses any other. This also
  keeps out cursors that Formance answers with a 500 or puts in its SQL.
- A transaction carries `balances_after`: the balance of each of its accounts right after it. The wallet screens show it
  in every row.
- An account is returned with its balance in each asset. An account that was never used has zero balances, it is not
  missing.
- Creating and reverting need a `reason`. It is saved in the metadata with the admin's id as `created_by`.
- A transaction made over HTTP cannot use `overdraft`. A revert can use `force`, which the admin sets explicitly.

A user reads their own wallet through the module that knows who owns an address, not here. That module sets the
`account` filter itself and never takes it from the request, so a changed cursor cannot read another account.

## What the wallet screens need

Checked against the Figma screens of the teacher, student, academy and platform wallets:

| On the screen                                   | Where it comes from                                                                  |
| ----------------------------------------------- | ------------------------------------------------------------------------------------ |
| Balance                                         | the account                                                                          |
| Entry, such as "Sale: Photography Basics"       | metadata `type`, and the ids of the purchase and the course                          |
| Amount with its sign                            | the postings that enter or leave the account                                         |
| Balance after                                   | `balances_after`                                                                     |
| Filter by kind of entry                         | metadata `type`, which each caller sets on a transaction and on a revert             |
| Filter by date, and the total                   | the list                                                                             |
| "Page 1 of 430"                                 | the total. The page number is counted by the screen, as a cursor only moves one page |
| Totals of a month, such as "Earned in December" | the purchases and withdrawals, not the ledger. Formance cannot add up by `type`      |

## When Formance is down

The rest of the API keeps working: a missing ledger stops the start, but an unreachable Formance does not.

- If Formance was unreachable at the start, the check of the ledger's name runs before the first ledger call.
- The health check shows the ledger as `down`, and still answers 200. It
  waits one second for Formance, not five.
- Every ledger call fails with `LEDGER_UNAVAILABLE`, status 500. Wallet and transaction pages show that error.
- Purchases are locked until it is back. Login, courses and everything else work as usual.

Formance has five seconds to answer. The ledger module then returns a clear error and does not try again. **The calling
module retries**, because only it knows what is unfinished: it saves the pending action with the exact request, and the
outbox ([12](./12-services-and-modules.md)) repeats it until it succeeds.

| Error                          | Status | When                                         |
| ------------------------------ | ------ | -------------------------------------------- |
| `LEDGER_UNAVAILABLE`           | 500    | Formance cannot be reached                   |
| `LEDGER_INSUFFICIENT_FUNDS`    | 409    | a source does not hold enough                |
| `LEDGER_REFERENCE_CONFLICT`    | 409    | the `reference` was used with different data |
| `LEDGER_ALREADY_REVERTED`      | 409    | the transaction was reverted before          |
| `LEDGER_TRANSACTION_NOT_FOUND` | 404    | no transaction has this id                   |

Input that the module refuses, such as a malformed address or cursor, is a `VALIDATION_FAILED`, status 400.

### One write at a time

A purchase and a refund touch the same accounts in opposite order. Sent to Formance at the same moment they deadlock,
and a few of each are enough to make most of them time out. **Each API process therefore sends its writes one after
another.**

- Creating, reverting and changing metadata wait in one line. Reads never wait.
- A write that waits longer than five seconds fails with `LEDGER_UNAVAILABLE` and is never sent.
- Several API processes have a line each, so their writes can still meet inside Formance. Two at once cost about a
  second, and more can time out. A repeat is safe. A line shared by all processes is not built until this is a real
  problem.

## Running Formance

- Version v2.4.19, pinned. Version 3 is still a release candidate.
- In development it runs from `docker-compose.yml`, with its own database on the same Postgres server.
- The setup used here has no authentication. In production only the API may reach it, over a private network.
- Its README supports production only through its Kubernetes operator. Hosting is chosen before launch.
- `FormanceAdapter` uses `fetch`. The official SDK is in beta and may break in any version, and the module needs only a
  few calls.

## Tests

Unit tests mock the adapter. Integration tests run against a real Formance and cover an atomic list that fails halfway,
a repeated request, a changed request with an old `reference`, a revert with and without `force`, and an overdraft.
They also cover the endpoints. Each run creates its own ledger. The other integration tests start the whole API, so the
ledger in `FORMANCE_LEDGER` must exist or Formance must be stopped.

## Later modules

These rules are decided. The accounts are examples, and each module chooses its final ones when it is planned.

| Address                                      | Holds                                        |
| -------------------------------------------- | -------------------------------------------- |
| `world`                                      | everything outside the system                |
| `users:<id>:wallet`, `academies:<id>:wallet` | what a user or an academy can spend          |
| `platform:revenue`                           | the platform's share                         |
| `platform:stripe:<id>`                       | what reached the platform through a provider |
| `pending:withdraw:paypal`                    | withdrawals that are requested but not paid  |
| `platform:exchange`                          | the two sides of a currency exchange         |

### Purchase

Two transactions in one list, so they succeed or fail together:

1. **Deposit:** `world` to the student wallet.
2. **Purchase:** the student wallet to the platform, the academy and the teacher, by the stored split.

**The purchase always leaves from the student wallet**, also when money was held or exchanged first. A refund reverts
only the second transaction, so the money returns to that wallet and not to a holding or exchange account.

### Paying with the wallet

A student with a balance can tick "Deduct from wallet balance", and the provider charges only the rest. The wallet part
moves to a holding account when the student clicks "Buy", or it could be spent twice. It returns when the purchase
expires.

### Provider fees

The platform pays them. The postings show the provider's fee apart from what reached the platform, and the split of the
sellers does not change.

### Withdrawal

The request moves the money to a pending account. A paid withdrawal moves it on to `world`, and a failed one moves it
back to the wallet.

### Negative balances

A refund after the seller has withdrawn leaves their wallet below zero. The debt is recovered from later sales. If the
seller leaves, the platform takes the loss. A withdrawal can never do this.

### Exchange

- A public endpoint returns rates, so prices can be shown in the user's own currency.
- "Buy" fixes the rate and both amounts, and stores them **on the pending purchase**. The webhook of the provider has no
  user session to read them from.
- After the payment, the student's money is exchanged through `platform:exchange` into the currency of the course, and
  the purchase then leaves from the wallet as usual. All of it is one list.
- **Never convert back.** With a rate of 48.37, a course of 100.00 EGP costs $2.07, and $2.07 is 100.13 EGP. The
  stored amounts are used on both sides.
- A refund returns the currency of the course. The student can exchange it before a withdrawal.

## Open

- Whether a refund returns the platform fee in full (T-014). A revert returns all of it. Keeping a part needs a second
  transaction.
- Which service gives the rates, and who takes the loss or gain when the real rate moves during a purchase (T-022).
- What happens when a payment is confirmed after the purchase expired and its held wallet part was already returned and
  spent (T-050).
