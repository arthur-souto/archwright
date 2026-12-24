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

export const DOC_PAGES_PT_BR: readonly DocPageContent[] = [
  {
    slug: 'visao-geral',
    icon: 'book',
    blocks: [
      {
        kind: 'paragraph',
        text: 'O Archwright gera projetos Spring Boot com a arquitetura montada desde o primeiro commit e com testes que mantêm essa arquitetura de pé. Você escolhe as versões e as dependências, confere uma prévia e baixa um ZIP.',
      },
      { kind: 'heading', id: 'o-que-o-projeto-traz', text: 'O que o projeto gerado traz' },
      {
        kind: 'list',
        items: [
          '**Arquitetura montada:** pacotes de domínio, aplicação (portas e casos de uso) e adapters, cada um com um `package-info.java` que explica a responsabilidade dele.',
          '**Fitness functions:** testes ArchUnit que quebram o build quando alguém viola a arquitetura, como um controller acessando um repositório ou JPA dentro do domínio.',
          '**Exceções padrão e tratamento de erros:** `DomainException`, `ResourceNotFoundException`, `ConflictException` e `BusinessRuleException`, e, com a dependência `web`, um `GlobalExceptionHandler` que as traduz em respostas `problem+json`.',
          '**Maven Wrapper:** `mvnw` e `mvnw.cmd` sempre vêm no projeto, então você não precisa ter o Maven instalado.',
          '**Compila de primeira:** as combinações de versão do Spring Boot, estilo e kit são geradas e compiladas no CI do Archwright.',
        ],
      },
      { kind: 'heading', id: 'como-usar', text: 'Como usar no site' },
      {
        kind: 'list',
        ordered: true,
        items: [
          'Abra [Novo projeto](/projetos/novo) e preencha o nome (artifact), o group e os módulos.',
          'Preencha por etapas (o padrão, com barra de progresso) ou troque para a Visualização completa, que mostra tudo em uma página. Escolha o estilo de arquitetura, a versão do Spring Boot e a do Java. Só aparecem combinações válidas.',
          'Marque as dependências e os extras. Cada regra de arquitetura gerada aparece na lista de regras.',
          'Acompanhe a prévia, logo abaixo do formulário: a árvore de pacotes, os arquivos, as dependências, as regras, os avisos e o banner mudam enquanto você preenche.',
          'Clique em **Gerar projeto** e baixe o ZIP. O passo a passo para abri-lo está em [Começar](/comecar).',
        ],
      },
      { kind: 'heading', id: 'depois-de-gerar', text: 'Depois de gerar' },
      {
        kind: 'paragraph',
        text: 'Descompacte o ZIP e, dentro do projeto, com um JDK na versão que você escolheu, rode:',
      },
      { kind: 'code', label: 'Compilar e testar o projeto gerado', code: './mvnw verify' },
      {
        kind: 'paragraph',
        text: 'O comando compila, roda os testes e as fitness functions. Na primeira vez o Maven Wrapper baixa o Maven, então precisa de internet. Você não precisa de Java para usar o site: só o projeto gerado precisa de um JDK para compilar.',
      },
      { kind: 'heading', id: 'seus-dados', text: 'O que acontece com os seus dados' },
      {
        kind: 'paragraph',
        text: 'O site envia as suas escolhas à API para montar a prévia e o ZIP. A API não tem banco de dados nem login e não guarda nada entre requisições. O histórico de projetos fica só no seu navegador e você pode apagá-lo na página [Histórico](/historico).',
      },
      {
        kind: 'note',
        tone: 'info',
        text: 'O Archwright também tem um app desktop, que roda inteiro no seu computador. Os instaladores estão em [Releases](https://github.com/arthur-souto/archwright/releases).',
      },
    ],
  },
  {
    slug: 'estilos-de-arquitetura',
    icon: 'cube',
    blocks: [
      {
        kind: 'paragraph',
        text: 'O estilo define como o código é organizado em pacotes. As regras de arquitetura geradas acompanham o estilo que você escolher.',
      },
      {
        kind: 'table',
        caption: 'Estilos disponíveis',
        head: ['Estilo', 'Para quê'],
        rows: [
          [
            'Hexagonal modular',
            'Monólito modular: vários módulos, cada um com a sua hexagonal, mais um shared kernel e o bootstrap.',
          ],
          [
            'Hexagonal em camadas',
            'Uma hexagonal só: `domain`, `application` e `infrastructure`, com os agregados em `domain.model`.',
          ],
        ],
      },
      {
        kind: 'paragraph',
        text: 'Outros estilos, como Clean e Onion, estão planejados no [roadmap](https://github.com/arthur-souto/archwright/blob/main/docs/implementation/ROADMAP.md) e ainda não existem.',
      },
      { kind: 'heading', id: 'hexagonal-modular', text: 'Hexagonal modular' },
      {
        kind: 'paragraph',
        text: 'Cada módulo informado vira um pacote com `domain`, `application` e `adapter` próprios. O `shared` é o shared kernel: todos dependem dele e ele não depende de ninguém. O `bootstrap` sobe o Spring e liga os módulos.',
      },
      {
        kind: 'code',
        label: 'Estrutura do estilo hexagonal modular',
        code: `com.acme.pedidoapi
├── bootstrap/                      PedidoApiApplication
├── shared/                         shared kernel
│   ├── domain/ (+ exceptions/)
│   ├── application/port/out/
│   └── adapter/in/http/, adapter/out/persistence/
└── <módulo>/                       um por módulo informado
    ├── domain/ (+ exceptions/)     Java puro
    ├── application/
    │   ├── port/in/ (+ command/, view/)
    │   ├── port/out/
    │   └── usecase/
    ├── adapter/
    │   ├── in/http/ (+ request/)
    │   └── out/persistence/ (+ entity/, jpa/)
    └── config/                     registra os use cases como @Bean`,
      },
      {
        kind: 'paragraph',
        text: 'Um módulo só pode usar `application.port.in` e `domain` de outro módulo, nunca a parte interna dele. Essa regra e a ausência de ciclos entre módulos viram fitness functions.',
      },
      { kind: 'heading', id: 'hexagonal-em-camadas', text: 'Hexagonal em camadas' },
      {
        kind: 'paragraph',
        text: 'Uma hexagonal só, sem módulos. Os itens que você informa viram agregados dentro de `domain.model`.',
      },
      {
        kind: 'code',
        label: 'Estrutura do estilo hexagonal em camadas',
        code: `com.acme.pedidoapi
├── PedidoApiApplication
├── domain/
│   ├── exceptions/                 DomainException e as padrão
│   └── model/ (+ <agregado>/)      Java puro
├── application/
│   ├── port/in/
│   ├── port/out/
│   └── usecase/
└── infrastructure/
    ├── adapter/in/web/             GlobalExceptionHandler (com web)
    ├── adapter/out/persistence/ (+ entity/, jpa/)
    └── config/`,
      },
      { kind: 'heading', id: 'excecoes-padrao', text: 'Exceções padrão' },
      {
        kind: 'paragraph',
        text: 'Os dois estilos geram, em Java puro, as exceções abaixo. Com a dependência `web`, o `GlobalExceptionHandler` as traduz em respostas `application/problem+json` ([RFC 9457](https://www.rfc-editor.org/rfc/rfc9457)).',
      },
      {
        kind: 'table',
        caption: 'Exceções padrão do projeto gerado',
        head: ['Classe', 'Papel', 'HTTP'],
        rows: [
          ['`DomainException`', 'Base abstrata das exceções de domínio.', '400'],
          ['`ResourceNotFoundException`', 'Recurso inexistente.', '404'],
          ['`ConflictException`', 'Conflito com o estado atual, como duplicidade.', '409'],
          ['`BusinessRuleException`', 'Regra de negócio violada.', '422'],
        ],
      },
      {
        kind: 'paragraph',
        text: 'Qualquer outra exceção vira 500 com uma mensagem genérica, sem expor detalhes internos. Falhas de validação voltam em 400 com a lista `errors`, de campo e mensagem. No Spring Boot 3 e 4 a resposta usa `ProblemDetail`; no 2.7, que não tem essa classe, usa um `ApiError` com os mesmos campos.',
      },
      {
        kind: 'note',
        tone: 'info',
        text: 'Sem a dependência `jpa`, os pacotes de persistência (`persistence`, `entity` e `jpa`) não são gerados.',
      },
      {
        kind: 'paragraph',
        text: 'Cada pacote vem com um `package-info.java` que o descreve. Se não quiser esses arquivos, veja [Posso apagar os arquivos package-info.java?](/docs/perguntas-frequentes#apagar-package-info).',
      },
    ],
  },
  {
    slug: 'fitness-functions',
    icon: 'text-bullet-list',
    blocks: [
      {
        kind: 'paragraph',
        text: 'Fitness functions são testes automáticos de arquitetura. No projeto gerado elas usam o ArchUnit e rodam junto com os outros testes em `./mvnw verify` e no CI. Se alguém violar uma regra, o build quebra, e isso é intencional: a arquitetura deixa de depender de revisão manual.',
      },
      { kind: 'heading', id: 'como-funcionam', text: 'Como funcionam' },
      {
        kind: 'list',
        items: [
          'Ficam em `src/test/java/<pacote base>/architecture`, uma classe de teste por grupo de regras.',
          'Cada regra mostra o seu id, como `FF-LAY-01`, na mensagem de falha.',
          'Vêm ligadas por padrão. No formulário, a opção **Gerar fitness functions (ArchUnit)** desliga todas.',
          'O arquivo `archunit.properties` gerado define `archRule.failOnEmptyShould=false`, para uma regra sem classes para conferir não falhar à toa.',
        ],
      },
      { kind: 'heading', id: 'regras', text: 'Regras geradas' },
      {
        kind: 'paragraph',
        text: 'A lista abaixo vem do catálogo do Archwright. Algumas regras só entram com uma dependência (como `web` ou `jpa`) ou só no estilo modular.',
      },
      { kind: 'rules' },
      { kind: 'heading', id: 'congelar', text: 'Congelar uma regra violada' },
      {
        kind: 'paragraph',
        text: 'Em um projeto que já tem violações, você pode congelar uma regra: as violações atuais são aceitas e só as novas quebram o build. O README do projeto gerado explica como, com o `FreezingArchRule`:',
      },
      {
        kind: 'code',
        label: 'Congelar uma regra do ArchUnit',
        code: 'FreezingArchRule.freeze(regra)',
      },
      {
        kind: 'paragraph',
        text: 'Para desligar um grupo inteiro, remova a classe de teste dele.',
      },
      {
        kind: 'note',
        tone: 'info',
        text: 'A decisão de gerar as fitness functions por padrão está na ADR 0004, no [repositório](https://github.com/arthur-souto/archwright/blob/main/docs/adr/0004-fitness-functions-por-padrao.md).',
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
        text: 'O kit é o conjunto inicial de dependências, e você ajusta a lista depois.',
      },
      {
        kind: 'list',
        items: [
          '**Básico:** Web, Validation, Actuator, JPA com PostgreSQL, Flyway e Lombok.',
          '**Nenhum:** começa vazio, e você marca tudo na lista.',
        ],
      },
      { kind: 'heading', id: 'lista', text: 'Dependências do catálogo' },
      {
        kind: 'paragraph',
        text: 'Cada dependência mostra o que faz. Algumas implicam outras: ao marcar uma que depende de outra, a segunda entra junto. Os artefatos Maven aparecem na aba Dependências da prévia.',
      },
      { kind: 'dependencies' },
      {
        kind: 'paragraph',
        text: 'O `pom.xml` nunca repete uma coordenada Maven: se duas opções trazem o mesmo artefato, como `logs-json` e `actuator`, ele entra uma vez só.',
      },
      { kind: 'heading', id: 'extras', text: 'Extras' },
      {
        kind: 'table',
        caption: 'Arquivos opcionais gerados junto com o projeto',
        head: ['Extra', 'O que gera', 'Exige'],
        rows: [
          [
            'Docker Compose',
            '`docker-compose.yml` e `.env.example`, com o PostgreSQL local.',
            'a dependência JPA com PostgreSQL',
          ],
          [
            'GitHub Actions',
            '`.github/workflows/ci.yml`, que roda `./mvnw -B verify` a cada push e pull request.',
            'nada',
          ],
        ],
      },
      {
        kind: 'paragraph',
        text: 'Com o Docker Compose, suba o banco com `docker compose up -d` (copie o `.env.example` para `.env` antes, se quiser ajustar).',
      },
      { kind: 'heading', id: 'versoes', text: 'Versões do Spring Boot e do Java' },
      {
        kind: 'paragraph',
        text: 'O site oferece as linhas do Spring Boot que o Archwright conhece, do 2.7 ao mais recente, e só as versões do Java compatíveis com a linha escolhida. As linhas que já saíram do suporte gratuito aparecem marcadas, e a geração emite um aviso.',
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
        text: 'A opção **Logs JSON + tracing** (`logs-json`) faz todos os logs do projeto saírem em JSON, uma linha por log, com o campo `service` e, dentro de um span, com `traceId` e `spanId`. É uma opção só: o Archwright escolhe as bibliotecas certas para a linha do Spring Boot que você usar.',
      },
      { kind: 'heading', id: 'como-funciona', text: 'Como funciona' },
      {
        kind: 'list',
        items: [
          'O JSON vem do `logstash-logback-encoder`, configurado em `src/main/resources/logback-spring.xml`, em todas as linhas do Spring Boot.',
          'Todo log tem o campo `service`, com o valor de `spring.application.name`.',
          'Com `web`, um log emitido durante uma requisição HTTP sai com `traceId` e `spanId` preenchidos.',
          'A opção não adiciona `web` nem qualquer outra dependência por conta própria.',
        ],
      },
      {
        kind: 'table',
        caption: 'Encoder e tracing por linha do Spring Boot',
        head: ['Spring Boot', 'Encoder', 'Tracing'],
        rows: [
          ['2.7', '7.3', '`spring-cloud-starter-sleuth`, com o BOM do Spring Cloud 2021.0.x'],
          ['3.0 a 3.2', '7.4', '`spring-boot-starter-actuator` e `micrometer-tracing-bridge-otel`'],
          ['3.3 a 3.5', '8.1', '`spring-boot-starter-actuator` e `micrometer-tracing-bridge-otel`'],
          ['4.0 a 4.2', '9.0', '`spring-boot-starter-opentelemetry`'],
        ],
      },
      {
        kind: 'paragraph',
        text: 'No Spring Boot 4, o projeto também recebe `management.otlp.metrics.export.enabled: false`, para a aplicação não tentar conectar a um collector OTLP que não existe.',
      },
      { kind: 'heading', id: 'jsonlog', text: 'A classe JsonLog' },
      {
        kind: 'paragraph',
        text: 'Com `logs-json`, o projeto recebe a classe `JsonLog`, que registra um objeto como JSON de verdade, em vez do `toString()` dele. Ela tem `debug`, `info`, `warn` e `error`, e este último inclui o stack trace do erro.',
      },
      {
        kind: 'code',
        label: 'Exemplo de uso do JsonLog',
        code: 'JsonLog.info(log, "teste", "t", t);',
      },
      {
        kind: 'paragraph',
        text: 'Se `t` é um objeto com o campo `name`, o log sai com `"t":{"name":"arthur"}`, e não como `t[name=arthur]`. Os logs do `JsonLog` levam o marcador `OBJETO`. A classe fica em `infrastructure.logging` (estilo em camadas) ou em `shared.adapter.logging` (modular), fora do `domain`, e compila em Java 8.',
      },
      { kind: 'heading', id: 'perfil-dev', text: 'Perfil dev' },
      {
        kind: 'paragraph',
        text: 'Com o perfil `dev` ativo, só os logs do `JsonLog` saem indentados, para ler no desenvolvimento. Os demais ficam em uma linha. Sem o perfil, tudo sai em uma linha, que é o formato para produção.',
      },
      {
        kind: 'code',
        label: 'Rodar com o perfil dev',
        code: './mvnw spring-boot:run -Dspring-boot.run.profiles=dev',
      },
      {
        kind: 'note',
        tone: 'warning',
        text: 'Não registre senha, token, CPF nem dados de cartão nos logs. O README do projeto gerado repete esse aviso.',
      },
      { kind: 'heading', id: 'sem-web', text: 'Sem web, sem IDs' },
      {
        kind: 'paragraph',
        text: 'O `traceId` e o `spanId` só aparecem dentro de um span, e hoje só a dependência `web` abre spans no catálogo. Se você marcar `logs-json` sem nenhuma dependência que abra spans, a geração segue normal e a prévia mostra o aviso `TRACING_WITHOUT_ENTRYPOINT`: os logs saem em JSON, mas sem os IDs fora de um span.',
      },
      { kind: 'heading', id: 'banner-e-json', text: 'Banner com logs JSON' },
      {
        kind: 'paragraph',
        text: 'Para a saída do console ser toda JSON, desde a inicialização, o projeto gera `spring.main.banner-mode: "off"`. Veja como mostrar o banner mesmo assim em [Banner](/docs/banner).',
      },
    ],
  },
  {
    slug: 'banner',
    icon: 'document',
    blocks: [
      {
        kind: 'paragraph',
        text: 'O campo **Texto do banner** gera o arquivo `src/main/resources/banner.txt`, que o Spring Boot exibe quando a aplicação sobe. O texto é desenhado em ASCII art, e abaixo dele ficam o nome do projeto e a versão do Spring Boot.',
      },
      { kind: 'heading', id: 'exemplo', text: 'Exemplo' },
      {
        kind: 'paragraph',
        text: 'Com o texto `pedido-api` e o Spring Boot 4.2.1, o banner exibido é este:',
      },
      {
        kind: 'code',
        label: 'Banner exibido para o texto pedido-api',
        code: `####  ##### ####  ##### ####   ###         ###  ####  #####
#   # #     #   #   #   #   # #   #       #   # #   #   #
####  ####  #   #   #   #   # #   #  ###  ##### ####    #
#     #     #   #   #   #   # #   #       #   # #       #
#     ##### ####  ##### ####   ###        #   # #     #####

pedido-api :: Spring Boot 4.2.1`,
      },
      {
        kind: 'paragraph',
        text: 'No arquivo, a última linha traz `${spring-boot.version}` no lugar do número. É o Spring que troca pela versão ao exibir, e a prévia do site já mostra o número preenchido.',
      },
      { kind: 'heading', id: 'regras', text: 'Regras do texto' },
      {
        kind: 'list',
        items: [
          'Até 20 caracteres, para o banner caber em cerca de 120 colunas.',
          'Letras sem acento, números, espaço, `-`, `_` e `.`.',
          'Minúsculas são aceitas e desenhadas como maiúsculas.',
          'Espaços nas pontas são ignorados. Vazio, ou só espaços, significa sem banner.',
          'Os caracteres `$`, `{` e `}` nunca são aceitos, para o texto não virar um placeholder do Spring.',
        ],
      },
      {
        kind: 'paragraph',
        text: 'Sem texto, o arquivo `banner.txt` não é gerado e vale o banner padrão do Spring.',
      },
      { kind: 'heading', id: 'editar', text: 'Trocar o banner depois' },
      {
        kind: 'paragraph',
        text: 'Basta editar o `banner.txt` do projeto. Para voltar ao banner padrão do Spring, apague o arquivo.',
      },
      { kind: 'heading', id: 'com-logs-json', text: 'Com logs JSON' },
      {
        kind: 'paragraph',
        text: 'Com `logs-json`, o banner não aparece no console, para toda a saída continuar em JSON. O `banner.txt` é gerado do mesmo jeito, e a prévia indica que ele não aparece. Para exibi-lo mesmo assim, troque o `"off"` por `console` no `application.yaml`:',
      },
      {
        kind: 'code',
        label: 'Mostrar o banner com logs JSON',
        code: `spring:
  main:
    banner-mode: console`,
      },
      {
        kind: 'note',
        tone: 'warning',
        text: 'Com `console`, o banner sai no início do log em linhas que não são JSON. Se um coletor de logs espera só JSON, deixe o `"off"`.',
      },
    ],
  },
  {
    slug: 'api',
    icon: 'globe',
    blocks: [
      {
        kind: 'paragraph',
        text: `O site conversa com uma API que expõe o motor do Archwright: ela pré-visualiza e gera o ZIP do projeto. Não tem banco nem login, não guarda nada entre requisições e está publicada em ${API}. No site, as chamadas saem pelo mesmo domínio, em \`/api\`.`,
      },
      { kind: 'heading', id: 'endpoints', text: 'Endpoints' },
      {
        kind: 'table',
        caption: 'Endpoints da API',
        head: ['Método', 'Caminho', 'Resumo'],
        rows: [
          ['`GET`', '`/health`', 'A API está de pé. Não chama o motor.'],
          [
            '`POST`',
            '`/api/projects/preview`',
            'Arquivos, dependências, regras, avisos e banner que o projeto teria.',
          ],
          ['`POST`', '`/api/projects/generate`', 'O projeto completo em um ZIP.'],
        ],
      },
      { kind: 'heading', id: 'preview', text: 'Prévia' },
      {
        kind: 'code',
        label: 'Pedir a prévia com curl',
        code: `curl -s -X POST ${API}/api/projects/preview \\
  -H 'Content-Type: application/json' \\
  -d '${REQUEST_BODY}'`,
      },
      {
        kind: 'paragraph',
        text: 'A resposta traz `files` (caminho, linhas e descrição), `dependencies`, `fitnessRules`, `warnings`, `banner` e `bannerHiddenByJsonLogs`.',
      },
      { kind: 'heading', id: 'gerar', text: 'Gerar o ZIP' },
      {
        kind: 'code',
        label: 'Gerar e salvar o ZIP com curl',
        code: `curl -s -X POST ${API}/api/projects/generate \\
  -H 'Content-Type: application/json' \\
  -d '${REQUEST_BODY}' \\
  -o pedido-api.zip`,
      },
      {
        kind: 'paragraph',
        text: 'O corpo é o mesmo da prévia. A resposta é `application/zip`, com `Content-Disposition: attachment; filename="<artifactId>.zip"`. Os avisos aparecem só na prévia.',
      },
      { kind: 'heading', id: 'erros', text: 'Erros' },
      {
        kind: 'paragraph',
        text: 'Todo erro vem em `application/problem+json`, com um `code` no topo.',
      },
      {
        kind: 'table',
        caption: 'Erros da API',
        head: ['Status', 'code', 'Quando'],
        rows: [
          [
            '400',
            '`VALIDATION_FAILED`',
            'O motor rejeitou o pedido. A resposta traz `violations`, com todas as violações juntas.',
          ],
          ['400', '`INVALID_JSON`', 'O corpo não é um JSON válido.'],
          ['413', '`BODY_TOO_LARGE`', 'O corpo passa de 32 KB.'],
          ['500', '`INTERNAL_ERROR`', 'Erro inesperado, sem detalhes internos.'],
          [
            '503',
            '`BUSY`',
            'Há operações demais em andamento. O cabeçalho `Retry-After` diz quantos segundos esperar.',
          ],
        ],
      },
      { kind: 'heading', id: 'limites', text: 'Limites e primeiro acesso' },
      {
        kind: 'list',
        items: [
          'O corpo da requisição pode ter até 32 KB.',
          'Até 4 operações simultâneas, somando prévia e geração. Acima disso, a API responde `503 BUSY`.',
          'A API roda no plano grátis do Render, que hiberna o serviço depois de cerca de 15 minutos sem requisições. O primeiro acesso depois disso espera a API iniciar, o que leva cerca de 1 minuto. O site mostra "Preparando o gerador..." e tenta de novo por até 2 minutos.',
        ],
      },
      {
        kind: 'note',
        tone: 'info',
        text: 'O contrato completo, com todos os campos, está em [WEB_API.md](https://github.com/arthur-souto/archwright/blob/main/docs/contracts/WEB_API.md), no repositório.',
      },
    ],
  },
  {
    slug: 'perguntas-frequentes',
    icon: 'info',
    blocks: [
      { kind: 'heading', id: 'java', text: 'Preciso ter o Java instalado?' },
      {
        kind: 'paragraph',
        text: 'Para usar o site, não. Para compilar o projeto gerado, sim: um JDK na versão que você escolheu no formulário. O Maven você não precisa instalar, porque o projeto traz o Maven Wrapper.',
      },
      { kind: 'heading', id: 'demora', text: 'Por que a primeira prévia demora?' },
      {
        kind: 'paragraph',
        text: 'A API roda em um plano grátis que hiberna depois de um tempo sem uso. No primeiro acesso, ela leva cerca de 1 minuto para iniciar. Enquanto isso o site mostra "Preparando o gerador..." e tenta de novo sozinho, por até 2 minutos.',
      },
      { kind: 'heading', id: 'ocupado', text: 'O que significa "o gerador está ocupado"?' },
      {
        kind: 'paragraph',
        text: 'A API atende poucas operações ao mesmo tempo. Quando passa do limite, ela pede para esperar alguns segundos, e o site tenta de novo até 3 vezes, respeitando o tempo pedido. Se continuar ocupada, mostra o aviso para você tentar de novo.',
      },
      { kind: 'heading', id: 'dados', text: 'O site guarda os meus projetos?' },
      {
        kind: 'paragraph',
        text: 'A API não guarda nada. O histórico de projetos recentes fica só no seu navegador, e você pode remover itens ou limpar tudo na página [Histórico](/historico).',
      },
      {
        kind: 'heading',
        id: 'build-quebrou',
        text: 'O build quebrou por uma regra de arquitetura. E agora?',
      },
      {
        kind: 'paragraph',
        text: 'É o comportamento esperado: a regra encontrou uma violação. A mensagem mostra o id da regra, como `FF-ADP-03`. Corrija o código ou, em um projeto que já tinha violações, congele a regra. Veja [Fitness functions](/docs/fitness-functions#congelar).',
      },
      { kind: 'heading', id: 'sem-fitness', text: 'Posso gerar sem as fitness functions?' },
      {
        kind: 'paragraph',
        text: 'Pode. Desmarque **Gerar fitness functions (ArchUnit)** na seção Opções do formulário. A lista de regras some, e o projeto sai sem os testes de arquitetura.',
      },
      { kind: 'heading', id: 'banner-sumiu', text: 'Por que o banner não aparece no console?' },
      {
        kind: 'paragraph',
        text: 'Com a opção de logs JSON, o banner é desligado de propósito para toda a saída ser JSON. Veja como mostrá-lo em [Banner](/docs/banner#com-logs-json).',
      },
      { kind: 'heading', id: 'sem-ids', text: 'Por que não vejo traceId nem spanId?' },
      {
        kind: 'paragraph',
        text: 'Esses campos só aparecem dentro de um span. Hoje só a dependência `web` abre spans, então um log fora de uma requisição HTTP sai sem os IDs. Veja [Logs JSON e JsonLog](/docs/logs-json#sem-web).',
      },
      { kind: 'heading', id: 'gradle', text: 'Dá para gerar com Gradle ou Kotlin?' },
      {
        kind: 'paragraph',
        text: 'Ainda não. O projeto gerado usa Maven e Java. Gradle e Kotlin estão no [roadmap](https://github.com/arthur-souto/archwright/blob/main/docs/implementation/ROADMAP.md).',
      },
      { kind: 'heading', id: 'kafka', text: 'E o Kafka?' },
      {
        kind: 'paragraph',
        text: 'O Kafka ainda não está no catálogo de dependências. Ele consta no roadmap como uma tarefa à parte.',
      },
      { kind: 'heading', id: 'desktop', text: 'Qual a diferença para o app desktop?' },
      {
        kind: 'paragraph',
        text: 'O resultado é o mesmo: o site e o desktop usam o mesmo motor e geram o mesmo ZIP para o mesmo pedido. O desktop roda inteiro no seu computador, sem depender de servidor, e também exporta direto para uma pasta.',
      },
      {
        kind: 'heading',
        id: 'apagar-package-info',
        text: 'Posso apagar os arquivos package-info.java?',
      },
      {
        kind: 'paragraph',
        text: 'Sim. Eles só descrevem cada pacote e mantêm as pastas no projeto. A compilação, os testes e as fitness functions continuam passando sem eles.',
      },
      { kind: 'paragraph', text: 'Para apagar todos, rode na raiz do projeto:' },
      { kind: 'paragraph', text: 'macOS e Linux:' },
      { kind: 'code', label: 'macOS e Linux', code: 'find . -name package-info.java -delete' },
      { kind: 'paragraph', text: 'Windows (PowerShell):' },
      {
        kind: 'code',
        label: 'Windows (PowerShell)',
        code: 'Get-ChildItem -Recurse -Filter package-info.java | Remove-Item',
      },
      {
        kind: 'paragraph',
        text: 'Se você escreveu documentação ou anotações em algum deles, guarde antes. As pastas que só tinham esse arquivo ficam vazias, e o Git não versiona pastas vazias: elas entram no repositório quando você criar a primeira classe.',
      },
    ],
  },
];
