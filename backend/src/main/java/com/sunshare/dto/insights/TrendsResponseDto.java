package com.sunshare.dto.insights;

import java.util.List;

/**
 * Response DTO containing monthly approved community energy trends.
 */
public record TrendsResponseDto(
        Integer year,
        String dataBasis,
        List<MonthlyTrendPointDto> trends
) {
}
