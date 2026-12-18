package com.sunshare.repository;

import com.sunshare.entity.EnergyReading;
import com.sunshare.entity.InstallationType;
import com.sunshare.entity.ReadingStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.Collection;
import java.util.List;

/**
 * Repository for monthly EnergyReading records and APPROVED-only community aggregations.
 */
public interface EnergyReadingRepository extends JpaRepository<EnergyReading, Long> {

    interface UserRecordedTotalsProjection {
        BigDecimal getTotalGenerationKwh();
        BigDecimal getTotalConsumptionKwh();
    }

    interface ApprovedTotalsProjection {
        BigDecimal getTotalGenerationKwh();
        BigDecimal getTotalConsumptionKwh();
        BigDecimal getEstimatedSelfConsumptionKwh();
        long getApprovedReadingsCount();
        long getParticipatingInstallationsCount();
        long getParticipatingMetersCount();
    }

    interface MonthlyTrendProjection {
        Integer getPeriodYear();
        Integer getPeriodMonth();
        BigDecimal getGenerationKwh();
        BigDecimal getConsumptionKwh();
        long getApprovedReadingsCount();
    }

    interface AreaComparisonProjection {
        String getArea();
        long getParticipatingInstallationsCount();
        BigDecimal getApprovedGenerationKwh();
        BigDecimal getApprovedConsumptionKwh();
        BigDecimal getEstimatedSelfConsumptionKwh();
        long getApprovedReadingsCount();
    }

    interface TypeComparisonProjection {
        InstallationType getInstallationType();
        long getParticipatingInstallationsCount();
        BigDecimal getApprovedGenerationKwh();
        BigDecimal getApprovedConsumptionKwh();
        long getApprovedReadingsCount();
    }

    boolean existsByInstallationId(Long installationId);

    boolean existsByMemberMeterId(Long memberMeterId);

    boolean existsByInstallationIdAndPeriodYearAndPeriodMonthAndStatusIn(
            Long installationId, Integer periodYear, Integer periodMonth, Collection<ReadingStatus> statuses);

    boolean existsByMemberMeterIdAndPeriodYearAndPeriodMonthAndStatusIn(
            Long memberMeterId, Integer periodYear, Integer periodMonth, Collection<ReadingStatus> statuses);

    boolean existsByInstallationIdAndPeriodYearAndPeriodMonth(
            Long installationId, Integer periodYear, Integer periodMonth);

    boolean existsByMemberMeterIdAndPeriodYearAndPeriodMonth(
            Long memberMeterId, Integer periodYear, Integer periodMonth);

    Page<EnergyReading> findByStatusOrderByCreatedAtAsc(ReadingStatus status, Pageable pageable);

    @Query("""
        SELECT r FROM EnergyReading r
        LEFT JOIN r.installation i
        LEFT JOIN r.memberMeter m
        WHERE r.status = com.sunshare.entity.ReadingStatus.PENDING
          AND (:year IS NULL OR r.periodYear = :year)
          AND (:month IS NULL OR r.periodMonth = :month)
          AND (:sourceType = 'ALL'
               OR (:sourceType = 'INSTALLATION' AND i IS NOT NULL)
               OR (:sourceType = 'METER' AND m IS NOT NULL))
          AND (:searchPattern = ''
               OR LOWER(r.submittedBy.fullName) LIKE :searchPattern
               OR (i IS NOT NULL AND LOWER(i.name) LIKE :searchPattern)
               OR (m IS NOT NULL AND LOWER(m.label) LIKE :searchPattern)
               OR (r.notes IS NOT NULL AND LOWER(r.notes) LIKE :searchPattern))
        ORDER BY r.createdAt ASC
        """)
    Page<EnergyReading> searchPendingReadings(
            @Param("year") Integer year,
            @Param("month") Integer month,
            @Param("sourceType") String sourceType,
            @Param("searchPattern") String searchPattern,
            Pageable pageable);

    long countByStatus(ReadingStatus status);

    long countByStatusAndCreatedAtBefore(ReadingStatus status, Instant cutoff);

    long countBySubmittedById(Long submittedById);

    long countBySubmittedByIdAndStatus(Long submittedById, ReadingStatus status);

