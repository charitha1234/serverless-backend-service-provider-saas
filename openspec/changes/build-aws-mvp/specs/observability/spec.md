# Spec Delta

## Purpose

Shows what a project is doing, how well it performs and how much it uses, and protects it from excessive use.

## ADDED Requirements

### Requirement: Request logs
The system SHALL record each request's time, route, status, duration, caller type and request identifier, keep it for a configurable 1 to 90 days, and make it searchable in the dashboard.

#### Scenario: Tracing an error
- **WHEN** a client reports the request identifier from an error response
- **THEN** searching for it shows the request and any function run it started

### Requirement: No sensitive data in logs
Logs and run history SHALL NOT contain passwords, tokens, keys, secrets or email links. Recording full function inputs and outputs for live runs MUST be off by default.

#### Scenario: Sign-in request
- **WHEN** a user signs in
- **THEN** the log shows the route and result, without the password or the tokens

### Requirement: Function run history
The system SHALL keep the result, duration and failing block of each function run for at least 7 days.

#### Scenario: Failed scheduled run
- **WHEN** a scheduled function fails overnight
- **THEN** an administrator can see the failing block, the error and the retries the next day

### Requirement: Usage analytics
The system SHALL report requests, errors, response times, sign-ups, active users, data operations, stored data, file transfers, emails, realtime connections and function runs by hour and by day, at most 5 minutes behind.

#### Scenario: Same measures for both engines
- **WHEN** an administrator compares a PostgreSQL project and a DynamoDB project
- **THEN** the same measures are shown, with approximate values marked as approximate

### Requirement: Analytics never block requests
A failure to record logs or analytics SHALL NOT cause a user's request to fail.

#### Scenario: Analytics storage unavailable
- **WHEN** usage cannot be recorded
- **THEN** requests still succeed and the gap is visible in the charts

### Requirement: Rate limits
The system SHALL limit requests per project and per caller, with limits an administrator can change. A refused request MUST say when to retry.

#### Scenario: Limit reached
- **WHEN** a caller exceeds its limit
- **THEN** it receives a rate-limit error with a retry time, and other callers are unaffected
