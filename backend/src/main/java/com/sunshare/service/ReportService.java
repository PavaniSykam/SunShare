package com.sunshare.service;

import com.sunshare.dto.emission.EmissionFactorDto;
import com.sunshare.dto.report.EnergyReportDto;
import com.sunshare.dto.report.ReportMonthRowDto;
import com.sunshare.dto.report.ReportTotalsDto;
import com.sunshare.entity.EmissionFactor;
import com.sunshare.exception.BusinessRuleException;
import com.sunshare.repository.EnergyReadingRepository;
import com.sunshare.repository.EnergyReadingRepository.ApprovedTotalsProjection;
import com.sunshare.repository.EnergyReadingRepository.MonthlyTrendProjection;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

/**
 * Generates monthly coordinator energy reports and CSV exports from APPROVED readings only.
 */
@Service
public class ReportService {

    private static final String DATA_BASIS = "APPROVED_READINGS_ONLY";
    private static final String DISCLAIMER =
            "Educational prototype report based on APPROVED readings only. Avoided emissions are estimates calculated from the cited emission factor and do not represent certified carbon credits or physical grid transactions.";

    private final EnergyReadingRepository energyReadingRepository;
    private final EmissionFactorService emissionFactorService;

    public ReportService(
            EnergyReadingRepository energyReadingRepository,
            EmissionFactorService emissionFactorService) {
        this.energyReadingRepository = energyReadingRepository;
        this.emissionFactorService = emissionFactorService;
    }

    @Transactional(readOnly = true)
    @PreAuthorize("hasRole('COORDINATOR')")
    public EnergyReportDto generateReport(
            Integer fromYear, Integer fromMonth, Integer toYear, Integer toMonth) {

    	Integer resolvedFromMonth = null;
        if (fromMonth != null) {
            resolvedFromMonth = validateMonth(fromMonth);
        } else if (fromYear != null) {
            resolvedFromMonth = 1;
        }

        Integer resolvedToMonth = null;
        if (toMonth != null) {
            resolvedToMonth = validateMonth(toMonth);
        } else if (toYear != null) {
            resolvedToMonth = 12;
        }
        if ((fromMonth != null && fromYear == null) || (toMonth != null && toYear == null)) {
            throw new BusinessRuleException("fromYear/toYear must be provided when fromMonth/toMonth is specified.");
        }

        Integer fromKey = fromYear != null ? (fromYear * 100 + resolvedFromMonth) : null;
        Integer toKey = toYear != null ? (toYear * 100 + resolvedToMonth) : null;
        if (fromKey != null && toKey != null && fromKey > toKey) {
            throw new BusinessRuleException("Start period must be before or equal to end period.");
        }

        LocalDate targetDate = toYear != null
                ? LocalDate.of(toYear, resolvedToMonth, 1)
                : LocalDate.now();
        EmissionFactor factor = emissionFactorService.resolveFactorForDate(targetDate);

        List<MonthlyTrendProjection> rows = energyReadingRepository.findApprovedMonthlyTrends(null, fromKey, toKey);

        List<ReportMonthRowDto> breakdown = rows.stream()
                .map(row -> new ReportMonthRowDto(
                        String.format("%d-%02d", row.getPeriodYear(), row.getPeriodMonth()),
                        row.getGenerationKwh(),
                        row.getConsumptionKwh(),
                        emissionFactorService.calculateEstimatedAvoidedCo2Kg(row.getGenerationKwh(), factor),
                        row.getApprovedReadingsCount()))
                .toList();

        BigDecimal totalGen = breakdown.stream()
                .map(ReportMonthRowDto::approvedGenerationKwh)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal totalCons = breakdown.stream()
                .map(ReportMonthRowDto::approvedConsumptionKwh)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal totalAvoided = emissionFactorService.calculateEstimatedAvoidedCo2Kg(totalGen, factor);

        ApprovedTotalsProjection summary = energyReadingRepository.sumApprovedReportTotals(fromKey, toKey);
        long approvedReadingsCount = summary != null ? summary.getApprovedReadingsCount() : 0L;
        long participatingInstallationsCount = summary != null ? summary.getParticipatingInstallationsCount() : 0L;
        long participatingMetersCount = summary != null ? summary.getParticipatingMetersCount() : 0L;
        long totalActiveInstallationsCount = energyReadingRepository.countActiveInstallations();

        BigDecimal completenessPct = BigDecimal.ZERO;
        if (totalActiveInstallationsCount > 0) {
            completenessPct = BigDecimal.valueOf(participatingInstallationsCount)
                    .multiply(BigDecimal.valueOf(100))
                    .divide(BigDecimal.valueOf(totalActiveInstallationsCount), 1, RoundingMode.HALF_UP)
                    .min(BigDecimal.valueOf(100));
        }

        String periodLabel = formatPeriodLabel(fromYear, resolvedFromMonth, toYear, resolvedToMonth);

        return new EnergyReportDto(
                periodLabel,
                Instant.now(),
                DATA_BASIS,
                factor != null ? EmissionFactorDto.from(factor) : null,
                DISCLAIMER,
                breakdown,
                new ReportTotalsDto(
                        totalGen,
                        totalCons,
                        totalAvoided,
                        approvedReadingsCount,
                        participatingInstallationsCount,
                        totalActiveInstallationsCount,
                        participatingMetersCount,
                        completenessPct
                )
        );
    }

