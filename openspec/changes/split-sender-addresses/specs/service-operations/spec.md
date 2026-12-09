## MODIFIED Requirements

### Requirement: Every message the deployment sends comes from one identity

All transactional mail, whoever sends it, SHALL carry the same sender display name
and a sender address in the same domain. The senders' addresses MAY differ.

No sender address SHALL be one that discards replies.

Every host that sends on the domain's behalf SHALL be authorised by the domain's
published sender policy and SHALL sign its messages with a published key, and
that authentication SHALL align with the sender address a recipient sees.

Messages SHALL carry a reply address that reaches a person.

#### Scenario: Two senders, one correspondent

- **WHEN** the identity provider and the service each send a message
- **THEN** both carry the same display name and sender addresses in the same domain

#### Scenario: Account mail is told apart

- **WHEN** the identity provider is configured with a sender address different from the service's, in the same domain
- **THEN** its messages carry that address and the service's messages carry the service's

#### Scenario: No sender discards replies

- **WHEN** a message is sent by either sender
- **THEN** its sender address is not a no-reply address

#### Scenario: Authentication aligns with what the reader sees

- **WHEN** a message is sent by either sender
- **THEN** it authenticates as the same domain that appears as its sender

#### Scenario: A reply reaches somebody

- **WHEN** a recipient replies to any message
- **THEN** the reply is delivered to an address that is read

### Requirement: The agreement between senders is asserted, not assumed

The deployment SHALL be able to demonstrate, by test, that both senders produce
the same display name, a sender address in the same domain, and the same footer,
and that neither sender address is a no-reply address.

#### Scenario: Both senders are compared

- **WHEN** a message is produced by each sender
- **THEN** their display name, sender domain and footer are shown to match, and neither sender address is a no-reply address
