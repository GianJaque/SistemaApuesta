# Design: Bankroll Dashboard

## Technical Approach

Full-stack SaaS application with monorepo structure. NestJS backend with hexagonal architecture (ports & adapters), PostgreSQL via Prisma ORM, Next.js 14 App Router frontend. JWT-based auth with row-level data isolation enforced at the service layer. All 5 spec modules map to discrete NestJS modules with controller → service → repository (Prisma) flow.

## Architecture Decisions

### Decision: Monorepo Structure

**Choice**: Turborepo monorepo with `apps/web` (Next.js) and `apps/api` (NestJS)
**Alternatives**: Separate repos, NX monorepo
**Rationale**: Shared TypeScript types (DTOs, interfaces) between frontend and backend. Turborepo is lightweight, fast, and well-supported by both frameworks. NX adds unnecessary complexity for this scale.

### Decision: Backend Architecture Pattern

**Choice**: Hexagonal (Ports & Adapters) inside NestJS modules
**Alternatives**: Flat service/controller, CQRS
**Rationale**: Config rule requires hexagonal. Each module exposes a port (interface), Prisma implements the adapter. Enables testability — mock ports for unit tests without DB.

### Decision: Auth Strategy

**Choice**: JWT access token (15min) + httpOnly refresh cookie (7d) with rotation
**Alternatives**: Session-based, opaque tokens
**Rationale**: Stateless auth scales horizontally. Refresh token rotation limits replay attacks. httpOnly cookie prevents XSS theft of refresh token.

### Decision: Frontend State Management

**Choice**: React Query (TanStack Query) for server state, React Context for auth
**Alternatives**: Zustand, Redux, SWR
**Rationale**: React Query handles caching, refetching, and optimistic updates out of the box. Auth state is small (token + user) — Context suffices. No global client state needed.

### Decision: Export Generation

**Choice**: Server-side generation (xlsx library + pdfmake) in NestJS
**Alternatives**: Client-side generation (SheetJS, jsPDF)
**Rationale**: Server-side keeps dependencies off the bundle, handles large datasets without blocking the UI, and ensures consistent output across browsers.

## Data Flow

### Auth Flow

```
Register ──→ POST /api/auth/register
  │            │
  │            ├── bcrypt hash password
  │            ├── Prisma: create User
  │            ├── Prisma: seed 2 default categories
  │            └── Return 201 { id, email, name }
  │
Login ────→ POST /api/auth/login
  │            │
  │            ├── bcrypt.compare password
  │            ├── jwt.sign access token (15min)
  │            ├── jwt.sign refresh token (7d)
  │            ├── Set-Cookie: refresh_token (httpOnly, secure, sameSite=strict)
  │            └── Return 200 { access_token, token_type: "Bearer" }
  │
Refresh ──→ POST /api/auth/refresh
             │
             ├── Read refresh_token from cookie
             ├── jwt.verify → extract userId
             ├── Rotate: invalidate old, sign new refresh token
             └── Return 200 { access_token }
```

### Bet Creation Flow

```
Form (react-hook-form + zod)
  │
  ├── Validate: amount > 0, odds >= 1.0, category_id exists
  │
  └── POST /api/bets { amount, odds, category_id, description }
        │
        ├── JwtAuthGuard → extract userId
        ├── Validate category belongs to user
        ├── Prisma: create Bet (status=PENDING, net_result=0)
        ├── Return 201 { id, amount, odds, status, net_result, ... }
        │
        └── React Query: invalidate "bets" query → refetch list
```

### Dashboard Data Flow

```
GET /api/dashboard
  │
  ├── JwtAuthGuard → userId
  ├── Prisma: findUnique bankroll_config (initial_amount)
  ├── Prisma: aggregate bets (WON/LOST sum, counts, max/min)
  ├── Prisma: groupBy month → last 12 months profit
  │
  └── Return { total_balance, total_profit, total_bets,
               resolved_bets, win_rate, best_win, worst_loss,
               monthly_data: [{ month, profit }] }

React Query "dashboard"
  │
  ├── useQuery → fetch /api/dashboard
  ├── Cache: staleTime 30s
  │
  └── Recharts <BarChart> ← monthly_data
      shadcn <Card> ← KPIs
```

### Export Flow

```
GET /api/reports/export?format=xlsx&month=2026-01&category_id=cat-1
  │
  ├── JwtAuthGuard → userId
  ├── Apply filters to Prisma query
  ├── Compute summary stats
  │
  ├── if format=xlsx:
  │     ├── xlsx: create workbook → "Bets" sheet + "Summary" sheet
  │     └── Return binary (Content-Type: application/vnd.openxmlformats...)
  │
  └── if format=pdf:
        ├── pdfmake: header + table + summary
        └── Return binary (Content-Type: application/pdf)

Frontend: <a href={blobUrl} download> triggers browser download
```

## File Changes

### Backend (apps/api/)

