package com.sunshare.service;

import com.sunshare.dto.insights.CommunityInsightsDto;
import com.sunshare.entity.EmissionFactor;
import com.sunshare.repository.EnergyReadingRepository;
import com.sunshare.repository.EnergyReadingRepository.ApprovedTotalsProjection;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class InsightsServiceTest {

    @Mock
    private EnergyReadingRepository energyReadingRepository;
    @Mock
    private InstallationService installationService;
    @Mock
    private MemberMeterService memberMeterService;
    @Mock
    private CurrentUserService currentUserService;
    @Mock
    private com.sunshare.repository.EmissionFactorRepository emissionFactorRepository;

    private InsightsService insightsService;

    @BeforeEach
    void setUp() {
        EmissionFactorService emissionFactorService =
                new EmissionFactorService(emissionFactorRepository, currentUserService);
        insightsService = new InsightsService(
                energyReadingRepository,
                installationService,
                memberMeterService,
                emissionFactorService,
                currentUserService
        );
    }

    @Test
    void getCommunityInsights_shouldReturnApprovedTotalsAndEstimatedEmissions() {
        ApprovedTotalsProjection projection = new ApprovedTotalsProjection() {
            @Override public BigDecimal getTotalGenerationKwh() { return new BigDecimal("1000.000"); }
            @Override public BigDecimal getTotalConsumptionKwh() { return new BigDecimal("800.000"); }
            @Override public BigDecimal getEstimatedSelfConsumptionKwh() { return new BigDecimal("750.000"); }
            @Override public long getApprovedReadingsCount() { return 5L; }
            @Override public long getParticipatingInstallationsCount() { return 3L; }
            @Override public long getParticipatingMetersCount() { return 2L; }
        };

        EmissionFactor factor = new EmissionFactor();
        factor.setKgCo2PerKwh(new BigDecimal("0.7160"));
        factor.setSourceName("CEA India Baseline");
        factor.setEffectiveFrom(LocalDate.of(2025, 1, 1));
        factor.setActive(true);

        when(energyReadingRepository.sumApprovedCommunityTotals(2026, 11)).thenReturn(projection);
        when(emissionFactorRepository.findActiveFactorForDate(any())).thenReturn(java.util.Optional.of(factor));

        CommunityInsightsDto dto = insightsService.getCommunityInsights(2026, 11);

        assertEquals("APPROVED_READINGS_ONLY", dto.dataBasis());
        assertEquals(new BigDecimal("1000.000"), dto.totalApprovedGenerationKwh());
        assertEquals(new BigDecimal("716.00"), dto.emissionEstimate().estimatedAvoidedCo2Kg());
        assertTrue(dto.selfConsumptionEstimateNote().startsWith("ESTIMATE:"));
    }
}
