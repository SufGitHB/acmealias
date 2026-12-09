## MODIFIED Requirements

### Requirement: Resolving and accepting an invitation require no account to be selected

The service SHALL permit an authenticated session with no account selected to resolve an invitation token
and to accept the invitation, and SHALL NOT require the session to name an account for either.

Resolving a token SHALL report the name of the account, and nothing further about it.

#### Scenario: A user belonging to nothing can accept

- **WHEN** a session with no account selected accepts an invitation
- **THEN** the membership is created

#### Scenario: Resolution reports what the offer is

- **WHEN** a token is resolved
- **THEN** the response names the account

#### Scenario: Resolution discloses nothing else about the account

- **WHEN** a token is resolved by a session holding no membership of that account
- **THEN** no inventory or member information of that account is returned
