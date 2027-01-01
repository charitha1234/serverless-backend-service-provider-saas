# Design

## Context

See proposal.md for motivation. The repository holds only a starter Blood package. Three choices were made with the project owner before this design: self-hosted first, Lambda with API Gateway for compute, and a React and TypeScript dashboard.

Facts checked before writing this (Blood 0.0.30, macOS arm64, 1 January 2027):

| Question | Result |
|---|---|
| Can Blood call AWS over verified TLS? | Yes. A Blood program using `tls.awslc` got HTTP replies from DynamoDB, S3, SES, Lambda, STS and Secrets Manager |
| `tls.awslc` speaks only TLS 1.3. Do the other services accept it? | Yes for RDS Data API, SQS, CloudWatch Logs, EventBridge Scheduler and DynamoDB Streams. AWS documents it for HTTP and WebSocket APIs; the `@connections` address is **not tested yet** |
| Can a Blood program be a custom Lambda runtime? | Yes, against a local imitation of the Lambda runtime API: 200 of 200 events handled, including one after a 12-second idle wait. Release build: 3.2 MB, 1.6 MB zipped. **Not tested on Lambda itself** |
| Can a Mac build the Linux binary? | Not without a Linux toolchain or sysroot. Linux builds need a container or CI |
| Does a container build work? | Yes. Amazon Linux 2023 with Clang 20 builds the arm64 program, and it starts in a clean Amazon Linux 2023 system |
| Can a late event be stopped before Lambda's deadline? | Yes for network calls, and for waits that use `aws.InterruptibleClock`. Not for long calculations, or for the standard clock's `sleep` |
| What is missing in Blood? | DynamoDB, RDS Data API, SES and SQS clients, a Lambda runtime, and a server-side WebSocket API. API Gateway removes the need for the last one |

## Goals / Non-Goals

**Goals:**

- One implementation of each feature, with everything specific to AWS behind a small set of services.
- Engine parity that is enforced by tests, not by intention.
- Every milestone ends with something a person can use.

**Non-Goals:**

- A second cloud provider. The boundary is designed and tested with local stand-ins, but not proven on another cloud.
- Exposing features of a single engine, such as SQL or DynamoDB streams, to users.
- Running code written by users.

## Decisions

### 1. Architecture

```mermaid
flowchart LR
  C[Apps and dashboard] --> CF[CloudFront]
  CF --> S3W[Dashboard files]
  CF --> H[HTTP API]
  C <--> W[WebSocket API]
  C <--> F[(S3 files)]
  H --> A[api function]
  H --> L[flow function]
  W --> K[socket function]
  A & L --> D[(DynamoDB or Aurora PostgreSQL)]
  A & L & K --> Y[(Platform store)]
  D -- committed changes --> E[events function]
  E --> W
  E --> L
  T[Scheduler] --> L
  A & L --> Q[Queue] --> E
```

One Blood binary is deployed as four Lambda functions: `api`, `flow`, `events` and `socket`. An environment variable selects the role. Each has its own IAM role, memory and timeout. This keeps one build while limiting what each function can reach.

*Alternatives:* one function for everything is simpler, but every request would hold every permission. A container on Fargate was offered and not chosen, because it costs money when idle.

### 2. Provider boundary

Core packages declare `needs` on our own Blood services and never import AWS code. A package's `caps: []` lets the compiler enforce this.

| Service | AWS layer | Local and test layer |
|---|---|---|
| `Engine` (project data) | DynamoDB, Aurora PostgreSQL | memory, PostgreSQL in Docker, DynamoDB Local |
| `Store` (platform data) | DynamoDB | memory |
| `Blobs` | S3 | temporary folder |
| `Mailer` | SES | captured messages |
| `Jobs`, `Schedules` | SQS, EventBridge Scheduler | in-process queue, controlled clock |
| `Push` (send to a connection) | API Gateway | captured messages |
| `Vault` | Secrets Manager | memory |
| `LogSink`, `LogSearch` | CloudWatch Logs | memory |

Supporting another cloud later means writing these layers, an entry point and infrastructure code, not changing features.

### 3. Repository layout

