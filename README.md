# SunShare – Community Renewable Energy Exchange

**Make local clean-energy generation and sharing more visible.**  
*TechForChange Hackathon 2026 – Educational Prototype*

> **Educational Prototype Disclaimer:** SunShare is a third-year B.Tech Computer Science educational information and coordination platform. It does **not** perform real electricity trading, physical electricity transfers, grid dispatch, live smart-meter telemetry integration, or legally settled energy transactions. All self-consumption metrics, avoided CO₂ emission values, and Solar Window recommendations are clearly labelled educational estimates with documented assumptions. Seeded demo data represents synthetic demonstration values, not verified real-world utility readings.

---

## Documentation Index

- **[Master Project Documentation (Day 1, Day 2 & Day 3)](./docs/project-documentation.md)** – End-to-end problem framing, use-case diagram, workflow, REST API contracts, technical fixes, Solar Window assumptions, and 15-minute jury demo script.
- **[System Architecture Diagram](./docs/architecture-diagram.md)** – Multi-tab React (`sessionStorage`), Spring Security JWT, Spring Boot layered architecture, and MySQL flow.
- **[Database ER Diagram](./docs/er-diagram.md)** – Complete normalized MySQL schema diagram (`users`, `installations`, `member_meters`, `energy_readings`, `reading_reviews`, `community_posts`, `emission_factors`, `notifications`).
- **[MySQL Reference Schema](./docs/mysql_schema.sql)** – Executable DDL with primary keys, foreign keys, `CHECK` constraints, indexes, and generated `active_source_period` duplicate lock.
- **[Milestone Implementation Log](./docs/implementation-log.md)** – Milestone-by-milestone engineering log with actual commit hashes and screenshot checklists.

---

## 1. Problem Statement, Client Scenario & Proposed Solution

### Problem & Client Scenario
Neighborhood solar cooperatives and residential communities often lack shared visibility into distributed clean-energy generation and local electricity demand. While rooftop solar owners may check private inverter apps, community members without panels have little visibility into neighborhood renewable impact, coordinated appliance-shifting opportunities, or community clean-energy drives. Without an independent review step, unverified user-entered figures can also distort community statistics.

### Why SunShare Is Needed & Proposed Solution
SunShare bridges **Prosumers** (`MEMBER` accounts owning installations), **Community Members** (`MEMBER` accounts tracking household consumption), and **Cooperative Coordinators** (`COORDINATOR`) inside one auditable full-stack web application:
1. Members register renewable installations or household consumption meters and submit monthly kilowatt-hour (`kWh`) readings.
2. Duplicate active submissions for the same asset and month are blocked with HTTP `409 Conflict` and MySQL generated-key enforcement (`uk_readings_active_source_period`).
3. Coordinators inspect pending submissions, approve valid readings, or reject questionable submissions with mandatory corrective feedback.
4. **Only `APPROVED` readings** feed official community totals, monthly Recharts trends, area comparisons, and downloadable CSV reports.

---

## 2. Target Users & Roles

| Persona | Backend Role | Sign-In Portal | Responsibilities |
| --- | --- | --- | --- |
| **Community Member** | `MEMBER` | `/login/member` | Register & log in; register consumption meters; submit monthly consumption readings; inspect submission status & notifications; browse approved community insights and initiatives. |
| **Prosumer** *(UI Persona)* | `MEMBER` *(with >= 1 installation)* | `/login/member` | Same `MEMBER` permissions plus register/update/deactivate renewable installations, submit monthly generation & consumption readings, and resubmit rejected readings as linked corrections (`correctsReadingId`). |
| **Cooperative Coordinator** | `COORDINATOR` | `/login/coordinator` | Review searchable pending queue; approve or reject readings with required rejection comments; inspect audit history; monitor data-quality alerts; moderate community posts; configure grid CO₂ emission factors; generate reports & CSV exports. |

> **Security Rule:** Roles, owner IDs, and reading approval statuses submitted by the frontend are never trusted; every request resolves identity server-side via `CurrentUserService` and `SecurityContextHolder`.

---

## 3. Core Implemented Features

