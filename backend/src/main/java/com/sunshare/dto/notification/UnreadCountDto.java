package com.sunshare.dto.notification;

/**
 * Response DTO returning unread notification count for the current user.
 */
public record UnreadCountDto(long unreadCount) {
}
