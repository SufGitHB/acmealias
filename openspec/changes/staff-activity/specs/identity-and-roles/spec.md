## ADDED Requirements

### Requirement: The time of a person's latest sign-in is recorded

The service SHALL record, against the person, the time of each sign-in to the customer console,
keeping only the latest. A sign-in to the staff surface SHALL NOT change it.

#### Scenario: A sign-in updates the time

- **WHEN** a person signs in to the customer console
- **THEN** their recorded latest sign-in is the time of that sign-in

#### Scenario: A staff sign-in does not

- **WHEN** a person signs in to the staff surface
- **THEN** their recorded latest sign-in is unchanged