- **Role-Portals & Tab-Isolated JWT Auth:** Dedicated `/login/member` and `/login/coordinator` portals with portal-mismatch rejection; JWT tokens stored in browser `sessionStorage` so a Member and Coordinator can operate simultaneously in separate tabs (`M1`, `M2`).
- **Landing Page & Role Dashboards:** Clean-energy public landing page (`/`) plus live database-backed `MemberDashboardPage` and `CoordinatorDashboardPage` (`M2`, `M3`, `M10`).
- **Installation & Meter Management:** Full lifecycle management (`create`, `list`, `details`, `update`, `deactivate`, safe `delete`) with ownership enforcement (`M4`).
- **Energy Readings & Correction History:** Monthly reading submission (`kWh`), `409` duplicate prevention, server-side status filtering tabs, inline coordinator review comments, and `?correctsReadingId=` resubmission (`M5`).
- **Coordinator Review Center:** Searchable & filterable pending queue (`year`, `month`, `sourceType`, keyword search), inspection modal + audit trail, mandatory rejection comments, double-click prevention, cooperative review history (`/api/readings/reviews`), and automatic live Community Insights refresh (`M6`).
- **Community Insights & Solar Window Recommendations:** Recharts `AreaChart` & `BarChart` visualizations from `APPROVED` readings only, location-area & asset-type comparisons, active installation completeness, installation-level explorer, and configurable educational `SolarWindowCard` (`M7`).
- **Initiatives Board, Reports & Notifications:** Filtered community opportunity board with coordinator moderation (`VISIBLE`, `FLAGGED`, `HIDDEN`), monthly energy reports with emission-factor citation & UTF-8 CSV download (`/api/reports/energy/export`), unread notification badge, unread-only filter, and bulk mark-all-read (`M8`).
- **Idempotent Demo Seeder & Resilience:** Safe dev/demo seeding (`DataSeeder`), custom `NotFoundPage` (`*`), React `AppErrorBoundary`, and responsive Bootstrap `<Table responsive>` containers (`M9`, `M10`).

---

## 4. Technology Stack

| Layer | Technologies Used (Verified in `pom.xml` & `package.json`) |
| --- | --- |
| **Backend** | Java 17, Spring Boot `3.3.6`, Spring Web, Spring Data JPA / Hibernate, Spring Security, Bean Validation (`spring-boot-starter-validation`), JJWT `0.12.6`, BCryptPasswordEncoder(10), Maven |
| **Database** | MySQL 8.x (`mysql-connector-j`), `docs/mysql_schema.sql` |
| **Frontend** | React `18.3.1`, Vite `6.0.5`, React Router DOM `6.28.0`, Axios `1.7.9`, Bootstrap `5.3.3` & React-Bootstrap `2.10.7`, Recharts `2.15.0` |
| **Testing & Tooling** | JUnit 5, Mockito, Spring Test, Postman, Spring Tool Suite (STS), VS Code, Git & GitHub |

---

## 5. Repository & Architecture Structure

```text
SunShare-Hackathon/
├── README.md
├── docs/
│   ├── project-documentation.md        # Master Day 1–3 Hackathon Documentation
│   ├── architecture-diagram.md         # Mermaid System Architecture
│   ├── er-diagram.md                   # Mermaid Database ER Diagram
│   ├── implementation-log.md           # Milestone 1–11 Log & Commits
│   └── mysql_schema.sql                # Reference MySQL 8 Schema
├── backend/
│   ├── pom.xml
│   ├── .env.example                    # Safe environment variable template
│   └── src/
│       ├── main/java/com/sunshare/
│       │   ├── config/                 # DataSeeder
│       │   ├── controller/             # 10 REST Controllers (/api/*)
│       │   ├── dto/                    # Explicit Request/Response Records
│       │   ├── entity/                 # 8 Core JPA Entities + Enums
│       │   ├── exception/              # GlobalExceptionHandler & Custom Exceptions
│       │   ├── repository/             # Spring Data JPA Repositories
│       │   ├── security/               # SecurityConfig, JwtService, JwtAuthenticationFilter
│       │   ├── service/                # Transactional Business Services
│       │   └── validation/             # ReadingValidator
│       ├── main/resources/application.yml
│       └── test/java/com/sunshare/service/
│           ├── DashboardServiceTest.java
│           ├── InsightsServiceTest.java
│           └── ReadingServiceTest.java
└── frontend/
    ├── package.json
    └── src/
        ├── App.jsx                     # Router, Guards & ErrorBoundary
        ├── components/                 # Navbar, SolarWindowCard, ConfirmModal, StatCard, etc.
        ├── context/AuthContext.jsx     # Tab-scoped sessionStorage JWT state
        ├── hooks/useAuth.js
        ├── pages/                      # 17 Screens (Landing, Role Portals, Dashboards, CRUD, Insights, Reports, 404)
        ├── services/                   # Axios apiClient + 10 domain API modules
        ├── styles/sunshare.css
        └── utils/                      # formatters.js, errorUtils.js
```

