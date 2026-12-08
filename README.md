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
  lib/          http.ts (fetch + refresh rotativo single-flight),
                tokens.ts, format.ts (moeda/data), errors.ts (code -> mensagem)
  types/        tipos comuns (Papel, Pagina<T>, Dinheiro...)
  components/   AppLayout e ui/ (PageHeader, EmptyState, Spinner)
  features/     um diretório por módulo da API, cada um com api.ts + páginas
    auth  usuarios  cardapio  estoque  comandas  caixa  financeiro  dashboard
public/         manifest.webmanifest e sw.js (PWA do celular + push)
```

## Rotas

- PC (logado), menu e rotas filtrados por papel:
  - `/comandas` (todos) — lista com abas/filtros, atendimento (lançar/editar/remover item), fechar com pagamentos divididos e cancelar
  - `/caixa` (admin, gerente, caixa) — abrir, sangria/suprimento, fechar com conferência, histórico
  - `/cardapio` (todos leem; admin/gerente editam) — produtos (com preço por tamanho), categorias, tamanhos, adicionais
  - `/estoque`, `/financeiro`, `/dashboard`, `/usuarios` (admin/gerente; criar/editar usuários só admin)
  - `/perfil` — trocar senha, sair de todos os dispositivos, estado do sistema (`/health` e `/ready`)

## Cobertura da API

Todas as rotas do briefing têm tela: auth, usuários, cardápio (CRUD + ativar/desativar + preços), estoque (insumos, movimentações, alertas, fichas técnicas), comandas (itens, fechar, cancelar), caixa, financeiro (categorias e lançamentos com baixar/cancelar), dashboard (9 consultas + exportação CSV/PDF), health/ready.

O design de referência (tokens, componentes e telas) está em `src/index.css` e `src/components/ui/kit.tsx`.
