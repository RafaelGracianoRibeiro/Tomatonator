# TomaTomate

Aplicação web minimalista para criação instantânea de memes: envie qualquer foto e receba na hora um **loop animado em `<canvas>`** com tomates sendo arremessados, esmagados e escorrendo sobre ela, acompanhado de um **som de vaia**.

- **100% client-side** — nenhuma foto é enviada para servidores externos.
- **Fluxo automático** — upload → assistir, ouvir e baixar (não é um jogo de clique).
- **Exportação** — baixe em **GIF animado** (`gifenc`) ou **vídeo `.webm` com áudio** (`MediaRecorder`).

## Stack

- React 19 + TypeScript
- Vite 6
- Tailwind CSS v4
- `lucide-react` (ícones)
- `gifenc` (geração de GIF no navegador)
- Web Audio API / `<audio>` (áudio de vaia em loop)

## Estrutura do projeto

```text
├── .agents/
│   ├── DESIGN_RULES.md       # Diretrizes visuais minimalistas
│   └── SKILLS.md             # Skill local de auditoria de UI
├── public/
│   ├── audio/                # Opcional: coloque aqui um arquivo vaia.mp3
│   ├── examples/
│   │   └── gato-exemplo.jpg  # Foto de exemplo padrão
│   └── favicon.svg           # Ícone vetorial de tomate
├── src/
│   ├── components/
│   │   ├── ActionBar.tsx     # Baixar GIF/WebM, Reiniciar, Mudo e Trocar foto
│   │   ├── ResultPlayer.tsx  # Prévia animada + fallback "Tocar vaia"
│   │   └── UploadZone.tsx    # Drag-and-drop, seletor e foto de exemplo
│   ├── engine/
│   │   ├── exporter.ts       # Exportação em GIF e WebM
│   │   └── tomatoAnimation.ts # Loop de voo, splat, respingos e escorrido
│   ├── hooks/
│   │   └── useBooAudio.ts    # Controle de áudio, autoplay e fallback sintetizado
│   ├── lib/
│   │   └── cn.ts             # Helper clsx + tailwind-merge
│   ├── App.tsx
│   ├── index.css             # Tokens semânticos Tailwind v4 (@theme)
│   └── main.tsx
├── index.html
├── package.json
└── vite.config.ts
```

## Como rodar localmente

```bash
npm install
npm run dev
```

Para gerar o build de produção:

```bash
npm run build
npm run preview
```

## Áudio customizado (opcional)

Coloque um arquivo `vaia.mp3` em `public/audio/vaia.mp3`. Se o arquivo não estiver presente, a aplicação usa automaticamente um som de vaia sintetizado via Web Audio API.
