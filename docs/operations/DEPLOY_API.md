# Deploy da API

Como rodar o `archwright-api` localmente, com Docker e no Render. O contrato HTTP está em [WEB_API](../contracts/WEB_API.md) e a decisão em [ADR-0005](../adr/0005-client-web-angular-vercel-api-render.md).

## Variáveis de ambiente e perfis

| Variável | Padrão | Para quê |
|---|---|---|
| `PORT` | `8080` | porta HTTP. O Render define `PORT` (padrão `10000`) e a API escuta nela |
| `SPRING_PROFILES_ACTIVE` | `prod` na imagem Docker; vazio fora dela | perfil ativo |
| `JAVA_OPTS` | veja [JVM](#jvm) | opções da JVM na imagem Docker |
| `ARCHWRIGHT_API_MAX_CONCURRENT_OPERATIONS` | `4` | quantas operações (preview e geração, somadas) rodam ao mesmo tempo; acima disso a API responde `503 BUSY` ([WEB_API](../contracts/WEB_API.md#limites)) |
| `ARCHWRIGHT_API_RETRY_AFTER_SECONDS` | `5` | valor do cabeçalho `Retry-After` do `503` |

| Perfil | Swagger UI e `/v3/api-docs` |
|---|---|
| `dev` | abertos (200) |
| `prod` | fechados (404) |
| nenhum | fechados (404) |

O Swagger fica desligado em `application.yaml` e só o `application-dev.yaml` o liga. Por isso a produção continua fechada mesmo que o perfil não seja configurado.

## Rodar localmente

Precisa do JDK 25 (o `.sdkmanrc` na raiz já o fixa).

    ./mvnw -pl .,archwright-engine install -DskipTests
    ./mvnw -pl archwright-api spring-boot:run -Dspring-boot.run.profiles=dev

A API sobe em `http://localhost:8080`.

    curl -s http://localhost:8080/health

### Swagger

Com o perfil `dev`, abra `http://localhost:8080/swagger-ui/index.html`. O contrato em JSON está em `http://localhost:8080/v3/api-docs`. Sem o perfil `dev`, as duas páginas respondem 404.

## Rodar com Docker

O contexto de build é a **raiz do repositório**, e o Dockerfile fica em `archwright-api/`.

    docker build -f archwright-api/Dockerfile -t archwright-api .
    docker run --rm --memory=512m --cpus=0.1 -p 8080:8080 archwright-api

A imagem usa o perfil `prod`. Para abrir o Swagger no contêiner, passe `-e SPRING_PROFILES_ACTIVE=dev`.

### O build não compila o desktop

O POM pai lista os três módulos, e o Maven precisa de um `pom.xml` para cada módulo do reator. O Dockerfile copia **só o `pom.xml`** do desktop (o `.dockerignore` deixa o resto de fora) e roda `./mvnw -pl archwright-api -am package`. O `-am` compila apenas o que a API usa: o engine e o POM pai. O código do desktop e o JavaFX não entram na imagem nem no build.

### JUnit 6 só na API

O POM pai importa o BOM do JUnit 5 (`junit.version` = 5.14.4) para o engine e o desktop. O Spring Boot 4.2 gerencia o JUnit 6. Para os dois não brigarem, o `archwright-api/pom.xml` redefine a propriedade `junit.version` como `6.1.3`: o import herdado do pai passa a resolver para o 6 **só nesse módulo**, e o engine e o desktop seguem no 5. O ArchUnit (`archunit-junit5` 1.5.1) roda normalmente com o JUnit 6.

## JVM

Opções padrão da imagem (variável `JAVA_OPTS`):

    -XX:MaxRAMPercentage=50 -XX:+UseSerialGC -XX:TieredStopAtLevel=1 -Xss512k -XX:+ExitOnOutOfMemoryError

| Opção | Por quê |
|---|---|
| `-XX:MaxRAMPercentage=50` | o limite de 512 MB vale para o **processo inteiro** (heap, metaspace, pilhas, código compilado e memória nativa), não só para o heap. Com 50% o heap máximo é 256 MB e sobra espaço para o resto. Em 65% o consumo medido foi igual (o heap quase não cresce), mas o pior caso ficaria com folga menor |
| `-XX:+UseSerialGC` | com 0,1 CPU e um heap pequeno, o coletor serial tem a menor sobrecarga de memória e de threads |
| `-XX:TieredStopAtLevel=1` | só o compilador C1: compila rápido e gasta menos CPU e memória que o C2, o que pesa mais no início, com 0,1 CPU |
| `-Xss512k` | pilha menor por thread (o Tomcat usa no máximo 16) |
| `-XX:+ExitOnOutOfMemoryError` | se faltar memória, o processo sai e o Render reinicia, em vez de ficar meio vivo |

O Tomcat usa no máximo 16 threads (`server.tomcat.threads.max`).

## Medições

Contêiner com `--memory=512m --cpus=0.1`, imagem de [`archwright-api/Dockerfile`](../../archwright-api/Dockerfile). Máquina de desenvolvimento: arm64 (Colima, 2 CPUs). As medições em x86 saem no resumo de cada execução do workflow [`api-image.yml`](../../.github/workflows/api-image.yml).

| Medida | `MaxRAMPercentage=50` | `MaxRAMPercentage=65` |
|---|---|---|
| Tempo até o `/health` responder | 58,4 s | 58,5 s |
| Memória parado | 126 MiB | 125,8 MiB |
| Memória após 50 previews | 130,5 MiB | 130,7 MiB |
| Pico (cgroup), após 100 previews de 20 módulos, 20 de cada vez | 169 MiB | 169 MiB |
| Morto por falta de memória | não | não |

Com a configuração final, outra execução deu 52,8 s até o `/health`, 127,8 MiB parado e 132,7 MiB após 50 previews. O uso fica em cerca de 25% dos 512 MB, bem acima da folga mínima de 15%.

Depois do `/health`, na configuração final (arm64, `--memory=512m --cpus=0.1`; média de 10 requisições, com `BASIC`, `jpa`, `flyway` e `logs-json`):

| Operação | 1 módulo | 20 módulos |
|---|---|---|
| Preview | 534 ms | 424 ms |
| Geração do ZIP | 198 ms | 555 ms |

Memória parado 128,5 MiB, depois de 50 previews 133 MiB e **depois de 50 gerações 135 MiB**, com início em 47,8 s e sem morte por falta de memória.

Rajada de 40 gerações de 20 módulos, 20 de cada vez, contra o contêiner com 0,1 CPU: 4 responderam `200` e 36 responderam `503` com `Retry-After: 5`, em 10 s, com a memória amostrada em 133 MiB. Logo depois a API voltou a responder `200`, inclusive no `/health`.

Tempo de um preview: **330 a 530 ms em média** (1 módulo e 20 módulos). As primeiras requisições depois do início são bem mais lentas (cerca de 3 s, por carga de classes e JIT com 0,1 CPU), e depois caem para algumas centenas de milissegundos; por isso a média com 1 módulo, que roda primeiro, não é menor que a de 20 módulos.

## Render

O deploy é descrito pelo [`render.yaml`](../../render.yaml), na raiz.

| Opção | Valor | Efeito |
|---|---|---|
| `runtime` | `docker` | o Render constrói a imagem do Dockerfile |
| `dockerfilePath` / `dockerContext` | `./archwright-api/Dockerfile` / `.` | Dockerfile na pasta da API, contexto na raiz |
| `plan` | `free` | 512 MB de RAM e 0,1 CPU |
| `healthCheckPath` | `/health` | o Render espera 2xx ou 3xx em até 5 segundos |
| `autoDeployTrigger` | `checksPass` | só faz deploy se os checks do GitHub da branch passarem |
| `buildFilter.paths` | `archwright-api/**`, `archwright-engine/**`, `pom.xml`, `.dockerignore`, `render.yaml` | só uma mudança nesses arquivos dispara deploy |
| `envVars` | `SPRING_PROFILES_ACTIVE=prod` | perfil de produção |

### Conectar o repositório ao Render

1. Faça o commit do `render.yaml` na branch que será publicada (o Render só lê o arquivo commitado).
2. No painel do Render, **New > Blueprint**.
3. Em **Connect**, escolha o repositório do Archwright.
4. Informe um nome e a branch (`main`), e deixe o **Blueprint Path** como `render.yaml`.
5. Revise a lista de mudanças e clique em **Deploy Blueprint**.

Depois disso, cada push na branch vinculada que mude o `render.yaml` sincroniza o serviço (o *Auto Sync* vem ligado). Apagar o serviço no painel não o tira do Blueprint: na próxima sincronização o Render o recria.

### Do merge até a publicação

1. Um PR é aberto. O `ci.yml` roda os testes do módulo (`./mvnw verify`) e o `api-image.yml` constrói a imagem, sobe o contêiner com `--memory=512m` e confere `/health`, o preview e o generate (200 e 400) e o Swagger fechado (404).
2. Com os checks verdes, o PR é mesclado na `main`. Os mesmos workflows rodam de novo na `main`.
3. O Render espera os checks do commit passarem (`checksPass`). Se algum falhar, não há deploy.
4. Se o commit mudou algum arquivo do `buildFilter`, o Render constrói a imagem e sobe a nova instância. O tráfego só passa para ela quando o health check responde; se isso não acontecer em 15 minutos, o deploy é cancelado e a instância antiga continua no ar.
5. Mudanças só em documentação, no desktop ou nos workflows não disparam deploy.

O `api-image.yml` não publica a imagem, não faz deploy e não usa segredos: ele só valida. Quem constrói e publica é o Render.

### Voltar para uma versão anterior

1. No painel do serviço, abra **Deploys**.
2. Ao lado de um deploy anterior bem-sucedido, clique em **Rollback** e depois em **Rollback to this deploy**.
3. **Atenção:** um rollback bem-sucedido **desativa o deploy automático** do serviço. Depois de corrigir o problema, reative em **Settings**.
4. O build de um serviço gratuito só fica disponível para rollback por 7 dias depois da criação, a menos que seja o build ativo. Fora disso, reverta o commit na `main` (`git revert`) e deixe o fluxo acima publicar a correção.

### Hibernação do plano grátis

O Render suspende o serviço depois de **15 minutos** sem tráfego, e a primeira requisição depois disso espera a API iniciar: cerca de 1 minuto, em linha com os 50 a 60 segundos medidos com 0,1 CPU. Os arquivos locais são perdidos ao hibernar (a API não guarda nada em disco). É uma limitação conhecida; as mitigações planejadas (o front chamar `/health` ao abrir e avisar enquanto a API inicia, e um monitor externo chamar `/health` a cada 10 minutos) estão no [ROADMAP](../implementation/ROADMAP.md).
