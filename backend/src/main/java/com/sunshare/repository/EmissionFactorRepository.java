package com.sunshare.repository;

import com.sunshare.entity.EmissionFactor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

/**
 * Repository for configurable grid CO2 emission factors.
 */
public interface EmissionFactorRepository extends JpaRepository<EmissionFactor, Long> {

    List<EmissionFactor> findAllByOrderByEffectiveFromDesc();

    @Query("""
        SELECT e FROM EmissionFactor e
        WHERE e.active = true
          AND e.effectiveFrom <= :targetDate
          AND (e.effectiveTo IS NULL OR e.effectiveTo >= :targetDate)
        ORDER BY e.effectiveFrom DESC
        """)
    List<EmissionFactor> findActiveFactorsForDate(@Param("targetDate") LocalDate targetDate, Pageable pageable);

    default Optional<EmissionFactor> findActiveFactorForDate(LocalDate targetDate) {
        return findActiveFactorsForDate(targetDate, PageRequest.of(0, 1)).stream().findFirst();
    }
}
