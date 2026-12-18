package com.sunshare.service;

import com.sunshare.dto.dashboard.CoordinatorDashboardDto;
import com.sunshare.dto.dashboard.DataQualityAlertDto;
import com.sunshare.dto.dashboard.MemberDashboardDto;
import com.sunshare.dto.dashboard.RecentReviewActivityDto;
import com.sunshare.dto.emission.EmissionFactorDto;
import com.sunshare.dto.insights.CommunityInsightsDto;
import com.sunshare.dto.insights.MonthlyTrendPointDto;
import com.sunshare.dto.notification.NotificationDto;
import com.sunshare.dto.reading.ReadingDto;
import com.sunshare.entity.ModerationStatus;
import com.sunshare.entity.ReadingStatus;
import com.sunshare.entity.Role;
import com.sunshare.entity.User;
import com.sunshare.repository.CommunityPostRepository;
import com.sunshare.repository.EnergyReadingRepository;
import com.sunshare.repository.EnergyReadingRepository.UserRecordedTotalsProjection;
import com.sunshare.repository.InstallationRepository;
import com.sunshare.repository.MemberMeterRepository;
import com.sunshare.repository.NotificationRepository;
import com.sunshare.repository.ReadingReviewRepository;
import com.sunshare.repository.UserRepository;
import org.springframework.data.domain.PageRequest;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;

/**
 * Builds role-specific dashboard summaries from live database records.
 */
@Service
public class DashboardService {

    private final UserRepository userRepository;
    private final InstallationRepository installationRepository;
    private final MemberMeterRepository memberMeterRepository;
    private final EnergyReadingRepository energyReadingRepository;
    private final ReadingReviewRepository readingReviewRepository;
    private final NotificationRepository notificationRepository;
    private final CommunityPostRepository communityPostRepository;
    private final InsightsService insightsService;
    private final EmissionFactorService emissionFactorService;
    private final CurrentUserService currentUserService;

    public DashboardService(
            UserRepository userRepository,
            InstallationRepository installationRepository,
            MemberMeterRepository memberMeterRepository,
            EnergyReadingRepository energyReadingRepository,
            ReadingReviewRepository readingReviewRepository,
            NotificationRepository notificationRepository,
            CommunityPostRepository communityPostRepository,
            InsightsService insightsService,
            EmissionFactorService emissionFactorService,
            CurrentUserService currentUserService) {
        this.userRepository = userRepository;
        this.installationRepository = installationRepository;
        this.memberMeterRepository = memberMeterRepository;
        this.energyReadingRepository = energyReadingRepository;
        this.readingReviewRepository = readingReviewRepository;
        this.notificationRepository = notificationRepository;
        this.communityPostRepository = communityPostRepository;
        this.insightsService = insightsService;
        this.emissionFactorService = emissionFactorService;
        this.currentUserService = currentUserService;
    }

    @Transactional(readOnly = true)
    public MemberDashboardDto getMemberDashboard() {
        User user = currentUserService.getCurrentUser();
        Long userId = user.getId();

        long totalInstallations = installationRepository.countByOwnerIdAndActiveTrue(userId);
        long totalMeters = memberMeterRepository.countByOwnerIdAndActiveTrue(userId);

        UserRecordedTotalsProjection recorded = energyReadingRepository.sumUserRecordedTotals(userId);
        BigDecimal recordedGen = recorded != null && recorded.getTotalGenerationKwh() != null
                ? recorded.getTotalGenerationKwh()
                : BigDecimal.ZERO;
        BigDecimal recordedCons = recorded != null && recorded.getTotalConsumptionKwh() != null
                ? recorded.getTotalConsumptionKwh()
                : BigDecimal.ZERO;

        long totalReadings = energyReadingRepository.countBySubmittedById(userId);
        long approvedCount = energyReadingRepository.countBySubmittedByIdAndStatus(userId, ReadingStatus.APPROVED);
        long pendingCount = energyReadingRepository.countBySubmittedByIdAndStatus(userId, ReadingStatus.PENDING);
        long rejectedCount = energyReadingRepository.countBySubmittedByIdAndStatus(userId, ReadingStatus.REJECTED);
        long unreadNotifs = notificationRepository.countByRecipientIdAndReadFalse(userId);

        List<ReadingDto> recentReadings = energyReadingRepository
                .searchReadings(userId, null, null, null, PageRequest.of(0, 5))
                .getContent()
                .stream()
                .map(ReadingDto::from)
                .toList();

        List<NotificationDto> recentNotifications = notificationRepository
                .findByRecipientIdOrderByCreatedAtDesc(userId, PageRequest.of(0, 5))
                .getContent()
                .stream()
                .map(NotificationDto::from)
                .toList();

        CommunityInsightsDto communityInsights = insightsService.getCommunityInsights(null, null);
        List<MonthlyTrendPointDto> communityTrends = insightsService.getCommunityTrends(null).trends();

        return new MemberDashboardDto(
                totalInstallations,
                totalMeters,
                recordedGen,
                recordedCons,
                totalReadings,
                approvedCount,
                pendingCount,
                rejectedCount,
                unreadNotifs,
                recentReadings,
                recentNotifications,
                communityInsights,
                communityTrends
        );
    }

