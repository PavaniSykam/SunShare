-- SunShare – Community Renewable Energy Exchange
-- MySQL 8.x Reference Schema (for MySQL Workbench)
-- Note: Spring Boot JPA (ddl-auto: update) creates the core tables automatically.
-- Execute this script in MySQL Workbench if you want to initialize the database
-- manually with all CHECK constraints and the generated unique key upfront.

CREATE DATABASE IF NOT EXISTS sunshare_hackathon_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE sunshare_hackathon_db;

CREATE TABLE IF NOT EXISTS users (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL,
    locality VARCHAR(100) NULL,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at DATETIME(6) NOT NULL,
    updated_at DATETIME(6) NOT NULL,
    CONSTRAINT uk_users_email UNIQUE (email),
    CONSTRAINT chk_users_role CHECK (role IN ('MEMBER', 'COORDINATOR'))
);

CREATE TABLE IF NOT EXISTS installations (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    owner_id BIGINT NOT NULL,
    name VARCHAR(120) NOT NULL,
    installation_type VARCHAR(30) NOT NULL,
    capacity_kw DECIMAL(10, 2) NOT NULL,
    commissioning_date DATE NOT NULL,
    location_area VARCHAR(120) NOT NULL,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at DATETIME(6) NOT NULL,
    updated_at DATETIME(6) NOT NULL,
    CONSTRAINT fk_installations_owner FOREIGN KEY (owner_id) REFERENCES users (id),
    CONSTRAINT chk_installations_type CHECK (installation_type IN ('ROOFTOP_SOLAR', 'COMMUNITY_SOLAR', 'SMALL_WIND', 'BIOGAS', 'OTHER')),
    CONSTRAINT chk_installations_capacity CHECK (capacity_kw > 0),
    INDEX idx_installations_owner (owner_id),
    INDEX idx_installations_area (location_area)
);

CREATE TABLE IF NOT EXISTS member_meters (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    owner_id BIGINT NOT NULL,
    meter_number VARCHAR(60) NOT NULL,
    label VARCHAR(100) NOT NULL,
    location_area VARCHAR(120) NOT NULL,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at DATETIME(6) NOT NULL,
    updated_at DATETIME(6) NOT NULL,
    CONSTRAINT uk_member_meters_number UNIQUE (meter_number),
    CONSTRAINT fk_member_meters_owner FOREIGN KEY (owner_id) REFERENCES users (id),
    INDEX idx_member_meters_owner (owner_id)
);

CREATE TABLE IF NOT EXISTS energy_readings (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    installation_id BIGINT NULL,
    member_meter_id BIGINT NULL,
    submitted_by_id BIGINT NOT NULL,
    corrects_reading_id BIGINT NULL,
    period_year INT NOT NULL,
    period_month INT NOT NULL,
    period_start_date DATE NOT NULL,
    period_end_date DATE NOT NULL,
    generation_kwh DECIMAL(12, 3) NOT NULL DEFAULT 0.000,
    consumption_kwh DECIMAL(12, 3) NOT NULL DEFAULT 0.000,
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    notes VARCHAR(500) NULL,
    active_source_period VARCHAR(64) GENERATED ALWAYS AS (
        CASE
            WHEN status IN ('PENDING', 'APPROVED') THEN
                CONCAT(COALESCE(CONCAT('I:', installation_id), CONCAT('M:', member_meter_id)), '-', period_year, '-', period_month)
            ELSE NULL
        END
    ) STORED,
    created_at DATETIME(6) NOT NULL,
    updated_at DATETIME(6) NOT NULL,
    CONSTRAINT fk_readings_installation FOREIGN KEY (installation_id) REFERENCES installations (id),
    CONSTRAINT fk_readings_meter FOREIGN KEY (member_meter_id) REFERENCES member_meters (id),
    CONSTRAINT fk_readings_submitter FOREIGN KEY (submitted_by_id) REFERENCES users (id),
    CONSTRAINT fk_readings_corrects FOREIGN KEY (corrects_reading_id) REFERENCES energy_readings (id),
    CONSTRAINT uk_readings_active_source_period UNIQUE (active_source_period),
    CONSTRAINT chk_readings_single_source CHECK (
        (installation_id IS NOT NULL AND member_meter_id IS NULL)
        OR (installation_id IS NULL AND member_meter_id IS NOT NULL)
    ),
    CONSTRAINT chk_readings_year CHECK (period_year BETWEEN 2000 AND 2100),
    CONSTRAINT chk_readings_month CHECK (period_month BETWEEN 1 AND 12),
    CONSTRAINT chk_readings_dates CHECK (period_end_date >= period_start_date),
    CONSTRAINT chk_readings_non_negative CHECK (generation_kwh >= 0 AND consumption_kwh >= 0),
    CONSTRAINT chk_readings_status CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED', 'SUPERSEDED')),
    INDEX idx_readings_status_period (status, period_year, period_month),
    INDEX idx_readings_submitter (submitted_by_id)
);

