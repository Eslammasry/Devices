# AMANAH – Charity Warehouse Management System

**Tagline:** *Managing Resources, Supporting Lives.*

AMANAH is a bilingual (**Arabic RTL** default + **English LTR**) mobile-first warehouse management system built for a non-profit charitable organization (Al-Gam'eya Al-Shareya) to track medical equipment and essential supplies without prices, sales, or financial clutter.

---

## Features

- **Three Clear Sections**:
  - **Dashboard (الرئيسية)**: Total product types, total warehouse items, recently updated products, and latest activity.
  - **Inventory (المخزن)**: Responsive product cards, search by name, category filter, instant `(+)` / `(-)` quantity adjustments (never negative), add, edit, and delete with confirmation.
  - **Activity Log (سجل النشاط)**: Records every addition, edit, quantity increase/decrease, and deletion with timestamp and employee name.
- **Authentication**:
  - First-run administrator setup or environment-configured admin account.
  - Password hashing with `crypto.scrypt` + timing-safe verification.
  - Admin-only staff account creation (no public registration).
  - Optional Google Sign-In via Firebase Auth.
- **Database**: PostgreSQL with Drizzle ORM (`users`, `products`, `activity_logs`).

---

## Local Setup on Windows (VS Code)

### 1. Install Prerequisites

1. **Node.js (v20 LTS or v22 LTS)**: Download and install from [https://nodejs.org](https://nodejs.org).
2. **PostgreSQL (v15 or v16+)**: Download and install from [https://www.postgresql.org/download/windows/](https://www.postgresql.org/download/windows/). Remember the `postgres` superuser password you set during installation.

### 2. Download & Install Dependencies

Open the project folder in **VS Code**, open the integrated terminal (`Ctrl + ~`), and run:

```bash
npm install
```

### 3. Create the Local PostgreSQL Database

Open **pgAdmin** or **SQL Shell (psql)** and run:

```sql
CREATE DATABASE amanah_warehouse;
CREATE USER amanah_user WITH PASSWORD 'your_strong_password';
GRANT ALL PRIVILEGES ON DATABASE amanah_warehouse TO amanah_user;
\c amanah_warehouse
GRANT ALL ON SCHEMA public TO amanah_user;
```

### 4. Configure Environment Variables

Copy `.env.example` to `.env` in the project root:

```powershell
copy .env.example .env
```

Edit `.env` with your local PostgreSQL credentials:

```env
SQL_HOST=localhost
SQL_DB_NAME=amanah_warehouse
SQL_USER=amanah_user
SQL_PASSWORD=your_strong_password
SQL_ADMIN_USER=postgres
SQL_ADMIN_PASSWORD=your_postgres_superuser_password

# Optional initial administrator credentials (or leave blank to set up in the browser)
ADMIN_USERNAME=admin
ADMIN_PASSWORD=change_this_password

APP_URL=http://localhost:3000
```

### 5. Initialize the Database & Seed Initial Products

Push the Drizzle schema to PostgreSQL and seed the 2 initial medical products (`Oxygen Cylinder` / `أنبوبة أكسجين` and `Medical Wheelchair` / `كرسي طبي متحرك`):

```bash
npm run db:push
npm run db:seed
```

### 6. Run Locally

For development (Express API + Vite frontend on `http://localhost:3000`):

```bash
npm run dev
```

For production preview locally:

```bash
npm run build
npm start
```

Open `http://localhost:3000` in your browser or on your mobile phone on the same Wi-Fi network using your computer's local IP.

---

## Database Backup & Restore

### Export a Backup (`pg_dump`)

```bash
pg_dump -U postgres -h localhost -d amanah_warehouse -F c -f amanah_backup.dump
```

Or plain SQL format:

```bash
pg_dump -U postgres -h localhost -d amanah_warehouse > amanah_backup.sql
```

### Restore from Backup (`pg_restore` / `psql`)

From `.dump` file:

```bash
pg_restore -U postgres -h localhost -d amanah_warehouse --clean --if-exists amanah_backup.dump
```

From `.sql` file:

```bash
psql -U postgres -h localhost -d amanah_warehouse -f amanah_backup.sql
```

---

## Deployment (via GitHub + Render / Railway / Cloud Run)

> **Note on GitHub Pages:** GitHub Pages only hosts static HTML/JS websites and cannot run the Node.js/Express server or PostgreSQL database. To deploy from GitHub, push this repository to GitHub and connect it to a Node.js + PostgreSQL host such as **Render** or **Railway**.

1. Push the project to a private or public **GitHub** repository.
2. Create a PostgreSQL database (on Render, Railway, Neon, or Cloud SQL).
3. Connect the GitHub repository to a Web Service on **Render** or **Railway**:
   - **Build Command:** `npm install && npm run build`
   - **Start Command:** `npm start`
   - Set environment variables: `NODE_ENV=production`, `SQL_HOST`, `SQL_DB_NAME`, `SQL_USER`, `SQL_PASSWORD`, `SQL_ADMIN_USER`, `SQL_ADMIN_PASSWORD`, `APP_URL`.
4. Run `npm run db:push` once against the production database so tables are created.