    @Transactional(readOnly = true)
    @PreAuthorize("hasRole('COORDINATOR')")
    public CoordinatorDashboardDto getCoordinatorDashboard() {
        long totalMembers = userRepository.countByRoleAndActiveTrue(Role.MEMBER);
        long totalInstallations = installationRepository.count();
        long activeInstallations = installationRepository.countByActiveTrue();

        long totalSubmitted = energyReadingRepository.count();
        long pendingCount = energyReadingRepository.countByStatus(ReadingStatus.PENDING);
        long approvedCount = energyReadingRepository.countByStatus(ReadingStatus.APPROVED);
        long rejectedCount = energyReadingRepository.countByStatus(ReadingStatus.REJECTED);
        long flaggedPostsCount = communityPostRepository.countByModerationStatus(ModerationStatus.FLAGGED);

        CommunityInsightsDto communityInsights = insightsService.getCommunityInsights(null, null);
        EmissionFactorDto activeFactor = EmissionFactorDto.from(
                emissionFactorService.resolveFactorForDate(LocalDate.now()));

        List<ReadingDto> oldestPending = energyReadingRepository
                .findByStatusOrderByCreatedAtAsc(ReadingStatus.PENDING, PageRequest.of(0, 5))
                .getContent()
                .stream()
                .map(ReadingDto::from)
                .toList();

        List<RecentReviewActivityDto> recentReviews = readingReviewRepository
                .findTop5ByOrderByReviewedAtDesc()
                .stream()
                .map(RecentReviewActivityDto::from)
                .toList();

        List<DataQualityAlertDto> alerts = buildAlerts(
                pendingCount, rejectedCount, flaggedPostsCount, activeInstallations);

        return new CoordinatorDashboardDto(
                totalMembers,
                totalInstallations,
                activeInstallations,
                totalSubmitted,
                pendingCount,
                approvedCount,
                rejectedCount,
                flaggedPostsCount,
                communityInsights,
                activeFactor,
                oldestPending,
                recentReviews,
                alerts
        );
    }

    private List<DataQualityAlertDto> buildAlerts(
            long pendingCount, long rejectedCount, long flaggedPostsCount, long activeInstallations) {
        List<DataQualityAlertDto> alerts = new ArrayList<>();

        long agedPendingCount = energyReadingRepository.countByStatusAndCreatedAtBefore(
                ReadingStatus.PENDING, Instant.now().minus(7, ChronoUnit.DAYS));

        if (agedPendingCount > 0) {
            alerts.add(new DataQualityAlertDto(
                    "AGED_PENDING",
                    "Aged Pending Readings",
                    "danger",
                    agedPendingCount + " pending reading(s) have awaited review for more than 7 days.",
                    "/coordinator/reviews"
            ));
        } else if (pendingCount > 0) {
            alerts.add(new DataQualityAlertDto(
                    "PENDING_QUEUE",
                    "Pending Approvals Queue",
                    "warning",
                    pendingCount + " submitted reading(s) await verification before updating official totals.",
                    "/coordinator/reviews"
            ));
        }

        if (rejectedCount > 0) {
            alerts.add(new DataQualityAlertDto(
                    "REJECTED_OPEN",
                    "Rejected Submissions",
                    "info",
                    rejectedCount + " reading(s) are currently REJECTED (excluded from community statistics).",
                    "/coordinator/reviews"
            ));
        }

        if (flaggedPostsCount > 0) {
            alerts.add(new DataQualityAlertDto(
                    "FLAGGED_POSTS",
                    "Flagged Community Posts",
                    "warning",
                    flaggedPostsCount + " community initiative post(s) flagged for coordinator moderation.",
                    "/community"
            ));
        }

        if (activeInstallations == 0) {
            alerts.add(new DataQualityAlertDto(
                    "NO_ACTIVE_INSTALLATIONS",
                    "No Active Installations",
                    "info",
                    "No active renewable installations are currently registered in the community.",
                    "/coordinator"
            ));
        }

        return alerts;
    }
}
