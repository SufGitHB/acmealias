-- Drop the team-account balance (change remove-payment-self-host, design D2).
--
-- acmeservice is software an organisation runs for itself, and nothing in it
-- costs money. The balance only ever gated anything while charging was
-- switched on, which no deployment did, so every row holds 0. The values are
-- not kept anywhere: they were never money.
--
-- The two constraints go first because each names the column.
alter table accounts drop constraint if exists accounts_personal_has_no_balance;
alter table accounts drop constraint if exists accounts_credits_non_negative;
alter table accounts drop column if exists credits;
