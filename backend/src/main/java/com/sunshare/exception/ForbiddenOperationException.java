package com.sunshare.exception;

/**
 * Thrown when an authenticated user attempts to access or modify a resource they do not own (HTTP 403).
 */
public class ForbiddenOperationException extends RuntimeException {
    public ForbiddenOperationException(String message) {
        super(message);
    }
}
