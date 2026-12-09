-- Restores the SHAPE of accounts.credits, not its data: every account comes back
-- at 0. accounts_personal_has_no_balance is not re-added, because with every
-- row at zero it would constrain nothing (design D2).
alter table accounts
  add column credits bigint not null default 0
    constraint accounts_credits_non_negative check (credits >= 0);
