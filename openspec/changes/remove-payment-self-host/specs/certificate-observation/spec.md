## RENAMED Requirements

- FROM: `### Requirement: Observation history is retained, downsampled and gated by account kind`
- TO: `### Requirement: Observation history is retained, downsampled and readable on every account`

## MODIFIED Requirements

### Requirement: Observation history is retained, downsampled and readable on every account

The service SHALL retain observations so that the history of a domain's addresses
is readable, SHALL keep full resolution for a configured recent window, and SHALL
thereafter retain no more than one observation per domain per address per day.

The service SHALL make a domain's current certificate state and its observation
history readable on every kind of account, subject only to the caller's
permissions.

#### Scenario: Current state is readable everywhere

- **WHEN** a personal account reads an observed domain's certificate state
- **THEN** the current state of each address is returned

#### Scenario: History is available on a personal account

- **WHEN** a personal account reads an observed domain's observation history
- **THEN** the recorded observations are returned, most recent first

#### Scenario: History is available on a team account

- **WHEN** a team account reads an observed domain's observation history
- **THEN** the recorded observations are returned, most recent first

#### Scenario: Old observations are downsampled rather than dropped

- **WHEN** observations older than the full-resolution window are retained
- **THEN** at most one observation per domain per address per day remains, and the period is not emptied

## REMOVED Requirements

### Requirement: Certificate observation is not metered

**Reason**: Nothing in the service is metered any more, so there is no meter for observation to be
exempt from.
**Migration**: None.
