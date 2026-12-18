package com.sunshare.service;

import com.sunshare.dto.dashboard.CoordinatorDashboardDto;
import com.sunshare.dto.dashboard.MemberDashboardDto;
import com.sunshare.dto.insights.CommunityInsightsDto;
import com.sunshare.dto.insights.EmissionEstimateDto;
import com.sunshare.dto.insights.TrendsResponseDto;
import com.sunshare.entity.EmissionFactor;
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
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class DashboardServiceTest {

    @Mock private UserRepository userRepository;
    @Mock private InstallationRepository installationRepository;
    @Mock private MemberMeterRepository memberMeterRepository;
    @Mock private EnergyReadingRepository energyReadingRepository;
    @Mock private ReadingReviewRepository readingReviewRepository;
    @Mock private NotificationRepository notificationRepository;
    @Mock private CommunityPostRepository communityPostRepository;
    @Mock private InsightsService insightsService;
    @Mock private EmissionFactorService emissionFactorService;
    @Mock private CurrentUserService currentUserService;

    private DashboardService dashboardService;

    @BeforeEach
    void setUp() {
        dashboardService = new DashboardService(
                userRepository,
                installationRepository,
                memberMeterRepository,
                energyReadingRepository,
                readingReviewRepository,
                notificationRepository,
                communityPostRepository,
                insightsService,
                emissionFactorService,
                currentUserService
        );
    }

    @Test
    void getMemberDashboard_shouldAggregateCountsAndTotalsFromRepositories() {
        User member = new User();
        member.setFullName("Test Member");
        member.setRole(Role.MEMBER);

        when(currentUserService.getCurrentUser()).thenReturn(member);
        when(installationRepository.countByOwnerIdAndActiveTrue(any())).thenReturn(2L);
        when(memberMeterRepository.countByOwnerIdAndActiveTrue(any())).thenReturn(1L);
        when(energyReadingRepository.sumUserRecordedTotals(any())).thenReturn(new UserRecordedTotalsProjection() {
            @Override public BigDecimal getTotalGenerationKwh() { return new BigDecimal("650.500"); }
            @Override public BigDecimal getTotalConsumptionKwh() { return new BigDecimal("420.000"); }
        });
        when(energyReadingRepository.countBySubmittedById(any())).thenReturn(4L);
        when(energyReadingRepository.countBySubmittedByIdAndStatus(any(), eq(ReadingStatus.APPROVED))).thenReturn(2L);
        when(energyReadingRepository.countBySubmittedByIdAndStatus(any(), eq(ReadingStatus.PENDING))).thenReturn(1L);
        when(energyReadingRepository.countBySubmittedByIdAndStatus(any(), eq(ReadingStatus.REJECTED))).thenReturn(1L);
        when(notificationRepository.countByRecipientIdAndReadFalse(any())).thenReturn(3L);
        when(energyReadingRepository.searchReadings(any(), any(), any(), any(), any())).thenReturn(Page.empty());
        when(notificationRepository.findByRecipientIdOrderByCreatedAtDesc(any(), any())).thenReturn(Page.empty());
        when(insightsService.getCommunityInsights(null, null)).thenReturn(new CommunityInsightsDto(
                "APPROVED_READINGS_ONLY", BigDecimal.TEN, BigDecimal.ONE, 1, 1, 1, BigDecimal.ONE,
                "ESTIMATE", new EmissionEstimateDto(BigDecimal.ONE, BigDecimal.ONE, "CEA", LocalDate.now(), "EST")
        ));
        when(insightsService.getCommunityTrends(null)).thenReturn(new TrendsResponseDto(null, "APPROVED_READINGS_ONLY", List.of()));

        MemberDashboardDto dto = dashboardService.getMemberDashboard();

        assertEquals(2L, dto.totalInstallations());
        assertEquals(1L, dto.totalMeters());
        assertEquals(new BigDecimal("650.500"), dto.totalRecordedGenerationKwh());
        assertEquals(2L, dto.approvedReadingsCount());
        assertEquals(1L, dto.pendingReadingsCount());
        assertEquals(1L, dto.rejectedReadingsCount());
    }

    @Test
    void getCoordinatorDashboard_shouldIncludeAlertsAndCounts() {
        EmissionFactor factor = new EmissionFactor();
        factor.setKgCo2PerKwh(new BigDecimal("0.7160"));
        factor.setSourceName("CEA Baseline");
        factor.setRegion("India");
        factor.setEffectiveFrom(LocalDate.of(2025, 1, 1));
        factor.setActive(true);

        when(userRepository.countByRoleAndActiveTrue(Role.MEMBER)).thenReturn(5L);
        when(installationRepository.count()).thenReturn(6L);
        when(installationRepository.countByActiveTrue()).thenReturn(5L);
        when(energyReadingRepository.count()).thenReturn(10L);
        when(energyReadingRepository.countByStatus(ReadingStatus.PENDING)).thenReturn(2L);
        when(energyReadingRepository.countByStatus(ReadingStatus.APPROVED)).thenReturn(7L);
        when(energyReadingRepository.countByStatus(ReadingStatus.REJECTED)).thenReturn(1L);
        when(communityPostRepository.countByModerationStatus(ModerationStatus.FLAGGED)).thenReturn(1L);
        when(energyReadingRepository.countByStatusAndCreatedAtBefore(eq(ReadingStatus.PENDING), any())).thenReturn(0L);
        when(insightsService.getCommunityInsights(null, null)).thenReturn(new CommunityInsightsDto(
                "APPROVED_READINGS_ONLY", BigDecimal.TEN, BigDecimal.ONE, 5, 3, 7, BigDecimal.ONE,
                "ESTIMATE", new EmissionEstimateDto(BigDecimal.ONE, BigDecimal.ONE, "CEA", LocalDate.now(), "EST")
        ));
        when(emissionFactorService.resolveFactorForDate(any())).thenReturn(factor);
        when(energyReadingRepository.findByStatusOrderByCreatedAtAsc(eq(ReadingStatus.PENDING), any())).thenReturn(Page.empty());
        when(readingReviewRepository.findTop5ByOrderByReviewedAtDesc()).thenReturn(List.of());

        CoordinatorDashboardDto dto = dashboardService.getCoordinatorDashboard();

        assertEquals(5L, dto.totalRegisteredMembers());
        assertEquals(6L, dto.totalInstallations());
        assertEquals(2L, dto.pendingApprovalsCount());
        assertEquals(7L, dto.approvedReadingsCount());
        assertEquals(1L, dto.rejectedReadingsCount());
        assertFalse(dto.dataQualityAlerts().isEmpty());
    }
}
