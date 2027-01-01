# Spec Delta

## Purpose

Gives administrators one web application to build, inspect and operate every part of a project.

## ADDED Requirements

### Requirement: Administrator accounts
The dashboard SHALL require administrator sign-in that is separate from project users. Administrators MUST have an owner, editor or viewer role, and only owners can manage administrators, keys and project deletion.

#### Scenario: Viewer tries to edit
- **WHEN** a viewer tries to change a row, rule or function
- **THEN** the action is unavailable, and a direct request for it is refused

### Requirement: Project overview
The dashboard SHALL open each project on an overview of requests, errors, response times, active users, stored data and recent problems for a chosen period.

#### Scenario: Checking health
- **WHEN** an administrator opens a project
- **THEN** the last 24 hours are shown with changes from the previous 24 hours

### Requirement: Table editor
The dashboard SHALL let administrators create tables, browse, search by indexed fields, filter, add, edit and delete rows, and follow relations. It MUST look and work the same for every engine.

#### Scenario: Editing a row
- **WHEN** an administrator edits a value that someone else changed meanwhile
- **THEN** the dashboard shows the conflict and does not overwrite the newer value

### Requirement: Function builder
The dashboard SHALL provide a canvas with a searchable block list, a settings panel, undo and redo, automatic draft saving, test runs and version history.

#### Scenario: Closing the browser
- **WHEN** a user closes the browser in the middle of editing and returns
- **THEN** the draft is as they left it, and the live version is unchanged

### Requirement: Management of every feature
The dashboard SHALL have screens for users, access rules, files, emails, realtime activity, functions, secrets, keys, logs and project settings.

#### Scenario: Common work without other tools
- **WHEN** an administrator needs to disable a user, resend an email or delete a file
- **THEN** each can be done in the dashboard without the cloud provider's console

### Requirement: Generated API reference
The dashboard SHALL show, for each table and published HTTP function, its address, parameters, responses and a working example for the client library and for plain HTTP.

#### Scenario: New table
- **WHEN** an administrator creates a table
- **THEN** its reference page is available at once, with the table's real field names

### Requirement: Record of administrator actions
The system SHALL record who changed schemas, rules, keys, secrets, functions, users and settings, and when. Administrators MUST NOT be able to edit or delete this record.

#### Scenario: Reviewing a change
- **WHEN** an owner looks up when an access rule changed
- **THEN** the record shows the administrator, the time and the rule before and after

### Requirement: Accessible interface
The dashboard SHALL meet WCAG 2.2 level AA, including building a function with the keyboard alone.

#### Scenario: Keyboard-only building
- **WHEN** a user adds, connects and configures blocks using only the keyboard
- **THEN** they can complete and publish a function
