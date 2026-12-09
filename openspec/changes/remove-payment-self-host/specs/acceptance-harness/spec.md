## MODIFIED Requirements

### Requirement: The acceptance suite walks both kinds of account end to end

The suite SHALL assert, against the running stack, that a user who has just signed in is offered
somewhere to work without having created anything, and that both kinds of account behave as
specified: a personal account is usable immediately and refuses a roster, and a team account is
created by naming it, holds other people, and serves challenges for its members' keys.

#### Scenario: The picker is never empty

- **WHEN** any user signs in
- **THEN** the accounts they may act in include their personal account, so that "no account selected" means they have not said which and never that they have nothing

#### Scenario: The personal arc

- **WHEN** a user selects their personal account, creates a project, a load balancer and a domain, and publishes a challenge with a key created there
- **THEN** every step succeeds, the challenge value is answerable at the alias and is withdrawn again, while roles and members in that account are refused

#### Scenario: The team arc

- **WHEN** a user creates a team account by naming it, invites another user into it, and that user publishes a challenge with a key created there
- **THEN** every step succeeds, no amount is asked for at any point, and the audit trail records the account's creation once
