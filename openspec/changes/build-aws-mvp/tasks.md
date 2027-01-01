# Tasks

Groups are milestones, in order. Each ends with a check that a person can repeat. Tasks marked **[AWS]** create billable resources and need the account owner's approval first.

## 1. Foundation and go/no-go on AWS

- [x] 1.1 Create the Git repository and the workspace layout from design section 3, move the starter package to `server/app`, pin Blood 0.0.30, and verify `blood check`, `blood test` and `blood lint` pass
- [x] 1.2 Add a container build that produces the Linux arm64 binary, and verify it runs `--version` inside an Amazon Linux 2023 container
- [ ] 1.3 Add CI that runs checks, tests, lint and the Linux build, and verify a failing test blocks a pull request
- [x] 1.4 Implement the Lambda runtime loop (next event, response, error, deadline) in `server/aws`, and verify it against a local runtime API with normal, failing, slow and idle events
- [x] 1.5 Implement the shared AWS client (credentials from the environment, signing, retries with jitter, typed errors), and verify it with AWS's published signing examples and stubbed responses
- [ ] 1.6 **[AWS]** Deploy a minimal CDK stack with one HTTP route and one WebSocket route, and verify both answer from Blood on Lambda
- [ ] 1.7 **[AWS]** From Lambda, call every AWS service in design section 2, including the WebSocket `@connections` address, and record TLS success, cold start and warm response times in `docs/aws-feasibility.md`
- [ ] 1.8 Review the results with the project owner and record the decision to continue, or to revise the design, in `docs/aws-feasibility.md`

## 2. Data layer on PostgreSQL and DynamoDB

- [ ] 2.1 Implement field types, encoding and validation in `server/core`, and verify round trips with property tests, including limits of every type
- [ ] 2.2 Implement the schema model with keys, indexes, unique constraints, relations and limits, and verify each rule in the `data-schema` spec has a test
- [ ] 2.3 Implement the query planner and the `Engine` service, including missing-index errors and group cost, and verify with table-driven tests
- [ ] 2.4 Implement the memory engine as the reference, and verify every `data-access` scenario passes on it
- [ ] 2.5 Build the conformance suite with generated schemas and request sequences, and verify it catches a deliberately broken engine
- [ ] 2.6 Implement PostgreSQL SQL generation and execution through `sql.pg`, and verify the conformance suite passes against PostgreSQL in Docker
- [ ] 2.7 Implement the DynamoDB client and read mapping, and verify the conformance suite's read cases pass against DynamoDB Local
- [ ] 2.8 Implement DynamoDB write groups, unique values, reference counts and idempotency, and verify the full conformance suite and concurrent-writer tests pass
- [ ] 2.9 Implement versioned schema changes with background progress on both engines, and verify interrupted changes resume or fail without losing data
- [ ] 2.10 Implement `sql.Db` over the RDS Data API, including size-limited pages and the "database is starting" error, and verify with stubbed responses
- [ ] 2.11 **[AWS]** Run the conformance suite against real DynamoDB and Aurora through the Data API, and verify there are no mismatches
- [ ] 2.12 Write the data contract guide in `docs/data.md`, and verify its examples run as tests

## 3. Projects, keys, access rules and the data API

- [ ] 3.1 Implement the platform store with memory and DynamoDB layers, and verify both pass the same tests
- [ ] 3.2 Implement projects, engine choice, delayed deletion and recovery, and verify the `projects` scenarios
- [ ] 3.3 Implement public and secret keys with revocation, and verify hashing at rest, the browser check and the 60-second limit
- [ ] 3.4 Implement the expression language with limits on size and steps, and verify with fuzz tests that no input crashes it or exceeds its limits
- [ ] 3.5 Implement access rules in the planner, before-and-after checks and hidden rows, and verify every `access-control` data scenario on all engines
- [ ] 3.6 Implement the HTTP routes for schema and data, allowed origins, error format and request identifiers, and verify with API tests on the local server
- [ ] 3.7 Implement project secrets and redaction, and verify that a secret used in a request never appears in logs or errors
- [ ] 3.8 Add tests that alternate requests between two projects in one process, and verify nothing is shared
- [ ] 3.9 Document the data API and access rules in `docs/`, and verify its examples run as tests

## 4. Sign-in and email

- [ ] 4.1 Implement the email queue, templates, test mode, history and suppression with the local mailer, and verify the `email` scenarios
- [ ] 4.2 Implement sign-up, confirmation, sign-in and password reset, and verify identical responses and similar timing for known and unknown addresses
- [ ] 4.3 Implement access tokens, refresh token rotation, reuse detection, published keys and key rotation, and verify with a controlled clock
- [ ] 4.4 Implement Google and GitHub sign-in with PKCE and safe account linking, and verify against a local imitation of each provider
- [ ] 4.5 Implement limits on guessing and on email requests, and verify the lockout scenario
- [ ] 4.6 Implement user administration and server-set claims, and verify users cannot change their own role or claims
- [ ] 4.7 Implement the SES layer with delivery, bounce and complaint events, and verify with stubbed events
- [ ] 4.8 **[AWS]** Send a confirmation email to a verified address and complete sign-up through it, and verify the history shows it as delivered
- [ ] 4.9 Document sign-in setup, including provider credentials and leaving the SES sandbox, and verify the steps by following them

## 5. Installable platform and dashboard basics

