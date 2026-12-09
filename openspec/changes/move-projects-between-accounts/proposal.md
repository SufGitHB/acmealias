## Why

### Somebody who starts alone and later forms a team cannot bring their work along

People start in their personal account, because it is the one they already have. Some of them later
want to work with other people, and add a team account for that — the console's
`new-team-account.component.ts`, at `/accounts/new`. The question they hesitate on at that screen is:
*if I started in my personal account, is that work stranded?* The honest answer today is "yes, unless
you recreate it", and this change is what turns it into "no".

Making them recreate it is asking them to do an hour of manual work — every node, every domain, and
a fresh `CNAME` for every alias — as the first act of working together, which is the worst possible
moment to ask for anything.

`personal-and-team-accounts` recorded this as out of scope with the note that it "can be done purely
outside the platform via api". That was true and it is not a feature: it means the answer to that
person is a script.

## What Changes

A project moves from one account to another, with everything under it.

- The mover must be able to act in **both** accounts — this is not one permission but two, on
  opposite sides of a boundary the whole permission model exists to hold.
- Every row beneath the project follows: nodes, domains, aliases, keys. All of them carry a
  materialized `account_id` for the row-level security predicate, so **the move is a rewrite of that
  column across several tables and is exactly the kind of operation RLS makes silently wrong if it
  is done without care.**
- The **alias labels do not change**, and therefore neither do the customer's `CNAME` records. A move
  that asked the customer to republish their delegations would not be a move; it would be a migration
  they perform.
- Challenge answering does not stop. The zone view is keyed by alias, not by account.

## Capabilities

- `inventory` — a project can change account, carrying its contents
- `identity-and-roles` — moving requires authority in both accounts
- `audit-trail` — the move is recorded in both accounts, not one

## Impact

- **`internal/store`** — the first operation that legitimately writes across two accounts, which
  makes it the first real user of `store.CrossAccount` outside migrations and staff reads
- **The console** — a control on the project, and a destination picker
- **No schema change** expected: the columns already exist, and this rewrites them
