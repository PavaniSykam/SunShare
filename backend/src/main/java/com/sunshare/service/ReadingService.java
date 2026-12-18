package com.sunshare.service;

import com.sunshare.dto.PagedResponse;
import com.sunshare.dto.dashboard.RecentReviewActivityDto;
import com.sunshare.dto.reading.ReadingDto;
import com.sunshare.dto.reading.ReadingRequest;
import com.sunshare.dto.reading.ReadingReviewDto;
import com.sunshare.dto.reading.ReviewOutcomeDto;
import com.sunshare.dto.reading.ReviewRequest;
import com.sunshare.entity.EnergyReading;
import com.sunshare.entity.Installation;
import com.sunshare.entity.MemberMeter;
import com.sunshare.entity.ReadingReview;
import com.sunshare.entity.ReadingStatus;
import com.sunshare.entity.ReviewDecision;
import com.sunshare.entity.Role;
import com.sunshare.entity.User;
import com.sunshare.exception.BusinessRuleException;
import com.sunshare.exception.DuplicateResourceException;
import com.sunshare.exception.ForbiddenOperationException;
import com.sunshare.exception.ResourceNotFoundException;
import com.sunshare.repository.EnergyReadingRepository;
import com.sunshare.repository.ReadingReviewRepository;
import com.sunshare.validation.ReadingValidator;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Handles monthly energy reading submissions, duplicate prevention, corrections,
 * and transactional coordinator approval/rejection workflows.
 */
@Service
public class ReadingService {

    private static final List<ReadingStatus> ACTIVE_STATUSES = List.of(
            ReadingStatus.PENDING, ReadingStatus.APPROVED);

    private final EnergyReadingRepository readingRepository;
    private final ReadingReviewRepository reviewRepository;
    private final InstallationService installationService;
    private final MemberMeterService memberMeterService;
    private final CurrentUserService currentUserService;
    private final NotificationService notificationService;
    private final ReadingValidator readingValidator;

    public ReadingService(
            EnergyReadingRepository readingRepository,
            ReadingReviewRepository reviewRepository,
            InstallationService installationService,
            MemberMeterService memberMeterService,
            CurrentUserService currentUserService,
            NotificationService notificationService,
            ReadingValidator readingValidator) {
        this.readingRepository = readingRepository;
        this.reviewRepository = reviewRepository;
        this.installationService = installationService;
        this.memberMeterService = memberMeterService;
        this.currentUserService = currentUserService;
        this.notificationService = notificationService;
        this.readingValidator = readingValidator;
    }

    @Transactional
    public ReadingDto submit(ReadingRequest request) {
        readingValidator.validateSubmission(request);
        User currentUser = currentUserService.getCurrentUser();

        EnergyReading reading = new EnergyReading();
        reading.setSubmittedBy(currentUser);
        reading.setPeriodYear(request.periodYear());
        reading.setPeriodMonth(request.periodMonth());
        reading.setPeriodStartDate(request.periodStartDate());
        reading.setPeriodEndDate(request.periodEndDate());
        reading.setGenerationKwh(request.generationKwh());
        reading.setConsumptionKwh(request.consumptionKwh());
        reading.setStatus(ReadingStatus.PENDING);
        reading.setNotes(request.notes() != null ? request.notes().trim() : null);

        if (request.installationId() != null) {
            Installation installation = installationService.findOwnedInstallation(
                    request.installationId(), currentUser);
            if (!installation.isActive()) {
                throw new BusinessRuleException("Cannot submit readings for a deactivated installation.");
            }
            if (readingRepository.existsByInstallationIdAndPeriodYearAndPeriodMonthAndStatusIn(
                    installation.getId(), request.periodYear(), request.periodMonth(), ACTIVE_STATUSES)) {
                throw new DuplicateResourceException(
                        "An active (PENDING or APPROVED) reading already exists for this installation and period.");
            }
            reading.setInstallation(installation);
        } else {
            MemberMeter meter = memberMeterService.findOwnedMeter(
                    request.memberMeterId(), currentUser);
            if (!meter.isActive()) {
                throw new BusinessRuleException("Cannot submit readings for a deactivated meter.");
            }
            if (readingRepository.existsByMemberMeterIdAndPeriodYearAndPeriodMonthAndStatusIn(
                    meter.getId(), request.periodYear(), request.periodMonth(), ACTIVE_STATUSES)) {
                throw new DuplicateResourceException(
                        "An active (PENDING or APPROVED) reading already exists for this meter and period.");
            }
            reading.setMemberMeter(meter);
        }

        if (request.correctsReadingId() != null) {
            EnergyReading prior = findOrThrow(request.correctsReadingId());
            if (!prior.getSubmittedBy().getId().equals(currentUser.getId())) {
                throw new ForbiddenOperationException("You can only reference your own prior reading for correction.");
            }
            if (prior.getStatus() != ReadingStatus.REJECTED) {
                throw new BusinessRuleException("Only REJECTED readings can be corrected via resubmission.");
            }
            boolean sameInstallation = reading.getInstallation() != null && prior.getInstallation() != null
                    && reading.getInstallation().getId().equals(prior.getInstallation().getId());
            boolean sameMeter = reading.getMemberMeter() != null && prior.getMemberMeter() != null
                    && reading.getMemberMeter().getId().equals(prior.getMemberMeter().getId());
            if (!sameInstallation && !sameMeter) {
                throw new BusinessRuleException("Correction reading must reference the same installation or meter.");
            }
            reading.setCorrectsReading(prior);
        }

        return ReadingDto.from(readingRepository.save(reading));
    }

