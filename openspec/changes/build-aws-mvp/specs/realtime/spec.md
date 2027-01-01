# Spec Delta

## Purpose

Keeps connected applications up to date by sending them data changes and messages as they happen, without polling.

## ADDED Requirements

### Requirement: Subscribe to data changes
The system SHALL let a client subscribe to inserts, updates and deletes in a table, optionally limited by an equality filter. Each event MUST contain the action, the row, and for deletes the primary key.

#### Scenario: Filtered subscription
- **WHEN** a client subscribes to messages where `room_id` equals a value and another client inserts a message in that room
- **THEN** the subscriber receives the new row, and receives nothing for other rooms

#### Scenario: Row too large for one message
- **WHEN** a changed row is larger than 100 KB
- **THEN** the event contains the primary key and a marker telling the client to fetch the row

### Requirement: Same events on every engine
Change events SHALL have the same content and meaning on PostgreSQL and DynamoDB, and MUST be sent only for committed changes.

#### Scenario: Failed write group
- **WHEN** an atomic write group fails
- **THEN** no subscriber receives an event for any of its writes

### Requirement: Delivery time
Under normal operation, 95% of events SHALL reach connected subscribers within 2 seconds of the write being confirmed.

#### Scenario: Measured delivery
- **WHEN** the release test sends 1,000 changes to 100 subscribers
- **THEN** at least 95% of deliveries complete within 2 seconds

### Requirement: At-least-once events with order per row
An event MAY be delivered more than once, and SHALL carry a unique identifier and a row version so that clients can ignore repeats and older versions.

#### Scenario: Repeated event
- **WHEN** the same event reaches the client library twice
- **THEN** the application's handler runs once

### Requirement: Reconnection
The client library SHALL reconnect and resubscribe after a lost connection, and MUST tell the application that events may have been missed so that it can reload.

#### Scenario: Network change
- **WHEN** a device loses its connection for 30 seconds
- **THEN** the library reconnects, restores its subscriptions and signals that a reload is needed

### Requirement: Broadcast channels
The system SHALL let authorized clients send short messages to everyone on a named channel, without storing them. A message MUST be at most 32 KB.

#### Scenario: Typing indicator
- **WHEN** a client sends a broadcast on a channel it may use
- **THEN** other clients on that channel receive it and nothing is saved

### Requirement: Access ends with the session
A connection SHALL stop receiving protected events when its user token expires, unless the client supplies a new one.

#### Scenario: Token expires
- **WHEN** a user's token expires and is not renewed
- **THEN** the connection receives no further protected events and is told why
