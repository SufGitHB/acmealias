## MODIFIED Requirements

### Requirement: The audit trail is confined to the account that reads it

A read of the audit trail made in an account SHALL return only entries recorded in the account the
request acts in.

A staff read of the audit trail is made in no account. It MAY return entries of every account, and
SHALL omit each entry's before and after state and client address.

#### Scenario: Another account's entries are not returned

- **WHEN** a member of one account reads the audit trail while other accounts hold entries
- **THEN** only entries of that account are returned

#### Scenario: A staff read spans accounts without payloads

- **WHEN** a staff member reads the audit trail while several accounts hold entries
- **THEN** entries of every account are returned, without before and after state or client address
