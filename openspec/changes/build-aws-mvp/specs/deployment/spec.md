# Spec Delta

## Purpose

Covers getting the platform running in someone's own AWS account, keeping it up to date and removing it without surprises.

## ADDED Requirements

### Requirement: One-command installation
The system SHALL install into an AWS account and region with one documented command, using the installer's existing AWS credentials. It MUST NOT ask for or store those credentials.

#### Scenario: Fresh installation
- **WHEN** an installer runs the command with valid credentials
- **THEN** it lists the resources it will create, asks for confirmation, and ends by printing the dashboard address

#### Scenario: Missing permission
- **WHEN** the credentials lack a required permission
- **THEN** the installation stops, names the permission and leaves no half-working platform behind

### Requirement: First administrator
The system SHALL let the first administrator be created only with a one-time setup code that expires after 24 hours and is readable only by someone with access to the AWS account.

#### Scenario: Setup completed
- **WHEN** the installer opens the dashboard and enters the setup code, an email and a password
- **THEN** the administrator account is created and the code stops working

#### Scenario: Setup page opened by a stranger
- **WHEN** someone without the code opens the setup page
- **THEN** they cannot create an account or learn anything about the installation

### Requirement: No always-on compute
The system SHALL run without servers or containers that are billed while idle. PostgreSQL support MUST be optional at installation and MUST be able to pause when unused.

#### Scenario: Idle installation
- **WHEN** an installation receives no requests for an hour
- **THEN** no compute is running and only storage and similar fixed charges continue

#### Scenario: Waking a paused database
- **WHEN** the first request arrives after the PostgreSQL database has paused
- **THEN** it succeeds after a delay, or returns a retryable "database is starting" error that the client library retries

### Requirement: Safe upgrades
The system SHALL upgrade with the same command as installation, and MUST keep project data, keys and published functions. It MUST support returning to the previous version when the new one fails its health check.

#### Scenario: Failed upgrade
- **WHEN** the new version fails its health check
- **THEN** the previous version continues serving requests and the command reports the failure

### Requirement: Backups
The system SHALL enable continuous backup of project databases and platform data with at least 7 days of history, and MUST document how to restore it.

#### Scenario: Restore rehearsal
- **WHEN** an operator follows the documented steps to restore a project to an earlier time
- **THEN** the restored copy contains the data as it was at that time and the original is not overwritten

### Requirement: Removal keeps data by default
Removing the platform SHALL keep databases, files and secrets unless the operator explicitly chooses to delete them.

#### Scenario: Default removal
- **WHEN** an operator runs the removal command without the delete-data option
- **THEN** compute and endpoints are removed, and the command lists the data resources that remain
