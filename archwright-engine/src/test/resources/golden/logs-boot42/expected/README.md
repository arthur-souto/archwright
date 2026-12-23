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

- O formato vem do `src/main/resources/logback-spring.xml`, com o `LogstashEncoder` (`logstash-logback-encoder`), em todas as linhas do Spring Boot. Todo log tem o campo `service`, com o valor de `spring.application.name`.
- O banner do Spring está desligado (`spring.main.banner-mode: "off"`), para toda a saída do console ser JSON.
- O tracing usa o Micrometer Tracing com a ponte OpenTelemetry.
- A exportação OTLP de métricas está desligada em `management.otlp.metrics.export.enabled`, para a aplicação não tentar conectar a um collector que não existe. Para enviar métricas, remova essa propriedade e configure o endpoint do collector.
- Os IDs aparecem nos logs emitidos durante uma requisição HTTP.

### Logar objetos com `JsonLog`

```java
private static final Logger log = LoggerFactory.getLogger(MinhaClasse.class);

log.info("pedido recebido");                        // log normal, uma linha
JsonLog.info(log, "teste", "t", t);                 // o objeto sai como JSON: "t":{"name":"arthur"}
JsonLog.error(log, "falha", "t", t, excecao);       // com o stack trace
```

A classe `JsonLog` está em `infrastructure.logging`, fora do `domain`, que não pode usá-la.

### Perfil `dev`

- Com o perfil `dev`, só os logs do `JsonLog` saem **indentados**; os demais continuam em uma linha. Sem o perfil `dev`, todos saem em uma linha.
- No IntelliJ: em *Run > Edit Configurations*, no campo *Active profiles*, informe `dev`.
- No terminal: `./mvnw spring-boot:run -Dspring-boot.run.profiles=dev` ou `SPRING_PROFILES_ACTIVE=dev java -jar target/catalogo-0.0.1-SNAPSHOT.jar`.
- Não use `dev` em produção: a saída indentada ocupa várias linhas por log, e coletores de log costumam esperar um JSON por linha.

### Cuidado com dados sensíveis

Não registre senha, token, CPF nem dados de cartão. `JsonLog` serializa o objeto inteiro: todos os campos do objeto vão para o log.