    @Query("""
        SELECT
            COALESCE(SUM(r.generationKwh), 0) AS totalGenerationKwh,
            COALESCE(SUM(r.consumptionKwh), 0) AS totalConsumptionKwh
        FROM EnergyReading r
        WHERE r.submittedBy.id = :submittedById
          AND r.status <> com.sunshare.entity.ReadingStatus.SUPERSEDED
        """)
    UserRecordedTotalsProjection sumUserRecordedTotals(@Param("submittedById") Long submittedById);

    @Query("""
        SELECT r FROM EnergyReading r
        WHERE (:submittedById IS NULL OR r.submittedBy.id = :submittedById)
          AND (:status IS NULL OR r.status = :status)
          AND (:year IS NULL OR r.periodYear = :year)
          AND (:month IS NULL OR r.periodMonth = :month)
        ORDER BY r.periodYear DESC, r.periodMonth DESC, r.createdAt DESC
        """)
    Page<EnergyReading> searchReadings(
            @Param("submittedById") Long submittedById,
            @Param("status") ReadingStatus status,
            @Param("year") Integer year,
            @Param("month") Integer month,
            Pageable pageable);

    @Query("""
        SELECT
            COALESCE(SUM(r.generationKwh), 0) AS totalGenerationKwh,
            COALESCE(SUM(r.consumptionKwh), 0) AS totalConsumptionKwh,
            COALESCE(SUM(CASE
                WHEN r.installation IS NOT NULL THEN
                    CASE WHEN r.generationKwh < r.consumptionKwh THEN r.generationKwh ELSE r.consumptionKwh END
                ELSE 0
            END), 0) AS estimatedSelfConsumptionKwh,
            COUNT(r.id) AS approvedReadingsCount,
            COUNT(DISTINCT r.installation.id) AS participatingInstallationsCount,
            COUNT(DISTINCT r.memberMeter.id) AS participatingMetersCount
        FROM EnergyReading r
        WHERE r.status = com.sunshare.entity.ReadingStatus.APPROVED
          AND (:year IS NULL OR r.periodYear = :year)
          AND (:month IS NULL OR r.periodMonth = :month)
        """)
    ApprovedTotalsProjection sumApprovedCommunityTotals(
            @Param("year") Integer year,
            @Param("month") Integer month);

    @Query("""
        SELECT
            r.periodYear AS periodYear,
            r.periodMonth AS periodMonth,
            COALESCE(SUM(r.generationKwh), 0) AS generationKwh,
            COALESCE(SUM(r.consumptionKwh), 0) AS consumptionKwh,
            COUNT(r.id) AS approvedReadingsCount
        FROM EnergyReading r
        WHERE r.status = com.sunshare.entity.ReadingStatus.APPROVED
          AND (:year IS NULL OR r.periodYear = :year)
          AND (:fromKey IS NULL OR (r.periodYear * 100 + r.periodMonth) >= :fromKey)
          AND (:toKey IS NULL OR (r.periodYear * 100 + r.periodMonth) <= :toKey)
        GROUP BY r.periodYear, r.periodMonth
        ORDER BY r.periodYear ASC, r.periodMonth ASC
        """)
    List<MonthlyTrendProjection> findApprovedMonthlyTrends(
            @Param("year") Integer year,
            @Param("fromKey") Integer fromKey,
            @Param("toKey") Integer toKey);

    @Query("""
        SELECT
            r.periodYear AS periodYear,
            r.periodMonth AS periodMonth,
            COALESCE(SUM(r.generationKwh), 0) AS generationKwh,
            COALESCE(SUM(r.consumptionKwh), 0) AS consumptionKwh,
            COUNT(r.id) AS approvedReadingsCount
        FROM EnergyReading r
        WHERE r.status = com.sunshare.entity.ReadingStatus.APPROVED
          AND r.installation.id = :installationId
        GROUP BY r.periodYear, r.periodMonth
        ORDER BY r.periodYear ASC, r.periodMonth ASC
        """)
    List<MonthlyTrendProjection> findApprovedTrendsByInstallation(@Param("installationId") Long installationId);

