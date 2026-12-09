## MODIFIED Requirements

### Requirement: Confinement is enforced by the database, not only by the query

Every table carrying a materialized owning account SHALL have a database policy restricting rows to
the account named by a per-connection setting, and that setting SHALL be established by the same
mechanism that produces the confinement value for the request. A query that omits the ownership
predicate SHALL still return no row of another account.

The setting SHALL be scoped to the transaction in which the query runs, so that a connection
returned to a pool carries no residual account.

Components that must read across accounts — zone distribution, usage aggregation, check ingestion,
command-line administration, migrations and the staff API's reads — SHALL connect as a distinct database role exempt from
the policy, and no other component SHALL use that role.

A table that carries no owning account SHALL still be confined where it references one that does, by
a policy requiring its parent row to be visible. Records of challenge activity that deliberately hold
no reference to their subject SHALL be exempt, and SHALL be confined by the operation that lists
them.

#### Scenario: A query missing its ownership predicate still returns nothing

- **WHEN** a read is executed for one account against a table carrying an owning account, without an ownership predicate in the query itself
- **THEN** no row belonging to another account is returned

#### Scenario: The account setting does not survive a pooled connection

- **WHEN** a connection used for one account's request is returned to the pool and re-used for another account's request
- **THEN** the second request observes only its own account

#### Scenario: A child table without an owning account is confined through its parent

- **WHEN** a read is executed for one account against a table whose rows reference a table carrying an owning account
- **THEN** only rows whose referenced row belongs to that account are returned

#### Scenario: A write into another account's parent is refused

- **WHEN** a row is inserted referencing a parent belonging to another account
- **THEN** the write is refused

#### Scenario: A cross-account component uses a named exempt role

- **WHEN** a component that must read across accounts connects to the database
- **THEN** it authenticates as the exempt role, and a component connecting as the ordinary role observes the policy

#### Scenario: A staff read spans accounts and a customer read does not

- **WHEN** a staff data route and a customer-console route each read domains while two accounts hold domains
- **THEN** the staff read returns both accounts' domains and the customer read returns only its own account's
