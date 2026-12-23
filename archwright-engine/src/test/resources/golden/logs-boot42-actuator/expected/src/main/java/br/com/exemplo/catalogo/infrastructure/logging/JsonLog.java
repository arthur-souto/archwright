package br.com.exemplo.catalogo.infrastructure.logging;

import static net.logstash.logback.argument.StructuredArguments.kv;

import org.slf4j.Logger;
import org.slf4j.Marker;
import org.slf4j.MarkerFactory;

/**
 * Registra um objeto como JSON de verdade no log (campo {@code "nome":{...}}), e não como {@code toString()}.
 * Com o perfil {@code dev}, só estes logs saem indentados. Não registre senha, token, CPF nem dados de cartão.
 */
public final class JsonLog {

    private static final Marker OBJETO = MarkerFactory.getMarker("OBJETO");

    private JsonLog() {
    }

    public static void debug(Logger log, String message, String name, Object value) {
        log.debug(OBJETO, message, kv(name, value));
    }

    public static void info(Logger log, String message, String name, Object value) {
        log.info(OBJETO, message, kv(name, value));
    }

    public static void warn(Logger log, String message, String name, Object value) {
        log.warn(OBJETO, message, kv(name, value));
    }

    public static void error(Logger log, String message, String name, Object value, Throwable error) {
        log.error(OBJETO, message, kv(name, value), error);
    }
}
