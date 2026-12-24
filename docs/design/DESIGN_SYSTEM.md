# Design system do site (`archwright-web`)

Este documento descreve os tokens, os componentes e as regras visuais do site. A fonte de verdade é o código: os tokens ficam em `archwright-web/src/styles/tokens/` e os componentes em `archwright-web/src/app/shared/ui/`. O lint recusa valores soltos (veja [Regras que o lint faz cumprir](#regras-que-o-lint-faz-cumprir)).

## Identidade

A aparência é a de um console profissional: densa, sóbria, clara e consistente, com fundo branco, texto grafite e um único azul para links e foco. O layout, os estados e a acessibilidade têm como referência o Fluent 2 e o Cloudscape. O site não copia logos, nomes, ícones de marca nem telas de nenhum dos dois e não sugere vínculo com as empresas por trás deles. A identidade é a do Archwright: a girafa de mosaico hexagonal e o grafite.

A paleta não tem cor de destaque de marca. Ação principal é grafite escuro (preto no tema claro), link e foco são azuis, e verde, amarelo, vermelho e azul informativo só aparecem como cor de estado.

## Tokens

Todos começam com `--aw-` e são definidos em CSS puro.

| Grupo | Arquivo | Tokens |
|---|---|---|
| Cores primitivas | `color-primitive.token.css` | `graphite` (15 tons), `blue` (6), `green`, `yellow` e `red` (4 cada) e transparências de preto |
| Cores semânticas | `color-semantic.token.css` | `bg-page`, `bg-surface`, `bg-subtle`, `bg-inset`, `bg-hover`, `bg-active`, `bg-selected`, `bg-overlay`; `text-default`, `text-muted`, `text-subtle`, `text-link`, `text-accent`, `text-on-action`; `border-default`, `border-muted`, `border-strong`; `action`, `action-hover`, `action-active`, `action-subtle`, `action-border`; `focus`; `topbar-*`; `code-bg`; `skeleton-*`; e, para cada estado, `info-*`, `success-*`, `warning-*` e `danger-*` com `text`, `bg` e `border` |
| Tipografia | `typography.token.css` | IBM Plex Sans e IBM Plex Mono (hospedadas no próprio site); tamanhos `xs` a `3xl` (0,75 a 1,75 rem); pesos 400, 500, 600 e 700; alturas de linha `tight`, `snug` e `normal` |
| Espaçamento | `spacing.token.css` | `space-0`, 1, 2, 3, 4, 5, 6, 8, 10 e 12 (de 0,25 a 3 rem) |
| Raio | `radius.token.css` | `none`, `sm` (2 px), `md` (3 px), `lg` (4 px) e `full` |
| Borda | `border.token.css` | `border-width-thin` (1 px), `thick` (2 px), `focus-ring-width` e `focus-ring-offset` (2 px) |
| Sombra | `shadow.token.css` | `menu`, `panel` e `dialog`. O resto da interface usa borda, não sombra |
| Movimento | `motion.token.css` | durações `fast` (120 ms), `base` (160 ms) e `slow` (240 ms); curvas `standard`, `enter` e `exit` |
| Camadas | `z-index.token.css` | `base`, `sticky`, `nav`, `dropdown`, `overlay`, `dialog` e `toast` |
| Layout | `layout.token.css` | `topbar-height`, `sidenav-width` (e recolhida), `content-max-width`, `side-panel-width`, `control-height` (2 rem), `control-height-lg` (2,5 rem), `icon-size`, `check-size` (1,5 rem), `touch-target` (2,75 rem) e `action-bar-height` |

### Temas

O tema claro é o padrão. O escuro redefine os mesmos tokens semânticos sob `[data-theme='dark']`, então nenhum componente tem uma regra por tema. A escolha fica em `localStorage` (`aw.theme`) e, sem escolha, segue `prefers-color-scheme`. O atributo `data-theme` é aplicado por `public/theme-init.js`, um arquivo externo carregado antes do Angular, para não piscar o tema errado e para o CSP não precisar de script inline.

O contraste é conferido nos dois temas pelo `axe` em todas as telas (veja [TESTING](../operations/TESTING.md#site-archwright-web)). Com `prefers-reduced-motion`, as durações viram 0,01 ms e a distância de movimento, 0.

## Layout

Casca com barra superior fixa (marca, estado da API, idioma, link do repositório no GitHub e tema), menu lateral recolhível, trilha de navegação (*breadcrumbs*) e a área de conteúdo, com largura máxima de 80 rem.

| Largura | Comportamento |
|---|---|
| até 48 rem (celular) | menu lateral vira uma gaveta; o formulário e a prévia viram duas abas |
| acima de 48 rem | menu lateral visível; no Novo projeto, a prévia fica **abaixo** do formulário, em largura total, para mostrar a árvore de pastas inteira |
| todas | o botão **Gerar** fica em uma barra fixa embaixo da área de conteúdo (`position: sticky`), que não cobre o menu lateral |

Há um link "Ir para o conteúdo" no começo da página. As âncoras respeitam a barra superior (`scroll-padding-top`) e, quando há uma barra fixa embaixo, o espaço dela (`scroll-padding-bottom`), para o foco nunca ficar escondido.

## Componentes

Todos são *standalone*, `OnPush`, com template e estilo em arquivos separados.

| Componente | Uso |
|---|---|
| `aw-button` (`awButton`) | variantes `primary`, `secondary`, `subtle` e `danger`; tamanho normal e `lg`; estado desabilitado e `aria-busy` |
| `aw-icon` | SVGs de uma lista fechada (`icons.generated.ts`), com `aria-hidden` |
| `aw-badge` | rótulo de estado, com tom `neutral`, `accent`, `success`, `warning`, `danger`, `info` |
| estado da API (topo) | só um ícone colorido, sem fundo (verde, amarelo, vermelho ou cinza); o texto, como "API conectada", fica no nome acessível e na dica |
| `aw-alert` | faixa de aviso com tom; `role="alert"` só no `danger` |
| `aw-panel` | cartão com título, descrição, ações e rodapé |
| `aw-page-header` | título (`h1`) e descrição de cada página |
| `aw-breadcrumb` | trilha a partir do Painel |
| `aw-field` | rótulo, ajuda e mensagem de erro ligados ao controle por `aria-describedby` |
| `aw-tabs` | abas com setas, Home e End; rolam só na horizontal, com a linha de baixo desenhada por dentro para não sobrar rolagem vertical, com sombra de rolagem nas bordas e mostram a aba ativa; a contagem pode ter destaque (`attention`) |
| `aw-tree` | árvore de pacotes com `<details>`, ícones de pasta em azul e contador de arquivos |
| `aw-code-block` | bloco de código com botão **Copiar** e aviso para leitor de tela |
| `aw-empty-state`, `aw-skeleton` | estado vazio e carregamento |
| `aw-language-switch` | seletor de idioma (EN e PT) no topo, como botões com `aria-pressed`; o nome acessível começa pelo texto visível ("EN, English"), como pede o critério 2.5.3 |
| `aw-rich-text` | texto com `**negrito**`, `` `código` `` e `[links](...)` vindo dos dicionários, sem `innerHTML`; links internos usam o roteador |
| `aw-toast-host` | avisos temporários, com `aria-live` |
| `aw-confirm-dialog` | confirmação de ações destrutivas, sobre o CDK Dialog |

Os controles de formulário (`.aw-input`, `.aw-select`, `.aw-check`, `.aw-choice`) são classes em `styles/controls.css`. As caixas de seleção têm 24 px, e os alvos de toque no celular, 44 px (WCAG 2.2, critério 2.5.8).

## Padrões

- **Erro por campo.** Violações da API viram uma mensagem sob o campo certo e um resumo na barra de geração, com **Ir ao primeiro erro** que move o foco para o campo.
- **Estados assíncronos.** Toda chamada tem estado de carregamento, de erro com **Tentar de novo** e de sucesso. Quando a API está iniciando, a interface mostra "Preparando o gerador..." em vez de erro, por até 2 minutos.
- **Prévia.** Mostra o total de arquivos e linhas, e seis abas: Estrutura, Arquivos, Dependências, Regras, Avisos e Banner. Enquanto os campos estão incompletos, usa nomes provisórios e avisa.
- **Botão principal sempre visível.** Em uma barra fixa embaixo do conteúdo, que mostra o estado: gerando, erros a corrigir ou concluído.
- **Formulário por etapas ou completo.** O padrão são quatro etapas (Projeto, Versões, Dependências, Opções), com barra de progresso, contagem ("Etapa 2 de 4"), Voltar e Próximo; as etapas com campos errados ganham um marcador. A chave **Visualização completa** mostra as quatro seções juntas, e a escolha fica salva no navegador (`aw.builder.mode`). Ao gerar com erro, a interface volta à etapa do primeiro campo errado.
- **Cores de destaque leves.** Azul informativo nas pastas, nos totais e nos contadores; verde nas regras e nos arquivos de build; cinza nos arquivos de configuração. A cor nunca é a única informação.
- **Textos.** Tudo em português do Brasil. As mensagens de erro e de ajuda vêm do arquivo de mensagens do desktop, e o site só as substitui em `scripts/messages.web.properties`, nos pontos em que o texto cita algo que só existe no desktop.

## Acessibilidade

Meta: WCAG 2.2 nível AA.

- Teclado em tudo, com anel de foco visível (2 px, deslocado 2 px) em todos os controles.
- Cada controle tem rótulo; ícones decorativos ficam fora da leitura.
- Contraste conferido pelo `axe` nos dois temas, em todas as telas, a 1440 e a 390 px.
- Regiões que rolam (tabelas, blocos de código) são focáveis por teclado e têm nome.
- Links externos abrem em nova aba com `rel="noopener noreferrer"` e avisam isso a leitores de tela.
- Cor nunca é a única informação: estados têm texto e ícone.
- O `<html lang>` acompanha o idioma escolhido, e os botões do seletor trazem o `lang` do próprio idioma.

## Regras que o lint faz cumprir

- **Stylelint:** cor, raio, duração, sombra e fonte só aceitam `var(--aw-*)`; valores como `#fff` ou `0.9em` são recusados.
- **`scripts/check-tokens.mjs`:** todo token usado existe, e os temas claro e escuro definem os mesmos tokens semânticos.
- **ESLint:** `shared` não importa `core` nem `features`; `core` não importa `features`; uma feature não importa outra; o domínio de cada feature não importa Angular nem RxJS; sem `console`; imports de tipo explícitos.
