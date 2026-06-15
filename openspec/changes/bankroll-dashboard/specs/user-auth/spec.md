# User Authentication Specification

## Purpose

Defines registration, login, and JWT session management for a multi-tenant SaaS bankroll management application. Every user owns isolated data; no cross-user access is permitted.

## Requirements

### Requirement: User Registration

The system SHALL allow new users to register with email, password, and display name. Passwords MUST be hashed with bcrypt (cost factor ≥ 12) before storage. Email MUST be unique across all users.

#### Scenario: Successful registration

- GIVEN no user exists with email "alice@example.com"
- WHEN POST /api/auth/register is called with valid email, password (≥ 8 chars), and name
- THEN a 201 response is returned with user id, email, name, and created_at
- AND the password hash is NOT present in the response

#### Scenario: Duplicate email registration

- GIVEN a user exists with email "alice@example.com"
- WHEN POST /api/auth/register is called with the same email
- THEN a 409 Conflict response is returned with error "Email already registered"

#### Scenario: Invalid input on registration

- WHEN POST /api/auth/register is called with missing email, short password (< 8 chars), or empty name
- THEN a 422 Validation Error response is returned listing each invalid field

### Requirement: User Login

The system SHALL authenticate users by email and password, returning a JWT access token (15 min expiry) and a refresh token (7 day expiry, httpOnly cookie).

#### Scenario: Successful login

- GIVEN a registered user with email "alice@example.com" and a valid password
- WHEN POST /api/auth/login is called with correct credentials
- THEN a 200 response is returned with access_token and token_type "Bearer"
- AND a refresh_token cookie is set with httpOnly, secure, sameSite=strict

#### Scenario: Invalid credentials login

- GIVEN a registered user with email "alice@example.com"
- WHEN POST /api/auth/login is called with a wrong password
- THEN a 401 Unauthorized response is returned with error "Invalid credentials"

#### Scenario: Non-existent email login

- WHEN POST /api/auth/login is called with an unregistered email
- THEN a 401 Unauthorized response is returned with error "Invalid credentials" (same as wrong password)

### Requirement: JWT Token Refresh

The system SHALL allow clients to obtain a new access token using a valid refresh token.

#### Scenario: Successful token refresh

- GIVEN a user with a valid (unexpired) refresh token cookie
- WHEN POST /api/auth/refresh is called
- THEN a 200 response is returned with a new access_token
- AND the refresh token rotation is performed (old token invalidated)

#### Scenario: Expired refresh token

- WHEN POST /api/auth/refresh is called with an expired refresh token
- THEN a 401 response is returned with error "Refresh token expired"

### Requirement: Password Security

The system SHALL enforce password minimum length of 8 characters. Passwords MUST NOT be stored in plaintext. The system SHOULD use bcrypt with cost factor ≥ 12.

#### Scenario: Password hashing on registration

- GIVEN a user registers with password "securePass123"
- WHEN the user record is persisted
- AND the stored password field differs from the plaintext input
- AND the bcrypt hash is verifiable against the original password

### Requirement: Authenticated Route Protection

The system SHALL require a valid JWT access token in the Authorization header (Bearer scheme) for all protected API routes.

#### Scenario: Request with valid token

- GIVEN a user has a valid JWT access token
- WHEN GET /api/dashboard is called with Authorization: Bearer {token}
- THEN the request proceeds and user data scoped to that user is returned

#### Scenario: Request without token

- WHEN GET /api/dashboard is called without an Authorization header
- THEN a 401 Unauthorized response is returned with error "Missing authentication token"

#### Scenario: Request with expired token

- GIVEN a JWT access token that has expired
- WHEN GET /api/dashboard is called with that token
- THEN a 401 response is returned with error "Token expired"

### Requirement: User Data Isolation

The system MUST enforce row-level data isolation — every query MUST filter by user_id extracted from the JWT. No endpoint SHALL return or mutate another user's data.

#### Scenario: Cross-user isolation

- GIVEN user A and user B each have bankroll data
- WHEN user A requests their dashboard data
- THEN only user A's data is returned, never user B's
