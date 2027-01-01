# Spec Delta

## Purpose

Gives clients, functions and the dashboard one way to read and write rows, with the same results, errors and limits whichever database engine a project uses.

## ADDED Requirements

### Requirement: Identical behaviour on every engine
The system SHALL accept or reject a given request, and return the same rows, order and error codes, regardless of the project's engine. Responses MUST NOT reveal which engine is used.

#### Scenario: Same requests, both engines
- **WHEN** the same schema, rows and sequence of requests are applied to a PostgreSQL project and a DynamoDB project
- **THEN** the responses match, apart from generated identifiers, timestamps and cursor text

#### Scenario: Unsupported request
- **WHEN** a client sends a query that only one engine could run efficiently
- **THEN** both engines reject it with the same error and the same suggested index

### Requirement: Create, read, update and delete rows
The system SHALL let authorized callers insert, fetch by primary key, partially update, replace, upsert and delete rows. Fetching by primary key MUST return the latest successful write.

#### Scenario: Read after write
- **WHEN** a client updates a row and then fetches it by primary key
- **THEN** the response contains the update

#### Scenario: Missing row
- **WHEN** a client updates a row that does not exist
- **THEN** the response is a not-found error and no row is created

### Requirement: Index-backed queries
A query SHALL name equality values for the match fields of the primary key or an index, and MAY add a range on its sort field. The system MUST reject a filtered or sorted query that no index supports, and MUST name the index to add.

#### Scenario: Supported query
- **WHEN** a client asks for posts where `author_id` equals a value, newest first, and an index covers `author_id` and `created_at`
- **THEN** the matching rows are returned in that order

#### Scenario: No suitable index
- **WHEN** a client filters only by a field that no index covers
- **THEN** the request fails with an error that describes the missing index

### Requirement: Additional filters
The system SHALL apply extra conditions to the rows an index query selects: equals, not equals, comparisons, in a list, starts with, contains, is empty, and combinations with and, or and not.

#### Scenario: Filter on a non-indexed field
- **WHEN** a client queries by `author_id` and also requires `status` to equal `published`
- **THEN** only published posts by that author are returned

### Requirement: Cursor pagination
List responses SHALL contain at most 100 rows and a cursor when more may exist. A page MAY contain fewer rows than requested, even none, while still returning a cursor; only a missing cursor means the end.

#### Scenario: Reading everything
- **WHEN** a client follows cursors until none is returned and no writes happen meanwhile
- **THEN** it has received every matching row exactly once, in order

#### Scenario: Altered cursor
- **WHEN** a client sends a cursor that was modified or came from a different query
- **THEN** the request fails with a validation error

### Requirement: Documented freshness of lists
The system SHALL document that list queries can briefly miss a very recent write, on every engine, and that fetching by primary key does not.

#### Scenario: List after insert
- **WHEN** a client inserts a row and queries a list that should contain it
- **THEN** the row appears within 5 seconds under normal operation

### Requirement: Including related rows
The system SHALL let a query include rows from up to 3 direct relations. Included rows MUST obey the caller's access rules for their own table.

#### Scenario: Posts with authors
- **WHEN** a client lists posts and includes `author`
- **THEN** each post contains its author's readable fields, or empty when the caller may not read that author

### Requirement: Atomic write groups
The system SHALL apply a group of up to 25 writes, across tables of one project, entirely or not at all. Each write MAY carry a condition on the current row. Unique fields and protected relations add to a group's documented cost, and a group over the cost limit MUST be rejected the same way on every engine.

#### Scenario: One condition fails
- **WHEN** a group subtracts stock and creates an order, and the stock condition is not met
- **THEN** neither write is applied and the error identifies the failed write

#### Scenario: Group is too costly
- **WHEN** a group's rows have so many unique fields that its cost exceeds the limit
- **THEN** both engines reject it before writing, with the cost and the limit in the error

### Requirement: Safe concurrent updates
The system SHALL support atomic increments of numeric fields and updates that succeed only if the row has not changed since it was read.

#### Scenario: Stale update
- **WHEN** a client updates a row with a version that is no longer current
- **THEN** the update fails with a conflict error and the newer data is kept

### Requirement: Safe retries
The system SHALL accept an idempotency key on writes and MUST return the original result, without writing again, when the same key and request are repeated within 24 hours.

#### Scenario: Retry after a lost response
- **WHEN** a client repeats an insert with the same idempotency key
- **THEN** only one row exists and both responses contain the same identifier
