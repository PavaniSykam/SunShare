package com.sunshare.dto.installation;

/**
 * Response DTO returned when an installation or meter is deleted or soft-deactivated.
 */
public record DeleteResultDto(
        String message,
        boolean deactivated
) {
}