For full request flows (`React -> Axios -> Spring Security -> Controller -> Service -> JPA -> MySQL`) and complete REST endpoint contracts, see [`docs/architecture-diagram.md`](./docs/architecture-diagram.md) and [`docs/project-documentation.md`](./docs/project-documentation.md).

---

## 6. Uniqueness: Educational Solar Window Recommendation

SunShare’s **Solar Window Recommendation** (`SolarWindowCard.jsx` backed by `GET /api/insights/solar-window` and configurable `app.solar-window.*` properties) encourages members to schedule flexible loads—**Washing Machines**, **Water Pumps**, **EV Charging**, and **Water Heaters**—within a configurable midday window (default **10:00 AM – 2:00 PM**) to align household usage with typical local solar generation hours.

- **Strict Accuracy Boundaries:**
  - Labelled clearly as a **General Educational Guide** using a configurable default window.
  - Does **not** measure live solar surplus or fabricate hourly community generation curves.
  - Does **not** predict actual hourly output from monthly readings, promise guaranteed savings, or remotely control appliances.

---

## 7. UN SDG Alignment & Measurable Platform Indicators

- **SDG 7 (Affordable and Clean Energy):** Increases neighborhood visibility of decentralized rooftop, community-solar, wind, and biogas installations and encourages collective maintenance/group-purchasing initiatives.
- **SDG 13 (Climate Action):** Converts verified kilowatt-hours (`APPROVED` readings) into clearly labelled avoided CO₂ estimates tied to documented baseline grid factors.
- **Measurable Platform Indicators (from live MySQL records):**
  - Total approved renewable generation (`kWh`) & total approved consumption (`kWh`).
  - Active installation reporting completeness (`participatingInstallationsCount / totalActiveInstallationsCount`).
  - Approved vs pending vs rejected reading counts and pending review turnaround transparency.
  - Estimated self-consumption (`SUM(MIN(gen, cons))` across installation readings) and estimated avoided emissions (`kg CO₂`).

---

## 8. Emissions-Estimation Assumptions & Limitations

1. **Calculation Formula:** `Estimated Avoided CO₂ (kg) = Approved Renewable Generation (kWh) × Emission Factor (kg CO₂ / kWh)`.
2. **Traceability:** Every report (`GET /api/reports/energy`, `/api/reports/energy/export`) and Insights view displays the factor value, source citation (seeded baseline: `Central Electricity Authority (CEA) CO2 Baseline Database v19`, `0.7160 kg CO₂/kWh`), grid region, effective date, and calculation period.
3. **Educational Limitation:** Monthly totals cannot capture real-time grid marginal dispatch rates; figures represent baseline displacement estimates, not tradable carbon offsets.

---

## 9. Installation & Local Setup Instructions

### Prerequisites
- Java 17+ JDK
- MySQL 8.x + MySQL Workbench
- Node.js 18+ and npm
- Spring Tool Suite (STS) or Eclipse + VS Code

### Step 1: MySQL Configuration
Start MySQL locally and optionally initialize the schema manually using [`docs/mysql_schema.sql`](./docs/mysql_schema.sql) in MySQL Workbench (or let Spring Boot JPA create/update tables cleanly inside `sunshare_hackathon_db`).

### Step 2: Environment Variables (`backend/.env`)
Copy [`backend/.env.example`](./backend/.env.example) to `backend/.env` (never commit `.env` files to GitHub) and set your local values:

```properties
DB_URL=jdbc:mysql://localhost:3307/sunshare_hackathon_db?createDatabaseIfNotExist=true&useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC
DB_USERNAME=root
DB_PASSWORD=your_local_mysql_password
JWT_SECRET=replace-with-at-least-32-chars-256-bit-random-secret
JWT_EXPIRATION_MS=86400000
CORS_ALLOWED_ORIGINS=http://localhost:5173,http://localhost:3000

# Enable only in local dev/demo environments
APP_SEED_ENABLED=true
SEED_COORDINATOR_EMAIL=coordinator@sunshare.org
SEED_COORDINATOR_PASSWORD=12345678
APP_SEED_DEMO_ENABLED=true
SEED_DEMO_PASSWORD=12345678
```

