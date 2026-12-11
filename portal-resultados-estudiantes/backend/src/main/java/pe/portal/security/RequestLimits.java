package pe.portal.security;

import com.github.benmanes.caffeine.cache.Cache;
import com.github.benmanes.caffeine.cache.Caffeine;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import pe.portal.shared.PortalException;

import java.time.Duration;
import java.util.concurrent.atomic.AtomicInteger;

@Component
public class RequestLimits {
    private final Cache<BucketKey, AtomicInteger> buckets = Caffeine.newBuilder()
            .maximumSize(50_000).expireAfterWrite(Duration.ofMinutes(2)).build();
    private final boolean enabled;

    public RequestLimits(@Value("${portal.rate-limits.enabled}") boolean enabled) {
        this.enabled = enabled;
    }

    public boolean allow(String operation, String key, int perMinute) {
        if (!enabled) return true;
        var bucket = new BucketKey(operation, key, System.currentTimeMillis() / 60_000);
        return buckets.get(bucket, unused -> new AtomicInteger()).incrementAndGet() <= perMinute;
    }

    public void require(String operation, String key, int perMinute) {
        if (!allow(operation, key, perMinute)) throw PortalException.tooManyRequests();
    }

    private record BucketKey(String operation, String key, long minute) {}
}
