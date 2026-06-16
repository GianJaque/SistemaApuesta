# Tasks: Bankroll Management SaaS MVP

## Review Workload Forecast

| Field | Value |
|-------|-------|
| Estimated changed lines | 6500-7500 |
| 400-line budget risk | High |
| Chained PRs recommended | Yes |
| Suggested split | PR 1 → PR 2 → PR 3 → PR 4 → PR 5 → PR 6 → PR 7 → PR 8 → PR 9 → PR 10 |
| Delivery strategy | ask-on-risk |
| Chain strategy | stacked-to-main |

Decision needed before apply: Yes
Chained PRs recommended: Yes
Chain strategy: stacked-to-main
400-line budget risk: High

### Suggested Work Units

| Unit | Goal | Likely PR | Notes |
|------|------|-----------|-------|
| 1 | Project setup + Prisma schema + NestJS bootstrap + health endpoint | PR 1 | Base infrastructure; all subsequent PRs depend on this |
| 2 | Auth module (backend) | PR 2 | Registration, login, refresh, JWT strategies |
| 3 | Category module (backend) | PR 3 | CRUD + default seeding; depends on auth |
| 4 | Bet module (backend) | PR 4 | CRUD + status transitions; depends on auth & category |
| 5 | Bankroll module (backend) | PR 5 | Dashboard KPIs + config; depends on bets |
| 6 | Report module (backend) | PR 6 | Filtered queries + Excel/PDF export; depends on bets |
| 7 | Frontend auth pages + API client | PR 7 | Login/register forms, fetch wrapper, auth context |
| 8 | Frontend dashboard + hooks | PR 8 | KPI cards, chart, React Query hooks |
| 9 | Frontend bets + hooks | PR 9 | Bet list, create form, status badge |
| 10 | Frontend reports + hooks | PR 10 | Report filters, export buttons |

## Phase 1: Infrastructure & Project Setup

- [x] 1.1 Create Turborepo monorepo root: `package.json`, `turbo.json`, `.gitignore`, `tsconfig.base.json`
- [x] 1.2 Create `docker-compose.yml` with PostgreSQL 14+ and pgAdmin services
- [x] 1.3 Initialize `apps/api/`: NestJS project, install dependencies (prisma, @nestjs/jwt, @nestjs/passport, passport, bcrypt, class-validator, class-transformer, cookie-parser, xlsx, pdfmake)
- [x] 1.4 Create `prisma/schema.prisma` with User, BankrollConfig, Category, Bet models and BetStatus enum
- [x] 1.5 Create `apps/api/src/main.ts`: NestJS bootstrap with CORS, validation pipe, cookie parser
- [x] 1.6 Create `apps/api/src/app.module.ts`: root module importing common modules
- [x] 1.7 Create common utilities: `http-exception.filter.ts`, `jwt-auth.guard.ts`, `current-user.decorator.ts`, `validation.pipe.ts`
- [x] 1.8 Create `apps/api/.env.example` with DATABASE_URL, JWT_SECRET, JWT_REFRESH_SECRET
- [x] 1.9 Initialize `apps/web/`: Next.js 14 App Router project, install dependencies (tailwind, shadcn/ui, recharts, react-hook-form, zod, @tanstack/react-query)
- [x] 1.10 Create `apps/web/.env.local.example` with NEXT_PUBLIC_API_URL

## Phase 2: Auth Module (Backend)

- [x] 2.1 Create `src/auth/auth.module.ts`: imports Passport, JwtModule, PrismaModule
- [x] 2.2 Create DTOs: `register.dto.ts` (email, password≥8, name), `login.dto.ts` (email, password)
- [x] 2.3 Create `src/auth/strategies/jwt.strategy.ts`: validates access token, extracts userId
- [x] 2.4 Create `src/auth/strategies/jwt-refresh.strategy.ts`: validates refresh token from cookie
- [x] 2.5 Create `src/auth/auth.service.ts`: register (hash password, create user, seed default categories), login (compare password, sign tokens), refresh (rotate refresh token)
- [x] 2.6 Create `src/auth/auth.controller.ts`: POST /register, POST /login, POST /refresh
- [x] 2.7 Test: registration success, duplicate email (409), invalid input (422)
- [x] 2.8 Test: login success, invalid credentials (401), refresh success, expired token (401)

## Phase 3: Category Module (Backend)

- [x] 3.1 Create `src/category/category.module.ts`: imports PrismaModule
- [x] 3.2 Create DTOs: `create-category.dto.ts` (name required, icon?, color?), `update-category.dto.ts`
- [x] 3.3 Create `src/category/category.service.ts`: create (unique per user), findAll (ordered by name), update (unique per user), delete (check bets existence)
- [x] 3.4 Create `src/category/category.controller.ts`: CRUD endpoints under /categories
- [x] 3.5 Test: create success, duplicate name (409), missing name (422)
- [x] 3.6 Test: list ordered, update success, delete success, delete with bets (409)

## Phase 4: Bet Module (Backend)

