package com.sunshare.entity;

/**
 * Verification lifecycle state of a submitted monthly energy reading.
 * Only APPROVED readings contribute to official community insights and reports.
 */
public enum ReadingStatus {
    PENDING,
    APPROVED,
    REJECTED,
    SUPERSEDED
}
