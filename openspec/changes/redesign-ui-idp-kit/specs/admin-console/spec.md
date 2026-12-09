## REMOVED Requirements

### Requirement: The console presents one theme

**Reason**: The console adopts the light and dark themes of the owner's other product; a single dark
theme is replaced by both, following the system preference.
**Migration**: None for operators. The console opens in the theme the operating system prefers; the
user menu switches it. See "The console offers a light and a dark theme".

## MODIFIED Requirements

### Requirement: The console loads nothing from the network at runtime

Every asset the console needs — fonts, icons, stylesheets and scripts — SHALL be bundled at build
time and served from the service binary. The console SHALL NOT request any asset from a host other
than the one serving it, because the binary runs where no such request can succeed.

Every icon SHALL be compiled into the bundle. An icon that is not part of the bundle SHALL fail the
build rather than be resolved when it is first drawn.

#### Scenario: The console renders without external access

- **WHEN** the console is loaded on a host with no route off its own network
- **THEN** every font, icon and style renders as intended and no request leaves the origin

#### Scenario: An unknown icon is a build error

- **WHEN** a screen names an icon that is not in the bundle
- **THEN** the console does not build

## ADDED Requirements

### Requirement: The console offers a light and a dark theme

The console SHALL offer a light and a dark theme. Until the user chooses one, it SHALL follow the
operating system's colour-scheme preference, including when that preference changes while the
console is open. The user menu SHALL offer the theme not currently shown; the choice SHALL be
remembered in that browser for the host the console is served from.

#### Scenario: The system preference is followed

- **WHEN** a user who has never chosen a theme opens the console on a system set to dark
- **THEN** the console is shown in the dark theme

#### Scenario: A change of system preference is followed live

- **WHEN** the system preference changes while the console is open and the user has not chosen a theme
- **THEN** the console changes theme without a reload

#### Scenario: A choice outlasts the session

- **WHEN** a user chooses the light theme, signs out and signs in again in the same browser
- **THEN** the console is shown in the light theme

### Requirement: Text and controls meet a contrast floor in both themes

In both themes, body text, labels and the text of controls SHALL have a contrast ratio of at least
4.5:1 against the surface they are drawn on, and the boundaries of controls, focus indicators and
status indicators SHALL have at least 3:1. A status SHALL NOT be conveyed by colour alone: every
coloured status indicator SHALL also carry its state in text or an accessible name.

#### Scenario: A primary button is legible in either theme

- **WHEN** a primary button is shown in the light or the dark theme
- **THEN** its label has at least 4.5:1 against its fill

#### Scenario: A record's state is not only a colour

- **WHEN** a DNS record indicator on a domain row is coloured by its state
- **THEN** the state is also given in its text or its accessible name

### Requirement: The console is operable with the keyboard alone

Every action in the console SHALL be reachable and operable with the keyboard. Focus SHALL be
visible wherever it is. Opening a dialog SHALL move focus into it and keep focus within it until it
closes; closing it SHALL return focus to the control that opened it. Escape SHALL close a menu, a
popover or a dialog that may be dismissed, and SHALL NOT close one that may not.

#### Scenario: Focus returns after a dialog

- **WHEN** an operator opens the create-domain dialog with the keyboard and then cancels it
- **THEN** focus is on the control that opened it

#### Scenario: A dialog that must be answered ignores Escape

- **WHEN** the session-expired dialog is shown and the operator presses Escape
- **THEN** the dialog stays open

#### Scenario: Row actions are reachable without hovering

- **WHEN** a list with row actions is shown, with or without a pointer over a row
- **THEN** each row's actions are visible, at reduced emphasis until the row is hovered or holds focus, and the row's layout does not change between the two

### Requirement: The console is usable on a narrow screen

The console SHALL be usable at a viewport width of 360 CSS pixels. Below a width of 48rem the
navigation SHALL move into a drawer opened from the top bar, forms SHALL become a single column, and
a table wider than the screen SHALL scroll within its own section rather than widening the page.

#### Scenario: The page does not scroll sideways

- **WHEN** the project detail screen is shown at 360 CSS pixels wide
- **THEN** the page has no horizontal scroll, and only a table scrolls sideways within its section

#### Scenario: Navigation is in a drawer

- **WHEN** an operator on a narrow screen opens the menu in the top bar and picks a screen
- **THEN** that screen is shown and the drawer closes

### Requirement: The staff console is told apart from the customer console at a glance

The staff console SHALL differ from the customer console in its accent colour and SHALL name itself
as the staff console in its top bar on every screen, so that an operator cannot mistake which plane
an action is taken on.

#### Scenario: The staff console names itself

- **WHEN** a member of staff opens any screen of the staff console
- **THEN** the top bar marks it as the staff console in the staff accent

## MODIFIED Requirements

### Requirement: Navigation follows the selected account

The console's navigation SHALL list the places inside the selected account, and SHALL change when
the selection changes without requiring a reload. Choosing an account, and obtaining a team account,
SHALL be offered by the account switcher, not by the navigation.

A personal account and a team account SHALL have the same navigation entries where both kinds have
the screen. Where a screen exists for both kinds but a part of it only for a team account, the part
SHALL be absent for a personal account and the screen SHALL say once what a team account adds.

