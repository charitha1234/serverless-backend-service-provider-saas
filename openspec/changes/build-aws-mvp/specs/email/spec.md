# Spec Delta

## Purpose

Sends the emails an application needs, from account confirmation to custom messages, and shows what happened to each one.

## ADDED Requirements

### Requirement: Send email
The system SHALL send email to up to 50 recipients from functions and from server requests with a secret key. Callers with only a public key or user token MUST NOT be able to send email directly.

#### Scenario: Browser tries to send
- **WHEN** a request with a public key asks to send an email
- **THEN** it is refused

### Requirement: Templates
The system SHALL provide templates with named variables, in HTML and plain text, and MUST escape variable values in HTML. Account emails MUST have editable default templates.

#### Scenario: Value contains HTML
- **WHEN** a template is sent with a name that contains a script tag
- **THEN** the recipient sees the text and nothing runs

#### Scenario: Missing variable
- **WHEN** a template is sent without one of its required variables
- **THEN** nothing is sent and the error names the variable

### Requirement: Test mode
New projects SHALL start in test mode, where messages are kept in the dashboard and not delivered. Leaving test mode MUST require a verified sender address or domain.

#### Scenario: Sign-up during development
- **WHEN** a user signs up in a project in test mode
- **THEN** the confirmation email and its link can be opened in the dashboard, and nothing is delivered

### Requirement: Account limits are visible
The system SHALL show whether the cloud account is still restricted from sending to unverified recipients, and how to have the restriction lifted.

#### Scenario: Restricted account
- **WHEN** an administrator turns off test mode while the account is restricted
- **THEN** the dashboard explains that only verified recipients will receive email and links to the steps

### Requirement: Delivery history
The system SHALL record each message's recipient, template, time and state: queued, sent, delivered, bounced, complained or failed. It MUST stop sending to addresses that bounced permanently or complained.

#### Scenario: Bounced address
- **WHEN** a message bounces permanently and the application sends to that address again
- **THEN** the second message is not sent, and the history shows that the address is suppressed

### Requirement: Retries without duplicates
The system SHALL retry temporary failures for up to 1 hour, and MUST NOT knowingly send a message twice when the caller repeats a request with the same idempotency key.

#### Scenario: Repeated request
- **WHEN** a server sends the same email request twice with one idempotency key
- **THEN** one message is sent
