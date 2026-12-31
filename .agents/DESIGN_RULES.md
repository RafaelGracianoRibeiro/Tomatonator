# Diretrizes de Interface — Minimalista & Moderna

## 1. Filosofia Visual
- Estética minimalista, funcional, editorial e de alto respiro (whitespace).
- Menos é mais: cada borda, sombra ou cor precisa justificar sua existência.
- Proibido "card dentro de card dentro de card". Use espaço em branco e linhas divisórias sutis (`border-b`, `divide-y`) para separar conteúdo.

## 2. Cores e Superfícies (Zero Gradientes Genéricos)
- **Proibido** usar gradientes neon, roxo/azul/rosa, ou fundos com `bg-gradient-to-*` em botões, textos e cards, a menos que explicitamente solicitado.
- Trabalhe com cores sólidas e neutras:
  - Fundo principal claro: `#FAFAFA` ou `#FFFFFF` | Escuro: `#0A0A0A` ou `#111111`
  - Texto primário com alto contraste (mín. 4.5:1) e texto secundário em cinza neutro (`text-zinc-500` / `text-neutral-400`).
  - **Apenas 1 cor de destaque (accent)** usada com moderação (ex.: ação principal, links ativos, foco).
- Use sempre variáveis semânticas definidas no `@theme` do Tailwind v4. Nunca solte hexadecimais aleatórios ou classes como `bg-purple-600` direto nos componentes.

## 3. Tipografia e Hierarquia
- Proibido usar a fonte padrão do navegador sem intenção.
- Use hierarquia clara por **peso e tamanho**, não por cores chamativas:
  - Títulos: `tracking-tight`, `font-semibold` ou `font-medium`, `leading-tight`.
  - Corpo: `text-sm` ou `text-base`, `leading-relaxed`, largura confortável (`max-w-[65ch]`).
  - Rótulos/metadados: `text-xs`, `text-muted-foreground`.
- Números em listas, preços ou contadores devem usar `tabular-nums`.

## 4. Profundidade, Bordas e Espaçamento
- Evite sombras pesadas (`shadow-lg`, `shadow-xl`, `shadow-2xl`) em elementos estáticos. Prefira bordas finas e sutis (`border border-zinc-200 dark:border-zinc-800`) ou diferença sutil de fundo (`bg-zinc-50 dark:bg-zinc-900`).
- Raio de borda consistente e contido: `rounded-md` (6px) ou `rounded-lg` (8px) para inputs e botões; `rounded-xl` (12px) no máximo para containers maiores. Nada de `rounded-full` em cards.
- Mantenha ritmo de espaçamento consistente (escala de 4px/8px: `gap-2`, `gap-4`, `gap-6`, `p-4`, `p-6`).

## 5. Ícones e Micro-interações
- Use **Lucide Icons** (`lucide-react`) com traço fino e uniforme (`strokeWidth={1.5}` ou `1.75`).
- Todo elemento clicável precisa de estados claros de `hover`, `active` e `focus-visible` (transições rápidas de 150ms).
- Animações apenas funcionais e discretas (fade ou deslocamento leve de poucos pixels). Sem `animate-bounce` ou `animate-pulse` decorativos.

## 6. Checklist antes de entregar código
- [ ] Tem algum gradiente desnecessário? Remova.
- [ ] Tem mais de 1 cor de destaque brigando por atenção? Reduza.
- [ ] A tela funciona bem em mobile (`375px`) e desktop (`1280px`)?
- [ ] Existem estados de vazio (empty state), carregamento (loading) e erro?