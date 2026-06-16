# Bankroll Management Dashboard

A full-stack SaaS application for tracking betting bankroll performance. Built with NestJS, Next.js, PostgreSQL, and Prisma.

## Features

- **User Authentication**: Register, login, JWT-based session management with refresh tokens
- **Bankroll Configuration**: Set and track your initial bankroll amount
- **Bet Management**: Create, list, filter, and resolve bets with status tracking (Pending/Won/Lost)
- **Dashboard**: Real-time KPIs (balance, profit, win rate, best/worst bets) and monthly performance charts
- **Reports & Export**: Filtered reports with Excel and PDF export capabilities
- **Data Isolation**: Multi-user support with row-level security — each user sees only their own data

## Tech Stack

### Backend
- **Runtime**: Node.js
- **Framework**: NestJS
- **ORM**: Prisma
- **Database**: PostgreSQL 14+
- **Authentication**: JWT (access + refresh tokens)
- **Validation**: class-validator + class-transformer
- **Export**: xlsx (Excel), pdfmake (PDF)

### Frontend
- **Framework**: Next.js 14 (App Router)
- **UI**: Tailwind CSS + shadcn/ui components
- **State Management**: React Query (TanStack Query) + React Context
- **Forms**: react-hook-form + Zod validation
- **Charts**: Recharts

### Infrastructure
- **Monorepo**: Turborepo
- **Containerization**: Docker + Docker Compose
- **Database**: PostgreSQL (Docker)

## Prerequisites

- Node.js 18+ (recommended: 20 LTS)
- npm 9+
- Docker & Docker Compose
- Git

## Setup Instructions

### 1. Clone the repository

```bash
git clone <repository-url>
cd Sistema_De_Apuestas
```

### 2. Install dependencies

```bash
npm install
```

### 3. Start PostgreSQL

```bash
docker-compose up -d
```

This starts PostgreSQL on port 5432 and pgAdmin on port 5050.

### 4. Configure environment variables

```bash
# Backend
cp apps/api/.env.example apps/api/.env

# Frontend
cp apps/web/.env.local.example apps/web/.env.local
```

Edit `apps/api/.env` with your database credentials:

```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/bankroll_db?schema=public"
JWT_SECRET="your-super-secret-jwt-key-change-in-production"
JWT_REFRESH_SECRET="your-refresh-secret-key-change-in-production"
JWT_EXPIRATION="15m"
JWT_REFRESH_EXPIRATION="7d"
```

Edit `apps/web/.env.local`:

```env
NEXT_PUBLIC_API_URL="http://localhost:3001"
```

### 5. Run database migrations

```bash
cd apps/api
npx prisma migrate dev
```

### 6. Start development servers

```bash
# From root directory
npm run dev
```

Or start individually:

```bash
# Backend (port 3001)
cd apps/api
npm run start:dev

# Frontend (port 3000)
cd apps/web
npm run dev
```

### 7. Access the application

- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:3001
- **pgAdmin**: http://localhost:5050 (email: admin@admin.com, password: admin)

## Environment Variables

### Backend (apps/api/.env)

| Variable | Description | Default |
|----------|-------------|---------|
| `DATABASE_URL` | PostgreSQL connection string | - |
| `JWT_SECRET` | Secret for access tokens | - |
| `JWT_REFRESH_SECRET` | Secret for refresh tokens | - |
| `JWT_EXPIRATION` | Access token expiry | `15m` |
| `JWT_REFRESH_EXPIRATION` | Refresh token expiry | `7d` |

### Frontend (apps/web/.env.local)

| Variable | Description | Default |
|----------|-------------|---------|
| `NEXT_PUBLIC_API_URL` | Backend API URL | `http://localhost:3001` |

## API Endpoints

### Authentication

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/auth/register` | Register new user | No |
| POST | `/auth/login` | Login user | No |
| POST | `/auth/refresh` | Refresh access token | Cookie |

### Bankroll

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/bankroll/config` | Set/update initial bankroll | Yes |
| GET | `/bankroll/dashboard` | Get dashboard KPIs | Yes |

### Categories

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/categories` | List user categories | Yes |
| POST | `/categories` | Create category | Yes |
| PUT | `/categories/:id` | Update category | Yes |
| DELETE | `/categories/:id` | Delete category | Yes |

### Bets

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/bets` | List bets (paginated, filterable) | Yes |
| POST | `/bets` | Create bet | Yes |
| GET | `/bets/:id` | Get bet details | Yes |
| PATCH | `/bets/:id/status` | Resolve bet (Won/Lost) | Yes |
| DELETE | `/bets/:id` | Delete pending bet | Yes |

### Reports

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/reports` | Get filtered report | Yes |
| GET | `/reports/export` | Export report (xlsx/pdf) | Yes |

## Project Structure

```
Sistema_De_Apuestas/
├── apps/
│   ├── api/                          # NestJS backend
│   │   ├── prisma/
│   │   │   └── schema.prisma         # Database schema
│   │   ├── src/
│   │   │   ├── auth/                 # Authentication module
│   │   │   ├── bankroll/             # Bankroll module
│   │   │   ├── bet/                  # Bet module
│   │   │   ├── category/             # Category module
│   │   │   ├── common/               # Guards, decorators, pipes
│   │   │   ├── prisma/               # Prisma service
│   │   │   └── report/               # Report module
│   │   └── .env.example
│   └── web/                          # Next.js frontend
│       ├── src/
│       │   ├── app/
│       │   │   ├── (auth)/           # Login, register pages
│       │   │   └── (dashboard)/      # Dashboard, bets, reports pages
│       │   ├── components/           # React components
│       │   └── lib/                  # Hooks, API client, utils
│       └── .env.local.example
├── openspec/                         # SDD artifacts
├── docker-compose.yml                # PostgreSQL + pgAdmin
├── package.json                      # Root workspace config
├── turbo.json                        # Turborepo pipeline
└── tsconfig.base.json                # Shared TypeScript config
```

## Usage Flow

1. **Register** a new account
2. **Login** with your credentials
3. **Setup Bankroll** — enter your initial bankroll amount
4. **Create Bets** — add bets with amount, odds, and category
5. **Resolve Bets** — mark bets as Won or Lost
6. **View Dashboard** — track KPIs and monthly performance
7. **Generate Reports** — filter and export your betting data

## Development

### Running Tests

```bash
# Backend tests
cd apps/api
npm run test

# Frontend build check
cd apps/web
npm run build
```

### Building for Production

```bash
npm run build
```

## License

MIT