Within a screen, a control the caller merely lacks authority for SHALL remain visible and disabled,
stating why.

Where both refusals can occur, they SHALL NOT share wording: a refusal a grant would lift and a
refusal only a different kind of account would lift do not share a remedy.

#### Scenario: A personal account's navigation lists its places

- **WHEN** a personal account is selected
- **THEN** the navigation lists its projects, its audit log and its settings, and no entry for obtaining a team account

#### Scenario: The account switcher offers the team account

- **WHEN** the account switcher is opened
- **THEN** it lists the accounts the person can select, a way to see all of them, and a way to add a team account

#### Scenario: A personal account's settings say what a team account adds

- **WHEN** a personal account's settings are opened
- **THEN** they show the account itself, without members, roles or system keys, and one statement that a team account is for working with other people, with a way to add one

#### Scenario: A control inside a screen is not removed

- **WHEN** a caller lacks the grant for a control on a screen the account does have
- **THEN** the control is shown, disabled, and states why

#### Scenario: The two refusals do not share wording

- **WHEN** a capability is unavailable because of the account kind
- **THEN** it does not say the caller lacks permission

#### Scenario: Switching accounts changes the navigation

- **WHEN** the selection changes from a personal account to a team account
- **THEN** the navigation updates without a reload

### Requirement: The console shows live challenges and the audit trail

The console SHALL display the challenge values currently answerable, with their alias, age and
publishing key, and SHALL display the audit trail filterable by project, actor and action.

The audit trail's filters and page number SHALL be carried in the page address, so that a filtered
view can be reloaded, linked and returned to on the same page; a filter or page change SHALL replace
the current history entry rather than add one, and a filter change SHALL return to the first page. Each entry SHALL be one row of fixed height that names the event in words and the
object it concerns: an API key by the note given to it, with its identifier secondary and whether
it is a system key, and the project it belongs to where it has one and the project filter does not
already name it. A project that no longer exists SHALL be named as the log recorded it where an
entry shows its name, and otherwise said to be deleted. An entry's recorded values
SHALL be shown in words (times as the list shows them, an empty list as none), with identifiers
and other bookkeeping fields available on request rather than shown by default.

#### Scenario: An issuance in progress is visible

- **WHEN** a challenge value is active
- **THEN** it appears in the live challenge view with its alias and publishing key

#### Scenario: Audit trail is filterable

- **WHEN** the user filters the audit trail by project
- **THEN** only entries affecting that project are listed

#### Scenario: A filtered audit view survives a reload

- **WHEN** the user filters the audit trail and reloads the page or opens its address elsewhere
- **THEN** the same filters are applied

#### Scenario: The project filter is not repeated on every row

- **WHEN** the audit trail is filtered to one project
- **THEN** its entries do not name that project

#### Scenario: An audit page survives a reload

- **WHEN** the user moves to a later page of the audit trail and reloads
- **THEN** the same page is shown

#### Scenario: A key entry names the key as people know it

- **WHEN** an entry concerns an API key that has a note
- **THEN** the entry shows the note, with the key's identifier secondary

#### Scenario: Bookkeeping fields wait to be asked for

- **WHEN** an entry's details are opened
- **THEN** its identifiers and internal fields are not listed until the user asks for all fields

### Requirement: The member roster identifies people by name and address

The console SHALL identify each member of an account by their display name and the
address they authenticate with, and SHALL NOT require an administrator to read an
identity-provider subject to tell two people apart. Where no address is recorded
for a member, the name SHALL be shown alone.

The roster SHALL show each member's role as text and SHALL allow it to be changed through an
explicit edit that takes effect only when saved. The reader's own membership and the account
owner's SHALL offer no edit, and SHALL state why. Moving the last member out of the unrestricted
role SHALL be confirmed as destructive, and a refusal by the service SHALL be shown on the row.

#### Scenario: A member is identified by name and address

- **WHEN** the roster is rendered for a member whose address is recorded
- **THEN** it shows their name and their address

#### Scenario: A member without a recorded address

- **WHEN** the roster is rendered for a member whose address is not recorded
- **THEN** it shows their name alone

#### Scenario: The reader's own role is not editable

- **WHEN** the roster is rendered
- **THEN** the reader's own row offers no edit of the role, and states why

#### Scenario: A role change waits for Save

- **WHEN** an administrator picks a different role for a member
- **THEN** nothing changes until they save, and cancelling leaves the role as it was

### Requirement: The project list leads with the projects that need attention

The project list SHALL by default order the projects that need attention — a domain whose
delegation is not seen, or no node — before the others, each group by slug. The order SHALL be
applied by the service across the whole filtered set, not within the page on screen.

#### Scenario: A project needing attention on a later page

- **WHEN** an account has more projects than one page holds and one needing attention would sort last by slug
- **THEN** it is listed on the first page, before the projects that need nothing

### Requirement: A project's deletion sits at the foot of its overview

A project SHALL NOT have a tab whose only content is its deletion. The delete control SHALL be the
last section of the project's overview, set apart as destructive; an address naming the former
settings tab SHALL show the overview.

#### Scenario: The old settings address

- **WHEN** a project is opened with the settings tab in its address
- **THEN** the overview is shown, with the delete control at its foot
