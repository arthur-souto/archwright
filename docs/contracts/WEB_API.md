# API web do Archwright

Contrato HTTP do módulo `archwright-api`. A API expõe o motor para o client web: **pré-visualiza** e **gera o ZIP** do projeto. Não tem banco nem login, não guarda nada entre requisições e nenhum endpoint acessa a rede.

- **Publicada em:** https://archwright-api.onrender.com (plano grátis do Render; veja [hibernação](#hibernação-no-render)).

- **Base local:** `http://localhost:8080` (a porta vem da variável `PORT`).
- **Formato:** JSON em UTF-8. Erros usam `application/problem+json` ([RFC 9457](https://www.rfc-editor.org/rfc/rfc9457)).
- **Swagger:** só com o perfil `dev` ([como abrir](../operations/DEPLOY_API.md#swagger)). Sem o perfil, `/swagger-ui/index.html` e `/v3/api-docs` respondem 404.

## Endpoints

| Método | Caminho | Resumo |
|---|---|---|
| `GET` | `/health` | a API está de pé; não chama o motor |
| `POST` | `/api/projects/preview` | arquivos, dependências, fitness functions, avisos e banner que o projeto teria |
| `POST` | `/api/projects/generate` | o projeto completo em um ZIP |

### `GET /health`

```bash
curl -s http://localhost:8080/health
```

```json
{"status": "UP"}
```

### `POST /api/projects/preview`

O corpo tem os mesmos campos de `ProjectRequest` ([ENGINE_API](ENGINE_API.md#pedido)). Todos são opcionais no formato: o motor valida e devolve as violações. As regras de negócio (`BR-*`) ficam no motor e não são repetidas na API.

| Campo | Tipo | Observação |
|---|---|---|
| `artifactId` | texto | BR-001 |
| `groupId` | texto | BR-002 |
| `basePackage` | texto | BR-003; vazio usa o padrão |
| `description` | texto | BR-004 |
| `architectureStyle` | texto | `HEXAGONAL_MODULAR` ou `HEXAGONAL_LAYERED` (BR-010) |
| `modules` | lista de textos | módulos ou agregados; ausente vale `[]` |
| `bootVersion` | texto | `x.y.z` (BR-020) |
| `javaVersion` | texto | BR-021 |
| `kit` | texto | `NONE` ou `BASIC` (BR-031) |
| `dependencies` | lista de textos | ids do catálogo (BR-030); ausente vale `[]` |
| `extras` | lista de textos | BR-034; ausente vale `[]` |
| `fitnessFunctions` | booleano | ausente vale `true` (BR-040) |
| `bannerText` | texto | até 20 caracteres; vazio não gera banner (BR-006) |

```bash
curl -s -X POST http://localhost:8080/api/projects/preview \
  -H 'Content-Type: application/json' \
  -d '{
    "artifactId": "pedido-api",
    "groupId": "com.acme",
    "architectureStyle": "HEXAGONAL_LAYERED",
    "modules": ["pedido"],
    "bootVersion": "4.2.1",
    "javaVersion": "25",
    "kit": "NONE",
    "dependencies": ["web", "logs-json"],
    "bannerText": "pedido-api"
  }'
```

Resposta `200`:

| Campo | Conteúdo |
|---|---|
| `files` | arquivos ordenados por caminho: `path`, `lines` e `description` (o propósito do pacote; vazio nos demais). Não há lista `paths` à parte |
| `dependencies` | dependências Maven resolvidas: `id`, `groupId`, `artifactId`, `version` (nulo quando o BOM do Boot gerencia) e `scope` |
| `fitnessRules` | `id`, `testClass` e `description` de cada fitness function |
| `warnings` | avisos que não impedem a geração: `code` e `params` |
| `banner` | o `banner.txt` com a versão do Boot já preenchida; vazio sem banner |
| `bannerHiddenByJsonLogs` | o banner existe, mas não aparece no console com `logs-json` |

### `POST /api/projects/generate`

O corpo é o mesmo do preview, com os mesmos campos e as mesmas regras. Os avisos aparecem só no preview.

Resposta `200`, com o ZIP no corpo:

| Cabeçalho | Valor |
|---|---|
| `Content-Type` | `application/zip` |
| `Content-Disposition` | `attachment; filename="<artifactId>.zip"` |
| `Content-Length` | tamanho do ZIP em bytes |
| `Cache-Control` | `no-store` |

O ZIP traz a pasta `<artifactId>/` na raiz, com o `mvnw` executável, e é byte a byte igual ao que o desktop e o motor geram para o mesmo pedido.

```bash
curl -s -X POST http://localhost:8080/api/projects/generate \
  -H 'Content-Type: application/json' \
  -d '{
    "artifactId": "pedido-api",
    "groupId": "com.acme",
    "architectureStyle": "HEXAGONAL_LAYERED",
    "modules": ["pedido"],
    "bootVersion": "4.2.1",
    "javaVersion": "25",
    "kit": "NONE",
    "dependencies": ["web", "logs-json"],
    "bannerText": "pedido-api"
  }' \
  -o pedido-api.zip -D -
```

O `-o` grava o ZIP e o `-D -` mostra os cabeçalhos. Para usar o nome que a API sugere, troque o `-o pedido-api.zip` por `-OJ`.

    unzip pedido-api.zip && cd pedido-api && ./mvnw -B verify

Os erros são os do preview, no mesmo `problem+json`. Uma falha de gravação do ZIP no servidor é sempre `500 INTERNAL_ERROR`, sem caminhos.

## Erros

Todo erro em `application/problem+json` tem `type`, `title`, `status`, `detail` e um `code` no topo.

| Status | `code` | Quando | Campos extras |
|---|---|---|---|
| 400 | `VALIDATION_FAILED` | o motor rejeitou o pedido | `violations: [{code, field, params}]`, todas juntas |
| 400 | `INVALID_JSON` | o corpo não é um JSON válido | — |
| 413 | `BODY_TOO_LARGE` | o corpo passa de 32 KB (32768 bytes) | — |
| 500 | `INTERNAL_ERROR` | erro inesperado | — (sem detalhes internos; o motivo fica só no log do servidor) |
| 503 | `BUSY` | já há operações demais em andamento ([limites](#limites)) | cabeçalho `Retry-After`, em segundos |

Rota inexistente (404, `NOT_FOUND`) e método errado (405, `METHOD_NOT_ALLOWED`) também saem em `problem+json`, com `code`.

Exemplo de `VALIDATION_FAILED`:

```json
{
  "type": "about:blank",
  "title": "Projeto inválido",
  "status": 400,
  "detail": "O pedido tem 2 violações.",
  "code": "VALIDATION_FAILED",
  "violations": [
    {"code": "INVALID_ARTIFACT_ID", "field": "artifactId", "params": {}},
    {"code": "INVALID_GROUP_ID", "field": "groupId", "params": {}}
  ]
}
```

Os códigos de `violations` e de `warnings` são os mesmos do motor ([ENGINE_API](ENGINE_API.md#violações)); a tradução em texto fica no client.

## Limites

| Limite | Valor |
|---|---|
| Corpo da requisição | 32 KB, aplicado também a envio em partes (sem `Content-Length`) |
| Operações simultâneas | 4, somando preview e generate (`archwright.api.max-concurrent-operations`). Acima disso, `503 BUSY` com `Retry-After: 5`. O `/health` nunca é limitado |
| Limite por IP | nenhum: com o `rewrite` da Vercel as requisições chegam com o IP dela, e um usuário bloquearia os outros ([ADR-0005](../adr/0005-client-web-angular-vercel-api-render.md)) |
| Threads do Tomcat | 16 |
| Rede | nenhuma: o motor roda offline, com a lista de versões do Boot embutida |

## Hibernação no Render

No plano grátis o Render hiberna o serviço depois de cerca de 15 minutos sem requisições, e o primeiro acesso depois disso espera a API iniciar. Veja [DEPLOY_API](../operations/DEPLOY_API.md#hibernação-do-plano-grátis).
