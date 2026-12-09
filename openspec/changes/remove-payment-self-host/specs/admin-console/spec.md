## MODIFIED Requirements

### Requirement: The account picker always offers somewhere to work

The console SHALL present the accounts a user may act in, and that list SHALL
always include their personal account. The personal account SHALL be presented as
a distinct entry rather than as one named account among the team ones.

The picker SHALL be searchable, and SHALL be present but inert for a user with a
single account, so that the navigation does not change shape when a second
account is obtained. It SHALL be accompanied by an action that creates a new team
account, which SHALL lead to the same place as any other offer to create one.

A suspended team account SHALL appear in the picker for its members rather than
being omitted, marked as suspended.

#### Scenario: A new user has somewhere to go

- **WHEN** a user with no team accounts opens the picker
- **THEN** their personal account is offered, and the picker offers nothing to switch to

#### Scenario: Creating an account is reachable from the picker

- **WHEN** a user opens the action beside the picker
- **THEN** they are told what a team account is and offered a way to create one

#### Scenario: A suspended account is shown as suspended

- **WHEN** a member of a suspended team account opens the picker
- **THEN** it is listed and shown as suspended

#### Scenario: A suspended account is not selectable

- **WHEN** any member, including its owner, attempts to select it
- **THEN** selection is refused and the reason is that the operator suspended the account, not that they lack permission

### Requirement: Settings holds what administers the account

The console SHALL provide a Settings screen holding the administration of the
account itself — its members and the roles they hold — separately from the
inventory the account contains.

#### Scenario: Settings holds members and roles

- **WHEN** a member with the necessary grants opens Settings in a team account
- **THEN** they are shown the account's members and roles, and no inventory screens

#### Scenario: Settings states no price or balance

- **WHEN** any person opens Settings
- **THEN** it shows no price, balance, amount or offer to buy

### Requirement: The console shows a domain's observed certificate state on its row

Where observation is enabled for a domain, the console SHALL carry an indicator for
it on that domain's row, alongside the indicators for its DNS records, coloured by
the band of the observed certificate's remaining lifetime and reporting the most
severe state across the domain's node addresses.

Where observation is disabled, the row SHALL carry no such indicator.

The indicator SHALL open an explanation listing every node address separately,
identified by node and address family, with what was observed at each: the
certificate's expiry and issuer, whether it covers the name tested, and, where the
handshake did not complete, that the address could not be examined and why.

An address that could not be examined SHALL NOT be presented as an address with no
certificate, and SHALL NOT displace the state of an address that was examined
successfully.

The explanation SHALL present the observation history for the domain, on every
kind of account.

#### Scenario: An unobserved domain has no certificate indicator

- **WHEN** a domain has observation disabled
- **THEN** its row carries no certificate indicator

#### Scenario: The row reports the worst address

- **WHEN** one node address serves a certificate expiring in ninety days and another one expiring in three days
- **THEN** the domain's indicator reports the state derived from the certificate expiring in three days

#### Scenario: Address families are distinguished

- **WHEN** a node serves one certificate over IPv4 and a different one over IPv6
- **THEN** the explanation shows both, attributed to their address families

#### Scenario: An unreachable address is named as unreachable

- **WHEN** the latest observation for one address records a failed handshake
- **THEN** the explanation says that address could not be examined and why, and does not say it has no certificate

#### Scenario: A domain covered by no certificate is surfaced on its own row

- **WHEN** the certificate observed at every node address does not cover the name tested
- **THEN** the domain's indicator reports the most severe state, on the domain's own row and not in a separate report

#### Scenario: History is shown on every account

- **WHEN** a personal or team account opens an observed domain's certificate explanation
- **THEN** the observations recorded for it are shown, most recent first

## REMOVED Requirements

### Requirement: The console states no price where the deployment charges nothing

**Reason**: No deployment charges, so there is no second presentation to keep consistent with
this one. The console showing no price, balance or purchase is now unconditional and is asserted by
the Settings requirement.
**Migration**: None.
