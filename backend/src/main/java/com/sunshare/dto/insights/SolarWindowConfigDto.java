package com.sunshare.dto.insights;

import java.util.List;

/**
 * Configurable educational Solar Window recommendation metadata with transparent scope disclaimers.
 */
public record SolarWindowConfigDto(
        int startHour,
        int endHour,
        String windowLabel,
        String classification,
        List<String> suggestedAppliances,
        String rationale,
        String assumptionsDisclaimer
) {
}