```
workspace.blood          toolchain pinned to 0.0.30
server/core              ids, errors, field types, JSON
server/expr              expression parser and evaluator (functions and access rules)
server/data              schema, query planner, Engine service, memory engine, conformance suite
server/data_postgres     SQL generation
server/data_dynamo       DynamoDB mapping
server/rules, auth, realtime, files, mail, flow, usage
server/api               routes and request handling
server/aws               Lambda runtime, AWS clients, AWS layers
server/app               entry points: lambda, local (the existing package moves here)
web/dashboard            React, Vite, React Flow, TanStack Query
web/sdk                  TypeScript client library
infra/                   AWS CDK and the install command
```

### 4. One data contract for both engines

The ORM turns each request into an engine-neutral plan: fetch by key, index query, or write group. The planner, shared by both engines, decides whether a request is allowed. An engine only executes plans, so it cannot accept something the other would refuse.

The contract is what both engines can honour efficiently:

| Topic | Contract | Reason |
|---|---|---|
| Queries | Need a matching index | DynamoDB would otherwise scan the whole table |
| Indexed fields | Required, at most 1,000 bytes | DynamoDB leaves rows without the key out of an index, and limits sort keys to 1,024 bytes |
| Text order | By UTF-8 bytes | DynamoDB's only order. PostgreSQL uses `COLLATE "C"` |
| Lists | May be briefly stale | DynamoDB secondary indexes are updated after the write |
| Pages | May be short, and are capped by size | DynamoDB filters after reading, and the RDS Data API limits a response to 1 MiB |
| Rows | At most 300 KB | DynamoDB's limit is 400 KB including names and our own fields |
| Write groups | 25 writes and a shared cost limit | A DynamoDB transaction can touch at most 100 items |
| Aggregates, joins, text search | Not offered | No efficient equivalent on DynamoDB |

**This is the main trade-off of the product.** Hiding the engine means PostgreSQL users give up SQL's flexibility. An engine-specific extension could be added later, but it would end the promise that the engine does not show.

*Alternative:* emulating joins and free filters on DynamoDB by scanning. Rejected because requests would become slow and expensive as tables grow, which is exactly when the user would notice the engine.

**Choosing the engine at run time.** Blood has no dynamic dispatch, and one Lambda serves projects of both kinds. A single `Engine.ByProject` layer holds both engines and matches on the project's engine.

### 5. DynamoDB mapping

- One DynamoDB table per platform table, and one secondary index per declared index. Key fields are combined into order-preserving strings.
- An index with only a sort field uses one fixed partition. DynamoDB limits a partition to about 1,000 small writes per second, so the dashboard warns about this when such an index is created.
- Unique values are extra items, written in the same transaction as the row. A protected relation keeps a reference count next to the parent, also in the same transaction. Both add to the group's cost.
- Every row has a hidden version number, used for stale-update checks and for ordering events.
- Index creation runs in the background. The schema version becomes active when DynamoDB reports the index ready.

### 6. PostgreSQL mapping

- Aurora PostgreSQL Serverless v2, with a minimum capacity of 0 so that it can pause. One cluster per installation and one database schema per project.
- On AWS, statements go through the **RDS Data API** over HTTPS. We implement Blood's public `sql.Db` service on top of it. Local development and tests use the same SQL through `sql.pg`.
- Large pages are cut by size in SQL, and exact numbers and timestamps are returned as text.

*Alternative:* connecting directly with `sql.pg`. That puts the functions in a private network, which then needs a NAT gateway or endpoints billed by the hour, and a connection proxy that AWS says prevents pausing. The cost of our choice is a second path to test, so the conformance suite also runs against the real Data API.

A paused cluster takes about 15 seconds to resume according to AWS, and 30 seconds or more after a day. HTTP APIs stop waiting at 30 seconds, so the API returns a retryable error before then. Administrators can set a higher minimum to avoid pausing, at a continuous cost.

### 7. Change events

Both engines produce the same event: table, action, key, row and version. Its identifier is derived from table, key, version and action, so repeats are recognisable.

- **DynamoDB:** its change stream starts the `events` function.
- **PostgreSQL:** each write also inserts an outbox record in the same transaction. After the commit, the writer queues it. A sweep every minute queues anything missed after a crash.

`events` then sends realtime messages and starts functions. Delivery is at least once.

### 8. Realtime

The WebSocket API holds connections, and the platform store keeps subscriptions by table and filter, with an expiry time. For each event, the read rule is evaluated once per distinct caller, not per connection. API Gateway ends connections after 2 hours or 10 idle minutes, so the client library sends heartbeats and reconnects ahead of the limit.

