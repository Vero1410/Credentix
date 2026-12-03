# Credentix

Credentix is a database-backed digital certificate verification platform. Certificate integrity will use SHA-256 hashes; the project does not use blockchain.

## Project structure

- `client/` — React, Vite, and Tailwind CSS 4 frontend
- `server/src/` — Express API, routes, and Prisma client
- `server/prisma/` — PostgreSQL data model and migrations

## Local setup

### Frontend

```powershell
cd client
npm install
npm run dev
```

Tailwind CSS 4 is integrated through `@tailwindcss/vite` and imported in `src/index.css`.

### Backend and database

Install PostgreSQL and create an empty database named `credentix`. Then configure and start the API:

```powershell
cd server
npm install
Copy-Item .env.example .env
```

Edit `server/.env` and set `DATABASE_URL` to the PostgreSQL credentials for your local database. Then run:

```powershell
npm run db:generate
npm run db:migrate
npm run dev
```

The API health endpoint is `http://localhost:3000/api/health`. Set `CLIENT_ORIGIN` in `server/.env` if the frontend is served from a different origin.

The Prisma schema contains `Organization`, `Certificate`, `VerificationLog`, and `RevocationLog`. Each certificate has a required organization owner and a globally unique certificate ID. The initial SQL migration is generated in `server/prisma/migrations/`; it is not applied until `npm run db:migrate` succeeds against your configured database. Application-level access must still scope certificate operations to the authenticated organization when authorization is implemented.

The API currently includes only a health route. Authentication and certificate workflows are intentionally left for subsequent implementation.
