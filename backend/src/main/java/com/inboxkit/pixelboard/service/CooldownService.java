package com.inboxkit.pixelboard.service;

import com.inboxkit.pixelboard.config.PixelBoardProperties;
import com.inboxkit.pixelboard.exception.CooldownException;
import org.springframework.stereotype.Service;

import java.util.concurrent.ConcurrentHashMap;

/**
 * Per-user click cooldown enforced in-memory.
 *
 * Notes for scale:
 *   - Single-node only. For horizontal scaling move this to Redis (SET NX PX)
 *     so cooldown is enforced cluster-wide.
 *   - The map grows with unique users; in production, swap to a Caffeine
 *     cache with size + TTL eviction.
 */
@Service
public class CooldownService {

    private final long cooldownMs;
    private final ConcurrentHashMap<String, Long> lastClaim = new ConcurrentHashMap<>();

    public CooldownService(PixelBoardProperties props) {
        this.cooldownMs = props.claim().cooldownMs();
    }

    /**
     * Atomically checks the user's cooldown and stamps the current click.
     * The merge function only advances the timestamp if the cooldown has
     * elapsed, which makes the read-modify-write race-free across threads.
     *
     * @throws CooldownException if the user clicked again before cooldown expired
     */
    public void checkAndStamp(String userId) {
        if (cooldownMs <= 0) {
            return;
        }
        long now = System.currentTimeMillis();
        long resultTs = lastClaim.merge(userId, now, (oldTs, candidateTs) ->
                (candidateTs - oldTs) >= cooldownMs ? candidateTs : oldTs
        );
        if (resultTs != now) {
            long retryAfter = cooldownMs - (now - resultTs);
            throw new CooldownException(Math.max(retryAfter, 1));
        }
    }

    public long getCooldownMs() {
        return cooldownMs;
    }
}
