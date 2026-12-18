package com.sunshare.service;

import com.sunshare.dto.insights.CommunityInsightsDto;
import com.sunshare.dto.insights.EmissionEstimateDto;
import com.sunshare.dto.insights.InstallationInsightsDto;
import com.sunshare.dto.insights.MeterInsightsDto;
import com.sunshare.dto.insights.MonthlyTrendPointDto;
import com.sunshare.dto.insights.TrendsResponseDto;
import com.sunshare.entity.EmissionFactor;
import com.sunshare.entity.Installation;
import com.sunshare.entity.MemberMeter;
import com.sunshare.entity.User;
import com.sunshare.repository.EnergyReadingRepository;
import com.sunshare.repository.EnergyReadingRepository.ApprovedTotalsProjection;
import com.sunshare.repository.EnergyReadingRepository.MonthlyTrendProjection;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/**
 * Computes community and per-installation energy insights strictly from APPROVED readings.
 */
@Service
public class InsightsService {

    private static final String DATA_BASIS = "APPROVED_READINGS_ONLY";
    private static final String SELF_CONSUMPTION_NOTE =
            "ESTIMATE: Computed as SUM(MIN(generation, consumption)) across approved prosumer readings for educational visibility only; does not represent physical grid power transfer or smart-meter telemetry.";

    private final EnergyReadingRepository energyReadingRepository;
    private final InstallationService installationService;
    private final MemberMeterService memberMeterService;
    private final EmissionFactorService emissionFactorService;
    private final CurrentUserService currentUserService;

    public InsightsService(
            EnergyReadingRepository energyReadingRepository,
            InstallationService installationService,
            MemberMeterService memberMeterService,
            EmissionFactorService emissionFactorService,
            CurrentUserService currentUserService) {
        this.energyReadingRepository = energyReadingRepository;
        this.installationService = installationService;
        this.memberMeterService = memberMeterService;
        this.emissionFactorService = emissionFactorService;
        this.currentUserService = currentUserService;
    }

    @Transactional(readOnly = true)
    public CommunityInsightsDto getCommunityInsights(Integer year, Integer month) {
        ApprovedTotalsProjection totals = energyReadingRepository.sumApprovedCommunityTotals(year, month);
        BigDecimal totalGen = totals.getTotalGenerationKwh() != null ? totals.getTotalGenerationKwh() : BigDecimal.ZERO;
        BigDecimal totalCons = totals.getTotalConsumptionKwh() != null ? totals.getTotalConsumptionKwh() : BigDecimal.ZERO;
        BigDecimal estSelfCons = totals.getEstimatedSelfConsumptionKwh() != null
                ? totals.getEstimatedSelfConsumptionKwh()
                : BigDecimal.ZERO;

        LocalDate targetDate = (year != null && month != null)
                ? LocalDate.of(year, month, 1)
                : LocalDate.now();
        EmissionFactor factor = emissionFactorService.resolveFactorForDate(targetDate);
        EmissionEstimateDto emissionEstimate = emissionFactorService.buildEstimate(totalGen, factor);

        return new CommunityInsightsDto(
                DATA_BASIS,
                totalGen,
                totalCons,
                totals.getParticipatingInstallationsCount(),
                totals.getParticipatingMetersCount(),
                totals.getApprovedReadingsCount(),
                estSelfCons,
                SELF_CONSUMPTION_NOTE,
                emissionEstimate
        );
    }

    @Transactional(readOnly = true)
    public InstallationInsightsDto getInstallationInsights(Long installationId) {
        User currentUser = currentUserService.getCurrentUser();
        Installation installation = installationService.findReadableInstallation(installationId, currentUser);

        List<MonthlyTrendPointDto> series = mapTrends(
                energyReadingRepository.findApprovedTrendsByInstallation(installationId));

        BigDecimal totalGen = series.stream()
                .map(MonthlyTrendPointDto::generationKwh)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal totalCons = series.stream()
                .map(MonthlyTrendPointDto::consumptionKwh)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        return new InstallationInsightsDto(
                installation.getId(),
                installation.getName(),
                installation.getCapacityKw(),
                DATA_BASIS,
                totalGen,
                totalCons,
                series
        );
    }

    @Transactional(readOnly = true)
    public MeterInsightsDto getMeterInsights(Long meterId) {
        User currentUser = currentUserService.getCurrentUser();
        MemberMeter meter = memberMeterService.findReadableMeter(meterId, currentUser);

        List<MonthlyTrendPointDto> series = mapTrends(
                energyReadingRepository.findApprovedTrendsByMeter(meterId));

        BigDecimal totalCons = series.stream()
                .map(MonthlyTrendPointDto::consumptionKwh)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        return new MeterInsightsDto(
                meter.getId(),
                meter.getMeterNumber(),
                meter.getLabel(),
                DATA_BASIS,
                totalCons,
                series
        );
    }

    @Transactional(readOnly = true)
    public TrendsResponseDto getCommunityTrends(Integer year) {
        List<MonthlyTrendPointDto> trends = mapTrends(
                energyReadingRepository.findApprovedMonthlyTrends(year, null, null));
        return new TrendsResponseDto(year, DATA_BASIS, trends);
    }

    public List<MonthlyTrendPointDto> mapTrends(List<MonthlyTrendProjection> rows) {
        return rows.stream()
                .map(row -> new MonthlyTrendPointDto(
                        String.format("%d-%02d", row.getPeriodYear(), row.getPeriodMonth()),
                        row.getPeriodYear(),
                        row.getPeriodMonth(),
                        row.getGenerationKwh(),
                        row.getConsumptionKwh(),
                        row.getApprovedReadingsCount()))
                .toList();
    }
}