| File | Action | Description |
|------|--------|-------------|
| `prisma/schema.prisma` | Create | 4 tables: User, BankrollConfig, Category, Bet |
| `src/main.ts` | Create | NestJS bootstrap, CORS, validation pipe, cookie parser |
| `src/app.module.ts` | Create | Root module importing Auth, Bankroll, Category, Bet, Report |
| `src/common/filters/http-exception.filter.ts` | Create | Global error normalization |
| `src/common/guards/jwt-auth.guard.ts` | Create | JWT validation guard |
| `src/common/decorators/current-user.decorator.ts` | Create | @CurrentUser() param decorator |
| `src/common/pipes/validation.pipe.ts` | Create | Global Zod/class-validator pipe config |
| `src/auth/auth.module.ts` | Create | Auth module |
| `src/auth/auth.controller.ts` | Create | POST /register, /login, /refresh |
| `src/auth/auth.service.ts` | Create | Register, login, refresh logic |
| `src/auth/dto/register.dto.ts` | Create | Email, password, name validation |
| `src/auth/dto/login.dto.ts` | Create | Email, password validation |
| `src/auth/strategies/jwt.strategy.ts` | Create | Passport JWT strategy (access token) |
| `src/auth/strategies/jwt-refresh.strategy.ts` | Create | Passport JWT strategy (refresh token) |
| `src/bankroll/bankroll.module.ts` | Create | Bankroll module |
| `src/bankroll/bankroll.controller.ts` | Create | GET /dashboard, POST /config |
| `src/bankroll/bankroll.service.ts` | Create | Balance calc, KPIs, monthly aggregation |
| `src/bankroll/dto/bankroll-config.dto.ts` | Create | initial_amount validation |
| `src/category/category.module.ts` | Create | Category module |
| `src/category/category.controller.ts` | Create | CRUD /categories |
| `src/category/category.service.ts` | Create | CRUD logic, default seeding |
| `src/category/dto/create-category.dto.ts` | Create | Name, icon?, color? validation |
| `src/bet/bet.module.ts` | Create | Bet module |
| `src/bet/bet.controller.ts` | Create | CRUD + PATCH /status |
| `src/bet/bet.service.ts` | Create | Create, list, status transition, delete |
| `src/bet/dto/create-bet.dto.ts` | Create | Amount, odds, category_id, description? |
| `src/bet/dto/update-bet-status.dto.ts` | Create | Status enum (WON/LOST) |
| `src/report/report.module.ts` | Create | Report module |
| `src/report/report.controller.ts` | Create | GET /reports, GET /reports/export |
| `src/report/report.service.ts` | Create | Filtered queries, summary stats |
| `src/report/services/excel-export.service.ts` | Create | xlsx generation |
| `src/report/services/pdf-export.service.ts` | Create | pdfmake generation |

### Frontend (apps/web/)

| File | Action | Description |
|------|--------|-------------|
| `app/layout.tsx` | Create | Root layout with AuthProvider |
| `app/(auth)/login/page.tsx` | Create | Login form |
| `app/(auth)/register/page.tsx` | Create | Register form |
| `app/(dashboard)/layout.tsx` | Create | Dashboard layout with sidebar |
| `app/(dashboard)/page.tsx` | Create | Dashboard home (KPIs + chart) |
| `app/(dashboard)/bets/page.tsx` | Create | Bet list with filters |
| `app/(dashboard)/bets/new/page.tsx` | Create | Create bet form |
| `app/(dashboard)/reports/page.tsx` | Create | Reports with export buttons |
| `lib/api.ts` | Create | Axios/fetch wrapper with JWT interceptor |
| `lib/auth-context.tsx` | Create | AuthContext provider |
| `lib/hooks/use-dashboard.ts` | Create | React Query hook for dashboard |
| `lib/hooks/use-bets.ts` | Create | React Query hooks for bets CRUD |
| `lib/hooks/use-categories.ts` | Create | React Query hooks for categories |
| `components/ui/` | Create | shadcn/ui components (Button, Card, Input, Select, Dialog, Table) |
| `components/dashboard/kpi-cards.tsx` | Create | KPI display cards |
| `components/dashboard/monthly-chart.tsx` | Create | Recharts BarChart |
| `components/bets/bet-form.tsx` | Create | react-hook-form + zod bet creation |
| `components/bets/bet-table.tsx` | Create | Paginated bet list table |
| `components/bets/bet-status-badge.tsx` | Create | Status indicator component |
| `components/reports/report-filters.tsx` | Create | Month/category/status filters |
| `components/reports/export-buttons.tsx` | Create | Excel/PDF download triggers |

### Infrastructure

| File | Action | Description |
|------|--------|-------------|
| `docker-compose.yml` | Create | PostgreSQL + pgAdmin services |
| `apps/api/.env.example` | Create | DATABASE_URL, JWT_SECRET, JWT_REFRESH_SECRET |
| `apps/web/.env.local.example` | Create | NEXT_PUBLIC_API_URL |
| `turbo.json` | Create | Turborepo pipeline config |
| `package.json` | Create | Root workspace config |
| `apps/api/package.json` | Create | NestJS dependencies |
| `apps/web/package.json` | Create | Next.js dependencies |

