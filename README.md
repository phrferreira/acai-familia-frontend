# Açaí Família — Frontend

React 19 + TypeScript + Vite, para a API em `acai-familia-backend` (contrato em `docs/briefing-front.md` do backend).

## Rodando

```bash
npm install
cp .env.example .env   # já vem um .env pronto para dev
npm run dev            # http://localhost:5173 (proxy /api -> http://localhost:8000)
```

O backend precisa estar de pé e, se não usar o proxy, ter a origem do front em `CORS_ORIGINS`.

## Estrutura

```
src/
  app/          App (providers), rotas (lazy) e menu por papel (nav.ts)
  lib/          http.ts (fetch + refresh rotativo single-flight), sse.ts (SSE com Bearer e reconexão),
                tokens.ts, format.ts (moeda/data), errors.ts (code -> mensagem)
  types/        tipos comuns (Papel, Pagina<T>, Dinheiro...)
  components/   AppLayout e ui/ (PageHeader, EmptyState, Spinner)
  features/     um diretório por módulo da API, cada um com api.ts + páginas
    auth  usuarios  cardapio  estoque  comandas  caixa  financeiro  dashboard  bot  dispositivos
public/         manifest.webmanifest e sw.js (PWA do celular + push)
```

## Rotas

- PC (logado): `/comandas`, `/caixa`, `/cardapio`, `/estoque`, `/financeiro`, `/dashboard`, `/bot`, `/celulares`, `/usuarios`, `/perfil` — menu e rotas filtrados por papel.
- Celular (sem login): `/parear?c=<codigo>` confirma o pareamento; `/m` lista pedidos abertos, SSE e push.

## Estado atual

Prontos: login/refresh/logout, guardas por papel, troca de senha, cliente HTTP, SSE, pareamento por QR (PC e celular), listas de comandas/usuários/estoque/financeiro, caixa atual.
Os `api.ts` de todos os módulos cobrem as rotas do briefing. Marcados com `TODO` nas páginas: formulários de criação/edição, tela de atendimento da comanda, fechamento com pagamentos, abertura/fechamento de caixa, gráficos do dashboard, painel do bot.
Alguns tipos (cardápio, estoque, financeiro, dashboard, bot) são aproximados: confira os schemas em `app/interfaces/http/schemas/` ou em `/docs` e ajuste.
