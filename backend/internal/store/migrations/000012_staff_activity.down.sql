drop index if exists challenge_interactions_alias_published_idx;
drop table if exists staff_reads;
drop function if exists staff_reads_append_only();
alter table users drop column if exists last_signed_in_at;
alter table sessions drop column if exists plane;
