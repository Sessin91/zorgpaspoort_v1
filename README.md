# Het ZorgPaspoort

**Universal Competence Ledger (UCL)** - A Decentralized Competence Validation System

## Overview

Het ZorgPaspoort solves the problem that paper diplomas and static PDFs don't guarantee current competency in healthcare. The system builds a living, digital portfolio where every medical action is a verifiable data point with an expiration date.

The architecture is sector-agnostic ("Build for Healthcare, Architecture for the World") - the same engine can be used for Aviation, Construction, or other sectors by changing only JSON configuration.

## Core Principles

- **User-Centric Ownership**: The professional owns their own data, not the organization
- **Append-Only Ledger**: The evidence_ledger is the legal truth. No UPDATE or DELETE possible
- **Sector-Agnostic**: No hardcoded healthcare terms in the core. Everything configurable via JSON
- **Local-First**: Offline support is an architecture choice, not an afterthought
- **Config Injection**: New sectors can be injected without backend or mobile app redeployment

## Tech Stack

### Backend
- **Runtime**: Node.js
- **Framework**: NestJS (strict modular architecture)
- **ORM**: TypeORM (Data Mapper pattern)
- **API Spec**: OpenAPI auto-generation via @nestjs/swagger
- **Realtime**: WebSocket gateway

### Frontend
- **Web Dashboard**: React 18 + Vite
- **State Management**: TanStack Query (React Query)
- **Client Generation**: Orval (auto-generated hooks from OpenAPI)
- **Mobile**: React Native / Flutter with local-first DB

### Database
- **Engine**: PostgreSQL 15+
- **Management**: pgAdmin 4
- **Migrations**: TypeORM Migrations
- **Multi-tenancy**: Single database with Row-Level Security (RLS)

### Infrastructure
- **Containerization**: Docker Compose
- **Services**: PostgreSQL, pgAdmin, API

## Quick Start

### Prerequisites
- Node.js 18+
- Docker & Docker Compose
- npm

### Setup

```bash
# Clone the repository
git clone <repository-url>
cd zorgpaspoort_v1

# Run the setup script
chmod +x init.sh
./init.sh

# Or start only Docker services
./init.sh --docker-only

# Or only install dependencies
./init.sh --deps-only
```

### Environment Variables

Copy `.env.example` to `.env` and configure:

```env
# Database
DB_USER=zorgpaspoort
DB_PASSWORD=your_password
DATABASE_HOST=localhost
DATABASE_PORT=5432
DATABASE_NAME=zorgpaspoort_db

# JWT
JWT_SECRET=your_secret_key
JWT_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d

# API
API_PORT=3000
```

### Development

```bash
# Start all services
npm run dev

# Start only API
npm run dev:api

# Start only Web Dashboard
npm run dev:web

# Run tests
npm run test

# Run linting
npm run lint
```

## Project Structure

```
zorgpaspoort_v1/
├── apps/
│   ├── api/                 # NestJS Backend
│   │   ├── src/
│   │   │   ├── modules/     # Feature modules
│   │   │   ├── common/      # Shared utilities
│   │   │   └── main.ts
│   │   └── package.json
│   ├── web/                 # React Web Dashboard
│   │   ├── src/
│   │   │   ├── components/
│   │   │   ├── pages/
│   │   │   └── api/         # Generated API client
│   │   └── package.json
│   └── mobile/              # React Native / Flutter
├── packages/
│   └── shared/              # Shared types/utils
├── docker-compose.yml
├── turbo.json               # Monorepo config
├── init.sh                  # Setup script
└── README.md
```

## API Documentation

When running, API documentation is available at:
- Swagger UI: http://localhost:3000/api/docs
- OpenAPI JSON: http://localhost:3000/api/docs-json

## Key Features

### For Professionals (Mobile App)
- Evidence upload (documents, peer verification, geo check-in)
- Offline-first with sync queue
- Competence dashboard with expiry tracking
- Profile sharing via QR code

### For Validators
- Pending validations queue
- Evidence review with re-authentication
- Approval/rejection workflow

### For Organizations (Web Dashboard)
- Team compliance matrix
- Function profile management
- Expiry alerts
- Gap analysis

## Database Schema

### Core Tables
- `identities` - User profiles with sector-specific context
- `evidence_ledger` - Append-only record of all evidence (immutable)
- `competence_states` - Materialized current status cache
- `competence_definitions` - Library of competences with validation rules
- `organizations` / `teams` / `org_memberships` - Multi-tenant structure
- `function_profiles` - Required competences per role

## Security

- JWT + Refresh Token authentication
- Biometric re-auth for sensitive operations
- Max 3 devices per user (FIFO revocation)
- Row-Level Security for multi-tenancy
- Rate limiting on all endpoints
- Hash-based fraud detection

## License

Proprietary - All rights reserved

## Contact

For support or inquiries, contact admin@zorgpaspoort.nl
