package io.github.arthursouto.archwright.api.adapter.in.web;

import io.github.arthursouto.archwright.api.application.port.in.ProjectViolation;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.WebRequest;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;

import java.util.List;
import java.util.Map;

@RestControllerAdvice
final class ApiExceptionHandler extends ResponseEntityExceptionHandler {

    private static final Logger LOG = LoggerFactory.getLogger(ApiExceptionHandler.class);

    @ExceptionHandler(ProjectRejectedException.class)
    ResponseEntity<Object> handleRejected(ProjectRejectedException exception, WebRequest request) {
        List<ProjectViolation> violations = exception.violations();
        ProblemDetail problem = ProblemDetails.of(
                HttpStatus.BAD_REQUEST, "VALIDATION_FAILED", "Projeto inválido", detailOf(violations));
        problem.setProperty("violations", violations.stream().map(ApiExceptionHandler::violation).toList());

        return handleExceptionInternal(exception, problem, new HttpHeaders(), HttpStatus.BAD_REQUEST, request);
    }

    @ExceptionHandler(Exception.class)
    ResponseEntity<Object> handleUnexpected(Exception exception, WebRequest request) {
        LOG.error("Erro inesperado", exception);
        ProblemDetail problem = ProblemDetails.of(
                HttpStatus.INTERNAL_SERVER_ERROR, "INTERNAL_ERROR", "Erro interno", "Ocorreu um erro inesperado.");

        return handleExceptionInternal(exception, problem, new HttpHeaders(), HttpStatus.INTERNAL_SERVER_ERROR, request);
    }

    @Override
    protected ResponseEntity<Object> handleHttpMessageNotReadable(
            HttpMessageNotReadableException exception, HttpHeaders headers, HttpStatusCode status, WebRequest request) {
        ProblemDetail problem = ProblemDetails.of(
                HttpStatus.BAD_REQUEST, "INVALID_JSON", "JSON inválido", "O corpo da requisição não é um JSON válido.");

        return handleExceptionInternal(exception, problem, headers, HttpStatus.BAD_REQUEST, request);
    }

    @Override
    protected ResponseEntity<Object> handleExceptionInternal(
            Exception exception, Object body, HttpHeaders headers, HttpStatusCode statusCode, WebRequest request) {
        ResponseEntity<Object> response = super.handleExceptionInternal(exception, body, headers, statusCode, request);

        if (response != null && response.getBody() instanceof ProblemDetail problem) {
            ProblemDetails.ensureCode(problem, HttpStatus.valueOf(statusCode.value()));
        }

        return response;
    }

    private static String detailOf(List<ProjectViolation> violations) {
        return violations.size() == 1 ? "O pedido tem 1 violação." : "O pedido tem " + violations.size() + " violações.";
    }

    private static Map<String, Object> violation(ProjectViolation violation) {
        return Map.of("code", violation.code(), "field", violation.field(), "params", violation.params());
    }
}