CREATE TABLE IF NOT EXISTS reading_reviews (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    reading_id BIGINT NOT NULL,
    reviewer_id BIGINT NOT NULL,
    decision VARCHAR(20) NOT NULL,
    review_comment TEXT NULL,
    reviewed_at DATETIME(6) NOT NULL,
    CONSTRAINT fk_reviews_reading FOREIGN KEY (reading_id) REFERENCES energy_readings (id),
    CONSTRAINT fk_reviews_reviewer FOREIGN KEY (reviewer_id) REFERENCES users (id),
    CONSTRAINT chk_reviews_decision CHECK (decision IN ('APPROVED', 'REJECTED')),
    INDEX idx_reviews_reading (reading_id)
);

CREATE TABLE IF NOT EXISTS community_posts (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    author_id BIGINT NOT NULL,
    title VARCHAR(150) NOT NULL,
    category VARCHAR(30) NOT NULL,
    content TEXT NOT NULL,
    location_area VARCHAR(120) NULL,
    moderation_status VARCHAR(20) NOT NULL DEFAULT 'VISIBLE',
    moderated_by_id BIGINT NULL,
    moderation_note VARCHAR(500) NULL,
    created_at DATETIME(6) NOT NULL,
    updated_at DATETIME(6) NOT NULL,
    CONSTRAINT fk_posts_author FOREIGN KEY (author_id) REFERENCES users (id),
    CONSTRAINT fk_posts_moderator FOREIGN KEY (moderated_by_id) REFERENCES users (id),
    CONSTRAINT chk_posts_category CHECK (category IN ('GROUP_PURCHASING', 'ENERGY_SAVING', 'COMMUNITY_UPDATE')),
    CONSTRAINT chk_posts_moderation CHECK (moderation_status IN ('VISIBLE', 'HIDDEN', 'FLAGGED')),
    INDEX idx_posts_status_cat (moderation_status, category)
);

CREATE TABLE IF NOT EXISTS emission_factors (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    kg_co2_per_kwh DECIMAL(8, 4) NOT NULL,
    source_name VARCHAR(200) NOT NULL,
    region VARCHAR(100) NOT NULL,
    effective_from DATE NOT NULL,
    effective_to DATE NULL,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_by_id BIGINT NULL,
    created_at DATETIME(6) NOT NULL,
    updated_at DATETIME(6) NOT NULL,
    CONSTRAINT fk_emission_creator FOREIGN KEY (created_by_id) REFERENCES users (id),
    CONSTRAINT chk_emission_positive CHECK (kg_co2_per_kwh > 0),
    INDEX idx_emission_active_dates (active, effective_from, effective_to)
);

CREATE TABLE IF NOT EXISTS notifications (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    recipient_id BIGINT NOT NULL,
    related_reading_id BIGINT NULL,
    title VARCHAR(150) NOT NULL,
    message TEXT NOT NULL,
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at DATETIME(6) NOT NULL,
    updated_at DATETIME(6) NOT NULL,
    CONSTRAINT fk_notifications_recipient FOREIGN KEY (recipient_id) REFERENCES users (id),
    CONSTRAINT fk_notifications_reading FOREIGN KEY (related_reading_id) REFERENCES energy_readings (id),
    INDEX idx_notifications_recipient_read (recipient_id, is_read)
);
