package com.sunshare.config;

import com.sunshare.entity.CommunityPost;
import com.sunshare.entity.EmissionFactor;
import com.sunshare.entity.EnergyReading;
import com.sunshare.entity.Installation;
import com.sunshare.entity.InstallationType;
import com.sunshare.entity.MemberMeter;
import com.sunshare.entity.ModerationStatus;
import com.sunshare.entity.Notification;
import com.sunshare.entity.PostCategory;
import com.sunshare.entity.ReadingReview;
import com.sunshare.entity.ReadingStatus;
import com.sunshare.entity.ReviewDecision;
import com.sunshare.entity.Role;
import com.sunshare.entity.User;
import com.sunshare.repository.CommunityPostRepository;
import com.sunshare.repository.EmissionFactorRepository;
import com.sunshare.repository.EnergyReadingRepository;
import com.sunshare.repository.InstallationRepository;
import com.sunshare.repository.MemberMeterRepository;
import com.sunshare.repository.NotificationRepository;
import com.sunshare.repository.ReadingReviewRepository;
import com.sunshare.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * Idempotently seeds baseline coordinator/emission-factor data (APP_SEED_ENABLED=true)
 * and optional rich hackathon demonstration records (APP_SEED_DEMO_ENABLED=true).
 * Existing user rows and database records are never deleted or overwritten.
 */