## Interfaces / Contracts

### Prisma Schema

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

model User {
  id        String   @id @default(uuid())
  email     String   @unique
  password  String
  name      String
  createdAt DateTime @default(now()) @map("created_at")
  updatedAt DateTime @updatedAt @map("updated_at")

  bankrollConfig BankrollConfig?
  categories     Category[]
  bets           Bet[]

  @@map("users")
}

model BankrollConfig {
  id            String   @id @default(uuid())
  initialAmount Decimal  @default(0) @map("initial_amount") @db.Decimal(12, 2)
  userId        String   @unique @map("user_id")
  createdAt     DateTime @default(now()) @map("created_at")
  updatedAt     DateTime @updatedAt @map("updated_at")

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@map("bankroll_configs")
}

model Category {
  id        String   @id @default(uuid())
  name      String
  icon      String?
  color     String?
  userId    String   @map("user_id")
  createdAt DateTime @default(now()) @map("created_at")
  updatedAt DateTime @updatedAt @map("updated_at")

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)
  bets Bet[]

  @@unique([userId, name])
  @@map("categories")
}

model Bet {
  id          String   @id @default(uuid())
  amount      Decimal  @db.Decimal(10, 2)
  odds        Decimal  @db.Decimal(5, 2)
  status      BetStatus @default(PENDING)
  netResult   Decimal  @default(0) @map("net_result") @db.Decimal(12, 2)
  description String?
  categoryId  String   @map("category_id")
  userId      String   @map("user_id")
  createdAt   DateTime @default(now()) @map("created_at")
  updatedAt   DateTime @updatedAt @map("updated_at")

  user     User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  category Category @relation(fields: [categoryId], references: [id], onDelete: Restrict)

  @@index([userId, status])
  @@index([userId, categoryId])
  @@map("bets")
}

enum BetStatus {
  PENDING
  WON
  LOST
}
```

### API Response Contracts

```typescript
// Auth
interface RegisterResponse { id: string; email: string; name: string; created_at: string }
interface LoginResponse { access_token: string; token_type: "Bearer" }
interface RefreshResponse { access_token: string }

// Dashboard
interface DashboardResponse {
  total_balance: number
  total_profit: number
  total_bets: number
  resolved_bets: number
  win_rate: number
  best_win: number | null
  worst_loss: number | null
  monthly_data: Array<{ month: string; profit: number }>
}

// Bets
interface BetResponse {
  id: string; amount: number; odds: number; status: "PENDING"|"WON"|"LOST"
  net_result: number; description: string | null; category_id: string
  created_at: string
}
interface PaginatedBetsResponse {
  data: BetResponse[]; total_count: number; page: number; limit: number
}

// Categories
interface CategoryResponse {
  id: string; name: string; icon: string | null; color: string | null; created_at: string
}

// Reports
interface ReportSummary {
  total_bets: number; resolved_bets: number; total_profit: number
  win_rate: number; average_odds: number; average_amount: number
}
interface ReportResponse { data: BetResponse[]; summary: ReportSummary }
```

### Error Response Contract

```typescript
interface ErrorResponse {
  statusCode: number
  message: string | string[]
  error: string
}
```

## Testing Strategy

| Layer | What to Test | Approach |
|-------|-------------|----------|
| Unit | Services (business logic, calculations) | Jest + mocked Prisma client |
| Unit | DTOs (validation schemas) | Jest + class-validator |
| Integration | Controller → Service → Prisma | Supertest + test DB (Docker) |
| Integration | Auth flow (register → login → refresh) | Supertest with full NestJS app |
| E2E | Complete user flows | Playwright (dashboard, bet creation, export) |
| Frontend | Components render correctly | React Testing Library |
| Frontend | Hooks return correct data | MSW (Mock Service Worker) |

### Key Test Cases

- Balance calculation: mix of WON/LOST/PENDING bets (spec scenarios)
- Net result: WON = amount × (odds - 1), LOST = -amount
- Status transitions: PENDING → WON/LOST only; reject invalid
- Category deletion: block if bets exist (RESTRICT)
- Data isolation: user A cannot access user B data
- Export: correct Content-Type, valid file structure

## Migration / Rollout

No migration required — greenfield. Prisma migrations will be version-controlled from day 1.

**Seed strategy**: Default categories (Fútbol, Básquet) created in auth service after user registration, not in a seed script. Ensures each user always gets their own isolated defaults.

**Environment setup**:
```bash
docker-compose up -d          # PostgreSQL + pgAdmin
cd apps/api && npx prisma migrate dev
cd apps/api && npm run start:dev
cd apps/web && npm run dev
```

## Open Questions

- [ ] Should refresh token rotation be implemented with a token family (detect reuse) or simple rotation?
- [ ] Is pgAdmin needed in docker-compose or just PostgreSQL?
- [ ] Should the frontend use `fetch` with a wrapper or Axios? (Recommendation: native fetch with wrapper for simplicity)
