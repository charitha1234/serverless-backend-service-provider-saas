# Spec Delta

## Purpose

Lets project administrators describe their data once, as tables, fields, indexes and relations, without depending on which database engine stores it.

## ADDED Requirements

### Requirement: Engine-neutral field types
The system SHALL offer the same field types on every engine: text, integer, decimal, float, boolean, timestamp, UUID, JSON and binary. A stored value MUST read back equal to the value written, with the same type, on every engine.

#### Scenario: Value survives a round trip
- **WHEN** a client writes the largest 64-bit integer, a 30-digit decimal and a microsecond timestamp, then reads the row
- **THEN** each value equals what was written, on both PostgreSQL and DynamoDB

#### Scenario: Value does not fit its type
- **WHEN** a client writes text into an integer field
- **THEN** the write fails with a validation error that names the field, and nothing is stored

### Requirement: Primary key
Every table SHALL have a primary key of one or two required fields. When a table uses the default key, the system MUST generate a unique, time-ordered identifier for rows written without one.

#### Scenario: Generated key
- **WHEN** a client inserts a row without an `id` into a table with the default key
- **THEN** the response contains the generated `id`

### Requirement: Declared indexes
A table SHALL support up to 10 indexes, each with one or more match fields, an optional sort field, or only a sort field. Indexed fields MUST be required fields of a sortable type, and index text MUST be at most 1,000 bytes.

#### Scenario: Index on an optional field
- **WHEN** an administrator adds an index that includes an optional field
- **THEN** the change is rejected with a message that says the field must be required, on every engine

### Requirement: Unique constraints
The system SHALL let an administrator mark one field, or a group of fields, as unique within a table. Two concurrent writes with the same unique value MUST NOT both succeed.

#### Scenario: Concurrent duplicates
- **WHEN** two clients insert rows with the same unique email at the same moment
- **THEN** exactly one succeeds and the other receives a conflict error that names the constraint

### Requirement: Relations
The system SHALL let a field reference the primary key of another table, and MUST offer a choice of what happens when the referenced row is deleted: refuse the delete or leave the reference in place.

#### Scenario: Delete is refused
- **WHEN** a client deletes an author whose relation is set to refuse and who still has posts
- **THEN** the delete fails with a conflict error and the author remains

### Requirement: Row size limit
The system SHALL reject a row larger than 300 KB on every engine, so that a project never depends on one engine's larger limit.

#### Scenario: Oversized row
- **WHEN** a client writes a row whose encoded size is 350 KB
- **THEN** the write fails with a size error on both PostgreSQL and DynamoDB

### Requirement: Versioned schema changes
The system SHALL record every schema change as a numbered version with its author and time. A change that is still being applied MUST show its progress, and a failed change MUST leave existing data readable.

#### Scenario: Adding an index to existing data
- **WHEN** an administrator adds an index to a table that has rows
- **THEN** the change shows as in progress until existing rows are covered, and queries that need the index are refused until then

#### Scenario: Destructive change
- **WHEN** an administrator removes a field or table
- **THEN** the system shows what will be lost and applies the change only after explicit confirmation