- [ ] 5.1 Build the full CDK stack with four functions, separate permissions, optional PostgreSQL, backups and logs, and verify with CDK assertions that no role has wildcard data access
- [ ] 5.2 Build the install, upgrade and remove commands with resource preview and confirmation, and verify their prompts and failures with a stubbed AWS
- [ ] 5.3 Implement the setup code and administrator roles, and verify the `deployment` and `dashboard` scenarios for them
- [ ] 5.4 Create the dashboard shell with sign-in, project list, project creation, settings, keys and secrets, and verify with browser tests
- [ ] 5.5 Build the schema editor and table browser with conflict handling, and verify the same browser tests pass for both engines
- [ ] 5.6 Build the access rule editor and rule tester, and verify the deciding rule is shown
- [ ] 5.7 Build the users and emails screens, and verify disabling a user and reading a test-mode email in the browser
- [ ] 5.8 Record administrator actions, and verify every changing route writes a record and no route can edit one
- [ ] 5.9 **[AWS]** Install into an empty account, create one project per engine, upgrade, force a failed upgrade, restore a backup and remove the platform, and verify each `deployment` scenario
- [ ] 5.10 Write the installation guide, including costs that remain when idle, and verify someone else can install by following it

## 6. Client library

- [ ] 6.1 Implement the client with data queries, writes, errors, retries and idempotency keys, and verify in current browsers and Node.js against the local server
- [ ] 6.2 Implement sign-in, session storage and renewal shared across tabs, and verify the two-tab scenario in a browser test
- [ ] 6.3 Generate TypeScript types from a schema, and verify that correct code compiles and a misspelled field does not
- [ ] 6.4 Build the API reference in the dashboard from the same definitions, and verify its examples run unchanged
- [ ] 6.5 Build a small example application with sign-in and owner-only notes, and verify it works unchanged on both engines

## 7. Realtime

- [ ] 7.1 Implement change events from the PostgreSQL outbox and DynamoDB streams, and verify both produce identical events for the same writes, including after a simulated crash
- [ ] 7.2 Implement connections, subscriptions, filters, access checks and token expiry, and verify the `realtime` scenarios with the local push layer
- [ ] 7.3 Implement broadcast channels with access rules and size limits, and verify nothing is stored
- [ ] 7.4 Add realtime to the client library with heartbeats, reconnection, repeat removal and the reload signal, and verify by cutting the connection in tests
- [ ] 7.5 Add the realtime activity screen to the dashboard, and verify it shows live connections and events
- [ ] 7.6 **[AWS]** Measure delivery with 100 and 1,000 subscribers on both engines, and verify the 2-second target or record the supported limit
- [ ] 7.7 Document realtime behaviour and limits, and add live updates to the example application

## 8. File storage

- [ ] 8.1 Implement buckets, rules, signed uploads and downloads, and verify signatures against AWS's published examples
- [ ] 8.2 Implement arrival handling, metadata, folder listing, replace, move, copy, delete and cleanup of abandoned uploads, and verify the `file-storage` scenarios
- [ ] 8.3 Add files to the client library with progress reporting, and verify in browser tests
- [ ] 8.4 Build the file browser in the dashboard, and verify upload, preview and delete
- [ ] 8.5 **[AWS]** Verify that S3 refuses a wrong size, a wrong type and an expired link, and that an uploaded HTML file cannot act as the dashboard
- [ ] 8.6 Document file storage, and add attachments to the example application

## 9. Visual functions

- [ ] 9.1 Define the function format, block declarations and type checking, and verify each publishing problem in the spec is reported on the right block
- [ ] 9.2 Implement the interpreter with branching, repeating, error routes, calls between functions and limits, and verify each limit stops a run
- [ ] 9.3 Implement the data, write group, sign-in, email and file blocks with caller or full access, and verify caller access is the default and is enforced
- [ ] 9.4 Implement the external call block, and verify private addresses, redirects to them and changing DNS answers are refused
- [ ] 9.5 Implement drafts, versions, publishing and rollback, and verify a live version never changes
- [ ] 9.6 Implement HTTP, schedule and data-change triggers with retries, review list and automatic pause, and verify the runaway scenario
- [ ] 9.7 Build the canvas with block search, settings generated from declarations, variable picker, undo and autosave, and verify building an endpoint in a browser test
- [ ] 9.8 Add test runs with results on each block, and verify a failing block shows its input and error
- [ ] 9.9 Make building possible with the keyboard alone, and verify with an automated accessibility check and a manual run
- [ ] 9.10 Add published functions to the client library, generated types and API reference, and verify a typed call
- [ ] 9.11 **[AWS]** Build an order endpoint that checks input, writes an atomic group and sends an email, and verify it on both engines
- [ ] 9.12 Document every block from its declaration, and publish three starter functions that run as tests

## 10. Logs, analytics and limits

- [ ] 10.1 Implement structured request logs, run history and redaction, and verify no sensitive value from the test suite appears in them
- [ ] 10.2 Implement usage counters and active users, and verify totals against a known set of requests, and that requests succeed when counting fails
- [ ] 10.3 Implement rate limits per project and caller, and verify the retry time and that other callers are unaffected
- [ ] 10.4 Build the overview, analytics and log search screens, and verify the numbers match the counters for both engines
- [ ] 10.5 **[AWS]** Verify that an error's request identifier finds its log entry and function run, and that charts are at most 5 minutes behind

## 11. Release check

- [ ] 11.1 **[AWS]** Run every spec scenario on a fresh AWS installation for both engines, and record the results in `docs/release-report.md`
- [ ] 11.2 **[AWS]** Run a load test on both engines, and record response times, cold starts, error rates and estimated cost per million requests
- [ ] 11.3 Complete a security review of sign-in, access rules, project isolation, external calls and permissions, and verify every serious finding is fixed or the release is held
- [ ] 11.4 Run an accessibility check of the whole dashboard, and verify WCAG 2.2 AA findings are fixed
- [ ] 11.5 State supported uses, known limits and Blood's pre-alpha status in the README, and verify the project owner approves the wording

## Workflow follow-up

- Archive this change after the release check is accepted, so that its specs become the project's main specs.
