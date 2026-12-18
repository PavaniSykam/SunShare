package com.sunshare.exception;

/**
 * Thrown when a requested entity ID does not exist (maps to HTTP 404).
 */
public class ResourceNotFoundException extends RuntimeException {
    public ResourceNotFoundException(String message) {
        super(message);
    }
}
