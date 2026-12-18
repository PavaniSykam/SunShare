package com.sunshare.service;

import com.sunshare.dto.emission.EmissionFactorDto;
import com.sunshare.dto.emission.EmissionFactorRequest;
import com.sunshare.dto.insights.EmissionEstimateDto;
import com.sunshare.entity.EmissionFactor;
import com.sunshare.entity.User;
import com.sunshare.exception.BusinessRuleException;
import com.sunshare.repository.EmissionFactorRepository;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

/**
 * Manages configurable grid CO2 emission factors and calculates clearly labelled emission estimates.
 */
@Service
public class EmissionFactorService {

    private final EmissionFactorRepository emissionFactorRepository;
    private final CurrentUserService currentUserService;

    public EmissionFactorService(
            EmissionFactorRepository emissionFactorRepository,
            CurrentUserService currentUserService) {
        this.emissionFactorRepository = emissionFactorRepository;
        this.currentUserService = currentUserService;
    }

    @Transactional(readOnly = true)
    public List<EmissionFactorDto> listAll() {
        return emissionFactorRepository.findAllByOrderByEffectiveFromDesc()
                .stream()
                .map(EmissionFactorDto::from)
                .toList();
    }

    @Transactional
    @PreAuthorize("hasRole('COORDINATOR')")
    public EmissionFactorDto create(EmissionFactorRequest request) {
        if (request.effectiveTo() != null && request.effectiveTo().isBefore(request.effectiveFrom())) {
            throw new BusinessRuleException("effectiveTo must be on or after effectiveFrom.");
        }
        User coordinator = currentUserService.getCurrentUser();

        EmissionFactor factor = new EmissionFactor();
        factor.setKgCo2PerKwh(request.kgCo2PerKwh());
        factor.setSourceName(request.sourceName().trim());
        factor.setRegion(request.region().trim());
        factor.setEffectiveFrom(request.effectiveFrom());
        factor.setEffectiveTo(request.effectiveTo());
        factor.setActive(true);
        factor.setCreatedBy(coordinator);

        return EmissionFactorDto.from(emissionFactorRepository.save(factor));
    }

    @Transactional(readOnly = true)
    public Optional<EmissionFactor> resolveOptionalFactorForDate(LocalDate targetDate) {
        return emissionFactorRepository.findActiveFactorForDate(targetDate)
                .or(() -> emissionFactorRepository.findAllByOrderByEffectiveFromDesc()
                        .stream()
                        .filter(EmissionFactor::isActive)
                        .findFirst());
    }

    @Transactional(readOnly = true)
    public EmissionFactor resolveFactorForDate(LocalDate targetDate) {
        return resolveOptionalFactorForDate(targetDate)
                .orElseThrow(() -> new BusinessRuleException(
                        "No active emission factor is configured. A coordinator must configure one first."));
    }

    public BigDecimal calculateEstimatedAvoidedCo2Kg(BigDecimal generationKwh, EmissionFactor factor) {
        if (generationKwh == null || factor == null || factor.getKgCo2PerKwh() == null) {
            return BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        }
        return generationKwh.multiply(factor.getKgCo2PerKwh()).setScale(2, RoundingMode.HALF_UP);
    }

    public EmissionEstimateDto buildEstimate(BigDecimal generationKwh, EmissionFactor factor) {
        if (factor == null || factor.getKgCo2PerKwh() == null) {
            return new EmissionEstimateDto(
                    BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP),
                    null,
                    null,
                    null,
                    "No active grid emission factor is configured for the selected period; estimated avoided CO2 cannot be calculated."
            );
        }
        BigDecimal avoidedKg = calculateEstimatedAvoidedCo2Kg(generationKwh, factor);
        String disclaimer = String.format(
                "ESTIMATE ONLY: Assumes 1 kWh of approved renewable generation offsets %s kg CO2 grid emissions (%s, effective %s). Educational prototype estimate, not certified carbon credits.",
                factor.getKgCo2PerKwh().toPlainString(),
                factor.getSourceName(),
                factor.getEffectiveFrom());
        return new EmissionEstimateDto(
                avoidedKg,
                factor.getKgCo2PerKwh(),
                factor.getSourceName(),
                factor.getEffectiveFrom(),
                disclaimer
        );
    }
}
