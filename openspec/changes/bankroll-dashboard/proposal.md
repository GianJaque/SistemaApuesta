# Proposal: Bankroll Management SaaS MVP

## Intent

Build a greenfield SaaS web application for personal bankroll management and sports/esports betting registration. Users need to track bets, monitor profit/loss, and visualize performance through dashboards and reports. The MVP establishes core domain: user authentication, bet CRUD with status lifecycle, category management, and financial KPIs.

## Scope

### In Scope
- User registration and JWT-based authentication
- Dashboard with balance, KPIs (best win, worst loss), and monthly performance chart
- Category CRUD (defaults: Fútbol, Básquet) with icon/color
- Bet registration, listing, and status transitions (PENDING → WON/LOST)
- Reports filtered by month/category/status with Excel/PDF export
- PostgreSQL database with Prisma ORM, multi-tenant data isolation per user

### Out of Scope
- Real-time notifications or WebSocket updates
- Multi-user collaboration or shared bankrolls
- Mobile native apps (web-only for MVP)
- Payment processing or real money integration
- Historical data import or CSV bulk upload
- Advanced analytics (ML predictions, trend analysis)

## Capabilities

### New Capabilities
- `user-auth`: Registration, login, JWT session management
- `bankroll-dashboard`: Balance calculation, KPIs, performance charts
- `category-management`: CRUD with defaults, icon/color support
- `bet-registration`: Bet lifecycle (create, list, status transitions)
- `reports-export`: Filtered views with Excel/PDF export

### Modified Capabilities

None — greenfield project.

## Approach

- **Frontend**: Next.js 14+ (App Router) with TypeScript, Tailwind CSS, Recharts for charts
- **Backend**: NestJS with class-validator/class-transformer for input validation
- **Database**: PostgreSQL with Prisma ORM, UUID primary keys, ENUM for bet status
- **Auth**: JWT tokens (email/password), bcrypt for password hashing
- **Multi-tenancy**: Row-level isolation via user_id foreign keys on all tables

## Affected Areas

| Area | Impact | Description |
|------|--------|-------------|
| `src/` | New | Full application source code |
| `prisma/schema.prisma` | New | Database schema definition |
| `openspec/specs/` | New | Domain specifications per capability |

## Risks

| Risk | Likelihood | Mitigation |
|------|------------|------------|
| Scope creep during MVP | High | Strict non-goals, deferred features documented |
| Prisma migration errors | Low | Use `prisma migrate dev` with backups |
| JWT security misconfiguration | Medium | Follow OWASP guidelines, httpOnly cookies |

## Rollback Plan

1. Revert all source code via git history
2. Drop PostgreSQL database and recreate from schema
3. No user data to preserve in greenfield MVP

## Dependencies

- Node.js 18+ runtime
- PostgreSQL 14+ database server
- No external API dependencies

## Success Criteria

- [ ] User can register and login with email/password
- [ ] Dashboard displays real-time balance from resolved bets
- [ ] Bet status transitions enforce PENDING → WON/LOST only
- [ ] Reports filter correctly by month/category/status
- [ ] Excel/PDF export generates valid files
- [ ] All user data is isolated (no cross-user leakage)
