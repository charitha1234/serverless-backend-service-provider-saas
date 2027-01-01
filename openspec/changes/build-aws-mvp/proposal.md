# Proposal

## Why

Teams that want a Supabase-style backend must accept PostgreSQL and a fixed hosting model, and still write code for every custom endpoint. This project offers the same building blocks in the team's own cloud account, with a choice of database engine behind one data API, and lets people assemble backend functions visually instead of coding them.

## What Changes

- Add a self-hosted platform that one command installs into an AWS account. It runs many projects and has no always-on compute.
- Add a data layer (our own ORM) with one schema model, one query language and one set of guarantees. Each project chooses PostgreSQL or DynamoDB when it is created, and its API behaves the same either way.
- Add user sign-in (email and password, email links, Google, GitHub) and access rules that decide who can read or change each row and file.
- Add realtime subscriptions to data changes, plus broadcast messages between clients.
- Add file storage with direct uploads and downloads.
- Add transactional email with templates, a delivery log and a safe test mode.
- Add visual functions: users connect blocks on a canvas to build an API endpoint, a scheduled job or a reaction to a data change.
- Add a web dashboard for data, users, files, functions, emails, logs and analytics.
- Add the essentials around these: API keys, secrets, logs, usage metrics, rate limits, backups and a TypeScript client library.

Not in the MVP: other clouds, a hosted multi-customer service with billing, raw SQL access, hand-written function code, full-text or vector search, aggregates and arbitrary joins, moving a project between engines, multi-factor sign-in and single sign-on.

## Capabilities

### New Capabilities

- `deployment`: installing, upgrading and removing the platform in an AWS account, and creating the first administrator
- `projects`: projects, their database engine, API keys, secrets and allowed origins
- `data-schema`: tables, field types, indexes, relations and schema changes, independent of the engine
- `data-access`: reading and writing rows through one API with identical results on every engine
- `access-control`: rules that decide which callers can read or change rows, files and channels
- `user-auth`: sign-up, sign-in, sessions and account recovery for a project's end users
- `realtime`: live data changes and broadcast messages over a persistent connection
- `file-storage`: buckets, uploads, downloads and file metadata
- `email`: templates, sending, test mode and delivery history
- `visual-functions`: building, testing, publishing and running functions made of connected blocks
- `dashboard`: the administrator's web application
- `observability`: request logs, function run history, usage analytics and limits
- `client-sdk`: the TypeScript library for browser and server applications

### Modified Capabilities

None. This is the first change in the project.

## Impact

- **Code:** the starter package becomes a Blood workspace, with new TypeScript projects for the dashboard, the client library and the infrastructure.
- **Written from scratch:** Blood has no Lambda runtime and no clients for DynamoDB, the RDS Data API, SES, SQS or the other AWS services used here.
- **Dependencies:** Blood's `http`, `sql`, `sql.pg`, `jwt`, `s3.sigv4`, `crypto.awslc` and `tls.awslc`; React, React Flow and AWS CDK.
- **AWS:** creates resources in the installer's account, which they pay for. Real email delivery needs AWS to approve the account for production sending.
- **Maturity:** Blood is pre-alpha, and its JWT and request-signing packages are unaudited. The MVP suits evaluation and low-risk workloads until the security review in the task list is complete.
