/* Roteiro de verificação E2E — requer dev server em localhost:3000. Roda com `npm run e2e`. */
import "dotenv/config";
import { chromium, type Page } from "playwright";

const BASE = "http://localhost:3000";
const SHOT = process.env.SHOT_DIR ?? "/tmp";
let step = 0;

function ok(msg: string) {
  step++;
  console.log(`${step}. ✅ ${msg}`);
}
function fail(msg: string): never {
  console.log(`${step + 1}. ❌ ${msg}`);
  process.exit(1);
}

async function login(page: Page, name: string, password = "1234") {
  await page.goto(`${BASE}/login`);
  await page.getByRole("button", { name }).click();
  await page.getByPlaceholder("Senha").fill(password);
  await page.getByRole("button", { name: "Entrar" }).click();
}

const browser = await chromium.launch();

// --- Sessão do Daniel ---
const daniel = await browser.newContext();
const pd = await daniel.newPage();

await login(pd, "Daniel", "senhaerrada");
await pd.getByText("Usuário ou senha inválidos").waitFor({ timeout: 5000 });
ok("senha errada → mensagem 'Usuário ou senha inválidos'");

await login(pd, "Daniel");
await pd.waitForURL(`${BASE}/`, { timeout: 10000 });
await pd.getByText("Daniel 👑").waitFor();
ok("login do Daniel → redireciona pra home, mostra 'Daniel 👑'");

// Criar tarefa para o Guilherme com checklist de 2 afazeres
await pd.getByText("Criar uma tarefa…").click();
await pd.getByPlaceholder("Título").fill("Revisar relatório [teste-e2e]");
const draft = pd.getByPlaceholder("Adicionar afazer (Enter)");
await draft.fill("Ler o documento");
await draft.press("Enter");
await draft.fill("Enviar comentários");
await draft.press("Enter");
await pd.getByLabel("Para:").selectOption({ label: "Guilherme" });
await pd.getByRole("button", { name: "Criar", exact: true }).click();
await pd.waitForTimeout(2000);
ok("Daniel criou tarefa para o Guilherme com 2 afazeres na checklist");

await pd.getByRole("button", { name: "Tarefas globais" }).click();
await pd.getByText("0/2").first().waitFor({ timeout: 10000 });
ok("aba global mostra o progresso '0/2' da checklist");

// Editar a tarefa pelo lápis + designar o 1º afazer para o Leonardo
const tcard = pd.locator("div.group", { hasText: "Revisar relatório [teste-e2e]" }).first();
await tcard.hover();
await tcard.getByTitle("Editar tarefa").click();
await pd.getByPlaceholder("Título").fill("Revisar relatório [teste-e2e] v2");
// 1ª linha de afazer do modal (o texto fica em <input>, então seleciona pela estrutura)
await pd
  .locator("li:has(select)")
  .first()
  .locator("select")
  .selectOption({ label: "Leonardo" });
await pd.waitForTimeout(1500);
await pd.getByRole("button", { name: "Fechar" }).click();
await pd.getByText("Revisar relatório [teste-e2e] v2").first().waitFor({ timeout: 10000 });
ok("editar tarefa pelo lápis → título atualizado e afazer designado ao Leonardo");

// --- Sessão do Leonardo: vê a tarefa por causa do afazer designado ---
const leo = await browser.newContext();
const pl = await leo.newPage();
await login(pl, "Leonardo");
await pl.waitForURL(`${BASE}/`, { timeout: 10000 });
const leoCard = pl.locator("div.group", { hasText: "Revisar relatório [teste-e2e]" }).first();
await leoCard.waitFor({ timeout: 10000 });
await leoCard.getByText("eu", { exact: true }).waitFor();
ok("Leonardo vê a tarefa em 'Minhas tarefas' com o chip 'eu' no afazer dele");

await pl.getByTitle("Notificações").click();
await pl.getByText("te designou o afazer").first().waitFor({ timeout: 10000 });
ok("Leonardo recebeu notificação de afazer designado");
await pl.keyboard.press("Escape");

// Filtro por pessoa (acompanhamento do chefe)
await pd.getByRole("button", { name: "Guilherme", exact: true }).click();
if (!(await pd.getByText("Revisar relatório [teste-e2e]").first().isVisible())) {
  fail("filtro 'Guilherme' escondeu a tarefa dele");
}
await pd.getByRole("button", { name: "David", exact: true }).click();
if (await pd.getByText("Revisar relatório [teste-e2e]").first().isVisible()) {
  fail("filtro 'David' ainda mostra tarefa do Guilherme");
}
await pd.getByRole("button", { name: "Todos", exact: true }).click();
ok("filtro por pessoa na aba global funciona (Guilherme mostra, David esconde)");

// Anotação pessoal do Daniel
await pd.getByRole("button", { name: "Anotações pessoais" }).click();
await pd.getByText("Criar uma nota…").click();
await pd.getByPlaceholder("Criar uma nota…").last().fill("Segredo do chefe [teste-e2e]");
await pd.getByRole("button", { name: "Fechar" }).click();
await pd.getByText("Segredo do chefe [teste-e2e]").waitFor({ timeout: 10000 });
ok("Daniel criou anotação pessoal");