    @Transactional(readOnly = true)
    @PreAuthorize("hasRole('COORDINATOR')")
    public String exportCsv(Integer fromYear, Integer fromMonth, Integer toYear, Integer toMonth) {
        EnergyReportDto report = generateReport(fromYear, fromMonth, toYear, toMonth);
        EmissionFactorDto factor = report.emissionFactor();
        ReportTotalsDto totals = report.totals();

        StringBuilder csv = new StringBuilder();
        csv.append("# SunShare Educational Prototype - Community Energy & Estimated Avoided Emissions Report\n");
        csv.append("# Period: ").append(report.reportPeriod())
                .append(" | Data Basis: APPROVED readings only")
                .append(" | Participating Installations: ").append(totals.participatingInstallationsCount())
                .append('/').append(totals.totalActiveInstallationsCount())
                .append(" (").append(totals.readingCompletenessPercent().toPlainString()).append("% completeness)\n");
        if (factor != null) {
            csv.append("# Emission Factor: ").append(factor.kgCo2PerKwh())
                    .append(" kg CO2/kWh | Source: ").append(escapeCsv(factor.sourceName()))
                    .append(" | Region: ").append(escapeCsv(factor.region()))
                    .append(" | Effective From: ").append(factor.effectiveFrom()).append("\n");
        } else {
            csv.append("# Emission Factor: None configured for target period (Estimated Avoided CO2 = 0)\n");
        }
        csv.append("# Disclaimer: ").append(report.disclaimer()).append("\n");
        csv.append("Period,Approved_Generation_kWh,Approved_Consumption_kWh,Estimated_Avoided_CO2_kg,Approved_Readings_Count\n");

        for (ReportMonthRowDto row : report.monthlyBreakdown()) {
            csv.append(row.period()).append(',')
                    .append(row.approvedGenerationKwh().toPlainString()).append(',')
                    .append(row.approvedConsumptionKwh().toPlainString()).append(',')
                    .append(row.estimatedAvoidedCo2Kg().toPlainString()).append(',')
                    .append(row.approvedReadingsCount()).append('\n');
        }

        csv.append("TOTAL,")
                .append(totals.totalGenerationKwh().toPlainString()).append(',')
                .append(totals.totalConsumptionKwh().toPlainString()).append(',')
                .append(totals.totalEstimatedAvoidedCo2Kg().toPlainString()).append(',')
                .append(totals.approvedReadingsCount()).append('\n');

        return csv.toString();
    }

    private int validateMonth(int month) {
        if (month < 1 || month > 12) {
            throw new BusinessRuleException("Month must be between 1 and 12.");
        }
        return month;
    }

    private String formatPeriodLabel(
            Integer fromYear, Integer fromMonth, Integer toYear, Integer toMonth) {
        if (fromYear == null && toYear == null) {
            return "ALL_APPROVED_PERIODS";
        }
        String fromStr = fromYear != null ? String.format("%d-%02d", fromYear, fromMonth) : "START";
        String toStr = toYear != null ? String.format("%d-%02d", toYear, toMonth) : "LATEST";
        return fromStr + " to " + toStr;
    }

    private String escapeCsv(String value) {
        return value.replace("\"", "\"\"");
    }
}
