# Reports & Export Specification

## Purpose

Defines filtered report views and file export (Excel/PDF) for the user's betting data. All reports are scoped to the authenticated user.

## Requirements

### Requirement: Filtered Report View

The system SHALL provide a report endpoint that returns bet data filtered by month (YYYY-MM), category_id, and/or status. Multiple filters MUST be combinable (AND logic).

#### Scenario: Filter by month

- GIVEN user has bets across January and March 2026
- WHEN GET /api/reports?month=2026-01 is called
- THEN only January 2026 bets are returned with a summary (total bets, total profit, win rate)

#### Scenario: Filter by category and status

- WHEN GET /api/reports?category_id=cat-1&status=WON is called
- THEN only WON bets in that category are returned

#### Scenario: No matching bets

- WHEN GET /api/reports?month=2099-01 is called
- THEN a 200 response returns an empty list with summary totals = 0

### Requirement: Report Summary Statistics

Each report response SHALL include a summary section with: total_bets, resolved_bets, total_profit (SUM of net_result), win_rate, average_odds, and average_amount.

#### Scenario: Summary with data

- GIVEN user has 10 resolved bets in the filtered range
- WHEN the report is generated
- THEN the summary includes accurate totals, win_rate, and averages

#### Scenario: Summary with no data

- WHEN a report returns 0 bets
- THEN the summary has total_bets = 0, total_profit = 0, win_rate = 0, averages = 0

### Requirement: Excel Export

The system SHALL generate an Excel (.xlsx) file for a given filter set. The file SHALL contain a "Bets" sheet with columns: Date, Category, Description, Amount, Odds, Status, Net Result. A "Summary" sheet SHALL include the report summary statistics.

#### Scenario: Export to Excel

- GIVEN user has 25 bets matching filter month=2026-01
- WHEN GET /api/reports/export?format=xlsx&month=2026-01 is called
- THEN a 200 response returns a valid .xlsx file with Content-Type: application/vnd.openxmlformats-officedocument.spreadsheetml.sheet
- AND the file contains a "Bets" sheet with 25 rows and a "Summary" sheet

#### Scenario: Export empty result

- WHEN GET /api/reports/export?format=xlsx&month=2099-01 is called
- THEN a valid .xlsx file is returned with an empty Bets sheet and summary totals = 0

### Requirement: PDF Export

The system SHALL generate a PDF file for a given filter set. The PDF SHALL include a header with the report title and date range, a table of bets, and a summary section with statistics.

#### Scenario: Export to PDF

- GIVEN user has 10 bets matching the filter
- WHEN GET /api/reports/export?format=pdf&month=2026-01 is called
- THEN a 200 response returns a valid PDF file with Content-Type: application/pdf
- AND the PDF contains a header, bet table, and summary section

#### Scenario: Export empty result to PDF

- WHEN GET /api/reports/export?format=pdf&month=2099-01 is called
- THEN a valid PDF is returned with no bet rows and summary totals = 0

### Requirement: Export Data Isolation

All report queries and exports MUST be scoped to the authenticated user. Cross-user data MUST NOT appear in any report or export.

#### Scenario: Isolated export

- GIVEN user A and user B both have bets
- WHEN user A exports a report
- THEN the file contains only user A's bets
