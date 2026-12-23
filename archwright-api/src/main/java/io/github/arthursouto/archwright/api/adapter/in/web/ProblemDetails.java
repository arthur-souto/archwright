package io.github.arthursouto.archwright.api.adapter.in.web;

import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;

final class ProblemDetails {

    private static final String CODE = "code";

    private ProblemDetails() {
    }

    static ProblemDetail of(HttpStatus status, String code, String title, String detail) {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(status, detail);
        problem.setTitle(title);
        problem.setProperty(CODE, code);

        return problem;
    }

    static boolean hasCode(ProblemDetail problem) {
        return problem.getProperties() != null && problem.getProperties().containsKey(CODE);
    }

    static void ensureCode(ProblemDetail problem, HttpStatus status) {
        if (!hasCode(problem)) {
            problem.setProperty(CODE, status.name());
        }
    }
}
