# CourtSide — NBA Matchup Explorer

CourtSide is a web app for comparing NBA teams and their stats for the current 2026-2027 season. It uses React, Vite, CSS, an Express API, and PostgreSQL.

## Run the project

The app uses a Vite frontend and a separate Express/PostgreSQL backend. Start both in separate Terminal windows.

### Backend

On macOS with Homebrew, install and start PostgreSQL:

```bash
brew install postgresql@18
brew services start postgresql@18
```

Create the local database and user in `psql postgres`:

```sql
CREATE USER courtside_user WITH PASSWORD 'YOUR_LOCAL_PASSWORD';
CREATE DATABASE courtside OWNER courtside_user;
ALTER USER courtside_user CREATEDB;
\q
```

In the `server` folder, copy `.env.example` to `.env` and put the same local password in `DATABASE_URL`. Then install dependencies and create the Prisma table:

```bash
npm install
npm run db:migrate
npm run db:generate
npm run dev
```

Keep this terminal open. The API runs at `http://localhost:3001`.

### Frontend

In another Terminal window:

```bash
npm install
npm run dev
```


