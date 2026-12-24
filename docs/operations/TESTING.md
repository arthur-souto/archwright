# Estratégia de testes

O Archwright tem duas responsabilidades a testar: o **próprio código** (motor e interface) e os **projetos que ele gera**. A segunda é a mais importante: um gerador que produz um projeto que não compila não serve para nada (BR-044).

## Pirâmide

| Nível | O que cobre | Ferramentas | Rede/disco |
|---|---|---|---|
| Domínio | nomes, validação, perfis, determinismo | JUnit 5, AssertJ | nenhum |
| Aplicação | casos de uso com portas falsas (*fakes*) | JUnit 5 | nenhum |
| Adapters | YAML real, Mustache real, exportação ZIP/pasta, parser do Maven Central | JUnit 5, `@TempDir` | disco temporário; **nunca rede** |
| Golden | saída completa do motor comparada byte a byte | JUnit 5 | disco temporário |
| Arquitetura | AW-FF do próprio Archwright | ArchUnit | nenhum |
| Matriz de compilação | projetos gerados compilam e passam nas próprias fitness functions | CI + Maven | rede (Maven Central) |
| Desktop | `Messages` (todo código do engine tem texto), `FieldErrors`, `WizardStep`, `ProjectForm`, `UserPreferences` e o formulário contra o engine real (ZIP e pasta); sem toolkit gráfico | JUnit 5, AssertJ, `@TempDir` | disco temporário; **nunca rede** |
| Desktop (telas) | `AppShellTest` dirige a casca (início, histórico, documentação, sobre, tema) e `WizardViewTest` dirige o `WizardView` real (cliques, digitação, as quatro telas, engine real offline, `Dialogs` de teste, falhas injetadas); roda com o toolkit JavaFX e é **pulado** quando não há tela (`Assumptions`) | JUnit 5, AssertJ | disco temporário; **nunca rede** |

Convenções:
- Relógio sempre fixo nos testes (`TestClock`, 2026-12-23; nos desktop, `.clock(Clock.fixed(...))` no builder): a data de fim de suporte (BR-024) e o cache de versões nunca dependem do dia em que o teste roda.
- Todo engine de teste usa `cacheDirectory` em `@TempDir` (inclusive o `CompilationMatrixTest`); nenhum teste lê `~/.archwright/cache`.
- Testes de domínio e aplicação não usam arquivos nem rede.
- Nenhum teste automatizado acessa o Maven Central, exceto a matriz de compilação. O engine é criado com `.offline(true)` e o parser usa um `maven-metadata.xml` de exemplo em `src/test/resources`.
- Todo teste cita o id do critério (`ENG-EXP-02 #3`) no nome ou num comentário.
- Relógio injetado (`Clock`) onde houver tempo (cache de versões).

## Golden files

Para cada estilo há pedidos de referência em `archwright-engine/src/test/resources/golden/<caso>/request.json`, com o projeto esperado ao lado (`expected/`). O `GoldenProjectTest` gera o projeto e compara arquivo a arquivo.

Casos iniciais:

| Caso | Estilo | Boot / Java | Kit | Extras | Fitness |
|---|---|---|---|---|---|
| `modular-basic` | modular, módulos `pedidos`, `pagamentos` | 4.1 / 25 | `BASIC` | docker-compose, github-actions | sim |
| `modular-none` | modular, módulo `core` | 3.5 / 21 | `NONE` | — | sim |
| `layered-basic` | camadas, agregado `paciente` | 4.1 / 25 | `BASIC` | docker-compose | sim |
| `legacy-boot2` | modular, módulo `core` | 2.7 / 8 | `BASIC` + `springdoc` | — | sim |
| `no-fitness` | camadas | 4.1 / 25 | `NONE` | — | não |

Existem os cinco casos: `modular-basic`, `modular-none` (Boot 3.5.16), `legacy-boot2` (2.7.18), `layered-basic` (agregado `paciente`, 4.1.2) e `no-fitness` (camadas, sem agregados, NONE, 4.1.2). O `request.json` usa os mesmos campos do `ProjectRequest`. Os arquivos de `expected/` ficam marcados como `-text` no `.gitattributes`, para o Git nunca converter fim de linha.

