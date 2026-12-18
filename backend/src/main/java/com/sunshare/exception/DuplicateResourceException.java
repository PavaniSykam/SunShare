package com.sunshare.exception;

/**
 * Thrown on conflicting state such as duplicate email, meter number, or source-period reading (HTTP 409).
 */
public class DuplicateResourceException extends RuntimeException {
    public DuplicateResourceException(String message) {
        super(message);
    }
}
