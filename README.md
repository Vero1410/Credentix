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

The Prisma schema contains organization-scoped certificates, verification and revocation logs, and uploaded-document metadata. Apply schema changes with the additive migrations in `server/prisma/migrations/`; `npm run db:migrate` applies them to your configured database.

The authenticated document upload endpoint is `POST /api/documents` and accepts a multipart `document` field containing a PDF, PNG, or JPEG up to 10 MB. Files are signature-checked, stored under `server/var/document-uploads/` outside publicly served assets, and associated with the authenticated organization. The response indicates that the document is awaiting analysis; OCR and authenticity checks are not part of this phase.
