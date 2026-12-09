## ADDED Requirements

### Requirement: A staff member is shown the way to the staff console

When the identity response carries a staff console address, the console SHALL offer an item leading
to that address, opening in a new tab, in the user menu and in the account switcher menu. When it
carries none, the console SHALL show no such item and no indication that a staff console exists.

#### Scenario: A staff member opens the user menu

- **WHEN** a staff member opens the user menu
- **THEN** it contains a "Staff console" item leading to the staff console address in a new tab

#### Scenario: A staff member opens the account switcher

- **WHEN** a staff member opens the account switcher
- **THEN** it contains the same "Staff console" item

#### Scenario: A non-staff person sees nothing

- **WHEN** a person who is not staff opens the user menu or the account switcher
- **THEN** neither contains a staff console item, enabled or disabled
