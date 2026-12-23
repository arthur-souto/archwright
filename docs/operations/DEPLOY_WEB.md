# Deploy do site (`archwright-web`)

O site é o front em Angular do Archwright. Ele é estático (HTML, JS e CSS), vai para a **Vercel**, e todas as chamadas `/api/*` e `/health` passam por um `rewrite` da Vercel para a API no Render ([ADR-0005](../adr/0005-client-web-angular-vercel-api-render.md)). O navegador só fala com um domínio, então não há CORS. A API é descrita em [DEPLOY_API](DEPLOY_API.md) e [WEB_API](../contracts/WEB_API.md).

## Rodar localmente

Precisa de Node 22 (a pasta tem um `.nvmrc`). A API local é opcional.

```bash
cd archwright-web
npm ci
npm start
```

O site abre em `http://localhost:4200`. O `proxy.conf.json` manda `/api/*` e `/health` para `http://localhost:8080`, que é a porta da API local ([como subi-la](DEPLOY_API.md)). Sem a API, o ícone do topo fica vermelho (dica "API indisponível") e a prévia e a geração mostram o erro de conexão.

Para usar a API publicada em vez da local, aponte o proxy para ela em um arquivo seu, sem commitar:

```json
{
  "/api": { "target": "https://archwright-api.onrender.com", "secure": true, "changeOrigin": true },
  "/health": { "target": "https://archwright-api.onrender.com", "secure": true, "changeOrigin": true }
}
```

```bash
npx ng serve --proxy-config meu-proxy.json
```

## Comandos

