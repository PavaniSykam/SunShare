package com.sunshare.service;

import com.sunshare.dto.reading.ReadingDto;
import com.sunshare.dto.reading.ReadingRequest;
import com.sunshare.dto.reading.ReviewOutcomeDto;
import com.sunshare.dto.reading.ReviewRequest;
import com.sunshare.entity.EnergyReading;
import com.sunshare.entity.Installation;
import com.sunshare.entity.InstallationType;
import com.sunshare.entity.ReadingReview;
import com.sunshare.entity.ReadingStatus;
import com.sunshare.entity.ReviewDecision;
import com.sunshare.entity.Role;
import com.sunshare.entity.User;
import com.sunshare.exception.BusinessRuleException;
import com.sunshare.exception.DuplicateResourceException;
import com.sunshare.exception.ForbiddenOperationException;
import com.sunshare.repository.EnergyReadingRepository;
import com.sunshare.repository.ReadingReviewRepository;
import com.sunshare.validation.ReadingValidator;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import org.springframework.data.domain.PageImpl;

@ExtendWith(MockitoExtension.class)
class ReadingServiceTest {

    @Mock
    private EnergyReadingRepository readingRepository;
    @Mock
    private ReadingReviewRepository reviewRepository;
    @Mock
    private InstallationService installationService;
    @Mock
    private MemberMeterService memberMeterService;
    @Mock
    private CurrentUserService currentUserService;
    @Mock
    private NotificationService notificationService;

    private ReadingService readingService;

    private User member;
    private User coordinator;
    private Installation installation;

    @BeforeEach
    void setUp() {
        readingService = new ReadingService(
                readingRepository,
                reviewRepository,
                installationService,
                memberMeterService,
                currentUserService,
                notificationService,
                new ReadingValidator()
        );

        member = new User();
        member.setFullName("Aarav Sharma");
        member.setEmail("aarav@sunshare.org");
        member.setRole(Role.MEMBER);

        coordinator = new User();
        coordinator.setFullName("Meera Nair");
        coordinator.setEmail("coordinator@sunshare.org");
        coordinator.setRole(Role.COORDINATOR);

        installation = new Installation();
        installation.setOwner(member);
        installation.setName("Rooftop Solar");
        installation.setInstallationType(InstallationType.ROOFTOP_SOLAR);
        installation.setCapacityKw(new BigDecimal("5.00"));
        installation.setCommissioningDate(LocalDate.of(2025, 1, 1));
        installation.setLocationArea("Block B");
        installation.setActive(true);
    }

    @Test
    void submit_shouldRejectWhenBothSourcesProvided() {
        ReadingRequest request = new ReadingRequest(
                1L, 2L, 2026, 11,
                LocalDate.of(2026, 11, 1), LocalDate.of(2026, 11, 30),
                new BigDecimal("100.000"), new BigDecimal("50.000"), null, null);

        assertThrows(BusinessRuleException.class, () -> readingService.submit(request));
    }

    @Test
    void submit_shouldRejectMeterWithGeneration() {
        ReadingRequest request = new ReadingRequest(
                null, 2L, 2026, 11,
                LocalDate.of(2026, 11, 1), LocalDate.of(2026, 11, 30),
                new BigDecimal("10.000"), new BigDecimal("50.000"), null, null);

        assertThrows(BusinessRuleException.class, () -> readingService.submit(request));
    }

    @Test
    void submit_shouldRejectDuplicateActivePeriod() {
        ReadingRequest request = new ReadingRequest(
                1L, null, 2026, 11,
                LocalDate.of(2026, 11, 1), LocalDate.of(2026, 11, 30),
                new BigDecimal("400.000"), new BigDecimal("250.000"), "Nov reading", null);

        when(currentUserService.getCurrentUser()).thenReturn(member);
        when(installationService.findOwnedInstallation(1L, member)).thenReturn(installation);
        when(readingRepository.existsByInstallationIdAndPeriodYearAndPeriodMonthAndStatusIn(
                any(), eq(2026), eq(11), anyCollection())).thenReturn(true);

        assertThrows(DuplicateResourceException.class, () -> readingService.submit(request));
    }

