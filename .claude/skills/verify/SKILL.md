---
name: verify
description: Como rodar e verificar o app de tarefas (Next.js + Prisma + Neon, login de 4 usuários) de ponta a ponta.
---

# Verificar o app de tarefas

App Next.js 16 (App Router, Turbopack) com Prisma 7 + Postgres (Neon) e auth própria (JWT em cookie `session`, jose + bcryptjs). Usuários seed: daniel (ADMIN 👑), leonardo, guilherme, david — senha `1234`. Quatro abas: Minhas tarefas / Tarefas globais / Calendário / Anotações pessoais. Server actions em `src/app/actions.ts`.

## Subir

```bash
npm run dev > /tmp/dev.log 2>&1 &   # porta 3000; precisa de .env (DATABASE_URL, DIRECT_URL, SESSION_SECRET)
curl -s http://localhost:3000/login | grep "Quem é você"   # pronto
# porta ocupada? PORT=3010 npm run dev  e  BASE=http://localhost:3010 npm run e2e
```

## Verificação preferida: Playwright headless

Playwright + chromium headless já estão instalados (devDependency). Roteiro pronto:

```bash
npm run e2e   # roda scripts/e2e-check.mts contra localhost:3000
```

Cobre: senha errada, login, criar tarefa atribuída a outro usuário, filtro "Minhas tarefas" vs "Tarefas globais", concluir tarefa (riscado), marcadores (criar do card, filtrar, excluir no gerenciador), prazo + aba Calendário, "ver mais" da descrição, arrastar card pela alça (com persistência), privacidade das anotações entre dois contextos de navegador, limpeza dos dados de teste (marcados com `[teste-e2e]`) e logout. Screenshot em `$SHOT_DIR/global.png`. `BASE` escolhe a URL.

Gotcha do roteiro: tarefa criada na aba "Minhas tarefas" mas atribuída a outra pessoa NÃO aparece na aba atual — conferir na aba global.

## Fallback sem navegador (curl)

- `GET /` sem cookie → 307 para `/login`.
- Server actions via curl: os IDs no dev (Turbopack) NÃO são os do `.next/server/server-reference-manifest.json` (stale do build). Extrair dos chunks servidos:
  ```bash
  for c in $(curl -s http://localhost:3000/login | grep -o '/_next/static/chunks/[^"]*\.js' | sort -u); do
    curl -s "http://localhost:3000$c" | grep -oE '"[0-9a-f]{40,44}":\{"name":"[a-zA-Z]+"\}'; done
  ```
- Actions com args JSON simples funcionam com `POST / -H "Next-Action: <id>" -H "Content-Type: text/plain;charset=UTF-8" --data '[...args]'`.
- **Não funciona**: invocar a action de `login` (useActionState + FormData) via curl — o encoding multipart do React não é trivial de reproduzir (tentado e falhou; os campos chegam vazios). Use Playwright para fluxos com formulário.

## Gotchas

- Arrastar card no Playwright: a alça só entrega o card depois de passar do **meio** do card vizinho (regra anti-oscilação), o arrasto não rola a página sozinho (`scrollIntoView({block:"center"})` antes) e reordenar renumera o quadro no banco — espere o "Salvando…" sumir antes de recarregar.
- Card concluído tem conteúdo com `opacity-60`, que cria contexto de empilhamento: botões flutuantes (alça, alfinete) precisam de `z-10` para continuarem clicáveis.

- As abas trocam por clique instantaneamente, mas o arrasto estilo canvas e as setas ← → animam por 300ms; durante a animação os DOIS painéis coexistem no DOM — locators estritos (`getByText`) podem resolver 2 elementos. Depois de arrastar/usar setas, espere ~600ms antes de localizar conteúdo.
- `npm run build` e `npm run dev` compartilham `.next/`; rode um de cada vez e reinicie o dev depois de um build.
- Warning de SSL do driver pg no log é conhecido e inofensivo.
- O banco é o Neon real — sempre limpar dados de teste (o roteiro já limpa o que tem `[teste-e2e]`).
- Erros de banco não tratados (ex.: update de id inexistente) viram 500 — comportamento conhecido.
