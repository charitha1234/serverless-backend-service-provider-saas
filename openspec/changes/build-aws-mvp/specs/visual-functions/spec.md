# Spec Delta

## Purpose

Lets people build backend behaviour, such as an API endpoint or a scheduled job, by connecting blocks on a canvas instead of writing code.

## ADDED Requirements

### Requirement: Build with connected blocks
The system SHALL let administrators build a function by placing blocks, setting their options and connecting them. A block's output MUST be selectable by name in every later block that can use it.

#### Scenario: Building an endpoint
- **WHEN** a user connects "HTTP request", "Find rows" and "Respond", and publishes
- **THEN** calling the endpoint returns the rows, without any code having been written

### Requirement: Triggers
A function SHALL start from exactly one trigger: an HTTP request, a schedule, or a row being created, updated or deleted.

#### Scenario: Reacting to a change
- **WHEN** a function is triggered by new rows in `orders` and a row is inserted
- **THEN** the function runs with that row as its input

### Requirement: Block library
The system SHALL provide blocks to check input; find, create, update and delete rows; write an atomic group; branch; repeat over a list; shape data; require a signed-in user or role; call an external HTTPS address; send email; create file links; call another function; and respond.

#### Scenario: Combined operations
- **WHEN** a function checks input, creates a row, sends an email and responds
- **THEN** each step runs in order and the response contains the created row

### Requirement: Checked before publishing
The system SHALL refuse to publish a function with missing settings, mismatched types, unreachable blocks, loops in its connections or a path without a response, and MUST show each problem on its block.

#### Scenario: Type mismatch
- **WHEN** a text output is connected to an integer field
- **THEN** publishing is refused and the field is marked with the reason

### Requirement: Expressions
Block settings SHALL accept expressions for comparing, calculating, and formatting text, dates and lists. Expressions MUST NOT be able to access files, the network, secrets or other projects.

#### Scenario: Calculated value
- **WHEN** a setting is `input.price * input.quantity`
- **THEN** the block receives the product as a number

### Requirement: Test runs
The system SHALL run an unpublished function with sample input and show each block's input, output, duration and errors. Before a test run that changes data or sends messages, the editor MUST say that the effects are real.

#### Scenario: Finding a mistake
- **WHEN** a test run fails in the third block
- **THEN** the canvas marks that block and shows its input and error

### Requirement: Versions
Each publish SHALL create a version that cannot be changed. Editing MUST NOT affect the live version, and an administrator MUST be able to make an earlier version live again.

#### Scenario: Rolling back
- **WHEN** an administrator restores version 3 while version 4 is live
- **THEN** new requests use version 3 within 60 seconds

### Requirement: Error handling
A function SHALL let builders route a block's failure to other blocks. An unhandled failure MUST stop the run and return a generic error to the caller, with details only in the run history.

#### Scenario: Unhandled failure
- **WHEN** an external call fails and nothing handles it
- **THEN** the caller receives a generic error with a run identifier and no internal details

### Requirement: Limits on a run
The system SHALL stop a run that exceeds its limits: 25 seconds for HTTP functions, 5 minutes for others, 1,000 block executions, 5 levels of calls between functions, or 5 MB of working data.

#### Scenario: Function calls itself
- **WHEN** a function calls itself without end
- **THEN** the run stops at the fifth level with an error that explains the limit

### Requirement: Background runs
Scheduled and change-triggered runs MAY happen more than once and SHALL carry a stable event identifier. Failed runs MUST be retried twice and then listed for review. A function that starts itself repeatedly MUST be paused automatically.

#### Scenario: Runaway function
- **WHEN** a function that reacts to changes in a table keeps updating that same table
- **THEN** it is paused after exceeding its run limit per minute, and the dashboard explains why

### Requirement: Safe external calls
External calls SHALL use HTTPS only and MUST refuse private, local and cloud-internal addresses, including after redirects.

#### Scenario: Internal address
- **WHEN** a function calls an address that resolves to a private network
- **THEN** the block fails and no request is sent
