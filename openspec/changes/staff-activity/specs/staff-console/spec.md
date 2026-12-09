## ADDED Requirements

### Requirement: The staff console refuses a non-staff session with one screen

When the signed-in staff-surface session is not staff, the staff console SHALL show a single
screen, without navigation, stating the person's display name, the groups their session was signed
in with, and the admin groups required, with signing out as its only action.

#### Scenario: A non-staff person opens the staff console

- **WHEN** a person whose session is not staff opens the staff console
- **THEN** the refusal screen shows their name, their groups and the required groups, and offers only sign-out
- **AND** no staff data is requested

#### Scenario: Nobody signed in

- **WHEN** the staff console is opened without a session
- **THEN** the signed-out screen is shown, and signing in starts the staff application's sign-in

### Requirement: Staff can list every domain with its account, adder and use

The staff surface SHALL list, across all accounts, one row per challenge name, carrying every
domain name sharing it, its activation state, its account (name, kind, whether suspended), its
project, the account's owner, who added it, and its use: the number of challenge attempts and
unqueried attempts and the number of queries answered in a selected period of 7, 30 or 90 days, the
challenge attempts per 24 hours of that period, the challenge attempts of the period before it, and
the time of the latest publication regardless of period.

Who added a domain SHALL be the actor of the domain's creation entry in the audit trail, reported
as a person, the command line or the service, and as unknown when no such entry exists.

The list SHALL be filterable by free text, by state, by account and by the person who added the
domain, and sortable by use, latest use, name and creation time. The state filter SHALL accept each
activation state and `unqueried`, the rows with at least one unqueried attempt in the period.

With each page the service SHALL report, under every filter but the state, the number of rows in
each activation state and the number with an unqueried attempt in the period. The console SHALL
show these counts as the state filter.

The column and figure of challenge attempts SHALL be named "Challenges" wherever they appear.

A row with no challenge attempts in the period SHALL show its use as absent rather than as zeros.

#### Scenario: A domain and its wildcard counterpart share a row

- **WHEN** an account holds `demo.example.com` and `*.demo.example.com` on one challenge name
- **THEN** the list shows one row naming both

#### Scenario: Use is counted in the selected period

- **WHEN** a challenge name had two publications in the last 30 days and five more before that, and the period is 30 days
- **THEN** its row reports 2 challenge attempts and the time of the latest publication

#### Scenario: Use per day sums to the period's count

- **WHEN** a challenge name had one publication two days ago and three today, and one nine days ago, and the period is 7 days
- **THEN** its row reports 4 challenge attempts as 7 daily counts ending in 1, 0, 3, and 1 for the period before

#### Scenario: An unqueried publication is counted

- **WHEN** a publication in the period was withdrawn or abandoned without being queried
- **THEN** the row reports it among the unqueried attempts, and the state counts report the row as unqueried

#### Scenario: State counts ignore the state filter

- **WHEN** the list is filtered to `waiting`
- **THEN** the reported counts still cover every state

#### Scenario: A domain added from the command line

- **WHEN** a domain's creation entry was recorded with the command-line actor
- **THEN** its row reports it as added by the command line

#### Scenario: Domains across accounts

- **WHEN** two accounts each hold a domain
- **THEN** both appear in the same list, each with its own account

### Requirement: Staff count domains as challenge names

Every staff count of domains SHALL count challenge names, the rows of the domains list: an account's
domains, a person's domains added and the domains list's total. A further name on the same challenge
name SHALL be shown as part of its row and not counted again.

#### Scenario: An account with a domain and its wildcard

- **WHEN** an account holds `demo.example.com` and `*.demo.example.com` on one challenge name
- **THEN** the accounts list reports 1 domain for it

### Requirement: Staff can open a domain

Opening a row of the domains list SHALL show its row's facts, its challenge attempts per 24 hours
over the selected period, its publications newest first, and its recorded changes. A publication
SHALL carry its time, the domain names it was for, its outcome (queried, unqueried or open), its
query count and when it was closed or abandoned, and SHALL NOT carry its value, the value's digest,
the key that published it or the client address.

The changes of a domain SHALL be the audit entries of its challenge name and of its domains,
including domains since deleted that bore one of its names in its account. A read of a domain's
changes SHALL be recorded with the domain and its account, as the domain's other reads are.