@Component
@ConditionalOnProperty(name = "app.seed.enabled", havingValue = "true")
public class DataSeeder implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DataSeeder.class);

    private final UserRepository userRepository;
    private final InstallationRepository installationRepository;
    private final MemberMeterRepository memberMeterRepository;
    private final EnergyReadingRepository energyReadingRepository;
    private final ReadingReviewRepository readingReviewRepository;
    private final NotificationRepository notificationRepository;
    private final CommunityPostRepository communityPostRepository;
    private final EmissionFactorRepository emissionFactorRepository;
    private final PasswordEncoder passwordEncoder;

    private final String coordinatorEmail;
    private final String coordinatorPassword;
    private final boolean demoEnabled;
    private final String demoPassword;

    public DataSeeder(
            UserRepository userRepository,
            InstallationRepository installationRepository,
            MemberMeterRepository memberMeterRepository,
            EnergyReadingRepository energyReadingRepository,
            ReadingReviewRepository readingReviewRepository,
            NotificationRepository notificationRepository,
            CommunityPostRepository communityPostRepository,
            EmissionFactorRepository emissionFactorRepository,
            PasswordEncoder passwordEncoder,
            @Value("${app.seed.coordinator-email:coordinator@sunshare.org}") String coordinatorEmail,
            @Value("${app.seed.coordinator-password:}") String coordinatorPassword,
            @Value("${app.seed.demo-enabled:false}") boolean demoEnabled,
            @Value("${app.seed.demo-password:}") String demoPassword) {
        this.userRepository = userRepository;
        this.installationRepository = installationRepository;
        this.memberMeterRepository = memberMeterRepository;
        this.energyReadingRepository = energyReadingRepository;
        this.readingReviewRepository = readingReviewRepository;
        this.notificationRepository = notificationRepository;
        this.communityPostRepository = communityPostRepository;
        this.emissionFactorRepository = emissionFactorRepository;
        this.passwordEncoder = passwordEncoder;
        this.coordinatorEmail = coordinatorEmail;
        this.coordinatorPassword = coordinatorPassword;
        this.demoEnabled = demoEnabled;
        this.demoPassword = demoPassword;
    }

    @Override
    @Transactional
    public void run(String... args) {
        String effectiveCoordinatorPassword =
                (coordinatorPassword != null && !coordinatorPassword.isBlank())
                        ? coordinatorPassword
                        : demoPassword;

        User coordinator = getOrCreateUser(
                coordinatorEmail,
                "Cooperative Coordinator",
                Role.COORDINATOR,
                "Central Cooperative Office",
                effectiveCoordinatorPassword
        );

        if (emissionFactorRepository.count() == 0) {
            EmissionFactor factor = new EmissionFactor();
            factor.setKgCo2PerKwh(new BigDecimal("0.7160"));
            factor.setSourceName("Central Electricity Authority (CEA) CO2 Baseline Database v19");
            factor.setRegion("India National Grid");
            factor.setEffectiveFrom(LocalDate.of(2025, 1, 1));
            factor.setActive(true);
            factor.setCreatedBy(coordinator);
            emissionFactorRepository.save(factor);
            log.info("Seeded baseline emission factor: 0.7160 kg CO2/kWh");
        }

        if (!demoEnabled) {
            return;
        }

        if (demoPassword == null || demoPassword.isBlank()) {
            log.warn("APP_SEED_DEMO_ENABLED=true but SEED_DEMO_PASSWORD is empty; skipping demo dataset.");
            return;
        }

        seedDemoDataset(coordinator);
    }

    private void seedDemoDataset(User coordinator) {
        // 1. Demo Member & Prosumer accounts (all hashed via Spring Security PasswordEncoder)
        User prosumer1 = getOrCreateUser(
                "prosumer1@sunshare.org",
                "Aarav Sharma [Demo]",
                Role.MEMBER,
                "Green Park Block A",
                demoPassword
        );
        User prosumer2 = getOrCreateUser(
                "prosumer2@sunshare.org",
                "Diya Nair [Demo]",
                Role.MEMBER,
                "Sunrise Enclave Block B",
                demoPassword
        );
        User member1 = getOrCreateUser(
                "member1@sunshare.org",
                "Rohan Verma [Demo]",
                Role.MEMBER,
                "Lakeview Apartments Block C",
                demoPassword
        );

        if (prosumer1 == null || prosumer2 == null || member1 == null || coordinator == null) {
            return;
        }

        // 2. Five renewable installations (demonstrating prosumers owning assets)
        Installation inst1 = getOrCreateInstallation(
                prosumer1,
                "Green Park Rooftop Solar [Demo]",
                InstallationType.ROOFTOP_SOLAR,
                new BigDecimal("5.50"),
                LocalDate.of(2025, 2, 10),
                "Green Park Block A"
        );
        Installation inst2 = getOrCreateInstallation(
                prosumer1,
                "Green Park Carport Canopy [Demo]",
                InstallationType.ROOFTOP_SOLAR,
                new BigDecimal("3.20"),
                LocalDate.of(2025, 6, 15),
                "Green Park Block A"
        );
        Installation inst3 = getOrCreateInstallation(
                prosumer1,
                "Block A Community Shed Solar [Demo]",
                InstallationType.COMMUNITY_SOLAR,
                new BigDecimal("12.00"),
                LocalDate.of(2025, 4, 1),
                "Green Park Block A"
        );
        Installation inst4 = getOrCreateInstallation(
                prosumer2,
                "Sunrise Terrace PV [Demo]",
                InstallationType.ROOFTOP_SOLAR,
                new BigDecimal("6.00"),
                LocalDate.of(2025, 3, 20),
                "Sunrise Enclave Block B"
        );
        Installation inst5 = getOrCreateInstallation(
                prosumer2,
                "Sunrise Courtyard Micro-Wind [Demo]",
                InstallationType.SMALL_WIND,
                new BigDecimal("2.50"),
                LocalDate.of(2026, 1, 12),
                "Sunrise Enclave Block B"
        );

        // 3. Three member consumption meters
        MemberMeter meter1 = getOrCreateMeter(
                prosumer1,
                "DEMO-MTR-101",
                "Aarav Home Main Meter [Demo]",
                "Green Park Block A"
        );
        MemberMeter meter2 = getOrCreateMeter(
                prosumer2,
                "DEMO-MTR-201",
                "Diya Residence Meter [Demo]",
                "Sunrise Enclave Block B"
        );
        MemberMeter meter3 = getOrCreateMeter(
                member1,
                "DEMO-MTR-301",
                "Rohan Apartment C-402 Meter [Demo]",
                "Lakeview Apartments Block C"
        );

        // 4. Readings spanning APPROVED, PENDING, and REJECTED + reviews + notifications
        // --- Sept 2026 (APPROVED) ---
        seedInstallationReading(
                inst1, prosumer1, coordinator,
                2026, 9,
                new BigDecimal("610.500"), new BigDecimal("420.000"),
                ReadingStatus.APPROVED,
                "DEMO DATA (not real meter telemetry): Simulated September rooftop inverter reading.",
                "Verified Sept demo solar log against 5.5 kW array benchmark.",
                true
        );
        seedInstallationReading(
                inst4, prosumer2, coordinator,
                2026, 9,
                new BigDecimal("680.250"), new BigDecimal("490.000"),
                ReadingStatus.APPROVED,
                "DEMO DATA (not real meter telemetry): Simulated September Sunrise Terrace PV reading.",
                "Approved for September community insights.",
                true
        );
        seedMeterReading(
                meter3, member1, coordinator,
                2026, 9,
                new BigDecimal("285.400"),
                ReadingStatus.APPROVED,
                "DEMO DATA (not real meter telemetry): Simulated September apartment consumption bill.",
                "Apartment consumption reading verified.",
                true
        );

        // --- Oct 2026 (APPROVED + REJECTED) ---
        seedInstallationReading(
                inst1, prosumer1, coordinator,
                2026, 10,
                new BigDecimal("580.000"), new BigDecimal("410.000"),
                ReadingStatus.APPROVED,
                "DEMO DATA (not real meter telemetry): Simulated October rooftop inverter export.",
                "Consistent monthly generation approved.",
                false
        );
        seedInstallationReading(
                inst3, prosumer1, coordinator,
                2026, 10,
                new BigDecimal("1340.000"), new BigDecimal("620.000"),
                ReadingStatus.APPROVED,
                "DEMO DATA (not real meter telemetry): Simulated October shared shed PV array reading.",
                "Community shed array generation verified.",
                false
        );
        seedInstallationReading(
                inst4, prosumer2, coordinator,
                2026, 10,
                new BigDecimal("645.000"), new BigDecimal("470.000"),
                ReadingStatus.APPROVED,
                "DEMO DATA (not real meter telemetry): Simulated October terrace PV reading.",
                "Approved October submission.",
                false
        );
        seedMeterReading(
                meter3, member1, coordinator,
                2026, 10,
                new BigDecimal("310.000"),
                ReadingStatus.APPROVED,
                "DEMO DATA (not real meter telemetry): Simulated October household consumption reading.",
                "Approved October meter consumption.",
                false
        );
        seedInstallationReading(
                inst2, prosumer1, coordinator,
                2026, 10,
                new BigDecimal("4950.000"), new BigDecimal("180.000"),
                ReadingStatus.REJECTED,
                "DEMO DATA: Intentionally inflated value demonstrating coordinator rejection & correction workflow.",
                "DEMO REVIEW: 4,950 kWh exceeds plausible monthly output for a 3.2 kW canopy. Please re-check decimal placement and resubmit a correction.",
                false
        );

        // --- Nov 2026 (PENDING - excluded from official community totals) ---
        seedInstallationReading(
                inst5, prosumer2, coordinator,
                2026, 11,
                new BigDecimal("215.000"), new BigDecimal("190.000"),
                ReadingStatus.PENDING,
                "DEMO DATA: Pending November micro-wind reading excluded from official totals until approved.",
                null,
                false
        );
        seedMeterReading(
                meter2, prosumer2, coordinator,
                2026, 11,
                new BigDecimal("240.000"),
                ReadingStatus.PENDING,
                "DEMO DATA: Pending November meter consumption awaiting coordinator approval.",
                null,
                false
        );
        seedMeterReading(
                meter1, prosumer1, coordinator,
                2026, 11,
                new BigDecimal("335.000"),
                ReadingStatus.PENDING,
                "DEMO DATA: Pending November home main meter consumption awaiting review.",
                null,
                false
        );

        // 5. Community initiative posts across categories and moderation statuses
        seedCommunityPost(
                prosumer1,
                "[Demo] Group Solar Panel Cleaning & Inverter Check – Block A",
                PostCategory.GROUP_PURCHASING,
                "DEMO INITIATIVE: Organizing a weekend bulk booking with a local certified technician to clean rooftop PV panels across Block A before peak summer.",
                "Green Park Block A",
                ModerationStatus.VISIBLE,
                null,
                null
        );
        seedCommunityPost(
                member1,
                "[Demo] Shift Heavy Appliances to 10 AM – 2 PM Solar Window",
                PostCategory.ENERGY_SAVING,
                "DEMO INITIATIVE: Neighbors in Lakeview Block C are scheduling washing machines and overhead water pumping during the midday solar recommendation window.",
                "Lakeview Apartments Block C",
                ModerationStatus.VISIBLE,
                null,
                null
        );
        seedCommunityPost(
                prosumer2,
                "[Demo] Neighborhood Rooftop Micro-Inverter Q&A Session",
                PostCategory.COMMUNITY_UPDATE,
                "DEMO INITIATIVE: Open community knowledge-sharing session comparing string inverters vs micro-inverters and reading submission tips.",
                "Sunrise Enclave Block B",
                ModerationStatus.VISIBLE,
                null,
                null
        );
        seedCommunityPost(
                member1,
                "[Demo] Unverified Commercial Solar Kit Flyer (Flagged Example)",
                PostCategory.GROUP_PURCHASING,
                "DEMO POST FOR MODERATION TESTING: Third-party vendor promotional offer pending coordinator verification of warranty terms.",
                "Lakeview Apartments Block C",
                ModerationStatus.FLAGGED,
                coordinator,
                "DEMO MODERATION NOTE: Flagged for vendor credential verification before cooperative endorsement."
        );

        log.info("Demo dataset verification complete (idempotent).");
    }

    private User getOrCreateUser(
            String email, String fullName, Role role, String locality, String rawPassword) {
        if (email == null || email.isBlank()) {
            return null;
        }
        String normalizedEmail = email.trim().toLowerCase();
        return userRepository.findByEmailIgnoreCase(normalizedEmail).orElseGet(() -> {
            if (rawPassword == null || rawPassword.isBlank()) {
                return null;
            }
            User user = new User();
            user.setFullName(fullName);
            user.setEmail(normalizedEmail);
            user.setPasswordHash(passwordEncoder.encode(rawPassword));
            user.setRole(role);
            user.setLocality(locality);
            User saved = userRepository.save(user);
            log.info("Seeded {} account: {}", role, normalizedEmail);
            return saved;
        });
    }

    private Installation getOrCreateInstallation(
            User owner,
            String name,
            InstallationType type,
            BigDecimal capacityKw,
            LocalDate commissioningDate,
            String locationArea) {
        return installationRepository.findByOwnerIdAndNameIgnoreCase(owner.getId(), name)
                .orElseGet(() -> {
                    Installation installation = new Installation();
                    installation.setOwner(owner);
                    installation.setName(name);
                    installation.setInstallationType(type);
                    installation.setCapacityKw(capacityKw);
                    installation.setCommissioningDate(commissioningDate);
                    installation.setLocationArea(locationArea);
                    installation.setActive(true);
                    return installationRepository.save(installation);
                });
    }

    private MemberMeter getOrCreateMeter(
            User owner, String meterNumber, String label, String locationArea) {
        return memberMeterRepository.findByMeterNumberIgnoreCase(meterNumber)
                .orElseGet(() -> {
                    MemberMeter meter = new MemberMeter();
                    meter.setOwner(owner);
                    meter.setMeterNumber(meterNumber);
                    meter.setLabel(label);
                    meter.setLocationArea(locationArea);
                    meter.setActive(true);
                    return memberMeterRepository.save(meter);
                });
    }

    private void seedInstallationReading(
            Installation installation,
            User submitter,
            User reviewer,
            int year,
            int month,
            BigDecimal genKwh,
            BigDecimal consKwh,
            ReadingStatus status,
            String notes,
            String reviewComment,
            boolean markNotificationRead) {
        if (energyReadingRepository.existsByInstallationIdAndPeriodYearAndPeriodMonth(
                installation.getId(), year, month)) {
            return;
        }
        LocalDate start = LocalDate.of(year, month, 1);
        EnergyReading reading = new EnergyReading();
        reading.setInstallation(installation);
        reading.setSubmittedBy(submitter);
        reading.setPeriodYear(year);
        reading.setPeriodMonth(month);
        reading.setPeriodStartDate(start);
        reading.setPeriodEndDate(start.withDayOfMonth(start.lengthOfMonth()));
        reading.setGenerationKwh(genKwh);
        reading.setConsumptionKwh(consKwh);
        reading.setStatus(status);
        reading.setNotes(notes);
        EnergyReading saved = energyReadingRepository.save(reading);

        persistReviewAndNotificationIfReviewed(
                saved, installation.getName(), submitter, reviewer, status, reviewComment, markNotificationRead);
    }

    private void seedMeterReading(
            MemberMeter meter,
            User submitter,
            User reviewer,
            int year,
            int month,
            BigDecimal consKwh,
            ReadingStatus status,
            String notes,
            String reviewComment,
            boolean markNotificationRead) {
        if (energyReadingRepository.existsByMemberMeterIdAndPeriodYearAndPeriodMonth(
                meter.getId(), year, month)) {
            return;
        }
        LocalDate start = LocalDate.of(year, month, 1);
        EnergyReading reading = new EnergyReading();
        reading.setMemberMeter(meter);
        reading.setSubmittedBy(submitter);
        reading.setPeriodYear(year);
        reading.setPeriodMonth(month);
        reading.setPeriodStartDate(start);
        reading.setPeriodEndDate(start.withDayOfMonth(start.lengthOfMonth()));
        reading.setGenerationKwh(BigDecimal.ZERO);
        reading.setConsumptionKwh(consKwh);
        reading.setStatus(status);
        reading.setNotes(notes);
        EnergyReading saved = energyReadingRepository.save(reading);

        persistReviewAndNotificationIfReviewed(
                saved, meter.getLabel(), submitter, reviewer, status, reviewComment, markNotificationRead);
    }

    private void persistReviewAndNotificationIfReviewed(
            EnergyReading reading,
            String sourceName,
            User submitter,
            User reviewer,
            ReadingStatus status,
            String reviewComment,
            boolean markNotificationRead) {
        if (status != ReadingStatus.APPROVED && status != ReadingStatus.REJECTED) {
            return;
        }
        ReviewDecision decision = status == ReadingStatus.APPROVED
                ? ReviewDecision.APPROVED
                : ReviewDecision.REJECTED;

        ReadingReview review = new ReadingReview();
        review.setReading(reading);
        review.setReviewer(reviewer);
        review.setDecision(decision);
        review.setReviewComment(reviewComment);
        readingReviewRepository.save(review);

        String period = String.format("%d-%02d", reading.getPeriodYear(), reading.getPeriodMonth());
        Notification notification = new Notification();
        notification.setRecipient(submitter);
        notification.setRelatedReading(reading);
        notification.setTitle(
                decision == ReviewDecision.APPROVED
                        ? "Energy reading approved (" + period + ") [Demo]"
                        : "Energy reading rejected (" + period + ") [Demo]");
        notification.setMessage(
                "DEMO NOTIFICATION: Reading for " + sourceName + " (" + period + ") was " + decision.name()
                        + (reviewComment != null ? ". Coordinator comment: " + reviewComment : "."));
        notification.setRead(markNotificationRead);
        notificationRepository.save(notification);
    }

    private void seedCommunityPost(
            User author,
            String title,
            PostCategory category,
            String content,
            String locationArea,
            ModerationStatus moderationStatus,
            User moderatedBy,
            String moderationNote) {
        if (communityPostRepository.existsByTitleIgnoreCase(title)) {
            return;
        }
        CommunityPost post = new CommunityPost();
        post.setAuthor(author);
        post.setTitle(title);
        post.setCategory(category);
        post.setContent(content);
        post.setLocationArea(locationArea);
        post.setModerationStatus(moderationStatus);
        post.setModeratedBy(moderatedBy);
        post.setModerationNote(moderationNote);
        communityPostRepository.save(post);
    }
}