    @Query("""
        SELECT
            r.periodYear AS periodYear,
            r.periodMonth AS periodMonth,
            COALESCE(SUM(r.generationKwh), 0) AS generationKwh,
            COALESCE(SUM(r.consumptionKwh), 0) AS consumptionKwh,
            COUNT(r.id) AS approvedReadingsCount
        FROM EnergyReading r
        WHERE r.status = com.sunshare.entity.ReadingStatus.APPROVED
          AND r.memberMeter.id = :meterId
        GROUP BY r.periodYear, r.periodMonth
        ORDER BY r.periodYear ASC, r.periodMonth ASC
        """)
    List<MonthlyTrendProjection> findApprovedTrendsByMeter(@Param("meterId") Long meterId);

    @Query("""
        SELECT
            i.locationArea AS area,
            COUNT(DISTINCT i.id) AS participatingInstallationsCount,
            COALESCE(SUM(r.generationKwh), 0) AS approvedGenerationKwh,
            COALESCE(SUM(r.consumptionKwh), 0) AS approvedConsumptionKwh,
            COALESCE(SUM(CASE WHEN r.generationKwh < r.consumptionKwh THEN r.generationKwh ELSE r.consumptionKwh END), 0) AS estimatedSelfConsumptionKwh,
            COUNT(r.id) AS approvedReadingsCount
        FROM EnergyReading r
        JOIN r.installation i
        WHERE r.status = com.sunshare.entity.ReadingStatus.APPROVED
          AND (:year IS NULL OR r.periodYear = :year)
          AND (:month IS NULL OR r.periodMonth = :month)
        GROUP BY i.locationArea
        ORDER BY COALESCE(SUM(r.generationKwh), 0) DESC
        """)
    List<AreaComparisonProjection> findApprovedAreaComparisons(
            @Param("year") Integer year,
            @Param("month") Integer month);

    @Query("""
        SELECT
            i.installationType AS installationType,
            COUNT(DISTINCT i.id) AS participatingInstallationsCount,
            COALESCE(SUM(r.generationKwh), 0) AS approvedGenerationKwh,
            COALESCE(SUM(r.consumptionKwh), 0) AS approvedConsumptionKwh,
            COUNT(r.id) AS approvedReadingsCount
        FROM EnergyReading r
        JOIN r.installation i
        WHERE r.status = com.sunshare.entity.ReadingStatus.APPROVED
          AND (:year IS NULL OR r.periodYear = :year)
          AND (:month IS NULL OR r.periodMonth = :month)
        GROUP BY i.installationType
        ORDER BY COALESCE(SUM(r.generationKwh), 0) DESC
        """)
    List<TypeComparisonProjection> findApprovedInstallationTypeComparisons(
            @Param("year") Integer year,
            @Param("month") Integer month);

    @Query("SELECT COUNT(i) FROM Installation i WHERE i.active = true")
    long countActiveInstallations();

    @Query("SELECT COUNT(m) FROM MemberMeter m WHERE m.active = true")
    long countActiveMeters();

    @Query("""
        SELECT
            COALESCE(SUM(r.generationKwh), 0) AS totalGenerationKwh,
            COALESCE(SUM(r.consumptionKwh), 0) AS totalConsumptionKwh,
            COALESCE(SUM(CASE
                WHEN r.installation IS NOT NULL THEN
                    CASE WHEN r.generationKwh < r.consumptionKwh THEN r.generationKwh ELSE r.consumptionKwh END
                ELSE 0
            END), 0) AS estimatedSelfConsumptionKwh,
            COUNT(r.id) AS approvedReadingsCount,
            COUNT(DISTINCT r.installation.id) AS participatingInstallationsCount,
            COUNT(DISTINCT r.memberMeter.id) AS participatingMetersCount
        FROM EnergyReading r
        WHERE r.status = com.sunshare.entity.ReadingStatus.APPROVED
          AND (:fromKey IS NULL OR (r.periodYear * 100 + r.periodMonth) >= :fromKey)
          AND (:toKey IS NULL OR (r.periodYear * 100 + r.periodMonth) <= :toKey)
        """)
    ApprovedTotalsProjection sumApprovedReportTotals(
            @Param("fromKey") Integer fromKey,
            @Param("toKey") Integer toKey);
}
