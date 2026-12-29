package edu.campus.rooms;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@Configuration
public class WebConfig implements WebMvcConfigurer {

    private static final long FIFTEEN_MINUTES = 15L * 60 * 1000;

    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        RateLimitInterceptor forgotLimiter = new RateLimitInterceptor(5, FIFTEEN_MINUTES);
        RateLimitInterceptor passwordLimiter = new RateLimitInterceptor(10, FIFTEEN_MINUTES);

        registry.addInterceptor(forgotLimiter).addPathPatterns("/api/forgot-password");
        registry.addInterceptor(passwordLimiter).addPathPatterns("/api/reset-password", "/api/change-password");
    }
}
