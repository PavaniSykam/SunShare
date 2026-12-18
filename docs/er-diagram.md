# SunShare – Database Entity-Relationship Diagram

This ER diagram and constraint reference reflect the actual MySQL schema in [`docs/mysql_schema.sql`](./mysql_schema.sql) and the JPA entities in `backend/src/main/java/com/sunshare/entity/`.

## Entity-Relationship Diagram

```mermaid
erDiagram
    users ||--o{ installations : "owns (owner_id)"
    users ||--o{ member_meters : "owns (owner_id)"
    users ||--o{ energy_readings : "submits (submitted_by_id)"
    users ||--o{ reading_reviews : "reviews (reviewer_id)"
    users ||--o{ community_posts : "authors (author_id)"
    users ||--o{ community_posts : "moderates (moderated_by_id)"
    users ||--o{ emission_factors : "configures (created_by_id)"
    users ||--o{ notifications : "receives (recipient_id)"

    installations ||--o{ energy_readings : "source (installation_id)"
    member_meters ||--o{ energy_readings : "source (member_meter_id)"
    energy_readings ||--o| energy_readings : "corrects (corrects_reading_id)"
    energy_readings ||--o{ reading_reviews : "has audit trail (reading_id)"
    energy_readings ||--o{ notifications : "triggers (related_reading_id)"

    users {
        BIGINT id PK
        VARCHAR full_name
        VARCHAR email UK
        VARCHAR password_hash
        VARCHAR role "MEMBER | COORDINATOR"
        VARCHAR locality
        BOOLEAN active
        DATETIME created_at
        DATETIME updated_at
    }

    installations {
        BIGINT id PK
        BIGINT owner_id FK
        VARCHAR name
        VARCHAR installation_type "ROOFTOP_SOLAR | COMMUNITY_SOLAR | SMALL_WIND | BIOGAS | OTHER"
        DECIMAL capacity_kw "CHECK > 0"
        DATE commissioning_date
        VARCHAR location_area
        BOOLEAN active
        DATETIME created_at
        DATETIME updated_at
    }

    member_meters {
        BIGINT id PK
        BIGINT owner_id FK
        VARCHAR meter_number UK
        VARCHAR label
        VARCHAR location_area
        BOOLEAN active
        DATETIME created_at
        DATETIME updated_at
    }

    energy_readings {
        BIGINT id PK
        BIGINT installation_id FK "nullable XOR member_meter_id"
        BIGINT member_meter_id FK "nullable XOR installation_id"
        BIGINT submitted_by_id FK
        BIGINT corrects_reading_id FK "nullable self-ref"
        INT period_year "2000..2100"
        INT period_month "1..12"
        DATE period_start_date
        DATE period_end_date
        DECIMAL generation_kwh "CHECK >= 0"
        DECIMAL consumption_kwh "CHECK >= 0"
        VARCHAR status "PENDING | APPROVED | REJECTED | SUPERSEDED"
        VARCHAR notes
        VARCHAR active_source_period UK "STORED GENERATED when PENDING/APPROVED"
        DATETIME created_at
        DATETIME updated_at
    }

    reading_reviews {
        BIGINT id PK
        BIGINT reading_id FK
        BIGINT reviewer_id FK
        VARCHAR decision "APPROVED | REJECTED"
        TEXT review_comment
        DATETIME reviewed_at
    }

    community_posts {
        BIGINT id PK
        BIGINT author_id FK
        VARCHAR title
        VARCHAR category "GROUP_PURCHASING | ENERGY_SAVING | COMMUNITY_UPDATE"
        TEXT content
        VARCHAR location_area
        VARCHAR moderation_status "VISIBLE | HIDDEN | FLAGGED"
        BIGINT moderated_by_id FK "nullable"
        VARCHAR moderation_note
        DATETIME created_at
        DATETIME updated_at
    }

    emission_factors {
        BIGINT id PK
        DECIMAL kg_co2_per_kwh "CHECK > 0"
        VARCHAR source_name
        VARCHAR region
        DATE effective_from
        DATE effective_to "nullable"
        BOOLEAN active
        BIGINT created_by_id FK "nullable"
        DATETIME created_at
        DATETIME updated_at
    }

    notifications {
        BIGINT id PK
        BIGINT recipient_id FK
        BIGINT related_reading_id FK "nullable"
        VARCHAR title
        TEXT message
        BOOLEAN is_read
        DATETIME created_at
        DATETIME updated_at
    }
```

## Schema Integrity & Business Rules Summary

| Table | Key Constraints & Indexes | Enforced Rule |
| --- | --- | --- |
| `users` | `PK(id)`, `UNIQUE(email)`, `CHECK(role IN ('MEMBER','COORDINATOR'))` | Distinct login emails; passwords stored exclusively as BCrypt hashes (`password_hash`). A `MEMBER` owning one or more installations is presented as a **Prosumer** in the UI. |
| `installations` | `PK(id)`, `FK(owner_id -> users.id)`, `CHECK(capacity_kw > 0)`, `idx_installations_owner`, `idx_installations_area` | Supports deactivation (`PATCH /api/installations/{id}/deactivate`) or safe delete when unreferenced by readings. |
| `member_meters` | `PK(id)`, `UNIQUE(meter_number)`, `FK(owner_id -> users.id)`, `idx_member_meters_owner` | Consumption-only meters; `ReadingValidator` rejects submissions reporting `generation_kwh > 0`. |
| `energy_readings` | `PK(id)`, `chk_readings_single_source`, `uk_readings_active_source_period`, `chk_readings_non_negative`, `chk_readings_dates`, `idx_readings_status_period`, `idx_readings_submitter` | Must reference **exactly one** source (`installation_id` XOR `member_meter_id`). Generated column `active_source_period` prevents duplicate `PENDING` or `APPROVED` readings for the same source + year + month while allowing a corrected resubmission referencing `corrects_reading_id` after `REJECTED`. |
| `reading_reviews` | `PK(id)`, `FK(reading_id -> energy_readings.id)`, `FK(reviewer_id -> users.id)`, `idx_reviews_reading` | Append-only audit trail preserving every coordinator approval or rejection decision and comment. |
| `community_posts` | `PK(id)`, `FK(author_id -> users.id)`, `FK(moderated_by_id -> users.id)`, `idx_posts_status_cat` | Community initiatives across 3 categories; coordinators moderate status (`VISIBLE`, `FLAGGED`, `HIDDEN`). |
| `emission_factors` | `PK(id)`, `CHECK(kg_co2_per_kwh > 0)`, `idx_emission_active_dates` | Stores factor, source citation, grid region, and effective dates used for educational avoided-emissions calculations. |
| `notifications` | `PK(id)`, `FK(recipient_id -> users.id)`, `FK(related_reading_id -> energy_readings.id)`, `idx_notifications_recipient_read` | Automatically created when a coordinator reviews a submission; supports per-item read and bulk read-all. |
