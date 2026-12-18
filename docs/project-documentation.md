# SunShare – Community Renewable Energy Exchange
## Coordinated Three-Day Technical Documentation (Day 1, Day 2 & Day 3)

**Tagline:** Make local clean-energy generation and sharing more visible.  
**Hackathon:** TechForChange Hackathon 2026 (3-Day Evaluation Plan: Day 1 = 15 Marks, Day 2 = 25 Marks, Day 3 = 60 Marks)

> **Scope & Educational Prototype Notice:** SunShare is an educational community clean-energy visibility and coordination prototype. It does **not** perform real electricity trading, physical energy transfers, grid dispatch, live smart-meter telemetry, or legally settled utility billing. All self-consumption metrics, avoided CO₂ calculations, and Solar Window schedules are clearly labelled educational estimates derived strictly from verified or configured records.

---

## Table of Contents
1. [DAY 1 – Design & Foundation (15 Marks)](#day-1--design--foundation-15-marks)
2. [DAY 2 – Core Functionality & Integration (25 Marks)](#day-2--core-functionality--integration-25-marks)
3. [DAY 3 – Final Product, Documentation & Demonstration (60 Marks)](#day-3--final-product-documentation--demonstration-60-marks)

---

## DAY 1 – Design & Foundation (15 Marks)

### 1.1 Problem Definition & Client Scenario
Residential rooftop solar owners and neighborhood apartment members rarely have a unified, community-level view of how much clean energy is generated locally versus consumed across their neighborhood. Individual inverter apps track private output without peer context, while non-solar households lack structured visibility into community initiatives, bulk purchasing opportunities, and flexible daytime appliance-shifting habits.

**Proposed Solution:** **SunShare** provides a centralized cooperative portal backed by a relational MySQL database (`sunshare_hackathon_db`) and a layered Spring Boot + React architecture where:
- Members register renewable installations or consumption meters and submit monthly kilowatt-hour (`kWh`) readings.
- Cooperative coordinators audit every submission through an approval/rejection review queue with mandatory rejection comments and immutable audit history.
- Only **`APPROVED`** readings feed official community statistics, trends, comparisons, and CSV reports.

### 1.2 Actors & Responsibilities

| Actor | Backend Role | Frontend Portal | Core Responsibilities |
| --- | --- | --- | --- |
| **Community Member** | `MEMBER` | `/login/member` (`/dashboard`) | Register, log in, register consumption meters, submit monthly consumption readings, view reading status & notifications, participate in initiatives, inspect approved community insights. |
| **Prosumer** *(UI Persona)* | `MEMBER` *(owning >= 1 installation)* | `/login/member` (`/dashboard`) | Same authenticated `MEMBER` role plus owning/updating/deactivating renewable installations, submitting monthly generation & consumption readings, and resubmitting rejected readings as tracked corrections. |
| **Cooperative Coordinator** | `COORDINATOR` | `/login/coordinator` (`/coordinator`) | Search/filter pending reading submissions, approve or reject readings with comments, inspect reading audit trails, monitor data-quality alerts, moderate community posts (`VISIBLE`, `FLAGGED`, `HIDDEN`), configure CO₂ emission factors, and export CSV reports. |

### 1.3 Use-Case Diagram

```mermaid
flowchart LR
    M["Member / Prosumer\n(Role: MEMBER)"]
    C["Cooperative Coordinator\n(Role: COORDINATOR)"]

    subgraph SunShare["SunShare Platform Use Cases"]
        UC1(("Register & Role Login"))
        UC2(("Manage Installations\n& Consumption Meters"))
        UC3(("Submit Monthly Readings\n& Rejected Corrections"))
        UC4(("View Reading History\n& Notifications"))
        UC5(("Inspect Community Insights\n& Solar Window Guide"))
        UC6(("Publish & Browse\nCommunity Initiatives"))
        UC7(("Review Pending Queue\nApprove / Reject + Comment"))
        UC8(("Moderate Posts &\nConfigure Emission Factor"))
        UC9(("Generate Energy Reports\n& Export CSV"))
    end

    M --> UC1
    M --> UC2
    M --> UC3
    M --> UC4
    M --> UC5
    M --> UC6

    C --> UC1
    C --> UC5
    C --> UC6
    C --> UC7
    C --> UC8
    C --> UC9
```

### 1.4 Primary Business Workflow

```mermaid
sequenceDiagram
    actor P as Prosumer / Member
    participant UI as React + Axios (sessionStorage JWT)
    participant API as Spring Boot API + Security
    participant DB as MySQL (sunshare_hackathon_db)
    actor C as Coordinator

    P->>UI: 1. Register / Sign in via /login/member
    UI->>API: POST /api/auth/login
    API-->>UI: JWT token + user profile (role: MEMBER)
    P->>UI: 2. Register installation or consumption meter
    UI->>API: POST /api/installations or POST /api/meters
    P->>UI: 3. Submit monthly kWh reading
    UI->>API: POST /api/readings
    API->>DB: Save EnergyReading (status = PENDING)
    Note over DB: PENDING reading is excluded from official community insights

    C->>UI: 4. Sign in on second tab (/login/coordinator) & open Pending Queue
    UI->>API: GET /api/readings/pending
    C->>UI: 5. Approve (or Reject with mandatory comment)
    UI->>API: PATCH /api/readings/{id}/review
    API->>DB: Update status, insert ReadingReview, create Notification
    UI->>API: GET /api/insights/community (auto-refreshed)
    API-->>UI: Updated APPROVED generation, consumption & CO2 estimate
```

### 1.5 Architecture & Database Design References
- **System Architecture Diagram:** [`docs/architecture-diagram.md`](./architecture-diagram.md)
- **Entity-Relationship Diagram:** [`docs/er-diagram.md`](./er-diagram.md)
- **Reference SQL Schema:** [`docs/mysql_schema.sql`](./mysql_schema.sql)

### 1.6 Implemented REST API Specification

#### Authentication (`AuthController` – `/api/auth`)
| Method | Endpoint | Access | Purpose | HTTP Statuses |
| --- | --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | Register a new `MEMBER` account and issue JWT | `201`, `400`, `409` |
| `POST` | `/api/auth/login` | Public | Authenticate credentials and issue JWT | `200`, `400`, `401` |
| `GET` | `/api/auth/me` | Authenticated | Return current user profile and `prosumer` flag | `200`, `401` |

#### Dashboards (`DashboardController` – `/api/dashboard`)
| Method | Endpoint | Access | Purpose | HTTP Statuses |
| --- | --- | --- | --- | --- |
| `GET` | `/api/dashboard/member` | Authenticated | Member counts, totals, recent readings, unread alerts, approved trends | `200`, `401` |
| `GET` | `/api/dashboard/coordinator` | `COORDINATOR` | Cooperative stats, data-quality alerts, oldest pending queue, recent reviews | `200`, `401`, `403` |

#### Installations (`InstallationController` – `/api/installations`)
| Method | Endpoint | Access | Purpose | HTTP Statuses |
| --- | --- | --- | --- | --- |
| `POST` | `/api/installations` | Authenticated | Register renewable installation for current user | `201`, `400`, `401` |
| `GET` | `/api/installations` | Authenticated | List installations (own for `MEMBER`, all for `COORDINATOR`) with `area`, `type`, `activeOnly` filters | `200`, `401` |
| `GET` | `/api/installations/{id}` | Owner / `COORDINATOR` | Fetch single installation details | `200`, `403`, `404` |
| `PUT` | `/api/installations/{id}` | Owner | Update installation metadata and active flag | `200`, `400`, `403`, `404` |
| `PATCH` | `/api/installations/{id}/deactivate` | Owner / `COORDINATOR` | Deactivate installation while keeping historical readings intact | `200`, `403`, `404` |
| `DELETE` | `/api/installations/{id}` | Owner / `COORDINATOR` | Safe delete (or soft-deactivate if readings exist) | `200`, `403`, `404` |

#### Member Meters (`MemberMeterController` – `/api/meters`)
| Method | Endpoint | Access | Purpose | HTTP Statuses |
| --- | --- | --- | --- | --- |
| `POST` | `/api/meters` | Authenticated | Register consumption meter (`meterNumber` unique) | `201`, `400`, `409` |
| `GET` | `/api/meters` | Authenticated | Paginated meter list (own for `MEMBER`, all for `COORDINATOR`) | `200`, `401` |
| `GET` | `/api/meters/{id}` | Owner / `COORDINATOR` | View meter details | `200`, `403`, `404` |
| `PATCH` | `/api/meters/{id}/deactivate` | Owner / `COORDINATOR` | Deactivate consumption meter | `200`, `403`, `404` |
| `DELETE` | `/api/meters/{id}` | Owner / `COORDINATOR` | Delete or safely deactivate meter | `200`, `403`, `404` |

#### Energy Readings & Reviews (`ReadingController` – `/api/readings`)
| Method | Endpoint | Access | Purpose | HTTP Statuses |
| --- | --- | --- | --- | --- |
| `POST` | `/api/readings` | Resource Owner | Submit monthly reading (`PENDING`) with duplicate & date validation | `201`, `400`, `403`, `404`, `409`, `422` |
| `GET` | `/api/readings` | Authenticated | Filtered reading history (`status`, `year`, `month`, `page`, `size`) with latest review metadata | `200`, `401` |
| `GET` | `/api/readings/pending` | `COORDINATOR` | Searchable/filterable pending review queue (`year`, `month`, `sourceType`, `search`) | `200`, `401`, `403` |
| `GET` | `/api/readings/reviews` | `COORDINATOR` | Paginated cooperative review history (`decision`, `search`) | `200`, `401`, `403` |
| `GET` | `/api/readings/{id}` | Submitter / `COORDINATOR` | Fetch single reading with latest review metadata | `200`, `403`, `404` |
| `PATCH` | `/api/readings/{id}/review` | `COORDINATOR` | Approve or reject (`REJECTED` requires comment); logs `ReadingReview` & creates `Notification` | `200`, `400`, `403`, `404`, `409`, `422` |
| `GET` | `/api/readings/{id}/reviews` | Submitter / `COORDINATOR` | Chronological review history for a reading | `200`, `403`, `404` |

#### Community Insights, Initiatives, Reports, Emission Factors & Notifications
| Method | Endpoint | Access | Purpose | HTTP Statuses |
| --- | --- | --- | --- | --- |
| `GET` | `/api/insights/community` | Authenticated | Approved totals, est. self-consumption, est. avoided CO₂ (`year`, `month`) | `200`, `401` |
| `GET` | `/api/insights/installation/{id}` | Owner / `COORDINATOR` | Installation-level approved monthly trend & totals | `200`, `403`, `404` |
| `GET` | `/api/insights/meter/{id}` | Owner / `COORDINATOR` | Meter-level approved monthly consumption trend | `200`, `403`, `404` |
| `GET` | `/api/insights/trends` | Authenticated | Monthly approved generation vs consumption trend (`year`) | `200`, `401` |
| `GET` | `/api/insights/comparisons` | Authenticated | Area & installation-type approved comparisons + completeness (`year`, `month`) | `200`, `401` |
| `GET` | `/api/insights/solar-window` | Authenticated | Configurable educational Solar Window defaults & scope disclaimers | `200`, `401` |
| `POST` | `/api/community-posts` | Authenticated | Create community initiative post | `201`, `400`, `401` |
| `GET` | `/api/community-posts` | Authenticated | List initiative posts filtered by `category`, `area`, `status` | `200`, `401` |
| `PATCH` | `/api/community-posts/{id}/moderate` | `COORDINATOR` | Update post moderation status (`VISIBLE`, `FLAGGED`, `HIDDEN`) | `200`, `400`, `403`, `404` |
| `GET` | `/api/reports/energy` | `COORDINATOR` | Monthly breakdown, totals, participation, reading completeness, factor metadata | `200`, `403`, `422` |
| `GET` | `/api/reports/energy/export` | `COORDINATOR` | Download UTF-8 `.csv` report (`Content-Disposition` attachment) | `200`, `403`, `422` |
| `GET` | `/api/emission-factors` | Authenticated | List configured grid CO₂ emission factors | `200`, `401` |
| `POST` | `/api/emission-factors` | `COORDINATOR` | Create baseline emission factor (`kgCo2PerKwh > 0`) | `201`, `400`, `403` |
| `GET` | `/api/notifications` | Authenticated | List recipient notifications (`unreadOnly`, `page`, `size`) | `200`, `401` |
| `GET` | `/api/notifications/unread-count` | Authenticated | Return unread notification count | `200`, `401` |
| `PATCH` | `/api/notifications/{id}/read` | Recipient Owner | Mark one notification as read | `200`, `403`, `404` |
| `PATCH` | `/api/notifications/read-all` | Authenticated | Mark all unread notifications for the signed-in user as read | `200`, `401` |

---

## DAY 2 – Core Functionality & Integration (25 Marks)

### 2.1 Backend Architecture & Security Enforcement
- **Layered Separation:** `Controller -> Service -> Repository -> MySQL` using packages `entity`, `repository`, `service`, `controller`, `dto`, `config`, `security`, `exception`, and `validation`.
- **Entities & Inheritance:** `AuditableEntity` provides automatic JPA `createdAt` and `updatedAt` timestamps across `User`, `Installation`, `MemberMeter`, `EnergyReading`, `CommunityPost`, `EmissionFactor`, and `Notification`. `ReadingReview` preserves an immutable `reviewedAt` timestamp via `@PrePersist`.
- **Validation & Exception Handling:**
  - Bean Validation (`@Valid`, `@NotNull`, `@DecimalMin`) catches malformed input with field-level `fieldErrors` returned by `GlobalExceptionHandler` (`400 Bad Request`).
  - `ReadingValidator` blocks dual-source readings, invalid date ranges (`periodEndDate < periodStartDate`), mismatched period months, and `generationKwh > 0` on consumption-only meters (`422 Unprocessable Entity`).
  - Duplicate `(source, periodYear, periodMonth)` active (`PENDING` or `APPROVED`) submissions raise `DuplicateResourceException` -> HTTP `409 Conflict`, reinforced in MySQL via `uk_readings_active_source_period`.
- **Authentication & Authorization:**
  - `JwtService` signs HS256 tokens using `${JWT_SECRET}` (>= 32 bytes) with `userId` and `role` claims and configurable expiration (`86400000` ms default).
  - Passwords are hashed using `BCryptPasswordEncoder(10)`.
  - Every protected endpoint enforces ownership or `COORDINATOR` role inside `SecurityConfig`, `@PreAuthorize`, and service-layer ownership checks (`CurrentUserService.getCurrentUser()`).

### 2.2 React Frontend Integration
- **Routing & Guards (`frontend/src/App.jsx`):**
  - Public routes: `/` (`LandingPage`), `/login` (`LoginPortalPage`), `/login/member` (`RoleLoginPage`), `/login/coordinator` (`RoleLoginPage`), `/register` (`RegisterPage`), and `*` (`NotFoundPage`).
  - Protected shared routes: `/insights`, `/community`, `/notifications`, `/installations/:id`, `/meters/:id`.
  - Role-restricted routes (`RoleRoute`): `/dashboard`, `/installations`, `/meters`, `/readings/new`, `/readings` (`MEMBER`); `/coordinator`, `/coordinator/reviews`, `/reports` (`COORDINATOR`).
- **Role-Portal Protection:** Signing in with a `MEMBER` account on `/login/coordinator` (or `COORDINATOR` on `/login/member`) rejects login before persisting any token and displays an explicit portal-mismatch message.
- **Role Dashboards:** `MemberDashboardPage.jsx` and `CoordinatorDashboardPage.jsx` consume live database summaries (`/api/dashboard/member` and `/api/dashboard/coordinator`) with retry states, quick actions, data-quality alerts, and approved-only trend charts.

### 2.3 Key Technical Fixes Implemented During Development
1. **Multi-Tab Session Isolation (`localStorage` -> `sessionStorage`):** Replaced shared `localStorage` persistence with tab-scoped `sessionStorage` in `apiClient.js` and `AuthContext.jsx`, eliminating cross-tab token overwrites when demonstrating simultaneous Member and Coordinator sessions.
2. **Batch Review Hydration in `ReadingService`:** Added `findByReadingIdInOrderByReviewedAtDesc` in `ReadingReviewRepository` and `loadLatestReviews(...)` in `ReadingService` so `ReadingHistoryPage` displays latest coordinator review comments and review timestamps without N+1 queries.
3. **Resilient Report & Completeness Calculation (`ReportService`):** Added active installation reading completeness, participating installation/meter counts, and a null-check guard on `EmissionFactor` inside both `generateReport` and `exportCsv`.
4. **Error Boundary & 404 Fallback:** Wrapped the application in `AppErrorBoundary.jsx` and wired `NotFoundPage.jsx` for unmatched routes.

---

## DAY 3 – Final Product, Documentation & Demonstration (60 Marks)

### 3.1 Implemented Module Checklist
- [x] **Authentication & Role Portals:** Register, Login, `/api/auth/me`, BCrypt, HS256 JWT, `/login/member`, `/login/coordinator`, tab-isolated `sessionStorage`.
- [x] **Asset Management:** Installation registration, edit, detail view, deactivation, delete-if-unused; Member meter registration, detail view, deactivation, delete-if-unused.
- [x] **Energy Readings & Corrections:** Monthly generation/consumption form with `kWh` units, `409` duplicate conflict handling, status tabs (`All`, `Pending`, `Approved`, `Rejected`), inline review comments, and `?correctsReadingId=` resubmission workflow.
- [x] **Coordinator Review Center:** Searchable/filterable pending queue (`year`, `month`, `sourceType`, keyword search), inspection modal + audit trail, mandatory rejection comments, duplicate-click guards, live Community Snapshot auto-refresh, and cooperative Review History Audit Log (`/api/readings/reviews`).
- [x] **Community Insights & Solar Window:** `AreaChart` & `BarChart` visualizations via Recharts strictly from `APPROVED` readings, Area & Installation-Type community comparisons, Installation-level explorer, and configurable educational `SolarWindowCard`.
- [x] **Community Initiatives, Reports & Notifications:** Post filtering & coordinator moderation, monthly energy reports + emission factor registry + CSV download, unread count + unread-only filter + mark-all-read notifications, plus idempotent `DataSeeder`.

### 3.2 Educational Solar Window Recommendation – Assumptions & Limits
- **Feature Purpose:** Encourages households to consider shifting flexible loads (**Washing Machines**, **Water Pumps**, **EV Charging**, **Water Heaters**) into a configurable midday solar window (platform default `10:00 AM – 2:00 PM` in `application.yml`).
- **Explicit Accuracy Guarantees:**
  - It is a **general educational recommendation**, not a live solar-surplus sensor.
  - It does **not** predict hourly solar generation from monthly kilowatt-hour readings or fabricate hourly community curves.
  - It does **not** guarantee utility bill savings or remotely control/dispatch household appliances.

### 3.3 Emissions-Estimation & Self-Consumption Assumptions
- **Estimated Self-Consumption Formula:** `SUM(MIN(generation_kwh, consumption_kwh))` evaluated only across approved readings linked to installations (educational visibility estimate, not smart-meter interval netting).
- **Estimated Avoided CO₂ Formula:** `Approved Generation (kWh) × Configured Grid Emission Factor (kg CO₂ / kWh)` using an active `EmissionFactor` record citing its source (e.g., `Central Electricity Authority (CEA) CO2 Baseline Database v19`), region, and effective date range.

### 3.4 15-Minute Jury Demonstration Script

| Segment | Time | Presenter Focus & Live Screens |
| --- | --- | --- |
| **1. Problem & Solution** | 0:00 – 2:00 | Present Landing Page (`/`), clean-energy visibility gap, Member/Prosumer vs Coordinator roles, SDG 7 & SDG 13 framing, and educational prototype scope. |
| **2. Live Multi-Tab Walkthrough** | 2:00 – 10:00 | **Tab 1** (`/login/member` as `prosumer1@sunshare.org`): show Member Dashboard, Installations, and submit a reading in `/readings/new` (plus show duplicate `409` guard).<br>**Tab 2** (`/login/coordinator` as `coordinator@sunshare.org`): show Coordinator Dashboard (`PENDING` count), inspect/reject/approve reading in `/coordinator/reviews`, confirm live Community Snapshot updates.<br>Switch back to **Tab 1**: show notification bell update, Reading History inline review comment, `/insights` Recharts trends, and `SolarWindowCard`.<br>In **Tab 2**: show `/community` post moderation and `/reports` CSV download. |
| **3. Technical Architecture** | 10:00 – 13:00 | Explain Spring Boot layered flow (`Controller -> Service -> Repository -> MySQL`), `sessionStorage` tab isolation, JWT filter, `uk_readings_active_source_period` duplicate constraint, and `APPROVED`-only insight queries. |
| **4. Jury Q&A** | 13:00 – 15:00 | Address emissions factor configurability, Solar Window assumptions, non-trading prototype boundary, and team contributions. |

### 3.5 Honest Testing Summary & Screenshot Evidence Slots
- **Verified Automated & Build Checks (from implementation sessions):**
  - Backend unit tests (`ReadingServiceTest`, `InsightsServiceTest`, `DashboardServiceTest`) and live API checks passed during earlier milestones; Milestone 6–9 backend additions (`ReadingServiceTest`, `InsightsServiceTest`, `ReportService`, `DataSeeder`) are ready for final `mvn test` / STS JUnit execution.
  - Frontend Vite production build (`npm run build`) compiled cleanly (`848` modules) after Milestone 10 UI hardening, with `0` `localStorage` auth references and `0` non-responsive `<Table>` components.
- **Demo & Evaluation Screenshot Slots (to capture locally):**
  - `[Add Screenshot: Landing Page & Role Portals (/ , /login/member , /login/coordinator)]`
  - `[Add Screenshot: Simultaneous Member & Coordinator Sessions in Two Browser Tabs]`
  - `[Add Screenshot: Member Submission & Reading History with Coordinator Comment]`
  - `[Add Screenshot: Coordinator Review Queue Approval & Live Insights Update]`
  - `[Add Screenshot: Community Insights Recharts, Solar Window Card & CSV Report Download]`

### 3.6 Known Educational Limitations
1. **Monthly Granularity:** Readings are recorded at monthly billing/reporting resolution rather than 15-minute smart-meter intervals; estimated self-consumption (`MIN(gen, cons)`) is an educational approximation.
2. **Default Solar Window:** The `10:00 AM – 2:00 PM` window is a configurable general recommendation and does not ingest live irradiance telemetry or control appliances.
3. **No Financial Settlement:** SunShare tracks energy visibility and community coordination only—it does not settle tariffs, net metering credits, or peer-to-peer energy trades.