### Step 3: Start Backend (Spring Boot)
- **STS / Eclipse:** Import `backend/` as an Existing Maven Project, verify Project JRE = Java 17+, and run `com.sunshare.SunshareApplication`.
- **Terminal (if Maven CLI is installed):**
  ```bash
  cd backend
  mvn spring-boot:run
  ```

### Step 4: Start Frontend (React + Vite)
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173`. (Optional: create `frontend/.env` with `VITE_API_BASE_URL=http://localhost:8080/api` if your backend runs on a different port.)

---

## 10. Demo Accounts & How Seeding Works

When `APP_SEED_ENABLED=true` and `APP_SEED_DEMO_ENABLED=true` in development/demo mode, `DataSeeder.java` idempotently seeds demonstration accounts (all BCrypt-hashed) and `[Demo]` records without overwriting existing user rows:

| Persona | Portal | Email | Demo Password | Seeded Dataset Highlights |
| --- | --- | --- | --- | --- |
| **Coordinator** | `/login/coordinator` | `coordinator@sunshare.org` | `12345678` *(or existing local DB password if seeded before M9)* | Pending queue, review audit history, CSV reports, board moderation |
| **Prosumer 1** (`MEMBER`) | `/login/member` | `prosumer1@sunshare.org` | `12345678` | 3 installations, 1 meter, approved (`2026-09`, `2026-10`), 1 rejected reading with feedback, 1 pending (`2026-11`), unread notification |
| **Prosumer 2** (`MEMBER`) | `/login/member` | `prosumer2@sunshare.org` | `12345678` | 2 installations, 1 meter, approved (`2026-09`, `2026-10`), 2 pending (`2026-11`) excluded from official totals |
| **Member 1** (`MEMBER`) | `/login/member` | `member1@sunshare.org` | `12345678` | 1 consumption meter (`DEMO-MTR-301`), approved consumption readings, community posts |

---

## 11. Testing Instructions & Observed Results

### Backend Unit Tests
Run inside STS (`Run As -> JUnit Test`) or terminal:
```bash
cd backend
mvn test
```
- Verified suites (`ReadingServiceTest`, `InsightsServiceTest`, `DashboardServiceTest`) cover ownership checks, duplicate conflict prevention (`409`), negative/dual-source validation, mandatory rejection comments, approved-only aggregation, and `APPROVED_READINGS_ONLY` emission calculations.
- *(Note: After Milestone 6–9 backend additions, re-run `mvn test` / STS JUnit runner to confirm the latest test additions against your local JDK/Maven environment.)*

### Frontend Build & Security Checks
```bash
cd frontend
npm run build
```
- Verified Vite production build passes (`848 modules transformed`, `0` errors) after Milestone 10 UI updates, with `0` `localStorage` auth references and `0` non-responsive `<Table>` instances.

---

## 12. Application Screenshots (For Hackathon Report)

- `[Add Screenshot 1: Public Landing Page & SDG Overview (/)]`
- `[Add Screenshot 2: Member & Coordinator Two-Tab Simultaneous Sessions]`
- `[Add Screenshot 3: Installation & Meter Management + Energy Reading Submission]`
- `[Add Screenshot 4: Coordinator Review Queue Inspection & Approval]`
- `[Add Screenshot 5: Community Insights Recharts, Solar Window Card & CSV Report]`
- `[Add Screenshot 6: Community Initiative Board, Notifications & 404 Page]`

---

## 13. Known Limitations

1. Monthly billing/reading granularity rather than automated IoT/smart-meter polling.
2. Self-consumption (`SUM(MIN(gen, cons))`) and Solar Window (`10:00 AM – 2:00 PM`) are educational estimates rather than interval telemetry or appliance control.
3. Baseline avoided CO₂ depends on coordinator-maintained `EmissionFactor` records for the reporting period.

---

## 14. Team Contributions

| Team Member | Role & Module Ownership |
| --- | --- |
| **Sykam Pavani** | Backend Architecture, Spring Security JWT, Auth & Asset CRUD APIs |
| **Sonti Kusuma Kumari** | Energy Readings, Coordinator Review Workflow, Notifications & Reports CSV |
| **Yelchuri Kiranmai** | MySQL Schema Design, Community Insights Aggregations, Recharts Visualizations |
| **Simhadri Divya Sri** | React Frontend Portals, Dashboards, Responsive UI, Documentation & Testing |
