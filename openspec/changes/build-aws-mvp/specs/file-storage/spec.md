# Spec Delta

## Purpose

Lets applications store and serve files with the same access rules as their data.

## ADDED Requirements

### Requirement: Buckets
The system SHALL let administrators create buckets, each private or public to read, with a maximum file size and a list of allowed content types.

#### Scenario: Disallowed type
- **WHEN** a client asks to upload an executable to a bucket that allows only images
- **THEN** the upload is refused before any data is sent

### Requirement: Direct uploads
The system SHALL let an authorized client upload a file of up to 5 GB straight to storage with a link that expires within 15 minutes and is valid only for the declared path, size and type.

#### Scenario: Larger than declared
- **WHEN** a client declares 1 MB and sends 50 MB
- **THEN** storage refuses the upload and no file is listed

#### Scenario: Abandoned upload
- **WHEN** a client obtains a link and never uses it
- **THEN** no file is listed and the reservation disappears within 24 hours

### Requirement: Downloads
The system SHALL serve private files through links that expire, after checking access rules, and public files at a stable address.

#### Scenario: Expired link
- **WHEN** someone opens a private link after it expires
- **THEN** access is refused

### Requirement: File details and listing
The system SHALL record each file's path, size, type, owner, creation time and custom metadata, and MUST list files by folder with cursor pagination.

#### Scenario: Listing a folder
- **WHEN** a client lists a folder that contains files it may not read
- **THEN** only the readable files are returned

### Requirement: Replace, move and delete
The system SHALL let authorized callers replace, move, copy and delete files. Replacing an existing file MUST require an explicit choice.

#### Scenario: Accidental overwrite
- **WHEN** a client uploads to a path that already exists without choosing to replace it
- **THEN** the request fails with a conflict error and the existing file is unchanged

### Requirement: Unsafe content
Files that a browser could run as a page SHALL be served as downloads or from an address separate from the dashboard and the API.

#### Scenario: Uploaded web page
- **WHEN** someone opens an uploaded HTML file by its link
- **THEN** it cannot act as the dashboard or read its data
