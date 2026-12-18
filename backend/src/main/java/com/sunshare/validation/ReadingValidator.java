package com.sunshare.validation;

import com.sunshare.dto.reading.ReadingRequest;
import com.sunshare.exception.BusinessRuleException;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;

/**
 * Enforces cross-field business rules for monthly energy reading submissions.
 */
@Component
public class ReadingValidator {

    public void validateSubmission(ReadingRequest request) {
        boolean hasInstallation = request.installationId() != null;
        boolean hasMeter = request.memberMeterId() != null;

        if (hasInstallation == hasMeter) {
            throw new BusinessRuleException(
                    "A reading must reference exactly one source: either installationId or memberMeterId, not both or neither.");
        }

        if (request.periodEndDate().isBefore(request.periodStartDate())) {
            throw new BusinessRuleException("periodEndDate must be on or after periodStartDate.");
        }

        if (request.periodStartDate().getYear() != request.periodYear()
                || request.periodStartDate().getMonthValue() != request.periodMonth()) {
            throw new BusinessRuleException("periodStartDate must fall within the declared periodYear and periodMonth.");
        }

        if (hasMeter && request.generationKwh() != null
                && request.generationKwh().compareTo(BigDecimal.ZERO) > 0) {
            throw new BusinessRuleException("Consumption-only member meters cannot report generationKwh > 0.");
        }
    }
}
