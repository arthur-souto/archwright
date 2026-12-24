import type { DocPageContent } from './doc.model';

const API = 'https://archwright-api.onrender.com';

const REQUEST_BODY = `{
    "artifactId": "pedido-api",
    "groupId": "com.acme",
    "architectureStyle": "HEXAGONAL_LAYERED",
    "modules": ["pedido"],
    "bootVersion": "4.2.1",
    "javaVersion": "25",
    "kit": "NONE",
    "dependencies": ["web", "logs-json"],
    "bannerText": "pedido-api"
  }`;

export const DOC_PAGES_EN: readonly DocPageContent[] = [
  {
    slug: 'visao-geral',
    icon: 'book',
    blocks: [
      {
        kind: 'paragraph',
        text: 'Archwright generates Spring Boot projects with the architecture in place from the first commit and with tests that keep that architecture standing. You choose the versions and the dependencies, check a preview and download a ZIP.',
      },
      { kind: 'heading', id: 'o-que-o-projeto-traz', text: 'What the generated project includes' },
      {
        kind: 'list',
        items: [
          '**Architecture in place:** domain, application (ports and use cases) and adapter packages, each with a `package-info.java` that explains its responsibility.',
          '**Fitness functions:** ArchUnit tests that break the build when someone violates the architecture, such as a controller reaching a repository or JPA inside the domain.',
          '**Default exceptions and error handling:** `DomainException`, `ResourceNotFoundException`, `ConflictException` and `BusinessRuleException` and, with the `web` dependency, a `GlobalExceptionHandler` that turns them into `problem+json` responses.',
          '**Maven Wrapper:** `mvnw` and `mvnw.cmd` always come with the project, so you do not need Maven installed.',
          '**Compiles the first time:** the combinations of Spring Boot version, style and kit are generated and compiled in the Archwright CI.',
        ],
      },
      { kind: 'heading', id: 'como-usar', text: 'How to use the site' },
      {
        kind: 'list',
        ordered: true,
        items: [
          'Open [New project](/projetos/novo) and fill in the name (artifact), the group and the modules.',
          'Fill in step by step (the default, with a progress bar) or switch to the Full view, which shows everything on one page. Choose the architecture style, the Spring Boot version and the Java version. Only valid combinations appear.',
          'Select the dependencies and the extras. Each generated architecture rule shows up in the rules list.',
          'Follow the preview right below the form: the package tree, the files, the dependencies, the rules, the warnings and the banner change as you fill in.',
          'Click **Generate project** and download the ZIP. The steps to open it are in [Get started](/comecar).',
        ],
      },
      { kind: 'heading', id: 'depois-de-gerar', text: 'After generating' },
      {
        kind: 'paragraph',
        text: 'Unzip the ZIP and, inside the project, with a JDK in the version you chose, run:',
      },
      { kind: 'code', label: 'Compile and test the generated project', code: './mvnw verify' },
      {
        kind: 'paragraph',
        text: 'The command compiles, runs the tests and the fitness functions. The first time, the Maven Wrapper downloads Maven, so it needs internet. You do not need Java to use the site: only the generated project needs a JDK to compile.',
      },
      { kind: 'heading', id: 'seus-dados', text: 'What happens to your data' },
      {
        kind: 'paragraph',
        text: 'The site sends your choices to the API to build the preview and the ZIP. The API has no database and no login and stores nothing between requests. The project history stays only in your browser, and you can delete it on the [History](/historico) page.',
      },
      {
        kind: 'note',
        tone: 'info',
        text: 'Archwright also has a desktop app, which runs entirely on your computer. The installers are on [Releases](https://github.com/arthur-souto/archwright/releases).',
      },
    ],
  },
  {
    slug: 'estilos-de-arquitetura',
    icon: 'cube',
    blocks: [
      {
        kind: 'paragraph',
        text: 'The style defines how the code is organized into packages. The generated architecture rules follow the style you choose.',
      },
      {
        kind: 'table',
        caption: 'Available styles',
        head: ['Style', 'What it is for'],
        rows: [
          [
            'Modular hexagonal',
            'Modular monolith: several modules, each with its own hexagonal, plus a shared kernel and the bootstrap.',
          ],
          [
            'Layered hexagonal',
            'A single hexagonal: `domain`, `application` and `infrastructure`, with the aggregates in `domain.model`.',
          ],
        ],
      },
      {
        kind: 'paragraph',
        text: 'Other styles, such as Clean and Onion, are planned in the [roadmap](https://github.com/arthur-souto/archwright/blob/main/docs/implementation/ROADMAP.md) and do not exist yet.',
      },
      { kind: 'heading', id: 'hexagonal-modular', text: 'Modular hexagonal' },
      {
        kind: 'paragraph',
        text: 'Each module you enter becomes a package with its own `domain`, `application` and `adapter`. `shared` is the shared kernel: everyone depends on it and it depends on no one. `bootstrap` starts Spring and wires the modules together.',
      },
      {
        kind: 'code',
        label: 'Structure of the modular hexagonal style',
        code: `com.acme.pedidoapi
├── bootstrap/                      PedidoApiApplication
├── shared/                         shared kernel
│   ├── domain/ (+ exceptions/)
│   ├── application/port/out/
│   └── adapter/in/http/, adapter/out/persistence/
└── <module>/                       one per module entered
    ├── domain/ (+ exceptions/)     plain Java
    ├── application/
    │   ├── port/in/ (+ command/, view/)
    │   ├── port/out/
    │   └── usecase/
    ├── adapter/
    │   ├── in/http/ (+ request/)
    │   └── out/persistence/ (+ entity/, jpa/)
    └── config/                     registers the use cases as @Bean`,
      },
      {
        kind: 'paragraph',
        text: 'A module can only use `application.port.in` and `domain` of another module, never its internals. This rule and the absence of cycles between modules become fitness functions.',
      },
      { kind: 'heading', id: 'hexagonal-em-camadas', text: 'Layered hexagonal' },
      {
        kind: 'paragraph',
        text: 'A single hexagonal, with no modules. The items you enter become aggregates inside `domain.model`.',
      },
      {
        kind: 'code',
        label: 'Structure of the layered hexagonal style',
        code: `com.acme.pedidoapi
├── PedidoApiApplication
├── domain/
│   ├── exceptions/                 DomainException and the defaults
│   └── model/ (+ <aggregate>/)     plain Java
├── application/
│   ├── port/in/
│   ├── port/out/
│   └── usecase/
└── infrastructure/
    ├── adapter/in/web/             GlobalExceptionHandler (with web)
    ├── adapter/out/persistence/ (+ entity/, jpa/)
    └── config/`,
      },
      { kind: 'heading', id: 'excecoes-padrao', text: 'Default exceptions' },
      {
        kind: 'paragraph',
        text: 'Both styles generate the exceptions below, in plain Java. With the `web` dependency, the `GlobalExceptionHandler` turns them into `application/problem+json` responses ([RFC 9457](https://www.rfc-editor.org/rfc/rfc9457)).',
      },
      {
        kind: 'table',
        caption: 'Default exceptions of the generated project',
        head: ['Class', 'Role', 'HTTP'],
        rows: [
          ['`DomainException`', 'Abstract base of the domain exceptions.', '400'],
          ['`ResourceNotFoundException`', 'Resource does not exist.', '404'],
          ['`ConflictException`', 'Conflict with the current state, such as a duplicate.', '409'],
          ['`BusinessRuleException`', 'Business rule violated.', '422'],
        ],
      },
      {
        kind: 'paragraph',
        text: 'Any other exception becomes a 500 with a generic message, without exposing internal details. Validation failures come back as 400 with the `errors` list, with field and message. On Spring Boot 3 and 4 the response uses `ProblemDetail`; on 2.7, which does not have that class, it uses an `ApiError` with the same fields.',
      },
      {
        kind: 'note',
        tone: 'info',
        text: 'Without the `jpa` dependency, the persistence packages (`persistence`, `entity` and `jpa`) are not generated.',
      },
      {
        kind: 'paragraph',
        text: 'Each package comes with a `package-info.java` that describes it. If you do not want these files, see [Can I delete the package-info.java files?](/docs/perguntas-frequentes#apagar-package-info).',
      },
    ],
  },
  {
    slug: 'fitness-functions',
    icon: 'text-bullet-list',
    blocks: [
      {
        kind: 'paragraph',
        text: 'Fitness functions are automated architecture tests. In the generated project they use ArchUnit and run along with the other tests in `./mvnw verify` and in CI. If someone violates a rule, the build breaks, and that is intentional: the architecture stops depending on manual review.',
      },
      { kind: 'heading', id: 'como-funcionam', text: 'How they work' },
      {
        kind: 'list',
        items: [
          'They live in `src/test/java/<base package>/architecture`, one test class per group of rules.',
          'Each rule shows its id, such as `FF-LAY-01`, in the failure message.',
          'They are on by default. In the form, the **Generate fitness functions (ArchUnit)** option turns them all off.',
          'The generated `archunit.properties` file sets `archRule.failOnEmptyShould=false`, so a rule with no classes to check does not fail for nothing.',
        ],
      },
      { kind: 'heading', id: 'regras', text: 'Generated rules' },
      {
        kind: 'paragraph',
        text: 'The list below comes from the Archwright catalog. Some rules only apply with a dependency (such as `web` or `jpa`) or only in the modular style.',
      },
      { kind: 'rules' },
      { kind: 'heading', id: 'congelar', text: 'Freezing a violated rule' },
      {
        kind: 'paragraph',
        text: 'In a project that already has violations, you can freeze a rule: the current violations are accepted and only new ones break the build. The generated project README explains how, with `FreezingArchRule`:',
      },
      {
        kind: 'code',
        label: 'Freeze an ArchUnit rule',
        code: 'FreezingArchRule.freeze(rule)',
      },
      {
        kind: 'paragraph',
        text: 'To turn off a whole group, remove its test class.',
      },
      {
        kind: 'note',
        tone: 'info',
        text: 'The decision to generate fitness functions by default is in ADR 0004, in the [repository](https://github.com/arthur-souto/archwright/blob/main/docs/adr/0004-fitness-functions-por-padrao.md).',
      },
    ],
  },
  {
    slug: 'dependencias',
    icon: 'plug-connected',
    blocks: [
      { kind: 'heading', id: 'kits', text: 'Kits' },
      {
        kind: 'paragraph',
        text: 'The kit is the starting set of dependencies, and you adjust the list afterwards.',
      },
      {
        kind: 'list',
        items: [
          '**Basic:** Web, Validation, Actuator, JPA with PostgreSQL, Flyway and Lombok.',
          '**None:** starts empty, and you select everything from the list.',
        ],
      },
      { kind: 'heading', id: 'lista', text: 'Catalog dependencies' },
      {
        kind: 'paragraph',
        text: 'Each dependency shows what it does. Some imply others: when you select one that depends on another, the second comes along. The Maven artifacts appear in the Dependencies tab of the preview.',
      },
      { kind: 'dependencies' },
      {
        kind: 'paragraph',
        text: 'The `pom.xml` never repeats a Maven coordinate: if two options bring the same artifact, such as `logs-json` and `actuator`, it is added only once.',
      },
      { kind: 'heading', id: 'extras', text: 'Extras' },
      {
        kind: 'table',
        caption: 'Optional files generated with the project',
        head: ['Extra', 'What it generates', 'Requires'],
        rows: [
          [
            'Docker Compose',
            '`docker-compose.yml` and `.env.example`, with the local PostgreSQL.',
            'the JPA with PostgreSQL dependency',
          ],
          [
            'GitHub Actions',
            '`.github/workflows/ci.yml`, which runs `./mvnw -B verify` on every push and pull request.',
            'nothing',
          ],
        ],
      },
      {
        kind: 'paragraph',
        text: 'With Docker Compose, start the database with `docker compose up -d` (copy `.env.example` to `.env` first if you want to adjust it).',
      },
      { kind: 'heading', id: 'versoes', text: 'Spring Boot and Java versions' },
      {
        kind: 'paragraph',
        text: 'The site offers the Spring Boot lines that Archwright knows, from 2.7 to the latest, and only the Java versions compatible with the chosen line. Lines that are already out of free support are marked, and the generation emits a warning.',
      },
      { kind: 'bootLines' },
    ],
  },
  {
    slug: 'logs-json',
    icon: 'code',
    blocks: [
      {
        kind: 'paragraph',
        text: 'The **JSON logs + tracing** option (`logs-json`) makes every log of the project come out as JSON, one line per log, with the `service` field and, inside a span, with `traceId` and `spanId`. It is a single option: Archwright picks the right libraries for the Spring Boot line you use.',
      },
      { kind: 'heading', id: 'como-funciona', text: 'How it works' },
      {
        kind: 'list',
        items: [
          'The JSON comes from `logstash-logback-encoder`, configured in `src/main/resources/logback-spring.xml`, on every Spring Boot line.',
          'Every log has the `service` field, with the value of `spring.application.name`.',
          'With `web`, a log emitted during an HTTP request comes out with `traceId` and `spanId` filled in.',
          'The option does not add `web` or any other dependency on its own.',
        ],
      },
      {
        kind: 'table',
        caption: 'Encoder and tracing per Spring Boot line',
        head: ['Spring Boot', 'Encoder', 'Tracing'],
        rows: [
          ['2.7', '7.3', '`spring-cloud-starter-sleuth`, with the Spring Cloud 2021.0.x BOM'],
          [
            '3.0 to 3.2',
            '7.4',
            '`spring-boot-starter-actuator` and `micrometer-tracing-bridge-otel`',
          ],
          [
            '3.3 to 3.5',
            '8.1',
            '`spring-boot-starter-actuator` and `micrometer-tracing-bridge-otel`',
          ],
          ['4.0 to 4.2', '9.0', '`spring-boot-starter-opentelemetry`'],
        ],
      },
      {
        kind: 'paragraph',
        text: 'On Spring Boot 4, the project also gets `management.otlp.metrics.export.enabled: false`, so the application does not try to connect to an OTLP collector that does not exist.',
      },
      { kind: 'heading', id: 'jsonlog', text: 'The JsonLog class' },
      {
        kind: 'paragraph',
        text: 'With `logs-json`, the project gets the `JsonLog` class, which logs an object as real JSON instead of its `toString()`. It has `debug`, `info`, `warn` and `error`, and the last one includes the error stack trace.',
      },
      {
        kind: 'code',
        label: 'JsonLog usage example',
        code: 'JsonLog.info(log, "test", "t", t);',
      },
      {
        kind: 'paragraph',
        text: 'If `t` is an object with a `name` field, the log comes out with `"t":{"name":"arthur"}`, not as `t[name=arthur]`. `JsonLog` logs carry the `OBJETO` marker. The class lives in `infrastructure.logging` (layered style) or in `shared.adapter.logging` (modular), outside the `domain`, and compiles on Java 8.',
      },
      { kind: 'heading', id: 'perfil-dev', text: 'The dev profile' },
      {
        kind: 'paragraph',
        text: 'With the `dev` profile active, only the `JsonLog` logs come out indented, to read during development. The others stay on one line. Without the profile, everything comes out on one line, which is the production format.',
      },
      {
        kind: 'code',
        label: 'Run with the dev profile',
        code: './mvnw spring-boot:run -Dspring-boot.run.profiles=dev',
      },
      {
        kind: 'note',
        tone: 'warning',
        text: 'Do not log passwords, tokens, national IDs or card data. The generated project README repeats this warning.',
      },
      { kind: 'heading', id: 'sem-web', text: 'No web, no IDs' },
      {
        kind: 'paragraph',
        text: 'The `traceId` and `spanId` only appear inside a span, and today only the `web` dependency opens spans in the catalog. If you select `logs-json` without any dependency that opens spans, the generation goes on as usual and the preview shows the `TRACING_WITHOUT_ENTRYPOINT` warning: logs come out as JSON, but without the IDs outside a span.',
      },
      { kind: 'heading', id: 'banner-e-json', text: 'Banner with JSON logs' },
      {
        kind: 'paragraph',
        text: 'So that the console output is all JSON, from startup, the project generates `spring.main.banner-mode: "off"`. See how to show the banner anyway in [Banner](/docs/banner).',
      },
    ],
  },
  {
    slug: 'banner',
    icon: 'document',
    blocks: [
      {
        kind: 'paragraph',
        text: 'The **Banner text** field generates the `src/main/resources/banner.txt` file, which Spring Boot shows when the application starts. The text is drawn as ASCII art, and below it come the project name and the Spring Boot version.',
      },
      { kind: 'heading', id: 'exemplo', text: 'Example' },
      {
        kind: 'paragraph',
        text: 'With the text `pedido-api` and Spring Boot 4.2.1, the banner shown is this one:',
      },
      {
        kind: 'code',
        label: 'Banner shown for the text pedido-api',
        code: `####  ##### ####  ##### ####   ###         ###  ####  #####
#   # #     #   #   #   #   # #   #       #   # #   #   #
####  ####  #   #   #   #   # #   #  ###  ##### ####    #
#     #     #   #   #   #   # #   #       #   # #       #
#     ##### ####  ##### ####   ###        #   # #     #####

pedido-api :: Spring Boot 4.2.1`,
      },
      {
        kind: 'paragraph',
        text: 'In the file, the last line has `${spring-boot.version}` in place of the number. It is Spring that swaps in the version when it shows the banner, and the site preview already shows the number filled in.',
      },
      { kind: 'heading', id: 'regras', text: 'Text rules' },
      {
        kind: 'list',
        items: [
          'Up to 20 characters, so the banner fits in about 120 columns.',
          'Letters without accents, numbers, space, `-`, `_` and `.`.',
          'Lowercase letters are accepted and drawn as uppercase.',
          'Spaces at the ends are ignored. Empty, or only spaces, means no banner.',
          'The characters `$`, `{` and `}` are never accepted, so the text does not turn into a Spring placeholder.',
        ],
      },
      {
        kind: 'paragraph',
        text: 'With no text, the `banner.txt` file is not generated and the default Spring banner applies.',
      },
      { kind: 'heading', id: 'editar', text: 'Changing the banner later' },
      {
        kind: 'paragraph',
        text: 'Just edit the project `banner.txt`. To go back to the default Spring banner, delete the file.',
      },
      { kind: 'heading', id: 'com-logs-json', text: 'With JSON logs' },
      {
        kind: 'paragraph',
        text: 'With `logs-json`, the banner does not show in the console, so all the output stays JSON. The `banner.txt` is generated all the same, and the preview says it does not show. To show it anyway, replace `"off"` with `console` in `application.yaml`:',
      },
      {
        kind: 'code',
        label: 'Show the banner with JSON logs',
        code: `spring:
  main:
    banner-mode: console`,
      },
      {
        kind: 'note',
        tone: 'warning',
        text: 'With `console`, the banner comes out at the start of the log in lines that are not JSON. If a log collector expects JSON only, keep `"off"`.',
      },
    ],
  },
  {
    slug: 'api',
    icon: 'globe',
    blocks: [
      {
        kind: 'paragraph',
        text: `The site talks to an API that exposes the Archwright engine: it previews and generates the project ZIP. It has no database or login, stores nothing between requests and is published at ${API}. On the site, calls go through the same domain, under \`/api\`.`,
      },
      { kind: 'heading', id: 'endpoints', text: 'Endpoints' },
      {
        kind: 'table',
        caption: 'API endpoints',
        head: ['Method', 'Path', 'Summary'],
        rows: [
          ['`GET`', '`/health`', 'The API is up. It does not call the engine.'],
          [
            '`POST`',
            '`/api/projects/preview`',
            'Files, dependencies, rules, warnings and banner the project would have.',
          ],
          ['`POST`', '`/api/projects/generate`', 'The complete project as a ZIP.'],
        ],
      },
      { kind: 'heading', id: 'preview', text: 'Preview' },
      {
        kind: 'code',
        label: 'Request the preview with curl',
        code: `curl -s -X POST ${API}/api/projects/preview \\
  -H 'Content-Type: application/json' \\
  -d '${REQUEST_BODY}'`,
      },
      {
        kind: 'paragraph',
        text: 'The response has `files` (path, lines and description), `dependencies`, `fitnessRules`, `warnings`, `banner` and `bannerHiddenByJsonLogs`.',
      },
      { kind: 'heading', id: 'gerar', text: 'Generate the ZIP' },
      {
        kind: 'code',
        label: 'Generate and save the ZIP with curl',
        code: `curl -s -X POST ${API}/api/projects/generate \\
  -H 'Content-Type: application/json' \\
  -d '${REQUEST_BODY}' \\
  -o pedido-api.zip`,
      },
      {
        kind: 'paragraph',
        text: 'The body is the same as the preview. The response is `application/zip`, with `Content-Disposition: attachment; filename="<artifactId>.zip"`. Warnings only appear in the preview.',
      },
      { kind: 'heading', id: 'erros', text: 'Errors' },
      {
        kind: 'paragraph',
        text: 'Every error comes as `application/problem+json`, with a `code` at the top.',
      },
      {
        kind: 'table',
        caption: 'API errors',
        head: ['Status', 'code', 'When'],
        rows: [
          [
            '400',
            '`VALIDATION_FAILED`',
            'The engine rejected the request. The response has `violations`, with all the violations together.',
          ],
          ['400', '`INVALID_JSON`', 'The body is not valid JSON.'],
          ['413', '`BODY_TOO_LARGE`', 'The body is over 32 KB.'],
          ['500', '`INTERNAL_ERROR`', 'Unexpected error, without internal details.'],
          [
            '503',
            '`BUSY`',
            'Too many operations are in progress. The `Retry-After` header says how many seconds to wait.',
          ],
        ],
      },
      { kind: 'heading', id: 'limites', text: 'Limits and first access' },
      {
        kind: 'list',
        items: [
          'The request body can be up to 32 KB.',
          'Up to 4 simultaneous operations, counting preview and generation together. Above that, the API answers `503 BUSY`.',
          'The API runs on the free Render plan, which puts the service to sleep after about 15 minutes without requests. The first access after that waits for the API to start, which takes about 1 minute. The site shows "Getting the generator ready..." and tries again for up to 2 minutes.',
        ],
      },
      {
        kind: 'note',
        tone: 'info',
        text: 'The full contract, with all fields, is in [WEB_API.md](https://github.com/arthur-souto/archwright/blob/main/docs/contracts/WEB_API.md), in the repository.',
      },
    ],
  },
  {
    slug: 'perguntas-frequentes',
    icon: 'info',
    blocks: [
      { kind: 'heading', id: 'java', text: 'Do I need Java installed?' },
      {
        kind: 'paragraph',
        text: 'To use the site, no. To compile the generated project, yes: a JDK in the version you chose in the form. You do not need to install Maven, because the project comes with the Maven Wrapper.',
      },
      { kind: 'heading', id: 'demora', text: 'Why is the first preview slow?' },
      {
        kind: 'paragraph',
        text: 'The API runs on a free plan that sleeps after a while without use. On the first access, it takes about 1 minute to start. Meanwhile the site shows "Getting the generator ready..." and tries again by itself, for up to 2 minutes.',
      },
      { kind: 'heading', id: 'ocupado', text: 'What does "the generator is busy" mean?' },
      {
        kind: 'paragraph',
        text: 'The API handles only a few operations at the same time. When it goes over the limit, it asks you to wait a few seconds, and the site tries again up to 3 times, respecting the requested time. If it stays busy, it shows the notice so you can try again.',
      },
      { kind: 'heading', id: 'dados', text: 'Does the site store my projects?' },
      {
        kind: 'paragraph',
        text: 'The API stores nothing. The history of recent projects stays only in your browser, and you can remove items or clear everything on the [History](/historico) page.',
      },
      {
        kind: 'heading',
        id: 'build-quebrou',
        text: 'The build broke because of an architecture rule. Now what?',
      },
      {
        kind: 'paragraph',
        text: 'That is the expected behavior: the rule found a violation. The message shows the rule id, such as `FF-ADP-03`. Fix the code or, in a project that already had violations, freeze the rule. See [Fitness functions](/docs/fitness-functions#congelar).',
      },
      { kind: 'heading', id: 'sem-fitness', text: 'Can I generate without the fitness functions?' },
      {
        kind: 'paragraph',
        text: 'Yes. Clear **Generate fitness functions (ArchUnit)** in the Options section of the form. The rules list disappears, and the project comes out without the architecture tests.',
      },
      { kind: 'heading', id: 'banner-sumiu', text: 'Why does the banner not show in the console?' },
      {
        kind: 'paragraph',
        text: 'With the JSON logs option, the banner is turned off on purpose so all the output is JSON. See how to show it in [Banner](/docs/banner#com-logs-json).',
      },
      { kind: 'heading', id: 'sem-ids', text: 'Why do I not see traceId or spanId?' },
      {
        kind: 'paragraph',
        text: 'Those fields only appear inside a span. Today only the `web` dependency opens spans, so a log outside an HTTP request comes out without the IDs. See [JSON logs and JsonLog](/docs/logs-json#sem-web).',
      },
      { kind: 'heading', id: 'gradle', text: 'Can I generate with Gradle or Kotlin?' },
      {
        kind: 'paragraph',
        text: 'Not yet. The generated project uses Maven and Java. Gradle and Kotlin are in the [roadmap](https://github.com/arthur-souto/archwright/blob/main/docs/implementation/ROADMAP.md).',
      },
      { kind: 'heading', id: 'kafka', text: 'What about Kafka?' },
      {
        kind: 'paragraph',
        text: 'Kafka is not in the dependency catalog yet. It is in the roadmap as a separate task.',
      },
      { kind: 'heading', id: 'desktop', text: 'What is the difference from the desktop app?' },
      {
        kind: 'paragraph',
        text: 'The result is the same: the site and the desktop use the same engine and generate the same ZIP for the same request. The desktop runs entirely on your computer, without depending on a server, and also exports straight to a folder.',
      },
      {
        kind: 'heading',
        id: 'apagar-package-info',
        text: 'Can I delete the package-info.java files?',
      },
      {
        kind: 'paragraph',
        text: 'Yes. They only describe each package and keep the folders in the project. The build, the tests and the fitness functions still pass without them.',
      },
      { kind: 'paragraph', text: 'To delete all of them, run this at the project root:' },
      { kind: 'paragraph', text: 'macOS and Linux:' },
      { kind: 'code', label: 'macOS and Linux', code: 'find . -name package-info.java -delete' },
      { kind: 'paragraph', text: 'Windows (PowerShell):' },
      {
        kind: 'code',
        label: 'Windows (PowerShell)',
        code: 'Get-ChildItem -Recurse -Filter package-info.java | Remove-Item',
      },
      {
        kind: 'paragraph',
        text: 'If you wrote documentation or annotations in any of them, save that first. Folders that only had this file become empty, and Git does not track empty folders: they enter the repository when you create the first class in them.',
      },
    ],
  },
];