Mudança intencional na saída: rodar `./mvnw -pl archwright-engine test -Dtest=GoldenProjectTest -Dgolden.update=true`, revisar o *diff* dos arquivos esperados no Git e versionar junto com a mudança de template. Diff inesperado em golden é sempre investigado antes de atualizar.

## Matriz de compilação

Job de CI separado (`generated-projects.yml`) que garante o BR-044:
1. O job `generate` roda `CompilationMatrixTest` com `-Dmatrix.output`, que gera um projeto por caso (via `ArchwrightEngine` offline, só pela API pública) e um `matrix.json`. Para cada linha do Spring Boot (último patch embutido), cada estilo e cada kit (`NONE`, `BASIC`), com fitness functions ligadas, são 56 casos hoje.
2. O job `verify` roda uma execução por caso (`fail-fast: false`), com o JDK do caso, e faz `./mvnw -B verify` no projeto gerado.
3. Java por linha: o padrão do perfil (BR-022), o maior testado (`javaMaxTested`, quando difere do padrão: 3.3 a 3.5 rodam em 22, 23 e 24) e, na 2.7, também o Java 8 (compilado no JDK 21).
4. Banner (BR-006, BR-056, BR-057): `BannerTextTest`, `AsciiBannerTest` (todo caractere permitido tem desenho, 20 caracteres cabem em 120 colunas) e `BannerOptionTest` (texto padrão, alterado, vazio, só espaços, nulo, inválido; com e sem `logs-json`; instrução do README por linha; placeholder intacto). Golden `banner-*`. No desktop: valor inicial, preferência (vazio salvo continua vazio), erro e preview. Os golden anteriores continuam idênticos.
5. Logs JSON (BR-036, BR-039): `LogsJsonOptionTest` (bibliotecas por linha, versão do encoder e classe de indentação por linha, `banner-mode: "off"` e nenhum `logging.structured` em todas as linhas, `JsonLog` e `logback-spring.xml` só com a opção, nos dois estilos, com e sem `web`, README) e os golden `logs-*`. O comportamento em execução não cabe nos testes automáticos (precisa subir a aplicação): foi conferido fora do projeto, por script, nas 10 linhas do Boot, com e sem `web` e com e sem o perfil `dev` (JSON válido em todas as linhas do console, sem duplicados, `t` como objeto, `service`, `traceId`/`spanId`, stack trace, sem erro OTLP).
6. API web (`archwright-api`, [WEB_API](../contracts/WEB_API.md)): casos de uso sem Spring, com um fake da porta de saída (`PreviewProjectServiceTest`); o adapter do engine com o motor real offline (`EngineProjectGeneratorTest`); e testes HTTP com servidor real em porta aleatória: preview válido nos dois estilos, várias violações juntas, JSON inválido, corpo acima de 32 KB (com `Content-Length` e em partes) e no limite, 500 sem vazar detalhes, 404 e 405 em `problem+json`, 20 previews simultâneos com o mesmo resultado de cada um sozinho, e o Swagger (200 no perfil `dev`, 404 em `prod` e sem perfil). As fitness functions AW-FF-10 a 17 ficam em `ApiArchitectureTest`. O `generate` ([WEB_API](../contracts/WEB_API.md#post-apiprojectsgenerate)) tem: ZIP válido nos dois estilos com os cabeçalhos do contrato e o `mvnw` executável (modo 0755); o mesmo ZIP, byte a byte, que o motor gera direto para o mesmo pedido; várias violações juntas, JSON inválido e corpo grande; falha de destino do motor como 500 sem caminhos; 20 gerações simultâneas de projetos diferentes, cada uma igual ao resultado sequencial (com o limite de operações alto); a pasta temporária apagada no sucesso, na rejeição e na falha (`EngineProjectArchiverTest`); e o limite de operações simultâneas (`BusyLimitTest`: 503 `BUSY` com `Retry-After` para preview e generate, `/health` livre, e volta a 200 quando as operações terminam).
7. Imagem da API: o workflow [`api-image.yml`](../../.github/workflows/api-image.yml) constrói a imagem, sobe o contêiner com `--memory=512m` e o perfil `prod`, e confere `/health`, o preview e o generate (válido 200, inválido 400) e o Swagger fechado (404), com os logs do contêiner em caso de falha. Depois, gera um ZIP pelo contêiner, confere os cabeçalhos e o `mvnw` executável, descompacta e roda `./mvnw -B verify` no projeto gerado (com o JDK 25 instalado no job). Um passo à parte mede, com `--memory=512m --cpus=0.1` em x86, o tempo de início, a memória, o tempo médio de um preview e de uma geração (com 1 e com 20 módulos) e a memória depois de 50 gerações, e escreve no resumo do job; ele só falha se o contêiner morrer. Os scripts ficam em `.github/scripts/` e rodam também localmente ([DEPLOY_API](DEPLOY_API.md#medições)).
8. Os casos `BASIC` acrescentam `springdoc`, `security` e `logs-json` às dependências do kit e os dois extras, para exercitar as versões fixadas de SpringDoc e o `docker-compose`/CI gerados.

Quando roda: em todo PR que altere `catalog/`, `templates/` ou `fitness/`, e toda noite na `main`. Falha na matriz bloqueia o merge.

Os valores dos [perfis](../architecture/ARCHITECTURE.md#perfis-de-versão-iniciais) só ficam sem marcação de pendência depois de passar por aqui; a primeira rodada completa no GitHub (53 jobs) passou em 2026-11-18, depois de reexecutar dois jobs que falharam por rede (download do Maven e do parent POM).

Localmente: `./mvnw -pl archwright-engine test -Dtest=CompilationMatrixTest -Dmatrix.output=/tmp/matrix` gera os casos; cada um tem `matrix-app/` pronto para `./mvnw verify`. O `CompilationMatrixTest` também roda no `./mvnw verify` normal (sem `matrix.output`) e confere a cobertura e que todo caso gera com sucesso.

Achado da primeira rodada: no Boot 2.7 e 3.0 (maven-compiler-plugin 3.10.1) o javac não gera `package-info.class`, então um projeto recém-gerado tinha as três camadas vazias e o `FF-LAY-01` falhava. Corrigido com `withOptionalLayers(true)` no template.

## Site (`archwright-web`)

Os comandos rodam em `archwright-web/`, com Node 22. O workflow [`web.yml`](../../.github/workflows/web.yml) roda os quatro primeiros em todo PR que mexa no site ou no engine (há um teste que lê os textos dele), sem segredos.

| Nível | Comando | O que cobre |
|---|---|---|
| Lint | `npm run lint` | ESLint (camadas e estilo), Stylelint e `check-tokens` (só tokens `--aw-*`, temas iguais), `messages:check` (mensagens geradas em dia com o desktop) e `check-vercel` (o `vercel.json` é válido, os `rewrites` e os padrões de cache valem) |
| Unitários | `npm test` | Vitest: domínio (validação, pedido, filtros, busca, inline), estado (*store* do construtor, histórico, tema), serviço HTTP (erros, 503 `BUSY`, API iniciando, tempo limite) e componentes. O conteúdo da documentação tem teste de integridade: todo link interno e toda âncora existem. O idioma tem testes próprios: o padrão é o inglês; os dicionários têm as mesmas chaves e os mesmos `{marcadores}`; o catálogo em inglês cobre todos os ids do engine; a documentação em inglês tem as mesmas páginas, seções e links da em português. Os unitários rodam em português (`src/test-setup.ts`) |
| Build | `npm run build` | build de produção com limites de tamanho: inicial 420 kB (aviso) e 480 kB (erro), cada script 400 e 450 kB, cada estilo de componente 4 e 8 kB |
| E2E | `npm run e2e` | Playwright com a API simulada, em dois perfis (`desktop` 1440×900 e `mobile` 390×844): gerar projeto, erros por campo, 503, API lenta e iniciando, histórico, tema, teclado, os textos do site, o rastreador de links de todas as páginas, o `axe` em todas as telas nos dois temas, e o idioma (inglês por padrão, troca para português, escolha lembrada depois de recarregar, teclado e `axe` das telas em inglês). Os testes antigos rodam em português: `mockApi` grava `aw.locale=pt-BR` |
| E2E do build | incluído em `npm run e2e` | perfil `dist`: serve o build de produção com `scripts/serve-dist.mjs`, que aplica os cabeçalhos e os `rewrites` do `vercel.json`, e confere que o CSP não é violado, que a rota profunda abre, o cache e o `robots.txt`. **Exige um `npm run build` de produção antes**: um `ng build --configuration development` troca a pasta `dist` e derruba esse perfil |
| Geração real | `REAL_API=1 npm run e2e` | dois testes que falam com a `archwright-api` local em `localhost:8080` (sem a variável, são pulados de propósito): gerar e baixar o ZIP pela interface |
| Desempenho | Lighthouse sobre o build | meta de 90 ou mais nas quatro categorias. Medido localmente com `node scripts/serve-dist.mjs 4310` (com compressão como na Vercel) e `npx lighthouse http://localhost:4310`, em celular e em computador |

Conferido nesta fase, com a API local: o ZIP gerado pela interface foi descompactado e passou no `./mvnw -B verify` com JDK 25. Convenções: a API é sempre simulada nos testes comuns, e o relógio do navegador é controlado (`page.clock`) nos testes de espera.

## Roteiro manual do desktop

A lógica das telas é coberta por `AppShellTest` (13 casos: início, modelos, histórico, links, tema) e `WizardViewTest` (47 casos: detalhe do pacote, kit, artifacts, extras e regras, árvore de pacotes ao vivo, descrições dos campos, validação ao digitar, bloqueio do Avançar, navegação, versões e falha na busca, kits, extras, estilos, fitness functions, geração de ZIP e pasta nos dois estilos, falha de destino, queda inesperada, sobrescrita confirmada e recusada, seletor de pastas, "Abrir pasta", preferências e tema). Isso foi repetido 5 vezes seguidas sem falha. Sobra ao roteiro manual o que só o sistema operacional mostra, e cada rodada termina rodando `./mvnw verify` no projeto gerado.

| # | Passo | Esperado | Última verificação |
|---|---|---|---|
| 1 | Gerar pela interface: modular + ZIP e camadas (com agregados) + pasta, `./mvnw verify` no resultado | 16 e 13 testes verdes | macOS, 2026-11-18 |
| 2 | Temas claro e escuro | legíveis; a escolha persiste ao reabrir | macOS, 2026-11-18 (capturas offscreen) |
| 3 | "Escolher..." no destino | o seletor de pastas nativo abre no destino atual | pendente |
| 4 | Gerar de novo o mesmo ZIP | a janela de confirmação nativa aparece; "Cancelar" não grava e "Substituir" grava | pendente |
| 5 | "Abrir pasta" após gerar | o gerenciador de arquivos abre na pasta certa | pendente |
| 6 | Instalar o `.dmg` (arrastar para Applications) e abrir o app instalado | o app abre com o ícone da girafa | macOS, 2026-11-18 |
| 7 | Instalar o `.msi` e abrir o app | mesmo resultado do passo 6 | pendente |
| 8 | Instalar o `.deb` (`sudo apt install ./arquivo.deb`) e abrir o app | mesmo resultado do passo 6 | pendente |
| 9 | Repetir 1 a 5 no Windows e no Linux | mesmo resultado | pendente |

Em ambiente sem tela (CI no Linux), `WizardViewTest` é pulado; rodá-lo no CI exige um display virtual (`xvfb`) e as bibliotecas GTK, ainda não configurados.

## Aceitação mínima por fase

| Fase | Teste obrigatório |
|---|---|
| 0 | `./mvnw verify` verde com `EngineArchitectureTest` |
| 1 | todos os `ENG-*`; golden dos 5 casos; matriz de compilação verde |
| 2 | `DesktopArchitectureTest`; roteiro manual do wizard gerando ZIP e pasta nos dois estilos e rodando `./mvnw verify` no resultado |
| 3 | instalador de cada SO instala e gera projeto numa máquina sem JDK (macOS verificado; Windows e Linux pendentes) |

## Matriz de falhas

| Cenário | Esperado |
|---|---|
| Sem internet ao abrir o app | versões do cache ou embutidas; aviso `VERSIONS_OFFLINE`; geração funciona |
| Maven Central lento | desiste em 8 s e usa o fallback |
| Disco cheio durante exportação de pasta | pasta temporária removida; destino intacto |
| Disco cheio durante exportação de ZIP | nenhum `.zip` parcial no destino |
| Pasta de destino já com projeto | `TARGET_NOT_EMPTY`; nada alterado |
| Template com variável inexistente (bug) | falha no build do Archwright (golden/renderer), nunca na mão do usuário |
| Catálogo inconsistente (bug) | `CatalogConsistencyTest` falha no build |
| Nova versão do Spring Boot de linha desconhecida | não aparece na lista até o catálogo ser atualizado |
