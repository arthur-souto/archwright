# ADR-0005 — Client web em Angular na Vercel e API em Spring Boot no Render

- **Status:** aceito (2026-12-23).
- **Data:** 2026-12-23
- **Contexto:** o desktop é o único canal de uso. Um client web permite usar o Archwright sem instalar nada. O motor é Java, então a web precisa de um serviço Java; o front pode ser estático. O orçamento é zero: o plano grátis do Render dá 512 MB de RAM e 0,1 CPU, e a Vercel serve o front estático sem custo.
- **Decisão:**
  1. **Front em Angular, hospedado na Vercel** (módulo `archwright-web`, fora do build Maven; o build na Vercel usa só Node).
  2. **API em Spring Boot** (módulo `archwright-api`, Java 25, Boot 4.2), que chama o motor em processo pelas portas de entrada, no mesmo desenho do desktop ([ADR-0001](0001-motor-independente-e-hexagonal.md)). Roda em um contêiner Docker no **plano grátis do Render**, com deploy automático só depois que os checks do GitHub passam na `main` (`autoDeployTrigger: checksPass`).
  3. **Um domínio só para o navegador, sem CORS:** a Vercel faz um `rewrite` de `/api/*` para o endereço da API no Render. O navegador só fala com a Vercel. CORS só entra se o `rewrite` não servir. A documentação da Vercel dá 120 segundos de limite para o servidor externo responder, e o site espera a API acordar por até 2 minutos, tentando de novo a cada 5 segundos. O que a documentação não diz (se `Content-Disposition` e `Retry-After` passam, e o status exato de um destino que demora) está na [lista de conferência pós-deploy](../operations/DEPLOY_WEB.md#o-que-só-dá-para-confirmar-depois-do-deploy).
  4. **A API é sem estado:** sem banco, sem login e sem sessão. O motor roda offline, com a lista de versões do Boot embutida.
  5. **O Swagger é fechado por padrão** e só abre com o perfil `dev`.
  6. **Proteção contra excesso de uso por simultaneidade, não por IP.** A API limita quantas operações (preview e geração, somadas) rodam ao mesmo tempo, com padrão 4; acima disso responde `503` com `code: BUSY` e `Retry-After`. O `/health` nunca é limitado. Não há limite por IP: com o `rewrite` da Vercel, as requisições podem chegar com o IP dela, e um usuário bloquearia todos os outros. Se a Vercel repassar o IP do cliente de forma confiável, um limite por IP pode ser reavaliado.
- **Alternativas consideradas:**
  - *Tudo na Vercel, com a API em contêiner (beta):* um provedor só e sem hibernação de 15 minutos. Descartado por enquanto porque o recurso ainda é beta, e o motor em Java fica preso a uma funcionalidade que pode mudar. Vale reavaliar quando sair do beta.
  - *Reescrever o motor em TypeScript para rodar na Vercel:* duplicaria as regras de negócio e o catálogo, e o motor é a parte que não deve ter duas versões ([ADR-0001](0001-motor-independente-e-hexagonal.md)). Descartado.
  - *Rodar o motor no navegador (WebAssembly ou GraalVM):* o tamanho e a complexidade não compensam para um serviço de pré-visualização. Descartado.
  - *Front e API juntos no Render:* serviria o front sem CDN e misturaria dois ciclos de deploy. Descartado.
- **Consequências:**
  - O plano grátis hiberna o serviço depois de cerca de 15 minutos sem uso, e a primeira requisição espera a API iniciar. É uma limitação conhecida; as mitigações estão no [ROADMAP](../implementation/ROADMAP.md) (o front chama `/health` ao abrir e avisa enquanto a API inicia, e um monitor externo chama `/health` a cada 10 minutos).
  - Com 512 MB e 0,1 CPU, o início da JVM é lento: as medições estão em [DEPLOY_API](../operations/DEPLOY_API.md#medições).
  - O contrato HTTP fica em [WEB_API](../contracts/WEB_API.md) e passa a ser a fronteira entre o front e a API.
- **Quando revisar:** quando o contêiner na Vercel sair do beta, quando o plano grátis do Render mudar, ou quando a API precisar de estado (login, histórico) ou de um limite por usuário.