| Comando | O que faz |
|---|---|
| `npm start` | servidor de desenvolvimento, com o proxy |
| `npm run build` | build de produção em `dist/archwright-web/browser`, com os limites de tamanho |
| `npm run lint` | ESLint, Stylelint, tokens, mensagens e `vercel.json` |
| `npm test` | testes unitários (Vitest) |
| `npm run e2e` | Playwright, com a API simulada (veja [TESTING](TESTING.md#site-archwright-web)) |
| `npm run messages` | regera as mensagens a partir do desktop e de `scripts/messages.web.properties` |

## Variáveis de ambiente

Nenhuma. O endereço da API está no `vercel.json` (`rewrites`), e o build não usa segredos nem JDK: só Node.

## Publicar na Vercel

1. No painel da Vercel, **Add New > Project** e escolha o repositório `arthur-souto/archwright`.
2. Em **Root Directory**, escolha `archwright-web`. As demais opções (framework, comandos e pasta de saída) já vêm do `vercel.json`: `npm ci`, `npm run build` e `dist/archwright-web/browser`.
3. Em **Settings > Build and Deployment > Node.js Version**, deixe 22.x. O `package.json` também fixa `engines.node: 22.x`, e a documentação da Vercel diz que o `engines.node` vale sobre a configuração do projeto.
4. Faça o deploy. A Vercel gera uma URL de produção e uma URL de preview para cada pull request.

A conta Hobby não conecta repositórios de organizações do GitHub (documentação de limites da Vercel). O repositório está em uma conta pessoal, então isso não se aplica hoje.

### Fluxo do merge até a publicação

1. Abra um pull request. O workflow [`Web`](../../.github/workflows/web.yml) roda lint, testes, o build com os limites de tamanho e o e2e, sem segredos. A Vercel publica um preview do PR.
2. Teste o preview: abra a URL, gere um projeto e confira a lista da [seção seguinte](#o-que-só-dá-para-confirmar-depois-do-deploy).
3. Faça o merge na `main`. A Vercel publica em produção. A API publica por conta própria (`autoDeployTrigger: checksPass` no Render), então uma mudança que mexe nos dois lados chega em dois momentos: publique a API primeiro quando o site depender de um campo novo.

### Voltar para uma versão anterior

No painel do projeto, em **Deployments**, abra um deploy anterior que estava saudável e promova-o para produção (o recurso se chama *Instant Rollback* na Vercel). Isso não mexe no Git: a `main` continua igual, então corrija o problema com um novo commit. O rollback do site é independente do da API ([como voltar a API](DEPLOY_API.md)).

## O que o `vercel.json` faz

| Parte | Efeito |
|---|---|
| `rewrites` de `/api/:path*` e `/health` | o destino é `https://archwright-api.onrender.com`; vêm antes do fallback, porque a Vercel aplica o primeiro `rewrite` que combina |
| `rewrites` de `/(.*)` para `/index.html` | fallback da SPA: abrir `/docs/banner` direto funciona. O sistema de arquivos tem precedência sobre os `rewrites`, então os arquivos reais (JS, CSS, fontes, `robots.txt`) são servidos como arquivos |
| `Cache-Control: public, max-age=31536000, immutable` | só nos arquivos com hash no nome (`main-*.js`, `chunk-*.js`, `styles-*.css`). O resto, incluindo o `index.html`, usa o padrão da Vercel, que revalida sempre |
| `Content-Security-Policy` | `default-src 'self'`; `script-src 'self'` (sem `unsafe-inline` nem `unsafe-eval`); `style-src 'self' 'unsafe-inline'`; `connect-src 'self'` (a API é do mesmo domínio por causa do `rewrite`); `frame-ancestors 'none'` e `object-src 'none'` |
| Outros cabeçalhos | `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Opener-Policy` e `Strict-Transport-Security` |

Duas escolhas existem por causa do CSP:

- O `style-src` precisa de `'unsafe-inline'` porque o Angular injeta os estilos dos componentes em elementos `<style>`. Não dá para usar *nonce* em um site estático.
- O build de produção desliga a inclusão do CSS crítico no `index.html` (`optimization.styles.inlineCritical: false` no `angular.json`). Com ela ligada, o Angular grava um `<script>` e um `<style>` inline no `index.html`, e o `script-src 'self'` bloquearia o script. O tema inicial é aplicado por um arquivo, `theme-init.js`, e não por um script inline.

Se um dia o site precisar de uma origem externa (fonte, análise de uso), ela entra no CSP, e o teste `e2e/dist.spec.ts` e o `scripts/check-vercel.mjs` precisam ser ajustados de propósito.

## O que a Vercel documenta sobre o `rewrite` para um servidor externo

Conferido na documentação da Vercel em 2026-12-23:

- **Tempo limite:** "The maximum timeout is 120 seconds (2 minutes)" para o servidor externo responder, igual nos planos Hobby, Pro e Enterprise. Se estourar, a resposta é o erro `ROUTER_EXTERNAL_TARGET_ERROR`.
- **Status dos erros:** `ROUTER_EXTERNAL_TARGET_ERROR`, `ROUTER_EXTERNAL_TARGET_CONNECTION_ERROR` e `ROUTER_EXTERNAL_TARGET_HANDSHAKE_ERROR` são **502**. A documentação não cita 504 para destino externo.
- **IP do cliente:** a Vercel repassa `x-real-ip` e `x-forwarded-for` com o IP do visitante, e a documentação diz que sobrescreve o `X-Forwarded-For` e não encaminha IPs externos. A API não limita por IP ([ADR-0005](../adr/0005-client-web-angular-vercel-api-render.md)).
- **Cache:** a Vercel respeita `Cache-Control` do servidor de origem em `rewrites` externos. A API responde `no-store` na geração.

O tempo de 120 s da Vercel é igual ao prazo de 2 minutos que o site usa para esperar a API acordar. O início da API leva cerca de 1 minuto, então normalmente uma única requisição já espera o suficiente. O site trata 502, 504 e 503 sem `BUSY` como "gerador iniciando" e tenta de novo a cada 5 segundos, até 2 minutos desde o pedido.

## O que só dá para confirmar depois do deploy

A documentação **não diz** o que acontece com estes pontos, e eles não podem ser verificados sem o deploy. Confira no preview do primeiro PR (troque `$SITE` pela URL):

| Ponto | Como conferir | Se falhar |
|---|---|---|
| `Content-Disposition` chega ao navegador | `curl -s -D - -o /dev/null -X POST $SITE/api/projects/generate -H 'Content-Type: application/json' -d '{"artifactId":"pedido-api","groupId":"com.acme","architectureStyle":"HEXAGONAL_LAYERED","modules":["pedido"],"bootVersion":"4.2.1","javaVersion":"25","kit":"NONE","dependencies":["web"]}'` deve mostrar `content-disposition: attachment; filename="pedido-api.zip"` | O site já usa `<artifactId>.zip` quando o cabeçalho não vem; nada quebra |
| `Retry-After` do `503 BUSY` chega | dispare 6 gerações ao mesmo tempo, com curl 7.84 ou mais novo (`seq 6 \| xargs -P6 -I{} curl -s -o /dev/null -w '%{http_code} %header{retry-after}\n' ...`) e veja `503 5` | O site espera 5 s, o padrão, quando o cabeçalho não vem |
| `Content-Type: application/zip` e o corpo binário intactos | baixe pelo `curl -o` e rode `unzip -t` | Se corromper, o `rewrite` está alterando o corpo: abra um chamado e use o domínio da API direto, com CORS |
| Primeira chamada com a API hibernada | espere 20 minutos sem usar, abra `$SITE/projetos/novo` e acompanhe: deve aparecer "Preparando o gerador..." e depois a prévia | Se vier erro antes de 2 minutos, ajuste `STARTING_RETRY_MS` e `STARTING_BUDGET_MS` em `project-api.service.ts` |
| O CSP não bloqueia nada | abra o console do navegador no preview, navegue por todas as páginas e gere um projeto: nenhum erro "Refused to..." | O teste `dist.spec.ts` roda o mesmo cenário com o build local, então uma diferença vem da Vercel |
| Os padrões do `vercel.json` valem como no teste | `curl -sI $SITE/main-<hash>.js` deve trazer `cache-control: public, max-age=31536000, immutable`, e `curl -sI $SITE/` não | O `scripts/check-vercel.mjs` usa `path-to-regexp` 6; se a Vercel interpretar diferente, ajuste o padrão |
| Compressão | `curl -sI -H 'Accept-Encoding: br' $SITE/main-<hash>.js` mostra `content-encoding: br` | Afeta só o desempenho |

## Hibernação da API

No plano grátis do Render a API hiberna depois de cerca de 15 minutos sem uso. O site mostra "Preparando o gerador..." e tenta de novo sozinho. Um monitor externo que chame `/health` a cada 10 minutos evitaria a espera, e isso está no [ROADMAP](../implementation/ROADMAP.md).

## Problemas comuns

| Sintoma | Causa provável |
|---|---|
| O build da Vercel falha com `npm ci` | o `package-lock.json` está fora de sincronia com o `package.json`: rode `npm install` e commite o lock |
| Abrir `/docs/banner` direto dá 404 | o `vercel.json` não está sendo lido: confira o **Root Directory** (`archwright-web`) |
| A página abre em branco e o console fala de CSP | alguém voltou `inlineCritical` para `true` ou colocou script/estilo de fora; rode `npm run lint` e `npm run e2e` |
| O ícone da API no topo fica vermelho ("API indisponível") | a API está fora do ar ou hibernada há mais de 90 segundos; confira `$SITE/health` |