// Editar a nota pelo botão de lápis
const ncard = pd.locator("div.group", { hasText: "Segredo do chefe [teste-e2e]" }).first();
await ncard.hover();
await ncard.getByTitle("Editar nota").click();
await pd.getByPlaceholder("Título").fill("Segredo editado [teste-e2e]");
await pd.getByRole("button", { name: "Fechar" }).click();
await pd.getByText("Segredo editado [teste-e2e]").waitFor({ timeout: 10000 });
ok("editar nota pelo lápis → título atualizado e salvo");

// --- Sessão do Guilherme (contexto separado = outro navegador) ---
const gui = await browser.newContext();
const pg = await gui.newPage();
await login(pg, "Guilherme");
await pg.waitForURL(`${BASE}/`, { timeout: 10000 });

const card = pg.locator("div.group", { hasText: "Revisar relatório [teste-e2e]" }).first();
await card.waitFor({ timeout: 10000 });
await card.getByText("Para mim").waitFor();
await card.getByText("Ler o documento").waitFor();
ok("Guilherme vê a tarefa com os afazeres em 'Minhas tarefas' como 'Para mim'");

// Notificação de tarefa atribuída
await pg.getByTitle("Notificações").click();
await pg.getByText("te atribuiu a tarefa").first().waitFor({ timeout: 10000 });
ok("Guilherme recebeu notificação 'Daniel te atribuiu a tarefa'");
await pg.mouse.click(10, 300);

// Marcar o primeiro afazer
await card.locator("ul button").first().click();
await pg.waitForTimeout(1500);
await card.getByText("1/2").waitFor({ timeout: 10000 });
if (!(await card.locator("ul span.line-through", { hasText: "Ler o documento" }).count())) {
  fail("afazer marcado não ficou riscado");
}
ok("Guilherme marcou 1 afazer → riscado e progresso '1/2'");

// Marcar o segundo afazer → tarefa conclui sozinha
await card.locator("ul button").nth(1).click();
await pg.waitForTimeout(1500);
await card.getByText("2/2").waitFor({ timeout: 10000 });
if (!(await card.locator("h3.line-through").count())) {
  fail("tarefa não foi concluída automaticamente com todos os afazeres marcados");
}
ok("todos os afazeres marcados → '2/2' e tarefa concluída automaticamente");

// Daniel acompanha: recarrega e vê o progresso do Guilherme
await pd.reload();
await pd.getByRole("button", { name: "Tarefas globais" }).click();
await pd.getByText("2/2").first().waitFor({ timeout: 10000 });
ok("Daniel vê '2/2' e a tarefa concluída na aba global (acompanhamento)");

// Notificação de conclusão para o criador
await pd.getByTitle("Notificações").click();
await pd.getByText("concluiu a tarefa").first().waitFor({ timeout: 10000 });
ok("Daniel recebeu notificação 'Guilherme concluiu a tarefa'");
await pd.mouse.click(10, 300);

// Privacidade: anotação do Daniel não pode aparecer
await pg.getByRole("button", { name: "Anotações pessoais" }).click();
const body = await pg.content();
if (body.includes("Segredo")) fail("anotação do Daniel vazou para o Guilherme!");
ok("anotação pessoal do Daniel NÃO aparece para o Guilherme");

// Screenshot da aba global do Daniel (visão de acompanhamento)
await pd.screenshot({ path: `${SHOT}/global.png`, fullPage: true });

// --- Limpeza: Daniel exclui todas as tarefas e notas de teste ---
await pd.waitForTimeout(500);
while (await pd.locator("div.group", { hasText: "[teste-e2e]" }).count()) {
  const c = pd.locator("div.group", { hasText: "[teste-e2e]" }).first();
  await c.hover();
  await c.getByTitle("Excluir tarefa").click();
  await pd.waitForTimeout(1500);
}
await pd.getByRole("button", { name: "Anotações pessoais" }).click();
await pd.waitForTimeout(500);
while (await pd.locator("div.group", { hasText: "[teste-e2e]" }).count()) {
  const note = pd.locator("div.group", { hasText: "[teste-e2e]" }).first();
  await note.hover();
  await note.getByTitle("Excluir nota").click();
  await pd.waitForTimeout(1500);
}
if (await pd.getByText("[teste-e2e]").count()) fail("sobrou item de teste");
ok("limpeza: tarefas e notas de teste excluídas");

// Logout
await pd.getByRole("button", { name: "Sair" }).click();
await pd.waitForURL(`${BASE}/login`, { timeout: 10000 });
ok("logout do Daniel → volta pro /login");

await browser.close();

// Limpa notificações geradas pelo teste direto no banco
const { PrismaPg } = await import("@prisma/adapter-pg");
const { PrismaClient } = await import("../src/generated/prisma/client.js");
const db = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }),
});
const wiped = await db.notification.deleteMany({
  where: { message: { contains: "[teste-e2e]" } },
});
await db.$disconnect();
ok(`limpeza: ${wiped.count} notificações de teste removidas`);

console.log("\nTudo passou ✔");
