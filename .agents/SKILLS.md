---
name: ui-minimal-audit
description: Audita e refatora interfaces React/Tailwind para remover AI slop e aplicar minimalismo moderno.
---

# Auditoria de UI Minimalista

Ao revisar um componente ou tela, verifique e corrija:
1. **Gradientes e excesso de cor:** Remova gradientes decorativos, brilhos e múltiplas cores de destaque.
2. **Poluição de bordas e caixas:** Substitua containers aninhados desnecessários por espaçamento (`gap`, `padding`) e divisórias de 1px.
3. **Sombras pesadas:** Troque sombras fortes por bordas sutis ou contraste de superfície.
4. **Hierarquia tipográfica:** Ajuste pesos (`medium`/`semibold`), `tracking-tight` em títulos e cor neutra em textos secundários.
5. **Alinhamento e ritmo:** Padronize paddings e gaps; garanta alinhamento vertical e largura máxima legível.
6. **Preservação de lógica:** Não altere estados, hooks, requisições ou regras de negócio durante a refatoração visual.