    @Test
    void submit_shouldPropagateForbiddenWhenNotOwner() {
        ReadingRequest request = new ReadingRequest(
                99L, null, 2026, 11,
                LocalDate.of(2026, 11, 1), LocalDate.of(2026, 11, 30),
                new BigDecimal("400.000"), new BigDecimal("250.000"), null, null);

        when(currentUserService.getCurrentUser()).thenReturn(member);
        when(installationService.findOwnedInstallation(99L, member))
                .thenThrow(new ForbiddenOperationException("Not owner"));

        assertThrows(ForbiddenOperationException.class, () -> readingService.submit(request));
    }

    @Test
    void submit_shouldSavePendingReading() {
        ReadingRequest request = new ReadingRequest(
                1L, null, 2026, 11,
                LocalDate.of(2026, 11, 1), LocalDate.of(2026, 11, 30),
                new BigDecimal("400.000"), new BigDecimal("250.000"), "Verified", null);

        when(currentUserService.getCurrentUser()).thenReturn(member);
        when(installationService.findOwnedInstallation(1L, member)).thenReturn(installation);
        when(readingRepository.existsByInstallationIdAndPeriodYearAndPeriodMonthAndStatusIn(
                any(), eq(2026), eq(11), anyCollection())).thenReturn(false);
        when(readingRepository.save(any(EnergyReading.class))).thenAnswer(inv -> inv.getArgument(0));

        ReadingDto result = readingService.submit(request);
        assertEquals(ReadingStatus.PENDING, result.status());
        assertEquals(new BigDecimal("400.000"), result.generationKwh());
    }

    @Test
    void review_shouldRequireCommentOnRejection() {
        EnergyReading pending = new EnergyReading();
        pending.setStatus(ReadingStatus.PENDING);

        when(currentUserService.getCurrentUser()).thenReturn(coordinator);
        when(readingRepository.findById(10L)).thenReturn(Optional.of(pending));

        assertThrows(BusinessRuleException.class,
                () -> readingService.review(10L, new ReviewRequest(ReviewDecision.REJECTED, "  ")));
    }

    @Test
    void review_shouldApproveSaveReviewAndNotify() {
        EnergyReading pending = new EnergyReading();
        pending.setInstallation(installation);
        pending.setSubmittedBy(member);
        pending.setPeriodYear(2026);
        pending.setPeriodMonth(11);
        pending.setStatus(ReadingStatus.PENDING);

        when(currentUserService.getCurrentUser()).thenReturn(coordinator);
        when(readingRepository.findById(10L)).thenReturn(Optional.of(pending));
        when(readingRepository.save(any(EnergyReading.class))).thenAnswer(inv -> inv.getArgument(0));
        when(reviewRepository.save(any(ReadingReview.class))).thenAnswer(inv -> inv.getArgument(0));

        ReviewOutcomeDto outcome = readingService.review(
                10L, new ReviewRequest(ReviewDecision.APPROVED, "Looks good"));

        assertEquals(ReadingStatus.APPROVED, outcome.reading().status());
        assertEquals(ReviewDecision.APPROVED, outcome.latestReview().decision());
        verify(notificationService).notifyReadingReviewed(pending, ReviewDecision.APPROVED, "Looks good");
    }

    @Test
    void listPending_shouldNormalizeFiltersAndRejectInvalidSourceType() {
        when(readingRepository.searchPendingReadings(eq(2026), eq(11), eq("INSTALLATION"), eq("%solar%"), any()))
                .thenReturn(new PageImpl<>(List.of()));

        var page = readingService.listPending(2026, 11, "installation", " Solar ", 0, 10);
        assertEquals(0, page.totalElements());

        assertThrows(BusinessRuleException.class,
                () -> readingService.listPending(null, null, "GRID_EXPORT", null, 0, 10));
    }

    @Test
    void listReviewHistory_shouldPassDecisionAndNormalizedSearch() {
        when(reviewRepository.searchReviewHistory(eq(ReviewDecision.REJECTED), eq("%inverter%"), any()))
                .thenReturn(new PageImpl<>(List.of()));

        var history = readingService.listReviewHistory(ReviewDecision.REJECTED, " Inverter ", 0, 10);
        assertEquals(0, history.totalElements());
    }
}
