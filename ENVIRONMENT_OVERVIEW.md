# Visão Geral do Ambiente e Diretório — Tomatonator

> Gerado em `2026-12-31` — inventário do workspace, plugins, MCP servers, skills, subagentes e ferramentas disponíveis nesta sessão.

---

## 1. Visão Geral do Diretório

Caminho: `c:\Users\rafag\Downloads\Tomatonator`

```text
Tomatonator/
├── .agents/
│   ├── DESIGN_RULES.md   # Diretrizes de UI minimalista e moderna (cores, tipografia, bordas, ícones, checklist)
│   └── SKILLS.md         # Skill local `ui-minimal-audit` para auditoria e refatoração React/Tailwind
├── node_modules/         # Dependências instaladas (clsx, lucide-react, react, tailwind-merge)
├── package.json          # Manifesto npm (atualmente com 3 dependências declaradas)
└── package-lock.json     # Lockfile npm
```

### Dependências em `package.json`

| Pacote | Versão | Uso |
| :--- | :--- | :--- |
| `clsx` | `^2.1.1` | Composição condicional de classes CSS |
| `lucide-react` | `^1.97.0` | Biblioteca de ícones (traço fino, alinhada com `.agents/DESIGN_RULES.md`) |
| `tailwind-merge` | `^3.7.3` | Merge inteligente de classes Tailwind |

> Nota: `react` aparece presente em `node_modules/` (dependência indireta/peer de `lucide-react`), mas ainda não está declarado em `package.json`. O projeto está em estágio inicial, apenas com configuração de diretrizes visuais e dependências base de UI.

### Configurações locais em `.agents/`

- **`DESIGN_RULES.md`**: Estética minimalista, zero gradientes genéricos, 1 cor de destaque com variáveis semânticas Tailwind v4 (`@theme`), tipografia com `tracking-tight` e `tabular-nums`, bordas sutis em vez de sombras pesadas, ícones `lucide-react` (`strokeWidth` 1.5–1.75) e checklist de entrega (mobile `375px`, desktop `1280px`, estados empty/loading/error).
- **`SKILLS.md` (`ui-minimal-audit`)**: Procedimento de auditoria e refatoração de interfaces React/Tailwind para remover "AI slop" preservando lógica, estados, hooks e requisições.

---

## 2. Plugins e Contas Conectadas

| Plugin | Status / Autenticação | Recursos principais |
| :--- | :--- | :--- |
| **`github`** | Conectado (OAuth2) como `RafaelGracianoRibeiro` | CLI `gh` (`api.github.com`, `github.com`); escopos: `repo`, `read:org`, `gist`, `workflow` |
| **`chrome-devtools-plugin`** | Instalado (skills) | Skills de debugging web, LCP, a11y, cookies, memory leak e troubleshooting via DevTools |
| **`context7`** | Instalado (MCP + skill) | MCP `context7_context7` e skill `context7-mcp` para documentação atualizada |
| **`supabase`** | Instalado (MCP + skills) | MCP `supabase_mcp` e skills `supabase` e `supabase-postgres-best-practices` |
| **`vercel-plugin`** | Instalado (MCP + skills + subagentes) | MCP `vercel-plugin_vercel`, amplo conjunto de skills Vercel e subagentes especializados |

---

## 3. MCP Servers Instalados (5 servidores)

Todos os MCP servers carregam suas ferramentas em modo *lazy* (sob demanda).

### 3.1 `context7_context7` (2 ferramentas)
Consulta de documentação atualizada de bibliotecas e frameworks.
- `resolve-library-id`
- `query-docs`

### 3.2 `playwright` (25 ferramentas)
Automação e inspeção de navegador.
- **Navegação e abas:** `browser_navigate`, `browser_navigate_back`, `browser_tabs`, `browser_close`
- **Interação:** `browser_click`, `browser_type`, `browser_fill_form`, `browser_select_option`, `browser_hover`, `browser_drag`, `browser_drop`, `browser_press_key`, `browser_file_upload`, `browser_handle_dialog`
- **Inspeção e diagnóstico:** `browser_snapshot`, `browser_take_screenshot`, `browser_find`, `browser_console_messages`, `browser_network_requests`, `browser_network_request`, `browser_evaluate`, `browser_run_code_unsafe`
- **Ambiente e espera:** `browser_resize`, `browser_emulate_media`, `browser_wait_for`

### 3.3 `shadcn` (7 ferramentas)
Descoberta, inspeção e instalação de componentes via registries shadcn.
- `get_project_registries`
- `list_items_in_registries`
- `search_items_in_registries`
- `view_items_in_registries`
- `get_item_examples_from_registries`
- `get_add_command_for_items`
- `get_audit_checklist`

### 3.4 `supabase_mcp` (36 ferramentas)
Gerenciamento de projetos, banco Postgres, branches, Edge Functions, logs e notebooks Supabase.
- **Organização e projetos:** `list_organizations`, `get_organization`, `list_projects`, `get_project`, `create_project`, `pause_project`, `restore_project`, `get_project_url`, `get_publishable_keys`
- **Banco e migrações:** `list_tables`, `list_extensions`, `execute_sql`, `list_migrations`, `apply_migration`, `generate_typescript_types`
- **Branches:** `list_branches`, `create_branch`, `merge_branch`, `rebase_branch`, `reset_branch`, `delete_branch`
- **Edge Functions:** `list_edge_functions`, `get_edge_function`, `deploy_edge_function`, `create_edge_function_secret`
- **Notebooks:** `list_notebooks`, `get_notebook`, `create_notebook`, `run_notebook`, `delete_notebook`
- **Diagnóstico e docs:** `get_advisors`, `get_issues`, `query_logs`, `search_docs`, `submit_feedback`, `delete_feedback`