The console SHALL show the domain's tabs between its summary and the table they switch.

#### Scenario: A publication's outcome

- **WHEN** a challenge name has one open publication, one queried and one withdrawn without a query
- **THEN** its publications report them as open, queried and unqueried

#### Scenario: An unknown domain

- **WHEN** a domain is opened by an identifier that names no challenge name
- **THEN** the service responds `404 Not Found`

### Requirement: Staff can list accounts and open one

The staff surface SHALL list every account with its name, kind, whether it is suspended, its owner,
the number of its members, projects and domains, its challenge attempts in the selected period with
their count per 24 hours and the count of the period before, the number of its domains not
resolving and with an unqueried attempt in the period, and its latest use, filterable by free text
and sortable by use, latest use, name, creation time, number of domains and number of members. The
per-day counts and the domain counts of a page SHALL be read with a fixed number of queries,
whatever the page size.

The console SHALL flag an account with a domain not resolving or with an unqueried attempt.

Opening an account SHALL show the same facts, its owner linked to the owner's screen, its domains as
in the domains list, its members with role, ownership, joining time and latest sign-in, and its
recorded changes.

#### Scenario: An account's members

- **WHEN** a staff member opens a team account with an owner and two members
- **THEN** all three are listed with their roles and the owner is marked

#### Scenario: An account with a domain that stopped resolving

- **WHEN** one of an account's domains was seen once and its latest check failed
- **THEN** the accounts list reports one domain not resolving for it, and the console flags it

#### Scenario: Suspension is shown

- **WHEN** an account is suspended by staff
- **THEN** the list and the account screen mark it as suspended

### Requirement: Staff can list people and open one

The staff surface SHALL list every person known to the service with their name and address, the
number of accounts they belong to and own, the number of existing domains they added, their latest
sign-in, their latest recorded change, the later of the two as their latest activity, and their
recorded changes in the selected period with their count per 24 hours and the count of the period
before, filterable by free text and sortable by latest activity, latest sign-in, name, domains
added, latest change and changes in the period.

Opening a person SHALL show the same facts, their accounts with role and ownership, the domains they
added as in the domains list, and the changes they made.

#### Scenario: A person in two accounts

- **WHEN** a person owns their personal account and is a member of one team account
- **THEN** their screen lists both accounts with their role in each and marks the one they own

#### Scenario: Latest activity

- **WHEN** a person signed in yesterday and changed a domain an hour ago
- **THEN** their latest activity is an hour ago

#### Scenario: A person never signed in since the record existed

- **WHEN** no sign-in time is recorded for a person
- **THEN** the latest sign-in is shown as absent rather than as a date

### Requirement: Staff can read the audit trail across accounts without its payloads

The staff surface SHALL list audit entries across accounts, newest first, filterable by account, by
acting person and by domain, each with its time, actor (and the person's identifier when the actor
is a known person), action, object type, object label and account, and without its before and
after state or client address.

An entry about a domain or a challenge name that still exists SHALL carry the challenge name's
identifier, and the console SHALL link its label to that domain's screen.

The console SHALL show what an entry did as one column of a toned verb, the object label and the
object type in words, and SHALL show a command-line or service actor as such rather than by the
name it recorded.

#### Scenario: A person's changes across accounts

- **WHEN** a person created a domain in one account and a key in another
- **THEN** filtering the changes by that person returns both entries

#### Scenario: A deleted domain's entry

- **WHEN** an entry is about a domain that has since been deleted
- **THEN** it carries no challenge name identifier and its label is not a link

#### Scenario: A command-line actor

- **WHEN** an entry was recorded by the command line with the actor name `unknown@3ff25b3bcb27`
- **THEN** the console shows its actor as the command line

### Requirement: Staff can read the staff log

The staff surface SHALL list the staff read records, newest first, each with its time, staff member,
view, the domain, account or person it concerned or the filter used, and the number of rows
returned.

Records SHALL be listed as entries, each carrying how many records it stands for, the time of the
first and the views of its records:

- records of one staff member concerning the same domain, account or person SHALL be one entry as
  long as no two consecutive ones among them are more than five minutes apart, whatever was read in
  between;
- other consecutive records of the same staff member, view and filter text SHALL be one entry.

The list SHALL be filterable by staff member, by the account or the person a record concerned, and
to records that concerned one domain, account or person.

