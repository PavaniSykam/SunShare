package com.sunshare.service;

import com.sunshare.dto.insights.CommunityComparisonDto;
import com.sunshare.dto.insights.CommunityInsightsDto;
import com.sunshare.dto.insights.EmissionEstimateDto;
import com.sunshare.dto.insights.InstallationInsightsDto;
import com.sunshare.dto.insights.MeterInsightsDto;
import com.sunshare.dto.insights.MonthlyTrendPointDto;
import com.sunshare.dto.insights.SolarWindowConfigDto;
import com.sunshare.dto.insights.TrendsResponseDto;
import com.sunshare.entity.EmissionFactor;
import com.sunshare.entity.Installation;
import com.sunshare.entity.MemberMeter;
import com.sunshare.entity.User;
import com.sunshare.repository.EnergyReadingRepository;
import com.sunshare.repository.EnergyReadingRepository.ApprovedTotalsProjection;
import com.sunshare.repository.EnergyReadingRepository.MonthlyTrendProjection;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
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

    @Value("${app.solar-window.start-hour:10}")
    private int solarWindowStartHour = 10;

    @Value("${app.solar-window.end-hour:14}")
    private int solarWindowEndHour = 14;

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
        EmissionFactor factor = emissionFactorService.resolveOptionalFactorForDate(targetDate).orElse(null);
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

    @Transactional(readOnly = true)
    public CommunityComparisonDto getCommunityComparisons(Integer year, Integer month) {
        ApprovedTotalsProjection totals = energyReadingRepository.sumApprovedCommunityTotals(year, month);
        long participatingInstallations = totals != null ? totals.getParticipatingInstallationsCount() : 0L;
        long participatingMeters = totals != null ? totals.getParticipatingMetersCount() : 0L;
        long activeInstallations = energyReadingRepository.countActiveInstallations();
        long activeMeters = energyReadingRepository.countActiveMeters();

        BigDecimal completenessPct = BigDecimal.ZERO;
        if (activeInstallations > 0) {
            completenessPct = BigDecimal.valueOf(participatingInstallations)
                    .multiply(BigDecimal.valueOf(100))
                    .divide(BigDecimal.valueOf(activeInstallations), 1, RoundingMode.HALF_UP)
                    .min(BigDecimal.valueOf(100));
        }

        List<CommunityComparisonDto.AreaComparisonItem> byArea = energyReadingRepository
                .findApprovedAreaComparisons(year, month)
                .stream()
                .map(row -> new CommunityComparisonDto.AreaComparisonItem(
                        row.getArea(),
                        row.getParticipatingInstallationsCount(),
                        row.getApprovedGenerationKwh(),
                        row.getApprovedConsumptionKwh(),
                        row.getEstimatedSelfConsumptionKwh(),
                        row.getApprovedReadingsCount()))
                .toList();

        List<CommunityComparisonDto.TypeComparisonItem> byType = energyReadingRepository
                .findApprovedInstallationTypeComparisons(year, month)
                .stream()
                .map(row -> new CommunityComparisonDto.TypeComparisonItem(
                        row.getInstallationType() != null ? row.getInstallationType().name() : "UNKNOWN",
                        row.getParticipatingInstallationsCount(),
                        row.getApprovedGenerationKwh(),
                        row.getApprovedConsumptionKwh(),
                        row.getApprovedReadingsCount()))
                .toList();

        return new CommunityComparisonDto(
                DATA_BASIS,
                byArea,
                byType,
                participatingInstallations,
                activeInstallations,
                participatingMeters,
                activeMeters,
                completenessPct
        );
    }

    public SolarWindowConfigDto getSolarWindowConfig() {
        int start = Math.max(0, Math.min(22, solarWindowStartHour));
        int end = Math.max(start + 1, Math.min(23, solarWindowEndHour));
        String label = formatHour(start) + " \u2013 " + formatHour(end);
        return new SolarWindowConfigDto(
                start,
                end,
                label,
                "GENERAL_EDUCATIONAL_DEFAULT",
                List.of("Washing Machines", "Water Pumps", "EV Charging", "Water Heaters"),
                "Shifting flexible daytime loads into typical midday solar irradiance hours can improve self-consumption of local renewable generation.",
                "Configurable general educational recommendation only. Does not measure live solar surplus, predict actual generation from monthly readings, fabricate hourly community output, guarantee financial savings, or control/dispatch appliances."
        );
    }

    private String formatHour(int hour24) {
        int h = hour24 % 24;
        String suffix = h >= 12 ? "PM" : "AM";
        int h12 = h % 12;
        if (h12 == 0) h12 = 12;
        return h12 + ":00 " + suffix;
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
