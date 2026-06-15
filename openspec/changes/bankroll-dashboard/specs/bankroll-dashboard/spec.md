# Bankroll Dashboard Specification

## Purpose

Defines balance calculation, financial KPIs, and performance visualization for a user's betting bankroll. All data is scoped to the authenticated user.

## Requirements

### Requirement: Bankroll Balance Calculation

The system SHALL calculate the current balance as: `initial_amount + SUM(net_result)` where `net_result` considers ONLY bets with status WON or LOST. PENDING bets MUST be excluded from the balance.

The `bankroll_config` table stores the `initial_amount` per user. There SHALL be exactly one bankroll_config row per user.

#### Scenario: Balance with mixed bet statuses

- GIVEN user has initial_amount = 1000
- AND user has 1 WON bet with net_result = +200
- AND user has 1 LOST bet with net_result = -150
- AND user has 1 PENDING bet with amount = 50
- WHEN GET /api/dashboard is called
- THEN the balance is 1000 + 200 + (-150) = 1050
- AND the pending bet amount is NOT included in the balance

#### Scenario: Balance with no resolved bets

- GIVEN user has initial_amount = 1000 and no WON or LOST bets
- WHEN GET /api/dashboard is called
- THEN the balance is 1000

#### Scenario: Bankroll not yet configured

- WHEN GET /api/dashboard is called and no bankroll_config exists for the user
- THEN a 404 response is returned with error "Bankroll not configured"

### Requirement: Net Result Calculation

The system SHALL calculate `net_result` for each bet based on status:

- **WON**: `amount × (odds - 1)`
- **LOST**: `-amount`
- **PENDING**: `0`

#### Scenario: Won bet net result

- GIVEN a bet with amount = 100 and odds = 2.5 and status = WON
- WHEN net_result is computed
- THEN net_result = 100 × (2.5 - 1) = 150

#### Scenario: Lost bet net result

- GIVEN a bet with amount = 100 and odds = 2.0 and status = LOST
- WHEN net_result is computed
- THEN net_result = -100

### Requirement: Dashboard KPIs

The system SHALL return the following KPIs in the dashboard response:

- `total_balance`: current balance (as calculated above)
- `total_profit`: SUM(net_result) for all resolved bets
- `total_bets`: count of all bets (all statuses)
- `resolved_bets`: count of WON + LOST bets
- `win_rate`: resolved_bets where status = WON / resolved_bets (percentage, 0 if none)
- `best_win`: the single highest net_result among WON bets (null if none)
- `worst_loss`: the single lowest net_result among LOST bets (null if none)

#### Scenario: KPIs with mixed bets

- GIVEN user has 10 total bets: 6 WON, 3 LOST, 1 PENDING
- WHEN GET /api/dashboard is called
- THEN total_bets = 10, resolved_bets = 9, win_rate ≈ 66.67%
- AND best_win and worst_loss are the max/min net_result values from resolved bets

#### Scenario: KPIs with no bets

- GIVEN user has 0 bets
- WHEN GET /api/dashboard is called
- THEN total_bets = 0, resolved_bets = 0, win_rate = 0
- AND best_win = null, worst_loss = null

### Requirement: Monthly Performance Data

The system SHALL return monthly profit/loss data for chart rendering, covering the last 12 months. Each month entry includes `month` (YYYY-MM) and `profit` (SUM of net_result for that month's resolved bets).

#### Scenario: Monthly data availability

- GIVEN user has resolved bets in January and March of the current year
- WHEN GET /api/dashboard is called
- THEN the response includes monthly_data with entries for Jan and Mar
- AND months with no resolved bets show profit = 0

### Requirement: Bankroll Configuration

The system SHALL allow the user to set their `initial_amount` via POST /api/bankroll/config. Only one config per user is allowed (upsert behavior).

#### Scenario: Set initial bankroll

- WHEN POST /api/bankroll/config is called with { initial_amount: 5000 }
- THEN the bankroll_config is created or updated for the user
- AND a 200 response returns the config with id, initial_amount, and updated_at

#### Scenario: Invalid initial amount

- WHEN POST /api/bankroll/config is called with initial_amount ≤ 0
- THEN a 422 response is returned with error "Initial amount must be positive"
