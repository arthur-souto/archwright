package io.github.arthursouto.archwright.api.adapter.in.web;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpHeaders;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.Semaphore;

@Component
@Order(20)
final class ConcurrencyLimitFilter extends OncePerRequestFilter {

    private static final String LIMITED_PATH = "/api/";
    private static final String PROBLEM_JSON = "application/problem+json";

    private final Semaphore permits;
    private final int retryAfterSeconds;

    ConcurrencyLimitFilter(
            @Value("${archwright.api.max-concurrent-operations}") int maxConcurrentOperations,
            @Value("${archwright.api.retry-after-seconds}") int retryAfterSeconds) {
        this.permits = new Semaphore(maxConcurrentOperations);
        this.retryAfterSeconds = retryAfterSeconds;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        return !request.getRequestURI().startsWith(LIMITED_PATH);
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        if (!permits.tryAcquire()) {
            reject(response);
            return;
        }

        try {
            chain.doFilter(request, response);
        } finally {
            permits.release();
        }
    }

    private void reject(HttpServletResponse response) throws IOException {
        response.setStatus(HttpServletResponse.SC_SERVICE_UNAVAILABLE);
        response.setHeader(HttpHeaders.RETRY_AFTER, String.valueOf(retryAfterSeconds));
        response.setContentType(PROBLEM_JSON);
        response.setCharacterEncoding(StandardCharsets.UTF_8.name());
        response.getWriter().write("""
                {"type":"about:blank","title":"Servidor ocupado","status":503,\
                "detail":"Há operações demais em andamento. Tente de novo em instantes.","code":"BUSY"}""");
    }
}
