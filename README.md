# Jogo de Dados – Multiplayer Online

Jogo estilo Yahtzee com pixel art, salas de até 4 jogadores, comunicação em tempo real via WebSocket.

---

## Estrutura do Projeto

```
dice-game/
├── client/          # Frontend – Phaser.js + Vite
│   ├── src/
│   │   ├── main.js                  # Config do Phaser (canvas, escala, cenas)
│   │   ├── config.js                # Constantes: SERVER_URL, cores, categorias, ícones
│   │   ├── network/
│   │   │   └── SocketManager.js     # Singleton de conexão Socket.IO
│   │   └── scenes/
│   │       ├── BootScene.js         # Gera todos os sprites pixel art em runtime
│   │       ├── MenuScene.js         # Tela de nome + criar/entrar na sala
│   │       ├── LobbyScene.js        # Sala de espera (lista de jogadores, código)
│   │       └── GameScene.js         # Cena principal do jogo (dados, tabela, pontuação)
│   ├── index.html
│   ├── vite.config.js
│   ├── vercel.json
│   └── package.json
│
├── server/          # Backend – Node.js + Express + Socket.IO
│   ├── src/
│   │   ├── index.js                 # Servidor HTTP + Socket.IO
│   │   ├── events/
│   │   │   └── handlers.js          # Todos os eventos de socket (create, join, roll, score…)
│   │   └── game/
│   │       ├── Scoring.js           # Lógica pura de pontuação (11 categorias)
│   │       ├── Player.js            # Estado do jogador (nome, scores, total)
│   │       ├── GameState.js         # Máquina de estados (LOBBY→PLAYING→FINISHED)
│   │       └── Room.js              # Gerenciamento de sala (código 4 chars, max 4 jogadores)
│   ├── Dockerfile
│   └── package.json
│
└── README.md
```

---

## Como Funciona

### Frontend (Client)

**Tecnologias:** Phaser 3.80, Vite 5, Socket.IO Client 4.7

O jogo roda inteiramente no canvas do Phaser com pixel art gerado em código (nenhum asset externo além da fonte Google "Press Start 2P").

**Fluxo de cenas:**

1. **BootScene** – Gera todas as texturas: 6 faces de dado (64×64 com pontos), ícone de cadeado, botões (normal/hover/disabled), e 5 símbolos geométricos para categorias especiais (losango, quadrado, círculo, triângulo, estrela).

2. **MenuScene** – Jogador digita nome e pode:
   - **Criar Sala**: emite `create-room` → recebe `room-created` com código de 4 caracteres
   - **Entrar na Sala**: emite `join-room` com código → recebe `room-joined`
   - Inputs são DOM elements posicionados via `this.add.dom()` do Phaser

3. **LobbyScene** – Exibe código da sala, lista de jogadores (até 4), e botão "Iniciar" (só para o host). Escuta `room-updated` para atualizar a lista em tempo real.

4. **GameScene** – Cena principal:
   - **Tabela de pontuação** com ícones (dados 1-6 e símbolos geométricos), colunas por jogador
   - **Pontuações possíveis** aparecem em **dourado** na sua coluna após rolar (sem precisar hover)
   - **5 dados** clicáveis para travar/destravar, com animação de rolagem
   - **Botão de rolar** que mostra quantidade restante (3 por turno)
   - Layout 100% responsivo: `getLayout()` adapta todos os tamanhos para telas < 600px

**Variável de ambiente:**
- `VITE_SERVER_URL` – URL do servidor backend (default: `http://localhost:3000`)

### Backend (Server)

**Tecnologias:** Node.js 20, Express 4, Socket.IO 4.7

Arquitetura **server-authoritative**: todas as jogadas (dados, pontuação) são calculadas no servidor. O cliente nunca calcula pontos — apenas exibe.

**Classes de jogo:**

- **Room** – Cria código aleatório de 4 chars, gerencia lista de jogadores, referência ao GameState
- **Player** – Armazena nome, mapa de scores (11 categorias), calcula totalScore
- **GameState** – Controla: rodada atual, jogador da vez, estado dos dados (valores + travados), contagem de rolagens. Estados: LOBBY → PLAYING → FINISHED
- **Scoring** – Funções puras para calcular pontuação de cada categoria:
  - **Uns a Seis**: soma dos dados com o valor correspondente
  - **Trinca**: soma total se 3+ iguais
  - **Quadra**: soma total se 4+ iguais
  - **Full House**: 25 pontos (3+2 iguais)
  - **Sequência**: 40 pontos (5 consecutivos)
  - **5 Iguais**: 50 pontos (todos iguais)

**Eventos Socket.IO:**

| Evento (cliente → servidor) | Descrição |
|---|---|
| `create-room` | Cria sala, retorna código |
| `join-room` | Entra na sala pelo código |
| `start-game` | Host inicia o jogo (mín. 2 jogadores) |
| `roll-dice` | Rola dados não-travados |
| `toggle-lock` | Trava/destrava um dado |
| `choose-score` | Escolhe categoria para pontuar |

| Evento (servidor → cliente) | Descrição |
|---|---|
| `room-created` | Confirmação de sala criada |
| `room-joined` | Confirmação de entrada na sala |
| `room-updated` | Lista de jogadores atualizada |
| `game-started` | Jogo iniciou (com gameState completo) |
| `dice-rolled` | Resultado dos dados + pontuações possíveis |
| `dice-locked` | Estado de travamento atualizado |
| `score-updated` | Pontuação registrada de um jogador |
| `turn-changed` | Turno avançou (novo gameState) |
| `game-over` | Fim de jogo com ranking |
| `player-disconnected` | Jogador saiu |

**Variáveis de ambiente:**
- `PORT` – Porta do servidor (default: `3000`)
- `CORS_ORIGIN` – Origem permitida para CORS (default: `*`)

---

## Desenvolvimento Local

### Requisitos
- Node.js 20+
- npm

### Instalar dependências

```bash
cd server && npm install
cd ../client && npm install
```

### Rodar

Terminal 1 – Backend:
```bash
cd server
npm start
```

Terminal 2 – Frontend:
```bash
cd client
npm run dev
```

Acesse `http://localhost:5173` no navegador. Para testar multiplayer, abra em várias abas.

---

## Deploy

### Backend → Railway

1. Crie um projeto no [Railway](https://railway.app)
2. Conecte o repositório Git (ou faça deploy via CLI)
3. Aponte o **root directory** para `server/`
4. Railway detecta o Dockerfile automaticamente
5. Configure as variáveis de ambiente:
   - `PORT`: Railway define automaticamente
   - `CORS_ORIGIN`: URL do frontend (ex: `https://seu-jogo.vercel.app`)

O Dockerfile já está pronto:
```dockerfile
FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY src/ ./src/
EXPOSE 3000
CMD ["node", "src/index.js"]
```

### Frontend → Vercel

1. Crie um projeto no [Vercel](https://vercel.com)
2. Conecte o repositório Git
3. Aponte o **root directory** para `client/`
4. O `vercel.json` já está configurado:
   ```json
   {
     "buildCommand": "npm run build",
     "outputDirectory": "dist",
     "framework": null
   }
   ```
5. Configure a variável de ambiente:
   - `VITE_SERVER_URL`: URL do backend Railway (ex: `https://dice-game-server-production.up.railway.app`)

### Outras opções de deploy

O backend é qualquer servidor Node.js — funciona em Render, Fly.io, VPS com PM2, etc.
O frontend é HTML/JS estático após `npm run build` — funciona em qualquer host estático (Netlify, GitHub Pages, S3, etc).
