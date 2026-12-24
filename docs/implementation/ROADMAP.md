# Roadmap de implementação — ordem recomendada

Cada fase depende da anterior, e os critérios de pronto são verificáveis. **Não são estimativas de duração.** Em toda fase: atualizar testes, README, specs (status ⏳ → ✅) e ADRs.

Foco atual: **motor primeiro, interface depois.**

## Fase 0 — Fundação
- [x] Documentação inicial: ADRs 0001 a 0004, regras de negócio, arquitetura, contratos, roadmap e estratégia de testes.
- [x] Licença Apache 2.0 (`LICENSE` na raiz).
- [x] Build Maven multi-módulo: `pom.xml` agregador + `archwright-engine` + `archwright-desktop` (vazio por enquanto), Java 25, Maven Wrapper.
- [x] Pacotes do engine ([estrutura](../architecture/ARCHITECTURE.md#pacotes-do-engine)). O próprio engine não usa `package-info.java` (decisão do autor); o BR-054 vale só para o projeto gerado.
- [x] `EngineArchitectureTest` com AW-FF-01 a 04 e 06 ([regras](../architecture/ARCHITECTURE.md#regras-de-dependência-fitness-functions-do-próprio-engine)), com `archunit.properties` (`archRule.failOnEmptyShould=false`).
- [x] CI no GitHub Actions: `./mvnw -B verify` em Ubuntu.
- [x] Dependabot (Maven e GitHub Actions): só dependências estáveis e recentes, com alerta de vulnerabilidades.

**Pronto quando:** `./mvnw verify` passa localmente e no CI, com as fitness functions do próprio engine rodando.

## Fase 1 — Motor
Ordem pensada para que cada passo seja testável sozinho, do domínio para as bordas.

1. [x] **Nomes e validação** ([ENG-VAL](../architecture/ARCHITECTURE.md#etapa-1--validar-e-normalizar-eng-val)): `Names`, tipos de valor (`ArtifactId`, `GroupId`, `BasePackage`, `ModuleName`, `BootVersion`, `JavaVersion`), `Violation`, `Warning`, `SpecValidator`. Catálogo montado em memória nos testes.
2. [x] **Aceitar o [ADR-0003](../adr/0003-templates-e-catalogos-como-dados.md)** (aceito, com Strategy para estilo e kit) e implementar os **catálogos YAML** ([ENG-CAT](../architecture/ARCHITECTURE.md#catálogos-eng-cat)) com os [perfis iniciais](../architecture/ARCHITECTURE.md#perfis-de-versão-iniciais). O `fitness-rules.yaml` e a regra ENG-CAT-01 #5 entram no passo 10.
3. [x] **BootProfile** ([ENG-BPR](../architecture/ARCHITECTURE.md#etapa-2--resolver-o-bootprofile-eng-bpr)).
4. [x] **Versões do Spring Boot** com cache e fallback ([ENG-VER](../architecture/ARCHITECTURE.md#versões-do-spring-boot-eng-ver)).
5. [x] **Contexto** ([ENG-CTX](../architecture/ARCHITECTURE.md#etapa-3--montar-contexto-eng-ctx)).
6. [x] **Templates `common` + `hexagonal-modular`**, portando o protótipo `GeradorHex.java` e o Hexbank, e o **planner** ([ENG-PLN-01](../architecture/ARCHITECTURE.md#etapa-4--planejar-arquivos-eng-pln)).
7. [x] **Renderer** + primeiro teste *golden* ([ENG-RND](../architecture/ARCHITECTURE.md#etapa-5--renderizar-eng-rnd)).
8. [x] **Exportadores ZIP e pasta** ([ENG-EXP](../architecture/ARCHITECTURE.md#etapa-6--exportar-eng-exp)).
9. [x] **Casos de uso** e fábrica `ArchwrightEngine` ([ENG-UC](../architecture/ARCHITECTURE.md#casos-de-uso-eng-uc), [ENGINE_API](../contracts/ENGINE_API.md)) + `EngineEndToEndTest`.
10. [x] **Templates das fitness functions** e seleção ([ENG-PLN-02](../architecture/ARCHITECTURE.md#etapa-4--planejar-arquivos-eng-pln), [catálogo](../contracts/GENERATED_PROJECT.md#fitness-functions)).
11. [x] **Estilo `hexagonal-layered`** (portando o Liva) + golden.
12. [x] **Matriz de compilação** no CI ([TESTING](../operations/TESTING.md#matriz-de-compilação)) e remoção dos ⚠️ dos perfis.
    - [x] Gerador dos casos (`CompilationMatrixTest`) e workflow `generated-projects.yml`.
    - [x] Primeira execução verde no GitHub (inclui Java 22 a 24) e ⚠️ removidos de `ARCHITECTURE.md`.
13. [x] **Exceções padrão e `GlobalExceptionHandler`** nos dois estilos ([contrato](../contracts/GENERATED_PROJECT.md#exceções-padrão-e-tratamento-de-erros)): `DomainException`, `ResourceNotFoundException`, `ConflictException`, `BusinessRuleException` e, com `web`, o handler (`ProblemDetail` no Boot 3/4, `ApiError` no 2.7). O estilo em camadas ganhou `domain.exceptions` (19 `package-info`) e os pacotes de exceções dos dois estilos passaram a se chamar `exceptions`. O handler traz `errors` com campo e mensagem na validação, e o `ApiError` do 2.7 segue o formato do `ProblemDetail`. No Spring 6.1+ o handler cobre também `HandlerMethodValidationException`, e no Boot 2.7, 3.0 e 3.1 rota inexistente vira 404 no mesmo formato (`application.yaml` com `throw-exception-if-no-handler-found` e `add-mappings: false`).
    - [x] Matriz de compilação verde no GitHub com os arquivos novos (53 jobs, 2026-11-20; um job caiu por rede ao baixar o Maven e passou ao reexecutar). O `legacy-boot2` com Lombok só falhava no JDK 25 porque o Spring Boot 2.7 gerencia um Lombok antigo; `lombok.version` agora é fixada em todos os perfis e os projetos `BASIC` de todas as linhas passam no `verify` com JDK 25.
14. [x] **Pacotes de persistência só com `jpa`**: `when` passou a valer em `packages` do manifest; sem `jpa` não saem `persistence`, `entity` nem `jpa` ([contrato](../contracts/GENERATED_PROJECT.md#arquivos-comuns-a-todos-os-estilos)).
15. [x] **Perfil 4.2 e patches novos** (2026-12-23): `boot-versions.txt` atualizado (4.2.1, 4.1.4, 4.0.11), perfil `4.2` (Java 17 a 25 testado) e `legacy` ajustado ao fim do suporte gratuito oficial (2.7 e 3.0 a 3.5). `legacy` virou `freeSupportEnd` (data, BR-024) com relógio injetado. Os 12 casos 4.0, 4.1 e 4.2 da matriz passam no `./mvnw verify` com JDK 25 (e as mesmas variantes com Java 21 no JDK 21); falta a matriz completa no GitHub.
16. [x] **Opção "Logs JSON + tracing"** (`logs-json`, BR-036 a BR-038): catálogo, perfis por linha, BOM do Spring Cloud no 2.7, `logback-spring.xml`, aviso `TRACING_WITHOUT_ENTRYPOINT`, golden e testes de saída. Aceite HTTP verificado fora do projeto em 2.7, 3.0 a 3.5 e 4.0 a 4.2. Console 100% JSON desde a inicialização em todas as linhas (banner desligado). Kafka ficou para a tarefa 17.
17. [ ] **Kafka no catálogo** (tarefa separada, pré-requisito dos testes "só Kafka" da opção `logs-json`):
    - dependência `kafka` em `dependencies.yaml` com `entrypoint: true` (BR-037), e o starter/artefato de cada linha em `boot-profiles.yaml` (`spring-kafka` e, no 4.x, o starter correspondente; conferir nome e teste de cada linha);
    - com `logs-json` e Boot 3+: `spring.kafka.template.observation-enabled: true` e `spring.kafka.listener.observation-enabled: true` no `application.yaml`, decididos no engine;
    - broker Kafka no `docker-compose.yml` (extra `docker-compose` hoje exige `jpa`: decidir o `requires`);
    - teste de saída "só Kafka" (sem `web`: sem o aviso `TRACING_WITHOUT_ENTRYPOINT`) por linha;
    - conferir na documentação de cada linha o que faz `traceId` e `spanId` aparecerem no log do consumidor, inclusive com o Sleuth no 2.7 (instrumentação do `spring-kafka` pelo Sleuth), e validar rodando um consumidor de verdade;
    - **configuração do Kafka para os logs mostrarem `traceId` e `spanId`** (a confirmar por linha, rodando produtor e consumidor reais, e não de memória):
      - Boot 3+ (Micrometer Tracing): `spring.kafka.template.observation-enabled: true` (produtor) e `spring.kafka.listener.observation-enabled: true` (consumidor). Sem elas o span não é aberto e os IDs não entram no MDC do consumidor;
      - Boot 2.7 (Sleuth): conferir se a instrumentação do `spring-kafka` vem ligada por padrão e qual propriedade a controla;
      - confirmar que o `traceId` do produtor chega ao consumidor (propagação pelo header da mensagem) e que o log do consumidor sai em JSON com `traceId` e `spanId` preenchidos;
      - a configuração é decidida no engine e gerada só com `logs-json` e Kafka, nunca com `logs-json` sozinho;
    - atualizar BR-037, a mensagem do aviso e a documentação, que hoje só citam `web`.
18. [x] **Banner** (BR-006, BR-056, BR-057): campo "Texto do banner" (vazio por padrão, último valor guardado, vazio é uma escolha), `banner.txt` em ASCII art com fonte embutida (sem biblioteca), aviso `BANNER_HIDDEN_BY_JSON_LOGS`, preview e README por linha. Aceite verificado rodando o app gerado em 2.7, 3.0, 3.3, 3.4, 3.5, 4.0 e 4.2.
19. [x] **Logs JSON com encoder em todas as linhas e `JsonLog`** (BR-036, BR-039): `logstash-logback-encoder` (7.3, 7.4, 8.1, 9.0 conforme a linha) no lugar do JSON nativo do 3.4+/4.x, campo `service`, perfil `dev` com indentação só para o `JsonLog`, banner desligado em todas as linhas. Verificado rodando o app gerado nas 10 linhas, com e sem web.

**Pronto quando:** todos os testes `ENG-*` passam; golden dos dois estilos estável; a matriz de compilação gera e roda `./mvnw verify` com sucesso em todas as combinações (linha do Boot × estilo × kit) com fitness functions ligadas (BR-044).

## Fase 2 — App desktop
- [x] Módulo `archwright-desktop` com JavaFX + AtlantaFX, tema claro/escuro.
- [x] Wizard: (1) Projeto, (2) Versões, (3) Dependências + fitness functions, (4) Exportar com resumo da pré-visualização (ENG-UC-02).
- [x] Validação enquanto o usuário digita, destacando o campo de cada `Violation`; textos das mensagens em `messages_pt_BR.properties` (preparado para `en`).
- [x] Busca de versões fora da thread de UI, com indicador de origem (`REMOTE`/`CACHE`/`EMBEDDED`).
- [x] Escolha de destino (`DirectoryChooser`), formato ZIP ou pasta, confirmação de sobrescrita do ZIP (`TARGET_EXISTS`) e botão "abrir pasta" ao final.
- [x] Lembrar as últimas escolhas (`java.util.prefs`).
- [x] Descrição visível em cada campo e árvore de pacotes ao vivo no canto direito (muda com pacote base, módulos e estilo), com detalhe do pacote (propósito, subpacotes, classes, linhas), artifacts Maven, kits, extras e regras na tela de dependências.
- [x] `DesktopArchitectureTest` (AW-FF-05).
- [x] Redesenho da interface (branch `ui/redesign`): barra lateral com a logo (Início, Novo projeto, Documentação, Histórico, Sobre e tema), tela de início com números, gráficos de uso, modelos de início rápido, projetos recentes e dicas, histórico de projetos gerados (reutilizar, abrir pasta, remover), documentação com links, paleta quente da logo (âmbar e grafite) e cantos de 3 px, no estilo do Jira.
- [ ] Roteiro manual do desktop ([TESTING](../operations/TESTING.md#roteiro-manual-do-desktop)): falta ver o seletor de pastas, a confirmação e o "Abrir pasta" nativos (a lógica já é testada com `Dialogs` de teste) e repetir no Windows e no Linux.

**Pronto quando:** dá para gerar ZIP e pasta pelos dois estilos só pela interface, e o projeto gerado passa no `./mvnw verify`.

## Fase 3 — Distribuição
- [x] Logo (girafa de mosaico hexagonal, `archwright-desktop/packaging/archwright.svg`) com ícones `.icns`, `.ico` e `.png`, e guia de instalação em `INSTALL.md`.
- [x] Perfil Maven `installer` com `jpackage`: `.dmg` gerado, instalado e aberto no macOS (sem assinatura).
- [x] `jpackage` no CI para Windows, macOS e Linux: workflow `installers.yml` roda nos quatro alvos (macOS arm64 e Intel, Windows, Linux) e gera `.dmg`, `.msi` e `.deb`.
- [ ] Instalar e abrir o `.msi` (Windows) e o `.deb` (Linux) numa máquina de verdade.
- [x] GitHub Releases com instaladores e notas de versão: o job `release` publica um pré-lançamento a partir de uma tag `v*`. [v0.1.0](https://github.com/arthur-souto/archwright/releases/tag/v0.1.0) saiu com os quatro instaladores, a [v0.2.0](https://github.com/arthur-souto/archwright/releases/tag/v0.2.0) trouxe a interface nova, e a [v0.3.0](https://github.com/arthur-souto/archwright/releases/tag/v0.3.0) trouxe as exceções padrão, o `GlobalExceptionHandler` e os pacotes de persistência só com `jpa`.
- [ ] Publicar `archwright-engine` no Maven Central (`io.github.arthursouto`).
- [ ] Política de versão (SemVer), incluindo o número do instalador (hoje fixo em `1.0.0` nos arquivos `jpackage-<so>.txt`, por causa do macOS), e atualização dos perfis a cada nova linha do Spring Boot.
- [ ] **Cache antigo esconde versões da lista embutida (offline).** Confirmado em `BootVersionLookup.lookup()`: sem rede, `staleFromCache` devolve o cache de qualquer idade desde que ele tenha alguma versão compatível com o catálogo, e a lista embutida só entra quando não há cache. Quem atualiza o Archwright e abre o app offline continua vendo as versões do cache antigo (visto em 2026-12-23: cache de 14/12 com 4.2.0 enquanto a lista embutida já trazia 4.2.1). Sugestão: no caminho `STALE_CACHE` (e quando a rede falhar), fundir cache e lista embutida (união sem repetição, passando pelo mesmo `SupportedVersionFilter`) e manter a origem `STALE_CACHE`; como as listas só crescem, a união nunca perde uma versão. Alternativa mais simples: usar o cache antigo só se o maior patch dele for maior ou igual ao da lista embutida. Cobrir com teste no `BootVersionsTest` (cache velho com 4.2.0 + embutida com 4.2.1 oferece 4.2.1).
- [ ] Assinatura e notarização dos instaladores (Apple Developer no macOS, certificado de código no Windows).

**Pronto quando:** um usuário sem JDK instala pelo GitHub Releases e gera um projeto.

## Fase 3.5 — Client web
Decisão em [ADR-0005](../adr/0005-client-web-angular-vercel-api-render.md); contrato em [WEB_API](../contracts/WEB_API.md); deploy em [DEPLOY_API](../operations/DEPLOY_API.md).
- [x] **Etapa 1 — módulo `archwright-api` (publicada em https://archwright-api.onrender.com):** `GET /health`, `POST /api/projects/preview`, erros `problem+json`, limite de 32 KB, Swagger só no perfil `dev`, fitness functions AW-FF-10 a 16, imagem Docker, `render.yaml` e o workflow `api-image.yml`.
- [x] **Etapa 2 — geração do ZIP pela API:** `POST /api/projects/generate`, com o mesmo corpo e os mesmos erros do preview; limite de operações simultâneas (padrão 4, `503 BUSY` com `Retry-After`) em vez de limite por IP; AW-FF-17; e no CI o ZIP gerado pelo contêiner passa no `./mvnw -B verify`. O Render publica quando a mudança entrar na `main`.
- [x] **Etapa 3 — front em Angular (`archwright-web`), pronto para publicar na Vercel:** Painel, Novo projeto (formulário em seções, prévia com seis abas, geração do ZIP, erros por campo e histórico local), Histórico, Começar, Documentação (8 páginas, com busca e índice) e Sobre; temas claro e escuro, WCAG 2.2 AA conferido com o `axe`, de 360 a 1920 px. O front espera a digitação parar antes de pedir a prévia, cancela o pedido anterior, respeita o `Retry-After` do `503 BUSY` e, nos erros 502, 503 sem `BUSY` e 504, mostra "Preparando o gerador..." e tenta de novo por até 2 minutos. `vercel.json` com `rewrite` de `/api/*` e `/health` para o Render, fallback da SPA, cache longo só nos arquivos com hash e CSP; workflow `web.yml` (lint, testes, build com limites de tamanho e e2e, sem segredos). Lighthouse local: 94 ou mais em desempenho e 100 em acessibilidade, boas práticas e SEO. Veja [DEPLOY_WEB](../operations/DEPLOY_WEB.md) e [DESIGN_SYSTEM](../design/DESIGN_SYSTEM.md).
- [x] **Site em inglês e português:** troca na hora pelo topo, inglês como padrão, escolha lembrada no navegador, sem biblioteca nova ([Idiomas](../architecture/ARCHITECTURE.md#idiomas-i18n)). Dicionários tipados, documentação e Começar em inglês, `axe` das telas nos dois idiomas. Limite de tamanho inicial subiu de 400 para 420 kB (aviso) por causa dos dois dicionários.
- [x] **Descrições dos pacotes em inglês na prévia:** traduzidas no site, sem mudar a API nem o contrato ([Idiomas](../architecture/ARCHITECTURE.md#idiomas-i18n)).
- [ ] **Projeto gerado em inglês:** `package-info.java`, README e demais textos do ZIP continuam em português. Exige escolher o idioma no pedido e mudar o engine e a API.
- [ ] **Etapa 4 — publicar o site:** criar o projeto na Vercel (Root Directory `archwright-web`), publicar o primeiro preview e conferir o que a documentação da Vercel não diz: se `Content-Disposition` e `Retry-After` chegam ao navegador, o status de um destino que demora (502 ou 504), o corpo binário do ZIP e o CSP sem erros no console ([lista](../operations/DEPLOY_WEB.md#o-que-só-dá-para-confirmar-depois-do-deploy)).
- [ ] **Hibernação do plano grátis** (limitação conhecida): o site já mostra "Preparando o gerador..." e tenta de novo sozinho. Falta o front chamar `/health` ao abrir a página inicial para acordar a API antes do primeiro pedido e um monitor externo que chame `/health` a cada 10 minutos.
- [ ] Reavaliar a Vercel com contêiner (beta) quando sair do beta.

## Fase 4 — Extensibilidade
- [ ] Pasta externa de templates que sobrescreve os embutidos.
- [ ] CLI (outro adapter de entrada sobre o mesmo engine).
- [ ] Adicionar um módulo a um projeto já gerado.

## Fase 5 — Novos estilos de arquitetura
- [ ] Clean Architecture.
- [ ] Onion.
- [ ] Camadas tradicionais (controller/service/repository), com fitness functions próprias.
- [ ] Avaliar Spring Modulith e jMolecules como complementos de fitness functions.

## Fase 6 — Projetos existentes e outros builds
- [ ] Gerar só as fitness functions para um projeto existente, com `FreezingArchRule` (violações atuais registradas, só novas quebram o build).
- [ ] Gradle e Kotlin.

## Próxima tarefa concreta
**Fase 3, em andamento.** Na ordem:
1. Terminar o roteiro manual do desktop ([TESTING](../operations/TESTING.md#roteiro-manual-do-desktop)): seletor de pastas, confirmação e "Abrir pasta" nativos, e instalar o `.msi` e o `.deb`.
2. Definir a política de versão e o número do instalador.
3. Publicar o engine no Maven Central.
