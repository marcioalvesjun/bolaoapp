# Bolão App

Aplicação para criar e gerenciar campanhas de bolão (ex: partidas da Copa do Mundo): usuários apostam em opções, o admin apura o resultado oficial e o prêmio é distribuído aos vencedores.

## Stack

| Camada | Tecnologia |
| --- | --- |
| Frontend | Vite + React + TypeScript + Tailwind CSS + React Router |
| Backend | Node + Express + TypeScript + Prisma ORM |
| Banco | PostgreSQL |
| Auth | JWT (access token) + bcrypt |
| Upload | Multer (armazenamento local em `backend/uploads`) |
| Testes | Vitest + Supertest (backend) / Vitest + React Testing Library (frontend) |

## Estrutura

```
bolaoapp/
├── backend/   # API Express + Prisma
└── frontend/  # SPA Vite + React
```

## Pré-requisitos

- Node.js >= 18
- Docker e Docker Compose instalados

## Subindo o banco de dados

```bash
docker compose up -d db
```

O PostgreSQL ficará disponível em `localhost:5432`.

- Usuário: `bolaoapp`
- Senha: `bolaoapp123`
- Banco: `bolaoapp`

## Setup

```bash
# instala dependências de todos os pacotes (workspaces)
npm install

# gera o Prisma Client (schema mínimo neste estágio)
npm run prisma:generate --workspace backend
```

## Variáveis de ambiente

Copie o `.env.example` do backend e ajuste conforme necessário:

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

## Rodando

```bash
# backend (http://localhost:3333) — GET /health responde 200
npm run dev:backend

# frontend (http://localhost:5173)
npm run dev:frontend
```

## Testes

```bash
# roda Vitest em ambos os pacotes
npm test

# individualmente
npm run test --workspace backend
npm run test --workspace frontend
```
