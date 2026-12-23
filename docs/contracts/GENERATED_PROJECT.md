# Contrato — O que o projeto gerado contém

Este é o contrato de saída do Archwright: o que um usuário recebe ao gerar um projeto. Qualquer mudança aqui altera o comportamento visível e precisa atualizar os testes *golden* ([TESTING](../operations/TESTING.md#golden-files)).

Exemplos usam `groupId=com.acme`, `artifactId=pedido-api`, pacote `com.acme.pedidoapi`.

## Arquivos comuns a todos os estilos

| Arquivo | Quando | Conteúdo |
|---|---|---|
| `pom.xml` | sempre | parent `spring-boot-starter-parent:<boot>`, `java.version`, dependências do perfil, propriedades fixadas, plugin Spring Boot; com Lombok, `annotationProcessorPaths` no compiler plugin e exclusão no plugin Spring Boot; com Lombok, `lombok.version` fixada numa versão recente, porque a que o Spring Boot 2.7 gerencia não roda no JDK 24 ou mais novo |
| `mvnw`, `mvnw.cmd`, `.mvn/wrapper/maven-wrapper.properties` | sempre (BR-035) | Maven Wrapper em modo `only-script` |
| `.gitignore` | sempre | padrão Maven + IntelliJ, Eclipse, VS Code, macOS, `.env` |
| `README.md` | sempre | estilo, versões, kit, árvore de pacotes, como rodar, seção "Banner" (com texto de banner; com `logs-json`, como forçá-lo, por linha do Boot), seção "Logs JSON e tracing" (com `logs-json`), lista de fitness functions e como congelar uma regra |
| `src/main/resources/application.yaml` | sempre | nome da aplicação e porta; com `jpa`: datasource por variável de ambiente, `open-in-view: false`, `ddl-auto: validate` (com Flyway) ou `none`; com `actuator`: expõe só `health`; com `logs-json`: `spring.main.banner-mode: "off"` em todas as linhas e, no 4.x, `management.otlp.metrics.export.enabled: false` (BR-036); nunca `logging.structured.*`; com `web` no Boot 2.7, 3.0 e 3.1: `throw-exception-if-no-handler-found: true` e `add-mappings: false`, para que rota inexistente vire 404 no mesmo formato dos demais erros (a partir do Spring 6.1 isso já é o padrão). Efeito colateral: o Spring deixa de servir arquivos estáticos por padrão nessas linhas; o Swagger UI do `springdoc` continua funcionando |
| `src/main/resources/banner.txt` | com texto de banner (BR-006) | texto em ASCII art, linha em branco e `<artifactId> :: Spring Boot ${spring-boot.version}` (BR-056); sem texto, o arquivo não existe. Com `logs-json` é gerado mas não aparece no console (BR-057) |
| `src/main/resources/logback-spring.xml` | `logs-json`, em todas as linhas | `LogstashEncoder` no console (JSON, com o MDC onde ficam `traceId` e `spanId`) e o campo `service`; o perfil `dev` indenta só os logs do `JsonLog` (marcador `OBJETO`), com `PrettyPrintingJsonGeneratorDecorator` (encoder 7.3 a 8.1) ou `PrettyPrintingDecorator` (9.0) (BR-039) |
| `.../infrastructure/logging/JsonLog.java` (em camadas) ou `.../shared/adapter/logging/JsonLog.java` (modular) | `logs-json` | utilitário que registra um objeto como JSON; fora do `domain`, Java 8 (BR-039) |
| `src/main/resources/db/migration/V1__baseline.sql` | `flyway` | comentário, sem DDL |
| `docker-compose.yml`, `.env.example` | extra `docker-compose` | PostgreSQL 16 com healthcheck e volume nomeado |
| `.github/workflows/ci.yml` | extra `github-actions` | `actions/setup-java` (Temurin, Java escolhido, cache Maven) + `./mvnw -B verify` |
| `src/test/resources/archunit.properties` | fitness ligada | `archRule.failOnEmptyShould=false` (BR-043) |
| `src/test/java/<base>/architecture/*Test.java` | fitness ligada | ver [Fitness functions](#fitness-functions) |

Nenhum arquivo contém data, hora, usuário da máquina ou caminho absoluto (BR-050).

**Projeto sem banco de dados:** sem `jpa` (por exemplo, kit `NONE`) o projeto não tem driver, `datasource`, configuração JPA, `V1__baseline.sql`, `docker-compose.yml` nem `.env.example`; o extra `docker-compose` exige `jpa` (BR-034) e `flyway` implica `jpa` (BR-033). Os pacotes de persistência (`persistence`, `persistence.entity` e `persistence.jpa`) e seus `package-info` também não são gerados: o manifest os marca com `when: [dep.jpa]`. O `adapter.out` continua, para adapters de saída de outro tipo (clientes HTTP, mensageria).

## `HEXAGONAL_MODULAR`

Estilo do [Hexbank](https://github.com/arthur-souto/Hexbank): monólito modular, cada módulo com hexagonal completa.

```text
com.acme.pedidoapi
├── bootstrap/                      PedidoApiApplication (scanBasePackages + @AutoConfigurationPackage)
├── shared/                         shared kernel: todos dependem, não depende de ninguém
│   ├── domain/ (+ exceptions/)     DomainException e as padrão
│   ├── application/port/out/
│   └── adapter/in/http/ (GlobalExceptionHandler, com `web`), adapter/out/persistence/
└── <módulo>/                       um por módulo informado
    ├── domain/ (+ exceptions/)     Java puro
    ├── application/
    │   ├── port/in/ (+ command/, view/)
    │   ├── port/out/
    │   └── usecase/
    ├── adapter/
    │   ├── in/http/ (+ request/)
    │   └── out/persistence/ (+ entity/, jpa/)
    └── config/                     registra os use cases como @Bean
```

**`package-info.java` gerados** (todos, inclusive os intermediários, BR-054):
- Raiz e `bootstrap`: 2.
- `shared`: `shared`, `domain`, `domain.exceptions`, `application`, `application.port`, `application.port.out`, `adapter`, `adapter.in`, `adapter.in.http`, `adapter.out`, `adapter.out.persistence` = 11.
- Por módulo: `<m>`, `domain`, `domain.exceptions`, `application`, `application.port`, `application.port.in`, `application.port.in.command`, `application.port.in.view`, `application.port.out`, `application.usecase`, `adapter`, `adapter.in`, `adapter.in.http`, `adapter.in.http.request`, `adapter.out`, `adapter.out.persistence`, `adapter.out.persistence.entity`, `adapter.out.persistence.jpa`, `config` = 19.

Total com N módulos: `13 + 19 × N` com `jpa`; sem `jpa`, os 4 pacotes de persistência saem (1 do `shared` e 3 por módulo): `12 + 16 × N`.

## `HEXAGONAL_LAYERED`

Estilo do [Liva](https://github.com/arthur-souto/liva): uma hexagonal só, sem módulos. Os nomes de pacote são em inglês (o Liva usa `persistencia`; aqui vira `persistence`).

```text
com.acme.pedidoapi
├── PedidoApiApplication            @SpringBootApplication
├── domain/
│   ├── exception/                  DomainException e as padrão
│   └── model/ (+ <agregado>/)      Java puro
├── application/
│   ├── exception/
│   ├── port/in/
│   ├── port/out/
│   └── usecase/
└── infrastructure/
    ├── adapter/in/web/             GlobalExceptionHandler (com `web`)
    ├── adapter/out/persistence/ (+ entity/, jpa/)
    └── config/
```

**`package-info.java` gerados:** raiz, `domain`, `domain.exceptions`, `domain.model`, `application`, `application.exceptions`, `application.port`, `application.port.in`, `application.port.out`, `application.usecase`, `infrastructure`, `infrastructure.adapter`, `infrastructure.adapter.in`, `infrastructure.adapter.in.web`, `infrastructure.adapter.out`, `infrastructure.adapter.out.persistence`, `infrastructure.adapter.out.persistence.entity`, `infrastructure.adapter.out.persistence.jpa`, `infrastructure.config` = 19, mais 1 por agregado. Sem `jpa`, `infrastructure.adapter.out.persistence` e os subpacotes `entity` e `jpa` não existem (16, mais 1 por agregado).

## Exceções padrão e tratamento de erros

Todo projeto gerado recebe, em Java puro (sem framework), em `shared.domain.exceptions` (modular) ou `domain.exceptions` (camadas):

| Classe | Papel | HTTP |
|---|---|---|
| `DomainException` | base abstrata, estende `RuntimeException` | 400 |
| `ResourceNotFoundException` | recurso inexistente (`new ResourceNotFoundException("Pedido", id)`) | 404 |
| `ConflictException` | conflito com o estado atual, como duplicidade | 409 |
| `BusinessRuleException` | regra de negócio violada | 422 |

Com a dependência `web`, o projeto também recebe o `GlobalExceptionHandler` (`@RestControllerAdvice`), em `shared.adapter.in.http` (modular) ou `infrastructure.adapter.in.web` (camadas), que traduz essas exceções na tabela acima. Qualquer outra exceção vira 500 com mensagem genérica, registrada no log.
- Spring Boot 3.x e 4.x: estende `ResponseEntityExceptionHandler` e responde com `ProblemDetail` (RFC 9457).
- Spring Boot 2.7 (sem `ProblemDetail`): responde com `ApiError`, gerado ao lado, com os mesmos campos (`type`, `title`, `status`, `detail`, `instance`, `errors`) e `Content-Type: application/problem+json`. Também estende `ResponseEntityExceptionHandler`, para que os erros do Spring MVC (parâmetro ausente, método não suportado) mantenham o status próprio em vez de virar 500, e troca o detalhe de JSON malformado por uma mensagem genérica, sem expor o parser.
- Falhas de validação (`@Valid` no corpo) viram 400 com `errors`: lista de `{field, message}` ordenada por campo. Com a dependência `validation`, o handler também trata `ConstraintViolationException` (400, mesmo formato). No Spring 6.1+ (Boot 3.2+ e 4.x, flag `boot.spring61`), a validação de parâmetros de método lança `HandlerMethodValidationException`, e o handler também a devolve em 400 com `errors` (parâmetros simples pelo nome, objetos pelo campo). A classe não existe no Boot 2.7, 3.0 e 3.1, por isso esse trecho só entra nas linhas novas.

## Fitness functions

Uma classe de teste por grupo, no pacote `<base>.architecture`. Cada regra mostra o seu id na mensagem de falha (BR-042). Os padrões de pacote abaixo valem para os dois estilos; onde diferem, a tabela indica.

| Classe | Id | Regra | Entra quando |
|---|---|---|---|
| `HexagonalLayersTest` | FF-LAY-01 | Dependências só no sentido adapter/infrastructure → application → domain | sempre |
| | FF-LAY-02 | Sem ciclos entre pacotes de primeiro nível | sempre |
| `DomainPurityTest` | FF-DOM-01 | `..domain..` não depende de Spring, `javax/jakarta.persistence`, Hibernate, Lombok nem Jackson | sempre |
| `PortsTest` | FF-PRT-01 | Tipos diretamente em `..port.in` e `..port.out` são interfaces | sempre |
| | FF-PRT-02 | Só classes de `..application.usecase..` implementam interfaces de `..port.in..` | sempre |
| `AdaptersTest` | FF-ADP-01 | `..adapter.in..` não depende de `..adapter.out..` | `web` |
| | FF-ADP-02 | `@RestController`/`@Controller` só em `..adapter.in..` | `web` |
| | FF-ADP-03 | Controllers não dependem de `..application.usecase..` nem de repositórios Spring Data (falam com `port.in`) | `web` |
| `PersistenceTest` | FF-PER-01 | `@Entity` só em `..adapter.out.persistence.entity..` | `jpa` |
| | FF-PER-02 | Subtipos de `Repository` do Spring Data só em `..adapter.out.persistence.jpa..` | `jpa` |
| `ModuleBoundariesTest` | FF-MOD-01 | Um módulo só usa `application.port.in` e `domain` de outro módulo | estilo modular |
| | FF-MOD-02 | `shared` não depende de nenhum módulo | estilo modular |
| | FF-MOD-03 | Sem ciclos entre módulos | estilo modular |
| `CodingRulesTest` | FF-COD-01 | Sem `@Autowired` em campo (injeção por construtor) | sempre |
| | FF-COD-02 | Classes de `..domain..` e `..application..` não têm `@Service`, `@Component` nem `@Repository` (beans registrados em `config`) | sempre |
| | FF-COD-03 | Sem uso de `System.out` / `System.err` | sempre |

Diferenças por versão do Spring Boot: FF-DOM-01 e FF-PER-01 usam `javax.persistence` no 2.7 e `jakarta.persistence` no 3.x e 4.x (`persistence.namespace` do contexto). No Java 8 e 11, *records* não existem, e nenhuma regra os exige.

O pacote `<base>.architecture` em `src/test/java` também tem `package-info.java` (BR-054); ele não entra na contagem de `package-info` de `src/main`. Os templates usam só sintaxe do Java 8, porque o perfil Boot 2.7 aceita Java 8.

O README gerado lista as regras ativas e explica como congelar uma regra num projeto existente (`FreezingArchRule.freeze(...)`) e como desligar uma classe inteira (removê-la), deixando claro que o build quebrar por violação de arquitetura é intencional ([ADR-0004](../adr/0004-fitness-functions-por-padrao.md)).

## O que **não** é gerado (Fase 1)
- Classes de negócio de exemplo: use cases, controllers, entidades, DTOs (BR-055). As exceções padrão e o `GlobalExceptionHandler` não contam como exemplo.
- `@SpringBootTest` de contexto: com `jpa` ele exige banco no ar e quebraria o primeiro `mvn verify`. Entra junto com Testcontainers numa fase futura.
- Configuração de segurança: com `security`, o Spring Boot usa os padrões dele (usuário gerado no log).
