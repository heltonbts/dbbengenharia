---
name: verify
description: Como rodar e verificar o app de notas (Next.js + Prisma + Neon) de ponta a ponta.
---

# Verificar o app de notas

App Next.js 16 (App Router, Turbopack) com Prisma 7 + Postgres (Neon). Notas via server actions em `src/app/actions.ts` (createNote, updateNote, deleteNote), página SSR dinâmica em `/`.

## Subir

```bash
npm run dev > /tmp/dev.log 2>&1 &   # porta 3000; precisa de .env com DATABASE_URL/DIRECT_URL
curl -s http://localhost:3000 | grep "Criar uma nota"   # pronto quando responder
```

## Dirigir a superfície sem navegador (server actions via curl)

Os IDs das actions no dev (Turbopack) NÃO são os do `.next/server/server-reference-manifest.json` (esse pode ser stale do build de produção). Extraia dos chunks servidos:

```bash
curl -s http://localhost:3000 | grep -o '/_next/static/chunks/[^"]*\.js' | sort -u > chunks.txt
for c in $(cat chunks.txt); do curl -s "http://localhost:3000$c" | grep -oE '"[0-9a-f]{40,44}":\{"name":"[a-zA-Z]+"\}'; done
```

Invocar (o corpo é um array JSON com os argumentos da action):

```bash
curl -s -X POST http://localhost:3000/ \
  -H "Next-Action: <id>" \
  -H "Content-Type: text/plain;charset=UTF-8" \
  -H "Accept: text/x-component" \
  -H "Origin: http://localhost:3000" \
  --data '[{"title":"x","content":"y","color":"mint","pinned":true}]'
```

## Conferir estado

O estado das notas aparece no payload RSC embutido no HTML (JSON com aspas escapadas):

```bash
curl -s http://localhost:3000 | grep -oE '\\"id\\":\\"[a-z0-9]{20,}' | sort -u | wc -l   # contagem
curl -s http://localhost:3000 | grep -c "Título da nota"                                  # markup SSR
```

Seção "Fixadas" só renderiza se houver nota com pinned=true não arquivada.

## Fluxos que valem dirigir

criar → aparece na página; update (pinned/archived/color) → persiste no payload; delete → some; nota vazia (title/content em branco) → não cria; update de id inexistente → 500 Prisma P2025 (sem tratamento de erro — comportamento conhecido).

## Gotchas

- `npm run build` e `npm run dev` compartilham `.next/`; manifests podem ficar stale entre eles.
- Warning de SSL do driver pg no log é conhecido e inofensivo (Neon usa sslmode=require).
- Limpar notas de teste ao final (delete via action) — o banco é o Neon real.
