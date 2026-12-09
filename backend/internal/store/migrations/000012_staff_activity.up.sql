-- The staff activity slice (change staff-activity, design D3, D7, D8).
--
-- Four additions, all additive: an existing console session stays valid, an
-- existing user simply has no recorded sign-in yet, and nothing that already
-- reads these tables changes.


-- Which surface minted a session (D3). A staff session is accepted only by
-- /api/admin and a console session only by /api/v1, even if somebody copies a
-- cookie value by hand. The default keeps every session that exists today a
-- console session, which is what each of them is.
alter table sessions
  add column plane text not null default 'console'
    check (plane in ('console', 'staff'));


-- A person's latest sign-in to the CUSTOMER console (D7). sessions rows are
-- deleted when they expire, so the newest session forgets somebody after eight
-- hours; one nullable timestamp is the smallest fact that answers "is this
-- person still around?". Null for everybody until their next sign-in.
alter table users add column last_signed_in_at timestamptz;


-- One row per staff data request (D8): who looked, at what, with which
-- parameters, about which account or person, and how many rows came back.
--
-- Not tenant data, so no account_id and no row-level security; no /api/v1 route
-- reads it. No client address: the staff member is identified by subject, and
-- an address would be personal data that answers nothing the subject does not.
-- target_account_id and target_user_id are deliberately not foreign keys, for
-- the reason audit_entries has none: a record of a look must survive the thing
-- that was looked at.
create table staff_reads (
  id                uuid        primary key default uuidv7(),
  occurred_at       timestamptz not null default now(),
  actor_subject     text        not null,
  actor_name        text        not null,
  actor_groups      text[]      not null,
  view              text        not null,
  params            jsonb       not null,
  target_account_id uuid,
  target_user_id    uuid,
  result_count      integer     not null,
  request_id        text
);

create index staff_reads_occurred_at_idx on staff_reads (occurred_at desc);
create index staff_reads_actor_idx       on staff_reads (actor_subject, occurred_at desc);

-- Append-only IN THE DATABASE, exactly as audit_entries is and for the same
-- reason: a log of who looked that the looker can edit records nothing. The
-- grant is narrowed for the migrating role and a statement trigger refuses the
-- rest whichever role is connected. See audit_entries in 000001 for the full
-- argument; DO NOT WIDEN THIS WHILE DEBUGGING.
revoke update, delete, truncate on staff_reads from public;

do $$
begin
  execute format('revoke update, delete, truncate on staff_reads from %I', current_user);
  execute format('grant insert, select on staff_reads to %I', current_user);
end
$$;

create or replace function staff_reads_append_only() returns trigger
language plpgsql as $$
begin
  raise exception 'staff_reads is append-only: % is not permitted', tg_op
    using errcode = 'insufficient_privilege';
end
$$;

create trigger staff_reads_no_rewrite
  before update or delete or truncate on staff_reads
  for each statement execute function staff_reads_append_only();


-- The staff domains list counts each alias's publications in a period and
-- finds its latest one (D7). Neither existing index leads with alias_id and
-- published_at; this one serves both.
create index challenge_interactions_alias_published_idx
  on challenge_interactions (alias_id, published_at desc);
