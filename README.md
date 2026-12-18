# SunShare – Community Renewable Energy Exchange

> **Make local clean-energy generation and sharing more visible.**  
> *TechForChange Hackathon 2026 Educational Prototype*

> **Educational Prototype Disclaimer:** SunShare is an educational community visibility and coordination platform. It does **not** execute real electricity trading, physical power transfers, grid dispatch, live smart-meter integration, or legally settled energy transactions. Self-consumption figures, avoided CO₂ emissions, and Solar Window recommendations are clearly labelled educational estimates. Seeded demonstration records are synthetic demo values, not verified real-world meter telemetry.

---

## Demo Accounts & Seeding Setup (Development / Demo Only)

To enable idempotent demo seeding in your local development/demo environment (`backend/.env`), configure:

```properties
APP_SEED_ENABLED=true
APP_SEED_DEMO_ENABLED=true
SEED_COORDINATOR_EMAIL=coordinator@sunshare.org
SEED_COORDINATOR_PASSWORD=12345678
SEED_DEMO_PASSWORD=12345678
```

### How Seeding Works

1. `DataSeeder` runs only when `APP_SEED_ENABLED=true` (and seeds the full demonstration dataset when `APP_SEED_DEMO_ENABLED=true`).
2. All passwords are hashed at startup using the Spring Security `BCryptPasswordEncoder`.
3. Seeding is **strictly idempotent** and **never deletes or overwrites existing user rows or database data**:
   - Accounts are looked up by email before inserting.
   - Installations are checked by `(owner, name)`, meters by `meterNumber`, readings by `(source, periodYear, periodMonth)`, and community posts by `title`.
   - Restarting the backend multiple times will not create duplicate demo records.
4. Keep `APP_SEED_ENABLED=false` and `APP_SEED_DEMO_ENABLED=false` outside development/demo environments.

### Demo Login Portals & Accounts

| Role / Persona | Login Portal | Email | Password | Seeded Data Included |
| --- | --- | --- | --- | --- |
| **Coordinator** | `/login/coordinator` | `coordinator@sunshare.org` | `12345678` *(or existing DB password if pre-seeded prior to M9)* | Pending review queue access, historical review audit log, CSV reports, board moderation |
| **Prosumer 1** (`MEMBER`) | `/login/member` | `prosumer1@sunshare.org` | `12345678` | 3 installations, 1 meter, approved readings (`2026-09`, `2026-10`), 1 rejected reading with review feedback (`2026-10`), 1 pending reading (`2026-11`), unread notifications |
| **Prosumer 2** (`MEMBER`) | `/login/member` | `prosumer2@sunshare.org` | `12345678` | 2 installations, 1 meter, approved readings (`2026-09`, `2026-10`), 2 pending readings (`2026-11`) excluded from official community totals |
| **Member 1** (`MEMBER`) | `/login/member` | `member1@sunshare.org` | `12345678` | 1 consumption meter (`DEMO-MTR-301`), approved consumption readings (`2026-09`, `2026-10`), community initiative posts |

> **Baseline Emission Factor Seeded:** `0.7160 kg CO₂/kWh` (`Central Electricity Authority (CEA) CO2 Baseline Database v19`, `India National Grid`, effective `2025-01-01`).

---

## Quick Startup

### Backend (Spring Boot 3 + MySQL)

1. Copy `backend/.env.example` to `backend/.env` and fill in your local MySQL credentials and a strong `JWT_SECRET` (never commit `backend/.env` to GitHub).
2. Start MySQL and run `SunshareApplication` from Spring Tool Suite / Eclipse (or `mvn spring-boot:run`).

### Frontend (React + Vite)

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`. Use two browser tabs (or standard + incognito) to demonstrate simultaneous `MEMBER` (`/login/member`) and `COORDINATOR` (`/login/coordinator`) sessions via `sessionStorage` tab isolation.