### 9. Access rules

Rules are expressions over the row, the new row and the caller, written in the same language as function blocks. The planner adds them to index queries as filters, and uses an index when a rule is an equality such as "owner is the caller". PostgreSQL row-level security is not used, because DynamoDB has no equivalent and two implementations could disagree.

Rules cannot look up other tables in the MVP. Team membership is handled with claims set by the server.

### 10. Sign-in

- Argon2id password hashes, from `crypto.awslc`.
- Access tokens signed with Ed25519, which Blood's `jwt` package supports. API Gateway's built-in token check supports only RSA, so our code verifies tokens.
- Google and GitHub use the authorization code flow with PKCE. Profile details are fetched from the provider over TLS, so RSA-signed identity tokens need no verification.
- Accounts and sessions live in the platform store for both engines. Sign-in therefore never waits for a paused database.

### 11. Visual functions

A function is a JSON graph of typed blocks. Publishing checks the graph and stores an immutable version. The `flow` function interprets it. Nothing is compiled, and no user code runs.

*Alternatives:* generating and compiling Blood code for each function would be faster to run, but needs a build service and real isolation between tenants. Running JavaScript has the same isolation problem. Interpretation is fast enough here, because these functions spend most of their time waiting for data and network calls.

Each block type is declared once, with its settings, inputs, outputs and permissions. The server, the editor's panels, validation and documentation all use that declaration.

External calls resolve the address, refuse non-public ones, and connect to the address that was checked.

### 12. Files, email and usage

- **Files:** the API checks the rules and returns a signed S3 address. Size and type are part of the signature, so S3 enforces them. A file is listed after S3 reports its arrival. Files use a different address from the dashboard.
- **Email:** requests are queued and sent through SES. SES reports deliveries, bounces and complaints back to `events`.
- **Usage:** each request updates hourly counters in the platform store, which also serve as approximate rate limits. Detailed logs go to CloudWatch and are searched from the dashboard.

### 13. Infrastructure and builds

AWS CDK in TypeScript creates everything, since the dashboard already needs that toolchain. Linux arm64 binaries are built in a container, locally or in CI, and run on Graviton. Lambda versions and aliases provide the health check and the return to a previous version.

*Alternative:* Terraform covers more clouds, but resource definitions differ for each provider anyway.

### 14. Testing

- **Conformance suite:** generated schemas, rows and request sequences run on the memory engine and on each real engine, and the results are compared. Blood's property tests shrink a mismatch to a small example. A change to the data layer cannot merge with a mismatch.
- **Local:** feature tests use the local layers and need no network.
- **AWS:** a test installation runs the same scenarios before each milestone is accepted.

## Risks / Trade-offs

- [Blood is pre-alpha; version 0.0.29 alone shipped 365 migration rules] → Pin the toolchain and packages. Upgrade as a separate change, with the full test suite. Keep AWS and package use in few places.
- [Blood's ownership checker has known gaps, and its JWT and signing packages are unaudited] → Use AWS-LC for cryptography and TLS. Complete a security review before recommending production use. State the limits in the documentation.
- [Something fails only on real Lambda] → Milestone 1 tests the runtime, TLS to every service and the Linux build on AWS. Nothing else starts until it passes.
- [DynamoDB and PostgreSQL differ in cases we did not foresee] → Conformance tests from the first data task. When they cannot agree, narrow the contract.
- [Interactive transactions and reports are impossible through the API] → State this clearly where the engine is chosen. Consider export to an analytics store later.
- [A paused PostgreSQL makes the first request slow] → Retryable error, automatic retry in the library, and an always-on setting.
- [Sending an event to many subscribers is slow or costly] → Measure at 100 and 1,000 subscribers in the realtime milestone, and document the supported limit.
- [Lambda reuses a process between projects] → Keep project data out of global state, and test that consecutive requests from different projects share nothing.
- [Scope is large] → Milestones are ordered so that work can stop after any of them with a usable result.

## Migration Plan

There is nothing to migrate. Each milestone is installed in a test account first. Returning to an earlier version switches the Lambda alias back. Platform data changes only by adding fields during the MVP, so the previous version keeps working.

## Open Questions

- Product name and package names. The current package name is a placeholder that only affects labels.
- Licence, before the first public release.
- Which cloud comes second. The provider boundary does not depend on the answer.
