/* Roteiro de verificação E2E — roda com `npx tsx prisma/_verify.mts` e é apagado depois. */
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

// Criar tarefa para o Guilherme
await pd.getByText("Criar uma tarefa…").click();
await pd.getByPlaceholder("Título").fill("Revisar relatório [teste-e2e]");
await pd.getByPlaceholder("Descreva a tarefa…").fill("Tarefa criada pelo Daniel para o Guilherme");
await pd.locator("select").selectOption({ label: "Guilherme" });
await pd.getByRole("button", { name: "Criar", exact: true }).click();
await pd.waitForTimeout(2000);
// Criada a partir de "Minhas tarefas", mas atribuída ao Guilherme: NÃO deve aparecer aqui
if (await pd.getByText("Revisar relatório [teste-e2e]").isVisible()) {
  fail("tarefa do Guilherme apareceu em 'Minhas tarefas' do Daniel");
}
ok("tarefa atribuída ao Guilherme não aparece em 'Minhas tarefas' do Daniel");

await pd.getByRole("button", { name: "Tarefas globais" }).click();
await pd.getByText("Para Guilherme").first().waitFor({ timeout: 10000 });
ok("aba 'Tarefas globais' mostra a tarefa como 'Para Guilherme'");

// Anotação pessoal do Daniel
await pd.getByRole("button", { name: "Anotações pessoais" }).click();
await pd.getByText("Criar uma nota…").click();
await pd.getByPlaceholder("Criar uma nota…").last().fill("Segredo do chefe [teste-e2e]");
await pd.getByRole("button", { name: "Fechar" }).click();
await pd.getByText("Segredo do chefe [teste-e2e]").waitFor({ timeout: 10000 });
ok("Daniel criou anotação pessoal");

// --- Sessão do Guilherme (contexto separado = outro navegador) ---
const gui = await browser.newContext();
const pg = await gui.newPage();
await login(pg, "Guilherme");
await pg.waitForURL(`${BASE}/`, { timeout: 10000 });

await pg.getByText("Revisar relatório [teste-e2e]").first().waitFor({ timeout: 10000 });
await pg.getByText("Para mim").first().waitFor();
ok("Guilherme vê a tarefa em 'Minhas tarefas' como 'Para mim' (por Daniel)");

// Concluir a tarefa
await pg.getByTitle("Marcar como concluída").first().click();
await pg.waitForTimeout(1500);
const struck = await pg
  .locator("h3.line-through", { hasText: "Revisar relatório [teste-e2e]" })
  .count();
if (struck === 0) fail("tarefa não ficou riscada após concluir");
ok("Guilherme marcou como concluída → título riscado");

// Privacidade: anotação do Daniel não pode aparecer
await pg.getByRole("button", { name: "Anotações pessoais" }).click();
const body = await pg.content();
if (body.includes("Segredo do chefe")) fail("anotação do Daniel vazou para o Guilherme!");
ok("anotação pessoal do Daniel NÃO aparece para o Guilherme");

// Screenshot da aba global do Guilherme
await pg.getByRole("button", { name: "Tarefas globais" }).click();
await pg.waitForTimeout(500);
await pg.screenshot({ path: `${SHOT}/global.png`, fullPage: true });

// --- Limpeza: Daniel exclui todas as tarefas e notas de teste ---
await pd.getByRole("button", { name: "Tarefas globais" }).click();
await pd.waitForTimeout(500);
while (await pd.locator("div.group", { hasText: "[teste-e2e]" }).count()) {
  const card = pd.locator("div.group", { hasText: "[teste-e2e]" }).first();
  await card.hover();
  await card.getByTitle("Excluir tarefa").click();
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
console.log("\nTudo passou ✔");
