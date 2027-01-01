# Spec Delta

## Purpose

Gives TypeScript applications a typed, convenient way to use every project feature from a browser or a server.

## ADDED Requirements

### Requirement: One client for every feature
The library SHALL cover data, sign-in, realtime, files and function calls, and MUST work in current browsers and in supported Node.js versions.

#### Scenario: First request
- **WHEN** a developer creates a client with a project address and public key
- **THEN** they can sign a user in and read that user's rows without other setup

### Requirement: Generated types
The system SHALL generate TypeScript types from a project's schema and published HTTP functions. They MUST be the same for both engines.

#### Scenario: Misspelled field
- **WHEN** a developer queries a field that does not exist, using generated types
- **THEN** the TypeScript compiler reports the error

### Requirement: Session handling
The library SHALL store the session, renew it before it expires and use it for data, files and realtime. Several open tabs MUST NOT end each other's session by renewing at the same time.

#### Scenario: Two tabs renew together
- **WHEN** two tabs need a new access token at the same moment
- **THEN** both stay signed in

### Requirement: Typed errors
The library SHALL return errors with a stable code, a readable message and the request identifier, and MUST tell apart validation, permission, not-found, conflict, rate-limit and temporary errors.

#### Scenario: Conflict
- **WHEN** an insert breaks a unique constraint
- **THEN** the application can recognise the conflict by code, without reading the message

### Requirement: Careful retries
The library SHALL retry temporary failures with increasing delays. It MUST retry a write only when it carries an idempotency key, which the library adds by default.

#### Scenario: Database is starting
- **WHEN** the first request meets a paused database
- **THEN** the library retries until the database is ready or the time limit passes
