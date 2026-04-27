package com.inboxkit.pixelboard.exception;

/**
 * Thrown when a user attempts a claim before their per-user cooldown elapses.
 * Mapped to HTTP 429.
 */
public class CooldownException extends RuntimeException {
    private final long retryAfterMs;

    public CooldownException(long retryAfterMs) {
        super("Cooldown active. Retry in " + retryAfterMs + " ms.");
        this.retryAfterMs = retryAfterMs;
    }

    public long getRetryAfterMs() {
        return retryAfterMs;
    }
}