- [x] 4.1 Create `src/bet/bet.module.ts`: imports PrismaModule, CategoryModule
- [x] 4.2 Create DTOs: `create-bet.dto.ts` (amount>0, odds≥1.0, category_id, description?), `update-bet-status.dto.ts` (status WON/LOST)
- [x] 4.3 Create `src/bet/bet.service.ts`: create (validate category), findAll (filters, pagination), findOne, updateStatus (compute net_result), delete (only PENDING)
- [x] 4.4 Create `src/bet/bet.controller.ts`: CRUD + PATCH /:id/status
- [x] 4.5 Test: create success, invalid amount/odds (422), non-existent category (422)
- [x] 4.6 Test: status transition PENDING→WON/LOST, invalid transition (409), delete pending success, delete resolved (409)

## Phase 5: Bankroll Module (Backend)

- [x] 5.1 Create `src/bankroll/bankroll.module.ts`: imports PrismaModule, BetModule
- [x] 5.2 Create DTO: `bankroll-config.dto.ts` (initial_amount>0)
- [x] 5.3 Create `src/bankroll/bankroll.service.ts`: getConfig (or 404), upsertConfig, computeDashboard (balance, KPIs, monthly aggregation)
- [x] 5.4 Create `src/bankroll/bankroll.controller.ts`: GET /dashboard, POST /config
- [x] 5.5 Test: balance calculation with mixed statuses, monthly data, config upsert
- [x] 5.6 Test: bankroll not configured (404), invalid initial amount (422)

## Phase 6: Report Module (Backend)

- [x] 6.1 Create `src/report/report.module.ts`: imports PrismaModule
- [x] 6.2 Create `src/report/report.service.ts`: findFiltered (month, category, status, date_from, date_to), computeSummary (total_bets, total_amount, total_profit, win_rate, best_bet, worst_bet)
- [x] 6.3 Create `src/report/services/excel-export.service.ts`: generate Excel with Bets + Summary sheets using `xlsx` package
- [x] 6.4 Create `src/report/services/pdf-export.service.ts`: generate PDF with header, table, summary using `pdfmake` package
- [x] 6.5 Create `src/report/report.controller.ts`: GET /reports, GET /reports/export?format=xlsx|pdf, protected with JwtAuthGuard
- [x] 6.6 Test: report.service.spec.ts + report.controller.spec.ts (filtered report, summary stats, export content types, empty results)

## Phase 7: Frontend Auth & API Client

- [x] 7.1 Create `lib/api.ts`: fetch wrapper with JWT interceptor, token refresh logic
- [x] 7.2 Create `lib/auth-context.tsx`: AuthProvider with login, register, logout, token storage
- [x] 7.3 Create `app/(auth)/login/page.tsx`: login form with react-hook-form + zod
- [x] 7.4 Create `app/(auth)/register/page.tsx`: register form
- [x] 7.5 Create `app/layout.tsx`: root layout with AuthProvider, QueryClientProvider
- [ ] 7.6 Test: form validation, API error handling

## Phase 8: Frontend Dashboard

- [x] 8.1 Create `lib/hooks/use-dashboard.ts`: React Query hook for GET /dashboard
- [x] 8.2 Create `components/dashboard/kpi-cards.tsx`: display total_balance, total_profit, win_rate, etc.
- [x] 8.3 Create `components/dashboard/monthly-chart.tsx`: Recharts BarChart for monthly_data
- [x] 8.4 Create `app/(dashboard)/layout.tsx`: dashboard layout with sidebar
- [x] 8.5 Create `app/(dashboard)/page.tsx`: compose KPI cards + chart
- [x] 8.6 Test: component rendering, hook data fetching

## Phase 9: Frontend Bets

- [x] 9.1 Create `lib/hooks/use-bets.ts`: React Query hooks for bet CRUD
- [x] 9.2 Create `components/bets/bet-form.tsx`: react-hook-form + zod bet creation
- [x] 9.3 Create `components/bets/bet-table.tsx`: paginated table with filters
- [x] 9.4 Create `components/bets/bet-status-badge.tsx`: colored status indicator
- [x] 9.5 Create `app/(dashboard)/bets/page.tsx`: bet list with filters
- [x] 9.6 Create `app/(dashboard)/bets/new/page.tsx`: create bet form
- [x] 9.7 Test: form submission, status transition UI, pagination

## Phase 10: Frontend Reports

- [x] 10.1 Create `lib/hooks/use-reports.ts`: React Query hook for report data (useCategories already in use-bets.ts)
- [x] 10.2 Create `components/reports/report-filters.tsx`: month/category/status/date filters
- [x] 10.3 Create `components/reports/export-buttons.tsx`: Excel/PDF download triggers
- [x] 10.4 Create `app/(dashboard)/reports/page.tsx`: report view with filters, summary stats, results table, and export
- [ ] 10.5 Test: filter application, export download

## Phase 11: Integration & Polish

- [x] 11.1 Verify end-to-end flow: register → login → set bankroll → create bet → resolve → dashboard → export
- [x] 11.2 Ensure data isolation across all endpoints (user A cannot see user B data)
- [x] 11.3 Add error handling and loading states to frontend
- [x] 11.4 Update README with setup instructions and environment variables
