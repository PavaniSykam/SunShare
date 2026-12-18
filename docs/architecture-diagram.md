# SunShare – System Architecture Diagram

This document illustrates the exact implemented layered architecture of **SunShare – Community Renewable Energy Exchange**, matching the React frontend (`frontend/src/`), Spring Boot 3.3.6 backend (`backend/src/`), and MySQL 8.x schema (`docs/mysql_schema.sql`).

## High-Level System Architecture

```mermaid
flowchart LR
    subgraph Browsers["Client Browser (Tab-Isolated Sessions)"]
        T1["Tab 1: Member / Prosumer UI\n(/login/member, /dashboard, /readings)"]
        T2["Tab 2: Coordinator UI\n(/login/coordinator, /coordinator, /reports)"]
        SS["sessionStorage ('sunshare_token')\nIsolated per browser tab"]
        T1 --- SS
        T2 --- SS
    end

    subgraph ReactApp["React 18 + Vite Frontend (frontend/src/)"]
        Router["React Router 6\nApp.jsx, ProtectedRoute, RoleRoute"]
        Pages["Pages & Recharts UI\nLandingPage, RoleLoginPage, CommunityInsightsPage,\nPendingReviewsPage, ReportsPage, SolarWindowCard"]
        Axios["Axios apiClient.js\nRequest: Bearer JWT | Response: 401 -> sunshare:unauthorized"]
        Router --> Pages --> Axios
    end

    subgraph SecurityLayer["Spring Security 6 Filter Chain"]
        Cors["CORS Filter\n(allowedOrigins, exposes Content-Disposition)"]
        JwtFilter["JwtAuthenticationFilter\n(OncePerRequestFilter)"]
        SecConfig["SecurityConfig\n(Stateless Session, Role & Method Auth)"]
        JwtSvc["JwtService (HS256) & BCryptPasswordEncoder(10)"]
        Cors --> JwtFilter --> SecConfig
        JwtFilter -.-> JwtSvc
    end

    subgraph BackendLayers["Spring Boot 3.3.6 Layered Backend"]
        Controllers["REST Controllers (com.sunshare.controller)\nAuth, Dashboard, Installation, MemberMeter,\nReading, Insights, CommunityPost, Report,\nEmissionFactor, Notification"]
        Services["Service & Validation Layer (com.sunshare.service)\nBusiness Logic, Ownership Checks, @Transactional,\nReadingValidator, DataSeeder"]
        ExHandler["GlobalExceptionHandler (@RestControllerAdvice)\nHTTP 400, 401, 403, 404, 409, 422, 500 JSON"]
        Repos["Spring Data JPA Repositories\ncom.sunshare.repository.*"]
        Controllers --> Services --> Repos
        Controllers -.-> ExHandler
        Services -.-> ExHandler
    end

    subgraph Database["MySQL 8.x Database (sunshare_hackathon_db)"]
        DB[("8 Normalized Tables:\nusers, installations, member_meters,\nenergy_readings, reading_reviews,\ncommunity_posts, emission_factors, notifications")]
    end

    T1 --> Router
    T2 --> Router
    Axios -- "HTTP /api/* + Authorization: Bearer JWT" --> Cors
    SecConfig -- "Authenticated SecurityContext" --> Controllers
    Repos -- "Hibernate / JDBC" --> DB
```

## Layer-by-Layer Explanation

1. **Tab-Isolated Browser Presentation (`frontend/src/`)**:
   - Implemented in React 18, React Bootstrap (Bootstrap 5.3.3), React Router 6, Axios, and Recharts.
   - Authentication state (`AuthContext.jsx`) persists the JWT exclusively in browser `sessionStorage` (`TOKEN_STORAGE_KEY = 'sunshare_token'`) rather than `localStorage`. Two browser tabs can stay signed into different accounts (e.g., `MEMBER` in Tab 1 and `COORDINATOR` in Tab 2) without overwriting each other.
   - No database passwords, signing secrets, or external API keys are stored in frontend code.
   - `AppErrorBoundary.jsx` catches unexpected UI rendering failures, and `NotFoundPage.jsx` handles unmatched routes (`*`).

2. **API Client & Interceptor (`frontend/src/services/apiClient.js`)**:
   - Attaches `Authorization: Bearer <token>` on all protected `/api/*` requests except `/api/auth/login` and `/api/auth/register`.
   - Intercepts `401 Unauthorized` responses from expired or invalid tokens, removes `sunshare_token` from `sessionStorage`, and dispatches `sunshare:unauthorized` so `AuthContext` clears user state and prompts re-authentication.

3. **Security Layer (`backend/src/main/java/com/sunshare/security/`)**:
   - `SecurityConfig.java` enforces stateless sessions (`SessionCreationPolicy.STATELESS`), CORS, and endpoint authorization rules (`/api/readings/pending`, `/api/readings/reviews`, `/api/readings/*/review`, `/api/community-posts/*/moderate`, `/api/reports/**`, `/api/dashboard/coordinator`, and `POST /api/emission-factors/**` require `COORDINATOR`).
   - `JwtAuthenticationFilter.java` extracts and validates HS256 JWT tokens via `JwtService.java` and populates `SecurityContextHolder` using `CustomUserDetailsService` and `UserPrincipal`.
   - `CurrentUserService.java` resolves the authenticated user from the server security context; controllers never trust user IDs, roles, or approval statuses submitted by clients.

4. **Controller, Service & Validation Layers (`controller/`, `service/`, `validation/`, `exception/`)**:
   - Controllers validate request payloads (`@Valid`), delegate business operations to transactional `@Service` beans, and return explicit DTOs (`com.sunshare.dto.*`).
   - `ReadingValidator.java` enforces single-source exclusivity (`installationId` XOR `memberMeterId`), valid period dates, and zero generation on consumption-only meters.
   - `GlobalExceptionHandler.java` translates bean validation errors, missing resources, ownership violations, duplicate period conflicts (`409`), and business rule violations (`422`) into consistent `ApiError` JSON payloads.

5. **Persistence Layer (`repository/`, `entity/`, `docs/mysql_schema.sql`)**:
   - Spring Data JPA repositories execute JPQL aggregations and filtered pagination against MySQL 8 (`sunshare_hackathon_db`).
   - `EnergyReadingRepository` restricts community insights, trends, comparisons, and report exports strictly to `ReadingStatus.APPROVED` records.
