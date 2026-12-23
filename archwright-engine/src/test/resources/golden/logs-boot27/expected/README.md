# catalogo

Projeto gerado pelo [Archwright](https://github.com/arthur-souto/archwright), com a arquitetura montada desde o primeiro commit.

## Resumo

| | |
|---|---|
| Arquitetura | Hexagonal em camadas |
| Spring Boot | 2.7.18 |
| Java | 8 |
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

- O formato vem do `src/main/resources/logback-spring.xml`, com o `LogstashEncoder` (`logstash-logback-encoder`).
- O banner do Spring está desligado (`spring.main.banner-mode: "off"`), para toda a saída do console ser JSON. O Spring Boot 3.4 e o 4.x fazem o mesmo por conta própria quando o JSON nativo está ligado.
- O tracing usa o Spring Cloud Sleuth, com o BOM do Spring Cloud em `dependencyManagement`.
- Os IDs aparecem nos logs emitidos durante uma requisição HTTP.
