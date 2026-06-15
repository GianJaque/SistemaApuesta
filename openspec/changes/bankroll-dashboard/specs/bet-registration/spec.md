# Bet Registration Specification

## Purpose

Defines bet creation, listing, and status lifecycle management. Bets track wagers placed by a user, linked to categories, with strict status transitions.

## Requirements

### Requirement: Create Bet

The system SHALL allow authenticated users to create a bet with: amount (positive NUMERIC), odds (≥ 1.0), category_id, description (optional), and initial status PENDING.

#### Scenario: Successful bet creation

- WHEN POST /api/bets is called with { amount: 100, odds: 2.5, category_id: "cat-1", description: "Champions League Final" }
- THEN a 201 response is returned with id, amount, odds, status = PENDING, net_result = 0, category_id, description, created_at

#### Scenario: Invalid amount

- WHEN POST /api/bets is called with amount ≤ 0
- THEN a 422 Validation Error response is returned with error "Amount must be positive"

#### Scenario: Invalid odds

- WHEN POST /api/bets is called with odds < 1.0
- THEN a 422 Validation Error response is returned with error "Odds must be at least 1.0"

#### Scenario: Non-existent category

- WHEN POST /api/bets is called with a category_id that does not exist
- THEN a 422 response is returned with error "Category not found"

### Requirement: List Bets

The system SHALL return a paginated list of the user's bets, filterable by category_id, status, and date range (from/to). Default sort: created_at descending.

#### Scenario: List all bets

- GIVEN a user has 15 bets
- WHEN GET /api/bets is called with no filters
- THEN a 200 response returns the 15 bets sorted by created_at desc

#### Scenario: Filter by status

- GIVEN a user has 5 PENDING, 3 WON, 2 LOST bets
- WHEN GET /api/bets?status=WON is called
- THEN a 200 response returns only the 3 WON bets

#### Scenario: Filter by category

- WHEN GET /api/bets?category_id=cat-1 is called
- THEN only bets in that category are returned

#### Scenario: Pagination

- GIVEN a user has 50 bets
- WHEN GET /api/bets?page=2&limit=20 is called
- THEN a 200 response returns bets 21–40 with total_count = 50

### Requirement: Bet Status Transition

The system SHALL enforce strict status transitions for bets:

- PENDING → WON (resolved as a win)
- PENDING → LOST (resolved as a loss)

Status MUST NOT transition from WON or LOST to any other status. Status MUST NOT transition from PENDING directly to any status other than WON or LOST.

When status transitions to WON or LOST, the system SHALL compute and persist `net_result`.

#### Scenario: Resolve bet as won

- GIVEN a bet with status PENDING, amount = 100, odds = 2.5
- WHEN PATCH /api/bets/{id}/status is called with { status: "WON" }
- THEN a 200 response returns status = WON and net_result = 150

#### Scenario: Resolve bet as lost

- GIVEN a bet with status PENDING, amount = 100, odds = 2.0
- WHEN PATCH /api/bets/{id}/status is called with { status: "LOST" }
- THEN a 200 response returns status = LOST and net_result = -100

#### Scenario: Invalid transition — already resolved

- GIVEN a bet with status WON
- WHEN PATCH /api/bets/{id}/status is called with { status: "LOST" }
- THEN a 409 Conflict response is returned with error "Bet already resolved"

#### Scenario: Invalid transition — pending to pending

- GIVEN a bet with status PENDING
- WHEN PATCH /api/bets/{id}/status is called with { status: "PENDING" }
- THEN a 422 response is returned with error "Invalid status transition"

### Requirement: Get Bet Detail

The system SHALL return full details of a single bet by id, including computed net_result.

#### Scenario: Get existing bet

- GIVEN a bet with id "bet-456" belonging to the user
- WHEN GET /api/bets/bet-456 is called
- THEN a 200 response returns the full bet with all fields

#### Scenario: Get non-existent bet

- WHEN GET /api/bets/nonexistent-id is called
- THEN a 404 Not Found response is returned

### Requirement: Delete Bet

The system SHALL allow deleting only PENDING bets. Resolved bets (WON/LOST) MUST NOT be deletable.

#### Scenario: Delete pending bet

- GIVEN a bet with status PENDING
- WHEN DELETE /api/bets/{id} is called
- THEN a 204 No Content response is returned

#### Scenario: Delete resolved bet

- GIVEN a bet with status WON
- WHEN DELETE /api/bets/{id} is called
- THEN a 409 Conflict response is returned with error "Cannot delete resolved bet"

### Requirement: Bet Data Isolation

The system MUST enforce row-level isolation — every bet query MUST filter by user_id from the JWT. Cross-user bet access MUST be rejected.

#### Scenario: Cross-user isolation

- GIVEN user A has a bet and user B has a bet
- WHEN user A lists bets
- THEN only user A's bets are returned