### 3.5 `vercel-plugin_vercel`
Conjunto completo de ferramentas da plataforma Vercel (agrupadas por domínio):
- **Projetos e Deployments:** criação, listagem, inspeção, promoção, rollback, cancelamento, arquivos, eventos, aliases, microfrontends e rolling releases.
- **Domínios e DNS:** busca, disponibilidade, preço, compra/transferência, verificação, certificados e registros DNS.
- **Ambiente e Configuração:** variáveis de ambiente (`create`/`edit`/`filter`/`get`/`shared`), custom environments, global config, rotas e bulk redirects.
- **Segurança e Firewall:** WAF, regras de firewall, ataque ativo, bypass IPs, challenge mode, Page Integrity, vulnerabilidades e KMS.
- **Observabilidade e Logs:** runtime logs, runtime errors, métricas, eventos, traces, pageviews, drains e web analytics.
- **Feature Flags:** criação, atualização, segmentos, versões, SDK keys, conexões e configurações de time.
- **AI Gateway:** modelos, leaderboard, uso, budgets, regras, virtual models e geração (texto/imagem/extração/decisão).
- **Sandboxes e Sessões:** criação/gestão de sandboxes (v2–v4), execução de comandos, arquivos, snapshots e desktop remoto.
- **Storage e Conectores:** Blob, Drives, connectors e integrações.
- **Vercel CI, Toolbar e Board:** execuções/jobs/tasks de CI, threads e reações na Toolbar/Board.
- **Docs e Feedback:** `search_vercel_documentation`, `web_fetch_vercel_url`, `submit_feedback`.

> **Nota de autenticação:** os MCPs `supabase_mcp` e `vercel-plugin_vercel` estão registrados e prontos para chamada, mas a validação de login/token ocorre na primeira execução de cada ferramenta.

---

## 4. Skills Disponíveis

### Do plugin `chrome-devtools-plugin`
- `a11y-debugging`, `chrome-devtools`, `cookie-debugging`, `debug-optimize-lcp`, `inspect-in-devtools`, `memory-leak-debugging`, `troubleshooting`

### Do plugin `context7`
- `context7-mcp`

### Do plugin `github`
- `github`

### Do plugin `supabase`
- `supabase`, `supabase-postgres-best-practices`

### Do plugin `vercel-plugin`
- `access-protected-vercel-deployment`, `ai-gateway`, `ai-sdk`, `auth`, `bootstrap`, `botid`, `build-agents`, `cdn-caching`, `chat-sdk`, `client-side-security`, `create-a-backend`, `custom-metrics`, `daemons`, `deployments-cicd`, `domains`, `env-vars`, `eve`, `flags-sdk`, `is-agentic`, `knowledge-update`, `marketplace`, `microfrontends`, `offload-to-sandbox`, `queues`, `react-best-practices`, `routing-middleware`, `runtime-cache`, `verification`, `vercel-agent`, `vercel-cli`, `vercel-connect`, `vercel-firewall`, `vercel-flags`, `vercel-functions`, `vercel-sandbox`, `vercel-schedules`, `vercel-services`, `vercel-storage`, `vercel-tracing`, `workflow`

### Nativas do Antigravity (builtin)
- `agy-customizations`, `antigravity-guide`, `automation`, `conversations`, `generative_ui`, `mcp-app-development`, `migrate-agent-settings`, `plugin`, `run-workflow`, `swarm_monitor`, `swarm_pane`, `theme`, `ui-plugin-navigation`

---

## 5. Subagentes Disponíveis

| Subagente | Função |
| :--- | :--- |
| `self` | Clona o contexto completo com as mesmas ferramentas do agente principal |
| `research` | Pesquisa somente leitura no código, arquivos e web (sandbox sem rede) |
| `browser` | Navegação e interação real em navegador via Chrome DevTools |
| `image-generator` | Geração e edição de imagens a partir de brief (Nano Banana) |
| `ai-architect` | Arquitetura de features de IA na Vercel (AI SDK, agentes, workflows, MCP) |
| `deployment-expert` | Estratégias de deploy, CI/CD, previews, promoções, rollbacks e domínios na Vercel |
| `performance-optimizer` | Otimização de Core Web Vitals, caching, rendering, imagens, fontes e bundle size |

---

## 6. Ferramentas Nativas do Agente

- **Arquivos:** `read_file`, `write_file`, `edit_file`
- **Terminal e tarefas:** `run_command`, `manage_task`, `schedule`
- **Web e marketplace:** `search_web`, `search_marketplace`
- **MCP e plugins:** `call_mcp_tool`, `list_resources`, `read_resource`, `list_plugin_accounts`
- **Orquestração:** `invoke_subagent`, `define_subagent`, `manage_subagents`, `send_message`, `run_workflow`, `swarm`
- **Interface e comunicação:** `ask_question`, `update_focus`, `update_steps`