    @Transactional(readOnly = true)
    public PagedResponse<ReadingDto> list(
            ReadingStatus status, Integer year, Integer month, int page, int size) {
        User currentUser = currentUserService.getCurrentUser();
        Long submitterFilter = currentUser.getRole() == Role.COORDINATOR ? null : currentUser.getId();

        Pageable pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100));
        Page<EnergyReading> rawPage = readingRepository.searchReadings(submitterFilter, status, year, month, pageable);
        Map<Long, ReadingReview> latestReviews = loadLatestReviews(rawPage.getContent());
        Page<ReadingDto> result = rawPage.map(r -> ReadingDto.from(r, latestReviews.get(r.getId())));
        return PagedResponse.from(result);
    }

    @Transactional(readOnly = true)
    public ReadingDto getById(Long id) {
        User currentUser = currentUserService.getCurrentUser();
        EnergyReading reading = findReadableReading(id, currentUser);
        ReadingReview latest = reviewRepository.findByReadingIdInOrderByReviewedAtDesc(List.of(id))
                .stream().findFirst().orElse(null);
        return ReadingDto.from(reading, latest);
    }

    @Transactional(readOnly = true)
    @PreAuthorize("hasRole('COORDINATOR')")
    public PagedResponse<ReadingDto> listPending(int page, int size) {
        return listPending(null, null, null, null, page, size);
    }

    @Transactional(readOnly = true)
    @PreAuthorize("hasRole('COORDINATOR')")
    public PagedResponse<ReadingDto> listPending(
            Integer year, Integer month, String sourceType, String search, int page, int size) {
        Pageable pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100));
        String normalizedSourceType = normalizeSourceType(sourceType);
        String searchPattern = toLikePattern(search);
        Page<ReadingDto> result = readingRepository
                .searchPendingReadings(year, month, normalizedSourceType, searchPattern, pageable)
                .map(ReadingDto::from);
        return PagedResponse.from(result);
    }

    @Transactional(readOnly = true)
    @PreAuthorize("hasRole('COORDINATOR')")
    public PagedResponse<RecentReviewActivityDto> listReviewHistory(
            ReviewDecision decision, String search, int page, int size) {
        Pageable pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100));
        Page<RecentReviewActivityDto> result = reviewRepository
                .searchReviewHistory(decision, toLikePattern(search), pageable)
                .map(RecentReviewActivityDto::from);
        return PagedResponse.from(result);
    }

    @Transactional
    @PreAuthorize("hasRole('COORDINATOR')")
    public ReviewOutcomeDto review(Long readingId, ReviewRequest request) {
        User reviewer = currentUserService.getCurrentUser();
        EnergyReading reading = findOrThrow(readingId);

        if (reading.getStatus() != ReadingStatus.PENDING) {
            throw new DuplicateResourceException(
                    "Reading " + readingId + " has already been processed with status " + reading.getStatus());
        }

        String trimmedComment = request.reviewComment() != null ? request.reviewComment().trim() : null;
        if (request.decision() == ReviewDecision.REJECTED && (trimmedComment == null || trimmedComment.isEmpty())) {
            throw new BusinessRuleException("A review comment is required when rejecting a reading.");
        }

        reading.setStatus(request.decision() == ReviewDecision.APPROVED
                ? ReadingStatus.APPROVED
                : ReadingStatus.REJECTED);
        EnergyReading savedReading = readingRepository.save(reading);

        ReadingReview review = new ReadingReview();
        review.setReading(savedReading);
        review.setReviewer(reviewer);
        review.setDecision(request.decision());
        review.setReviewComment(trimmedComment);
        ReadingReview savedReview = reviewRepository.save(review);

        notificationService.notifyReadingReviewed(savedReading, request.decision(), trimmedComment);

        return new ReviewOutcomeDto(ReadingDto.from(savedReading, savedReview), ReadingReviewDto.from(savedReview));
    }

    @Transactional(readOnly = true)
    public List<ReadingReviewDto> getReviewHistory(Long readingId) {
        User currentUser = currentUserService.getCurrentUser();
        findReadableReading(readingId, currentUser);
        return reviewRepository.findByReadingIdOrderByReviewedAtAsc(readingId)
                .stream()
                .map(ReadingReviewDto::from)
                .toList();
    }

    private EnergyReading findReadableReading(Long id, User currentUser) {
        EnergyReading reading = findOrThrow(id);
        boolean isSubmitter = reading.getSubmittedBy().getId().equals(currentUser.getId());
        boolean isCoordinator = currentUser.getRole() == Role.COORDINATOR;
        if (!isSubmitter && !isCoordinator) {
            throw new ForbiddenOperationException("You do not have access to this energy reading");
        }
        return reading;
    }

    private Map<Long, ReadingReview> loadLatestReviews(List<EnergyReading> readings) {
        if (readings == null || readings.isEmpty()) {
            return Map.of();
        }
        List<Long> ids = readings.stream().map(EnergyReading::getId).toList();
        Map<Long, ReadingReview> latestByReading = new HashMap<>();
        for (ReadingReview review : reviewRepository.findByReadingIdInOrderByReviewedAtDesc(ids)) {
            latestByReading.putIfAbsent(review.getReading().getId(), review);
        }
        return latestByReading;
    }

    private String normalizeSourceType(String sourceType) {
        if (sourceType == null || sourceType.isBlank()) {
            return "ALL";
        }
        String normalized = sourceType.trim().toUpperCase();
        if (!normalized.equals("INSTALLATION") && !normalized.equals("METER") && !normalized.equals("ALL")) {
            throw new BusinessRuleException("sourceType filter must be ALL, INSTALLATION, or METER");
        }
        return normalized;
    }

    private String toLikePattern(String search) {
        if (search == null || search.isBlank()) {
            return "";
        }
        return "%" + search.trim().toLowerCase() + "%";
    }

    private EnergyReading findOrThrow(Long id) {
        return readingRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Energy reading not found with id: " + id));
    }
}
