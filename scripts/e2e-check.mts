/* Roteiro de verificação E2E — requer dev server (BASE, padrão localhost:3000). Roda com `npm run e2e`. */
import "dotenv/config";
import { chromium, type Page } from "playwright";

const BASE = process.env.BASE ?? "http://localhost:3000";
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

/** O pop-up de novidades abre uma vez por navegador e tapa o quadro. */
async function fecharNovidades(page: Page) {
  await page
    .getByRole("dialog", { name: "Novidades" })
    .getByRole("button", { name: "Entendi" })
    .click({ timeout: 10000 })
    .catch(() => {});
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

// Pop-up de novidades da versão: abre sozinho no primeiro acesso de cada navegador
const novidades = pd.getByRole("dialog", { name: "Novidades" });
await novidades.waitFor({ timeout: 10000 });
await novidades.getByRole("heading", { name: "Marcadores" }).waitFor();
await fecharNovidades(pd);
await novidades.waitFor({ state: "hidden", timeout: 5000 });
await pd.reload();
await pd.waitForTimeout(1500);
if (await pd.getByRole("dialog", { name: "Novidades" }).count()) {
  fail("pop-up de novidades voltou depois de fechado");
}
await pd.getByTitle("Ver as novidades do quadro").click();
await pd.getByRole("dialog", { name: "Novidades" }).waitFor({ timeout: 5000 });
await pd.keyboard.press("Escape");
await pd.waitForTimeout(300);
ok("pop-up de novidades: abre no primeiro acesso, some depois de visto e volta pelo ✨");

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
await pd.locator("li:has(select)").first().locator("select").selectOption({ label: "Leonardo" });
await pd.waitForTimeout(1500);
await pd.getByRole("button", { name: "Fechar" }).click();
await pd.getByText("Revisar relatório [teste-e2e] v2").first().waitFor({ timeout: 10000 });
ok("editar tarefa pelo lápis → título atualizado e afazer designado ao Leonardo");

// --- Sessão do Leonardo: vê a tarefa por causa do afazer designado ---
const leo = await browser.newContext();
const pl = await leo.newPage();
await login(pl, "Leonardo");
await pl.waitForURL(`${BASE}/`, { timeout: 10000 });
await fecharNovidades(pl);
const leoCard = pl.locator("div.group", { hasText: "Revisar relatório [teste-e2e]" }).first();
await leoCard.waitFor({ timeout: 10000 });
await leoCard.getByText("eu", { exact: true }).waitFor();
ok("Leonardo vê a tarefa em 'Minhas tarefas' com o chip 'eu' no afazer dele");

await pl.getByTitle("Notificações").click();
await pl.getByText("te designou o afazer").first().waitFor({ timeout: 10000 });
ok("Leonardo recebeu notificação de afazer designado");
await pl.keyboard.press("Escape");

// Leonardo marca o afazer designado a ele (na aba dele só o item dele aparece)
await leoCard.locator("ul button").first().click();
await pl.waitForTimeout(1500);
await leoCard.getByText("1/1").waitFor({ timeout: 10000 });
ok("Leonardo marcou o afazer designado a ele");

// Filtro por pessoa (acompanhamento do chefe)
await pd.getByRole("button", { name: "Guilherme", exact: true }).click();
if (!(await pd.getByText("Revisar relatório [teste-e2e]").first().isVisible())) {
  fail("filtro 'Guilherme' escondeu a tarefa dele");
}
await pd.getByRole("button", { name: "David", exact: true }).click();
if (await pd.getByText("Revisar relatório [teste-e2e]").first().isVisible()) {
  fail("filtro 'David' ainda mostra tarefa do Guilherme");
}
await pd.getByRole("button", { name: "Todas as pessoas" }).click();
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
await fecharNovidades(pg);

const card = pg.locator("div.group", { hasText: "Revisar relatório [teste-e2e]" }).first();
await card.waitFor({ timeout: 10000 });
await card.getByText("Para mim").waitFor();
await card.getByText("Enviar comentários").waitFor();
ok("Guilherme vê a tarefa em 'Minhas tarefas' como 'Para mim' com o afazer dele");

// Notificação de tarefa atribuída
await pg.getByTitle("Notificações").click();
await pg.getByText("te atribuiu a tarefa").first().waitFor({ timeout: 10000 });
ok("Guilherme recebeu notificação 'Daniel te atribuiu a tarefa'");
await pg.mouse.click(10, 300);

// Na aba global o afazer do Leonardo aparece, mas travado para o Guilherme
await pg.getByRole("button", { name: "Tarefas globais" }).click();
const gcard = pg.locator("div.group", { hasText: "Revisar relatório [teste-e2e]" }).first();
await gcard.getByText("Ler o documento").waitFor({ timeout: 10000 });
const leoRowCheck = gcard.locator("li", { hasText: "Ler o documento" }).locator("button").first();
if (!(await leoRowCheck.isDisabled())) {
  fail("Guilherme conseguiria marcar o afazer do Leonardo");
}
ok("afazer do Leonardo aparece desabilitado para o Guilherme (permissão)");

// Guilherme marca o afazer dele → tarefa conclui sozinha (o do Leonardo já foi)
await gcard.locator("li", { hasText: "Enviar comentários" }).locator("button").first().click();
await pg.waitForTimeout(1500);
await gcard.getByText("2/2").waitFor({ timeout: 10000 });
if (!(await gcard.locator("h3.line-through").count())) {
  fail("tarefa não foi concluída automaticamente com todos os afazeres marcados");
}
ok("Guilherme marcou o afazer dele → '2/2' e tarefa concluída automaticamente");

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

// Tarefa global SEM responsável → designar depois → aparece no pessoal
await pd.getByText("Criar uma tarefa…").click();
await pd.getByPlaceholder("Título").fill("Tarefa do quadro [teste-e2e]");
await pd.getByRole("button", { name: "Criar", exact: true }).click();
const freeCard = pd.locator("div.group", { hasText: "Tarefa do quadro [teste-e2e]" }).first();
await freeCard.waitFor({ timeout: 10000 });
await freeCard.getByText("Sem responsável").waitFor();
ok("tarefa criada na global sem responsável → chip 'Sem responsável'");

await pd.getByRole("button", { name: "Minhas tarefas" }).click();
if (await pd.getByText("Tarefa do quadro [teste-e2e]").isVisible()) {
  fail("tarefa sem responsável apareceu em 'Minhas tarefas' do Daniel");
}
ok("tarefa sem responsável não aparece no workspace de ninguém");

// Funcionário não tem controles de edição numa tarefa que não é dele
await pg.reload();
await pg.getByRole("button", { name: "Tarefas globais" }).click();
const freeCardG = pg.locator("div.group", { hasText: "Tarefa do quadro [teste-e2e]" }).first();
await freeCardG.waitFor({ timeout: 10000 });
await freeCardG.hover();
if (await freeCardG.getByTitle("Excluir tarefa").count()) {
  fail("Guilherme vê botão de excluir em tarefa que não é dele");
}
if (!(await freeCardG.getByTitle("Ver tarefa").count())) {
  fail("botão de ver tarefa (lápis) não apareceu para o Guilherme");
}
ok("tarefa sem responsável: Guilherme só visualiza (sem editar/excluir)");

// Designa ao Guilherme pelo modal
await pd.getByRole("button", { name: "Tarefas globais" }).click();
await freeCard.hover();
await freeCard.getByTitle("Editar tarefa").click();
await pd.getByLabel("Para:").selectOption({ label: "Guilherme" });
await pd.getByRole("button", { name: "Fechar" }).click();
// Escopado ao card certo: outro card de teste também diz "Para Guilherme".
await freeCard.getByText("Para Guilherme").waitFor({ timeout: 10000 });
await pg.reload();
await pg.getByText("Tarefa do quadro [teste-e2e]").first().waitFor({ timeout: 10000 });
ok("designada ao Guilherme depois → apareceu em 'Minhas tarefas' dele");

// --- Marcadores, prazo/calendário, descrição completa e mover card ---

// Marcador criado na hora pelo Daniel, direto do card
await pd.getByRole("button", { name: "Tarefas globais" }).click();
await freeCard.hover();
await freeCard.getByTitle("Marcadores").click();
const labelDraft = pd.getByPlaceholder("Novo marcador (Enter)");
await labelDraft.fill("Aguardando IQUAMA [teste-e2e]");
await labelDraft.press("Enter");
// O chip no card é o único com o botão de tirar o marcador (a lista do pop-up não tem).
await freeCard.getByTitle('Tirar "Aguardando IQUAMA [teste-e2e]"').waitFor({ timeout: 10000 });
ok("Daniel criou um marcador na hora e ele grudou no card");

// Prazo + descrição longa pelo modal
const now = new Date();
const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
const dueDay = Math.min(now.getDate() + 3, lastDay);
const due = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(dueDay).padStart(2, "0")}`;
const dueChip = `${String(dueDay).padStart(2, "0")}/${String(now.getMonth() + 1).padStart(2, "0")}`;

await freeCard.getByTitle("Editar tarefa").click();
await pd
  .getByPlaceholder("Descrição (opcional)")
  .fill(Array.from({ length: 14 }, (_, i) => `Linha ${i} da descrição comprida`).join("\n"));
await pd.getByRole("dialog").getByLabel("Prazo", { exact: true }).fill(due);
await pd.getByRole("button", { name: "Fechar" }).click();
await freeCard.getByText(dueChip).waitFor({ timeout: 10000 });
ok(`prazo ${dueChip} salvo no modal e chip aparece no card`);

// Descrição completa: "ver mais" cresce o card
const verMais = freeCard.getByRole("button", { name: "ver mais" });
await verMais.waitFor({ timeout: 10000 });
const hBefore = (await freeCard.boundingBox())!.height;
await verMais.click();
await pd.waitForTimeout(300);
const hAfter = (await freeCard.boundingBox())!.height;
if (hAfter <= hBefore) fail(`'ver mais' não expandiu a descrição (${hBefore} → ${hAfter})`);
await freeCard.getByRole("button", { name: "ver menos" }).click();
ok("descrição comprida abre inteira com 'ver mais' e volta com 'ver menos'");

// Mover post-it: arrastar pela alça e conferir que a ordem persiste
const titles = async () =>
  (
    await pd
      .locator("[data-card-id]")
      .evaluateAll((els) => els.map((e) => (e as HTMLElement).innerText.split("\n")[0]))
  ).filter((t) => t.includes("[teste-e2e]"));
const orderBefore = await titles();
if (orderBefore.length < 2) fail(`esperava 2 cards de teste para arrastar, achei ${orderBefore}`);
const dragged = pd.locator("div.group", { hasText: orderBefore[1] }).first();
const dropTarget = pd.locator("div.group", { hasText: orderBefore[0] }).first();
// Deixa o card de destino centralizado: arrastar não rola a página sozinho, e a
// troca só vale depois de passar do meio do card vizinho.
await dropTarget.evaluate((el) => el.scrollIntoView({ block: "center" }));
await pd.waitForTimeout(400);
const hb = (await dragged.getByTitle("Arrastar para mover o card").boundingBox())!;
const tb = (await dropTarget.boundingBox())!;
await pd.mouse.move(hb.x + hb.width / 2, hb.y + hb.height / 2);
await pd.mouse.down();
await pd.mouse.move(tb.x + tb.width / 2, tb.y + tb.height * 0.6, { steps: 15 });
await pd.mouse.move(tb.x + tb.width / 2, tb.y + tb.height * 0.3, { steps: 10 });
await pd.mouse.up();
// Espera o "Salvando…" sumir: reordenar renumera o quadro no banco e leva mais de 1s.
await pd.getByText("Salvando…").waitFor({ state: "hidden", timeout: 30000 });
await pd.waitForTimeout(500);
await pd.reload();
await pd.getByRole("button", { name: "Tarefas globais" }).click();
await pd.waitForTimeout(1000);
const orderAfter = await titles();
if (orderAfter[0] !== orderBefore[1]) {
  fail(`arrastar não reordenou/persistiu: antes ${orderBefore} / depois ${orderAfter}`);
}
ok("card movido pela alça de arrastar e a ordem nova persistiu depois do reload");

// Filtro por marcador
await pd.getByRole("button", { name: "Aguardando IQUAMA [teste-e2e]" }).first().click();
await pd.waitForTimeout(800);
if (await pd.locator("div.group", { hasText: "Revisar relatório [teste-e2e]" }).count()) {
  fail("filtro por marcador não escondeu a tarefa sem marcador");
}
ok("filtro por marcador mostra só as tarefas marcadas");
await pd.getByRole("button", { name: "Todos os marcadores" }).first().click();
await pd.waitForTimeout(500);

// Calendário: a tarefa cai no dia do prazo e clicar nela abre o modal
await pd.getByRole("button", { name: "Calendário" }).click();
await pd.waitForTimeout(800);
const calChip = pd.getByRole("button", { name: /Tarefa do quadro \[teste-e2e\]/ }).first();
await calChip.waitFor({ timeout: 10000 });
ok("aba Calendário mostra a tarefa no dia do prazo");
await calChip.click();
await pd.getByRole("dialog").getByLabel("Prazo", { exact: true }).waitFor({ timeout: 10000 });
await pd.getByRole("button", { name: "Fechar" }).click();
await pd.waitForTimeout(800);
ok("clicar na tarefa dentro do calendário abre a tarefa");

// Funcionário não gerencia marcadores
await pg.reload();
await pg.getByRole("button", { name: "Tarefas globais" }).click();
await pg.waitForTimeout(800);
if (await pg.getByRole("button", { name: "gerenciar" }).count()) {
  fail("Guilherme está vendo o botão de gerenciar marcadores");
}
ok("funcionário não vê 'gerenciar marcadores' (só o Daniel)");

// Privacidade: anotação do Daniel não pode aparecer
await pg.getByRole("button", { name: "Anotações pessoais" }).click();
const body = await pg.content();
if (body.includes("Segredo")) fail("anotação do Daniel vazou para o Guilherme!");
ok("anotação pessoal do Daniel NÃO aparece para o Guilherme");

// Screenshot da aba global do Daniel (visão de acompanhamento)
await pd.screenshot({ path: `${SHOT}/global.png`, fullPage: true });

// --- Limpeza: Daniel exclui marcador, tarefas e notas de teste ---
await pd.getByRole("button", { name: "Tarefas globais" }).click();
await pd.waitForTimeout(500);
await pd.getByRole("button", { name: "gerenciar" }).first().click();
// O primeiro clique pede confirmação e o botão troca de título.
await pd
  .getByRole("dialog")
  .getByTitle(/Excluir "Aguardando IQUAMA \[teste-e2e\]"/)
  .click();
await pd.getByRole("dialog").getByTitle("Clique de novo para excluir").click();
await pd.waitForTimeout(1500);
await pd.getByRole("dialog").getByTitle("Fechar").click();
if (await pd.getByRole("button", { name: "Aguardando IQUAMA [teste-e2e]" }).count()) {
  fail("marcador de teste não foi excluído");
}
ok("marcador excluído pelo gerenciador (confirmação em dois cliques)");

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
const wipedLabels = await db.label.deleteMany({ where: { name: { contains: "[teste-e2e]" } } });
await db.$disconnect();
ok(`limpeza: ${wiped.count} notificações e ${wipedLabels.count} marcadores de teste removidos`);

console.log("\nTudo passou ✔");