#### Scenario: Staff see each other's reads

- **WHEN** one staff member has read an account and another opens the staff log
- **THEN** the read is listed with the first staff member's name and the account

#### Scenario: Paging is one entry

- **WHEN** a staff member reads three pages of the domains list in a row
- **THEN** the staff log lists one entry for them standing for three reads

#### Scenario: One look at an account is one entry

- **WHEN** a staff member opens an account and its People and Changes tabs within two minutes
- **THEN** the staff log lists one entry for them about the account, naming the views account, people and changes

#### Scenario: A pause starts a new look

- **WHEN** the same staff member opens the same account again six minutes later
- **THEN** the staff log lists a second entry

#### Scenario: Who looked at an account

- **WHEN** the staff log is filtered by an account
- **THEN** only records concerning that account are listed

### Requirement: Staff lists are filtered, sorted and paged by the service

Every staff list SHALL be filtered, sorted and paged by the service with `limit` and `offset`,
SHALL report the number of matching rows in the `X-Total-Count` header, and SHALL break ties by a
stable key so a row appears on exactly one page.

Free text SHALL be split on whitespace, and every part SHALL match, case-insensitively, a substring
of at least one of the list's text fields.

The domains, accounts and people lists SHALL also report, in `X-Unfiltered-Count`, the number of rows
without the free text and the state filter (keeping an account or person the list is fixed to).

The console SHALL state the total — as "N of M" while free text or a state narrows a list — return
to the first page when a filter or sort changes, and let the operator choose the page size. It SHALL
keep each list's free text, state, period, sort, page and page size in the address, replacing the
history entry as they change, and restore them when the address is opened again, so that going
back to a list shows it as it was left. Where a table stacks on a narrow screen and its header is
not shown, the console SHALL offer its sort as a separate control.

#### Scenario: More words, fewer rows

- **WHEN** the domains list is filtered by `acme shop`
- **THEN** only rows matching both `acme` and `shop` in some field are returned

#### Scenario: Changing the sort returns to the first page

- **WHEN** an operator on page 3 changes the sort
- **THEN** the first page of the newly sorted list is shown

#### Scenario: A filtered list says how many there are

- **WHEN** the accounts list of 13 accounts is filtered by text matching none
- **THEN** the console states "0 of 13 accounts"

#### Scenario: Back returns to the list as it was

- **WHEN** an operator filters the domains list to `waiting` over 7 days, opens a domain and goes back
- **THEN** the domains list shows the `waiting` filter, the 7-day period and the same page

#### Scenario: A limit above the maximum is refused

- **WHEN** a staff list is requested with a limit above its maximum
- **THEN** the service responds `400 Bad Request`

### Requirement: Staff tables keep their shape

Every staff table SHALL have fixed column widths independent of its content, SHALL keep its current
rows in place while a new page, filter or sort loads, SHALL keep its header row and the pager's
space when empty while showing no pager controls, and SHALL show state as pills rather than
sentences.

A staff table shown for one account or one person SHALL omit the column naming that account or
person, on a narrow screen too. An empty table SHALL say whether a filter matched nothing or there
is nothing at all.

On a narrow screen every staff table SHALL show each row as a card of at most three lines rather
than as one labelled line per column, and the screen's tabs SHALL fit without truncating a label.

#### Scenario: Loading does not collapse the table

- **WHEN** the filter of a list showing a page of rows changes
- **THEN** the previous rows remain in place, marked busy, until the new rows replace them

#### Scenario: A drill-down does not repeat its subject

- **WHEN** a person's domains are shown on that person's screen
- **THEN** the table has no column naming who added them

#### Scenario: A narrow staff log

- **WHEN** the staff log is shown 360 pixels wide
- **THEN** each entry is two lines: when and who, then the views and what they concerned

#### Scenario: Column widths do not follow content

- **WHEN** a page with a long domain name replaces a page of short ones
- **THEN** the column widths are unchanged and the long name is truncated

### Requirement: The staff console shows no price or plan

The staff console SHALL NOT show any amount, balance, credit, price, plan or quota. An account SHALL
be described by its kind and by whether it is suspended.

#### Scenario: An account's description

- **WHEN** any account is shown in the staff console
- **THEN** it carries its kind and, when suspended, a suspended mark, and nothing about payment
