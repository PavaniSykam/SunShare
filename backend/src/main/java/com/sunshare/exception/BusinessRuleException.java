package com.sunshare.exception;

/**
 * Thrown when a request is syntactically valid but violates domain/business rules (HTTP 422).
 */
public class BusinessRuleException extends RuntimeException {
    public BusinessRuleException(String message) {
        super(message);
    }
}
