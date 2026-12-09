## MODIFIED Requirements

### Requirement: Challenges are refused for an account that is not usable

The challenge API SHALL refuse to publish or withdraw for a domain whose account
is not usable, and SHALL make that determination after resolving the alias to its
account and before changing any state.

The refusal SHALL be distinguishable from an authentication failure: an API key
that is valid and permitted SHALL NOT be reported as unauthorized because the
account it belongs to has been suspended.

Refusal SHALL NOT remove challenge values already published; those SHALL be
withdrawn by the usual expiry.

#### Scenario: Publishing for a suspended account is refused

- **WHEN** a valid, permitted API key publishes a challenge for a team account the operator has suspended
- **THEN** the request is refused with a status meaning it is forbidden, and a message saying the operator suspended the account

#### Scenario: The refusal does not implicate the key

- **WHEN** the refusal above is returned
- **THEN** it states that the API key is valid and permitted, and the key remains valid

#### Scenario: Nothing is published before the check

- **WHEN** the account is found to be unusable
- **THEN** no challenge value has been written and the DNS answer set is unchanged

#### Scenario: A personal account is never refused as unusable

- **WHEN** a challenge is published for a domain in a personal account
- **THEN** it is not refused on grounds of the account's state

### Requirement: A challenge is refused for a domain whose delegation has never been seen

The service SHALL refuse to publish a challenge value for a domain that has never
been activated, and SHALL determine this before publishing anything.

The refusal SHALL be distinguishable from a refusal caused by the account's
state and from one caused by the caller's permissions, and SHALL name the
delegation the domain requires.

The determination SHALL NOT require a name resolution on the request path.

#### Scenario: An unactivated domain is refused

- **WHEN** a challenge is published for a domain whose delegation has never been seen
- **THEN** it is refused, and nothing is published

#### Scenario: The refusal says which problem it is

- **WHEN** the refusal above is returned
- **THEN** it is distinguishable from a suspended account and a permission failure

#### Scenario: The request path performs no lookup

- **WHEN** a challenge is published
- **THEN** the decision uses stored state and performs no name resolution
