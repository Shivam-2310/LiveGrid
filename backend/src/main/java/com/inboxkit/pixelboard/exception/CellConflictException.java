package com.inboxkit.pixelboard.exception;

/**
 * Thrown when an optimistic-lock or business-level conflict prevents a claim.
 * Mapped to HTTP 409.
 */
public class CellConflictException extends RuntimeException {
    public CellConflictException(String message) {
        super(message);
    }
}
