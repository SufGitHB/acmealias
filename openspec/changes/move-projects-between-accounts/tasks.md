# Tasks

> **The screen where somebody adds a team account** (`new-team-account.component.ts`, at
> `/accounts/new`) is where the question "is my personal work stranded?" comes up. Task 5.1 is what
> lets that screen answer "no".

## 1. The move itself

- [ ] 1.1 Add the store operation: one transaction, rewriting the materialized `account_id` on the project and on every row beneath it — `lb_nodes`, `aliases`, `domains`, and the project's keys (design M4)
- [ ] 1.2 Use `store.CrossAccount` for the WRITE ONLY. Authority is established first, under ordinary scopes; an escape that also decides who may move what is a hole in the shape of a feature (design M1)
- [ ] 1.3 ASSERT the end state inside the transaction: no row beneath the project may name the old account. RLS EMPTIES rather than fails, so an update run under the wrong scope matches rows until their account changes and then silently matches nothing — a half-moved project has its domains in one account and its nodes in another, with no error anywhere (design M4)
- [ ] 1.4 Do NOT change any alias label. The customer's published CNAME points at it, and re-labelling turns a move into work they must do, plus a window where nothing renews (design M3, `domain-activation` A3)
- [ ] 1.5 Note in `resolveLabel` that this change depends on alias labels being unique per DEPLOYMENT rather than per account. If that ever becomes per-account, the move breaks, and that comment is where somebody will find out

## 2. Authority on both sides

- [ ] 2.1 Require the right to remove the project from the source AND to create it in the destination (design M2)
- [ ] 2.2 Make the refusal NAME which side was lacking. There are two administrators here, and "you may not do that" sends somebody to argue with the wrong one
- [ ] 2.3 Test both asymmetric failures: source-only authority pushes configuration nobody asked for into a stranger's account, where its domains start being answered for; destination-only authority takes configuration out of an account the caller has no standing in
- [ ] 2.5 Do NOT give the source any special state. It simply has one fewer project (design M5)

## 3. Audit

- [ ] 3.1 Record the move in BOTH accounts. One entry in one account is readable by exactly the people who did not need telling (design M6)
- [ ] 3.2 Name the same move, project and person in both, so either side can be joined to the other

## 4. The console

- [ ] 4.1 Add the control on the project, with a destination picker listing only accounts the person may act in
- [ ] 4.2 Say what will NOT happen — no DNS change, no interruption — because that is the fear the control provokes
- [ ] 4.3 Say what WILL: from the moment it moves, the project and its domains are visible to, and managed by, the destination's members

## 5. Closing the promise

- [ ] 5.1 Say on `new-team-account.component.ts` that projects from a personal account can be moved into the new team account, since that screen is where somebody decides on the strength of what it says
- [ ] 5.2 Check the same sentence has not been copied to the marketing site while this was queued
