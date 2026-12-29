package edu.campus.rooms;

import java.util.concurrent.ConcurrentHashMap;

import org.springframework.web.servlet.HandlerInterceptor;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

public class RateLimitInterceptor implements HandlerInterceptor {

    private final int maxRequests;
    private final long windowMs;

    private final ConcurrentHashMap<String, long[]> hits = new ConcurrentHashMap<>();

    public RateLimitInterceptor(int maxRequests, long windowMs) {
        this.maxRequests = maxRequests;
        this.windowMs = windowMs;
    }

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler)
            throws Exception {
        final long now = System.currentTimeMillis();

        if (hits.size() > 1000) {
            hits.entrySet().removeIf(entry -> entry.getValue()[1] <= now);
        }

        long[] entry = hits.compute(request.getRemoteAddr(), (key, old) -> {
            if (old == null || old[1] <= now) {
                return new long[] {1, now + windowMs};
            }
            old[0] = old[0] + 1;
            return old;
        });

        if (entry[0] > maxRequests) {
            response.setStatus(429);
            response.setContentType("application/json");
            response.setCharacterEncoding("UTF-8");
            response.getWriter().write("{\"success\":false,\"message\":\"Too many attempts. Please try again later.\"}");
            return false;
        }
        return true;
    }
}
