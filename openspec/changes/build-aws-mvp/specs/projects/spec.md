# Spec Delta

## Purpose

Separates applications from each other inside one installation, and holds each one's engine choice, keys, secrets and settings.

## ADDED Requirements

### Requirement: Create a project with an engine
The system SHALL let an administrator create a project by giving a name and choosing PostgreSQL or DynamoDB. The engine MUST be fixed after creation, and the choice screen MUST say so.

#### Scenario: Engine chosen
- **WHEN** an administrator creates a project with DynamoDB
- **THEN** the project is ready to define tables and shows its engine in settings

#### Scenario: PostgreSQL not installed
- **WHEN** the installation was made without PostgreSQL
- **THEN** that choice is unavailable, with an explanation of how to enable it

### Requirement: Project isolation
Data, files, users, functions, secrets and keys SHALL belong to exactly one project. A key, token or function from one project MUST NOT reach another project's resources.

#### Scenario: Key used on another project
- **WHEN** a request to project B carries a key or user token from project A
- **THEN** it is rejected as unauthenticated

### Requirement: Public and secret keys
Each project SHALL have public keys, safe to ship in apps and always subject to access rules, and secret keys that bypass access rules. Secret key values MUST be shown only once, when created.

#### Scenario: Secret key in a browser
- **WHEN** a request with a secret key carries a browser `Origin` header
- **THEN** it is rejected with an explanation

#### Scenario: Key replaced
- **WHEN** an administrator revokes a key
- **THEN** requests with that key are rejected within 60 seconds, while other keys keep working

### Requirement: Project secrets
The system SHALL store named secrets for use in functions, encrypted at rest. A stored value MUST NOT be shown again or appear in logs, run history or error messages.

#### Scenario: Secret used in a function
- **WHEN** a function sends a secret in a request header and the run is recorded
- **THEN** the history shows the secret's name in place of its value

### Requirement: Allowed origins
The system SHALL let an administrator list the web origins allowed to call a project from a browser.

#### Scenario: Unlisted origin
- **WHEN** a browser page from an unlisted origin calls the project
- **THEN** the browser is not given permission to read the response

### Requirement: Delete a project
Deleting a project SHALL require typing its name, MUST stop access immediately, and MUST keep its data recoverable for 7 days before permanent removal.

#### Scenario: Recovered in time
- **WHEN** an administrator restores a project 3 days after deleting it
- **THEN** its data, users, files and functions are available again
