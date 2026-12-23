# catalogo

Projeto gerado pelo [Archwright](https://github.com/arthur-souto/archwright), com a arquitetura montada desde o primeiro commit.

## Resumo

| | |
|---|---|
| Arquitetura | Hexagonal em camadas |
| Spring Boot | 4.2.1 |
| Java | 25 |
| Kit de dependências | Nenhuma |
| Pacote base | `br.com.exemplo.catalogo` |

## Estrutura de pacotes


Cada pacote tem um `package-info.java` explicando a responsabilidade dele.

## Como rodar

```shell
./mvnw spring-boot:run
```

Para compilar e testar:

```shell
./mvnw verify
```

## Logs JSON e tracing

Os logs saem no console em JSON, um objeto por linha, com `traceId` e `spanId` quando há um span ativo.

- O formato vem do suporte nativo do Spring Boot: `logging.structured.format.console: logstash` no `application.yaml`.
- O tracing usa o Micrometer Tracing com a ponte OpenTelemetry.
- A exportação OTLP de métricas está desligada em `management.otlp.metrics.export.enabled`, para a aplicação não tentar conectar a um collector que não existe. Para enviar métricas, remova essa propriedade e configure o endpoint do collector.
- Os IDs aparecem nos logs emitidos durante uma requisição HTTP.
