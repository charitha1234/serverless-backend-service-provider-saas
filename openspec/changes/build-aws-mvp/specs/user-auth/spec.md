# Spec Delta

## Purpose

Lets the end users of a project create accounts, sign in, stay signed in and recover access securely.

## ADDED Requirements

### Requirement: Email and password sign-up
The system SHALL let users sign up with an email and a password of at least 10 characters. When email confirmation is on, which is the default, the account MUST NOT be able to sign in until the address is confirmed.

#### Scenario: Confirmation required
- **WHEN** a new user signs up and tries to sign in before confirming
- **THEN** sign-in is refused, and the confirmation email can be requested again

### Requirement: No account discovery
Sign-up, sign-in and recovery responses SHALL NOT reveal whether an email address has an account, by content or by a noticeable difference in timing.

#### Scenario: Recovery for an unknown address
- **WHEN** someone requests a password reset for an address with no account
- **THEN** the response is the same as for an existing account and no email is sent

### Requirement: Email link sign-in and password reset
The system SHALL support sign-in and password reset through emailed links that work once and expire within 60 minutes.

#### Scenario: Link used twice
- **WHEN** a user opens a sign-in link that was already used
- **THEN** sign-in is refused and the user can request a new link

### Requirement: Google and GitHub sign-in
The system SHALL support sign-in with Google and GitHub using credentials the administrator provides. It MUST link to an existing account only when the provider reports the email as verified and the existing account's email is confirmed.

#### Scenario: Unverified provider email
- **WHEN** a provider returns an unverified email that matches an existing account
- **THEN** the accounts are not linked and the user is told to sign in another way

### Requirement: Short-lived access with renewal
The system SHALL issue access tokens valid for at most 60 minutes and single-use refresh tokens. Reusing an old refresh token MUST end that session, apart from a 10-second allowance for network retries.

#### Scenario: Stolen refresh token
- **WHEN** a refresh token that was replaced more than 10 seconds ago is used again
- **THEN** the whole session ends and the user must sign in again

### Requirement: Verifiable tokens
The system SHALL publish the public keys for each project's access tokens at a stable address, and MUST support replacing the signing key without signing users out.

#### Scenario: Key replaced
- **WHEN** an administrator rotates the signing key
- **THEN** existing tokens keep working until they expire and new tokens use the new key

### Requirement: Protection against guessing
The system SHALL limit repeated failed sign-ins and email requests by account and by network address.

#### Scenario: Many wrong passwords
- **WHEN** 10 wrong passwords are tried for one account within 15 minutes
- **THEN** further attempts are refused for a period, and the response says when to try again

### Requirement: User administration
Administrators SHALL be able to find, create, disable and delete users, end their sessions, and set role and claims that users cannot change themselves.

#### Scenario: Disabled user
- **WHEN** an administrator disables a user
- **THEN** the user cannot renew a session, and existing access ends no later than the current access token's expiry
