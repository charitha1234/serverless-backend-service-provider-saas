# Spec Delta

## Purpose

Decides which callers may read or change each row, file and channel, using one rule language that works the same on every database engine.

## ADDED Requirements

### Requirement: Deny by default
The system SHALL refuse requests made with a public key or user token to a table, bucket or channel that has no rule allowing the action.

#### Scenario: New table
- **WHEN** a client with a public key lists a table that has no rules
- **THEN** the request is refused, and the dashboard marks the table as closed

### Requirement: Rules per action
The system SHALL support separate rules for reading, creating, updating and deleting. A rule MUST be able to compare row fields with constants and with the caller's user ID, role and server-set claims.

#### Scenario: Owner-only rows
- **WHEN** the read rule is "`owner_id` equals the caller's user ID" and a user lists the table
- **THEN** only that user's rows are returned

#### Scenario: Team membership through claims
- **WHEN** the rule is "`team_id` is in the caller's `team_ids` claim"
- **THEN** a user sees rows from their teams and no others

### Requirement: Rules cover the row before and after
An update SHALL be allowed only when the rule holds for both the existing row and the resulting row.

#### Scenario: Giving a row away
- **WHEN** a user changes `owner_id` on their own row to another user under an owner-only rule
- **THEN** the update is refused and the row is unchanged

### Requirement: Hidden rows look missing
The system SHALL answer a request for a row the caller may not read exactly as it answers for a row that does not exist.

#### Scenario: Probing for a row
- **WHEN** a user fetches another user's private row by its key
- **THEN** the response is the same not-found error as for an unused key

### Requirement: Rules apply everywhere
Access rules SHALL apply to direct requests, included relations, realtime events and files. Functions MUST state, for each data block, whether it runs with the caller's access or with full access, and caller access MUST be the default.

#### Scenario: Realtime event for a private row
- **WHEN** a row changes that a subscriber may not read
- **THEN** that subscriber receives nothing

### Requirement: Rule testing
The dashboard SHALL let an administrator try a request as a chosen user or as an anonymous caller, and MUST show which rule allowed or refused it.

#### Scenario: Checking a rule before release
- **WHEN** an administrator tests reading a row as a chosen user
- **THEN** the result and the deciding rule are shown, without changing data
