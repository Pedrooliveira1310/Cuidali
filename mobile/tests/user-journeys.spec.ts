import { readFile } from "node:fs/promises";
import { expect, test as base, type Page } from "@playwright/test";
import { advanceTo } from "./elder-steps";

const test = base.extend<{ demo: Page }>({
  demo: async ({ page }, use) => {
    const writes: string[] = [];
    const errors: string[] = [];
    page.on("request", request => {
      if (["POST", "PUT", "PATCH", "DELETE"].includes(request.method()))
        writes.push(new URL(request.url()).pathname);
    });
    page.on("pageerror", error => errors.push(error.message));
    await use(page);
    expect(writes, "A demonstração não grava no servidor").toEqual([]);
    expect(errors, "Erros de JavaScript durante o uso").toEqual([]);
  },
});

const button = (page: Page, name: string | RegExp) =>
  page.getByRole("button", { name, exact: typeof name === "string" });
const tab = (page: Page, name: string) => page.getByRole("tab", { name, exact: true });
const text = (page: Page, value: string | RegExp) =>
  page.getByText(value, { exact: typeof value === "string" });
const field = (page: Page, label: string) => page.getByLabel(label, { exact: true });
const today = () => new Intl.DateTimeFormat("sv-SE", {
  timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit",
}).format(new Date());

async function start(page: Page, role = "Pessoa idosa") {
  await page.goto("/");
  await button(page, role).click();
}

async function elderCare(page: Page, section: string) {
  await tab(page, "Idoso").click();
  await button(page, section).click();
}

async function fillSteps(page: Page, entries: Record<string, string>) {
  for (const [label, value] of Object.entries(entries))
    await (await advanceTo(page, field(page, label))).fill(value);
}

async function confirm(page: Page, action: string | RegExp, accept = true) {
  const handled = page.waitForEvent("dialog").then(dialog => accept ? dialog.accept() : dialog.dismiss());
  await Promise.all([handled, button(page, action).click()]);
}

test("@uso-publico rotina, aviso de bem-estar e confirmação pelo assistente", async ({ demo: page }) => {
  await start(page);
  await expect(text(page, "1 de 2 doses confirmadas")).toBeVisible();
  await button(page, "Estou bem hoje").click();
  await expect(button(page, "✓ Aviso enviado")).toBeDisabled();
  await tab(page, "Assistente").click();
  const input = field(page, "Mensagem para o assistente");
  await input.pressSequentially("Já tomei meu remédio");
  await button(page, "Enviar").click();
  await expect(text(page, /Doses sem confirmação: Metformina/)).toBeVisible();
  await confirm(page, /Confirmar Metformina/, false);
  await expect(button(page, /Confirmar Metformina/)).toBeVisible();
  await confirm(page, /Confirmar Metformina/);
  await expect(text(page, "Dose confirmada.")).toBeVisible();
  await button(page, "Fechar assistente").click();
  await expect(text(page, "2 de 2 doses confirmadas")).toBeVisible();
  await page.reload();
  await expect(text(page, "2 de 2 doses confirmadas")).toBeVisible();
  await tab(page, "Assistente").click();
  await expect(text(page, "Já tomei meu remédio")).toBeVisible();
  await input.fill("Onde vejo minhas consultas?");
  await button(page, "Enviar").click();
  await button(page, "Abrir Consultas").click();
  await expect(page.getByRole("heading", { name: "Consultas", exact: true })).toBeVisible();
});

test("@uso-publico pessoa idosa vê alterações do cuidador e mantém conversa privada", async ({ demo: page }) => {
  await start(page);
  await tab(page, "Assistente").click();
  await field(page, "Mensagem para o assistente").fill("Pergunta particular da Maria");
  await button(page, "Enviar").click();
  await expect(text(page, "Pergunta particular da Maria")).toBeVisible();
  await button(page, "Fechar assistente").click();
  await tab(page, "Idoso").click();
  await button(page, "Ver como cuidador").click();
  await tab(page, "Assistente").click();
  await expect(text(page, "Pergunta particular da Maria")).toHaveCount(0);
  await field(page, "Mensagem para o assistente").fill("Pergunta particular da Ana");
  await button(page, "Enviar").click();
  await expect(text(page, "Pergunta particular da Ana")).toBeVisible();
  await button(page, "Fechar assistente").click();
  await tab(page, "Cuidados").click();
  await button(page, "Medicamentos").click();
  await page.getByTestId("care-record").filter({hasText:"Losartana"})
    .getByRole("button",{name:"Editar",exact:true}).click();
  await field(page, "Dosagem").fill("Dose de demonstração");
  await button(page, "Salvar").click();
  await expect(text(page, "Medicamento salvo.")).toBeVisible();
  await button(page, "Ver como pessoa idosa").click();
  await elderCare(page, "Alterações no cuidado");
  await expect(text(page, "Medicamento salvo · Losartana")).toBeVisible();
  await expect(text(page, /Ana Silva ·/)).toBeVisible();
  await expect(text(page, /Dosagem alterada de 50 mg para Dose de demonstração/)).toBeVisible();
  await tab(page, "Assistente").click();
  await expect(text(page, "Pergunta particular da Maria")).toBeVisible();
  await expect(text(page, "Pergunta particular da Ana")).toHaveCount(0);
});

test("@uso-publico medicamento com dois horários, edição e cancelamento da desativação", async ({ demo: page }) => {
  await start(page);
  await elderCare(page, "Medicamentos");
  await button(page, "Adicionar medicamento").click();
  await fillSteps(page, { Medicamento: "Remédio de ensaio", Dosagem: "Dose fictícia", "Horário 1": "19:45" });
  await button(page, "Adicionar horário").click();
  await button(page, "Próximo").first().click();
  await field(page, "Horário 2").fill("22:10");
  await fillSteps(page, { "Início do uso": today(), "Fim do uso": "2099-12-31" });
  await (await advanceTo(page, button(page, "Salvar"))).click();
  await expect(text(page, "Medicamento salvo.")).toBeVisible();
  await advanceTo(page, text(page, "Remédio de ensaio"));
  const record = page.getByTestId("care-record").filter({hasText:"Remédio de ensaio"});
  await expect(text(page, /Horários: 19:45, 22:10/)).toBeVisible();
  await record.getByRole("button",{name:"Editar",exact:true}).click();
  await fillSteps(page, { Dosagem: "Dose fictícia revisada" });
  await (await advanceTo(page, button(page, "Salvar"))).click();
  await advanceTo(page, text(page, "Remédio de ensaio"));
  await expect(text(page, /Dose fictícia revisada · Ativo/)).toBeVisible();
  const deactivate = record.getByRole("button",{name:"Desativar",exact:true});
  page.once("dialog", dialog => dialog.dismiss());
  await deactivate.click();
  await expect(text(page, /Dose fictícia revisada · Ativo/)).toBeVisible();
  page.once("dialog", dialog => dialog.accept());
  await deactivate.click();
  await expect(text(page, /Dose fictícia revisada · Desativado/)).toBeVisible();
});

test("@uso-publico consulta aparece no calendário e pode ser cancelada na demonstração", async ({ demo: page }) => {
  await start(page);
  await elderCare(page, "Consultas");
  await button(page, "Adicionar consulta").click();
  await fillSteps(page, {
    "Médico(a)": "Dra. Consulta de ensaio", Especialidade: "Clínica geral",
    "Data e hora (São Paulo)": today() + "T23:45", Local: "Sala de ensaio",
  });
  await (await advanceTo(page, button(page, "Salvar"))).click();
  await expect(text(page, "Consulta salva.")).toBeVisible();
  await tab(page, "Início").click();
  await button(page, "Abrir calendário").click();
  await expect(page.getByTestId("elder-calendar")).toBeVisible();
  await advanceTo(page, text(page, "Dra. Consulta de ensaio"));
  await button(page, "Gerenciar consultas").click();
  await advanceTo(page, text(page, "Dra. Consulta de ensaio"));
  const record = page.getByTestId("care-record").filter({hasText:"Dra. Consulta de ensaio"});
  page.once("dialog", dialog => dialog.accept());
  await record.getByRole("button",{name:"Cancelar consulta",exact:true}).click();
  await expect(text(page, "Cancelada")).toBeVisible();
  await tab(page, "Início").click();
  await button(page, "Abrir calendário").click();
  await expect(text(page, "Dra. Consulta de ensaio")).toHaveCount(0);
});

test("@uso-publico contato principal, SOS simulado e atendimento com troca de perfil", async ({ demo: page }) => {
  await start(page);
  await elderCare(page, "Contatos");
  await button(page, "Adicionar contato").click();
  await fillSteps(page, {
    "Nome do contato": "Contato de ensaio", "Telefone com DDD": "11900000000", Parentesco: "Amiga",
  });
  await (await advanceTo(page, button(page, "Salvar"))).click();
  await advanceTo(page, text(page, "Contato de ensaio"));
  await button(page, "Usar no SOS").click();
  await expect(text(page, /Contato principal do SOS/)).toBeVisible();
  await tab(page, "SOS").click();
  await button(page, "Ligar para Contato de ensaio").click();
  await expect(text(page, "Ligação simulada na demonstração.")).toBeVisible();
  await confirm(page, /SOS: pedir ajuda a Contato de ensaio/);
  await expect(text(page, "Pedido registrado na demonstração.")).toBeVisible();
  const latestRequest = page.getByTestId("latest-help-request");
  await expect(latestRequest.getByText("Aguardando cuidador",{exact:true})).toBeVisible();
  await elderCare(page, "Ver como cuidador");
  await expect(tab(page, "SOS")).toHaveCount(0);
  const priority = button(page, "Pedido de ajuda aguardando. Ver alertas");
  await expect(priority).toBeInViewport();
  await priority.click();
  const item = page.getByTestId("care-alert").filter({ hasText: "Pedido de ajuda" }).first();
  await item.getByRole("button", { name: "Vou acompanhar", exact: true }).click();
  await expect(item.getByText("Acompanhado por Ana Silva")).toBeVisible();
  const dialog = page.waitForEvent("dialog").then(dialog => dialog.accept());
  await Promise.all([dialog, item.getByRole("button", { name: "Concluir atendimento", exact: true }).click()]);
  await expect(item.getByText("Concluído", { exact: true })).toBeVisible();
  await button(page, "Ver como pessoa idosa").click();
  await tab(page, "SOS").click();
  await expect(latestRequest.getByText("Concluído",{exact:true})).toBeVisible();
  await expect(latestRequest.getByText("Acompanhado por Ana Silva",{exact:true})).toBeVisible();
  await button(page, "Meus pedidos de ajuda").click();
  await advanceTo(page, text(page, "Concluído"));
});

test("@uso-publico observação em dois pontos e exportação do histórico do cuidador", async ({ demo: page }) => {
  await start(page);
  await elderCare(page, "Dores");
  await button(page, "Registrar uma dor").click();
  const map = page.getByTestId("pain-body-map");
  await map.getByRole("button", { name: "Abdômen", exact: true }).click();
  await button(page, "Costas").click();
  await map.getByRole("button", { name: "Lombar", exact: true }).click();
  await (await advanceTo(page, button(page, "4"))).click();
  await fillSteps(page, { Observação: "Relato de ensaio ao levantar." });
  await button(page, "Voltar · Voltar ao corpo").click();
  await expect(await advanceTo(page,field(page,"Observação"))).toHaveValue("Relato de ensaio ao levantar.");
  await button(page, "Salvar registro de dor").click();
  await expect(text(page, "Dores registradas na demonstração.")).toBeVisible();
  await elderCare(page, "Ver como cuidador");
  await tab(page, "Cuidados").click();
  await button(page, "Histórico de cuidados").click();
  await tab(page, "Dores").click();
  await field(page, "Buscar no histórico").fill("levantar");
  await expect(page.getByRole("heading", { name: "Registros recentes · 2" })).toBeVisible();
  const handle = page.waitForEvent("download");
  await button(page, "Exportar histórico").click();
  const download = await handle;
  expect(download.suggestedFilename()).toBe("cuidali-historico.csv");
  const csv = await readFile((await download.path())!, "utf8");
  expect(csv).toContain("Relato de ensaio ao levantar.");
  expect(csv).toContain("Lombar");
  expect(csv).toContain("Abdômen");
  expect(csv).not.toContain("Losartana");
});

test("@uso-publico vínculo removido, código inválido e vinculação refeita", async ({ demo: page }) => {
  await start(page);
  await elderCare(page, "Vínculos");
  await button(page, "Gerar código por 10 minutos").click();
  await button(page, "Revogar código").click();
  await expect(text(page, "Código revogado.")).toBeVisible();
  await button(page, "Gerar código por 10 minutos").click();
  const code = await text(page, /^[A-F0-9]{12}$/).innerText();
  await advanceTo(page, button(page, "Remover vínculo"));
  await confirm(page, "Remover vínculo");
  await expect(text(page, "Vínculo removido.")).toBeVisible();
  await elderCare(page, "Ver como cuidador");
  const input = field(page, "Código de vinculação");
  await input.fill(code === "ABCDEF012345" ? "12345ABCDEF0" : "ABCDEF012345");
  await button(page, "Concluir vinculação").click();
  await expect(text(page, "Gere um código no perfil de pessoa idosa da demonstração.")).toBeVisible();
  await input.fill(code.toLowerCase());
  await button(page, "Concluir vinculação").click();
  await expect(page.getByRole("heading", { name: "Acompanhamento de hoje" })).toBeVisible();
});

test("@uso-publico navegação em janela estreita e demonstração aberta durante queda de conexão", async ({ demo: page, context }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await start(page);
  await button(page, "Acessibilidade").click();
  await page.getByRole("radio", { name: "Muito grande", exact: true }).click();
  await page.getByRole("switch", { name: "Alto contraste", exact: true }).click();
  await button(page, "Fechar acessibilidade").click();
  await context.setOffline(true);
  try {
    await button(page, "✓ Já tomei").click();
    await expect(text(page, "2 de 2 doses confirmadas")).toBeVisible();
    await elderCare(page, "Dores");
    await expect(button(page, "Registrar uma dor")).toBeVisible();
  } finally {
    await context.setOffline(false);
  }
  await page.reload();
  await expect(text(page, "2 de 2 doses confirmadas")).toBeVisible();
  await button(page, "Acessibilidade").click();
  await expect(page.getByRole("radio", { name: "Muito grande", exact: true })).toBeChecked();
});

base("@uso-local pessoa idosa e cuidador usam contas diferentes em abas do mesmo navegador", async ({ page, context, baseURL }) => {
  base.skip(!baseURL || !["localhost", "127.0.0.1"].includes(new URL(baseURL).hostname),
    "Este fluxo grava contas fictícias e só roda na instalação local.");
  const suffix = String(Date.now()).slice(-8);
  const elderEmail = "idoso-ensaio-" + suffix + "@example.com";
  const caregiverEmail = "cuidador-ensaio-" + suffix + "@example.com";
  const password = "TesteCuidali123";
  async function register(page: Page, caregiver: boolean) {
    await page.goto("/");
    if (caregiver) await page.getByRole("radio", { name: /Sou o cuidador/ }).click();
    await button(page, "Continuar").click();
    const fields = {
      "Nome completo": caregiver ? "Cuidador Ensaio" : "Pessoa Idosa Ensaio",
      Nascimento: caregiver ? "1990-03-15" : "1955-03-15",
      "Telefone com DDD": (caregiver ? "113" : "114") + suffix,
      "E-mail para recuperação": caregiver ? caregiverEmail : elderEmail,
      Senha: password,
      ...(!caregiver && {
        "Nome do contato de emergência": "Contato de Ensaio",
        "Telefone do contato com DDD": "11900000000",
        "Parentesco do contato": "Filha",
      }),
    };
    for (const [name, value] of Object.entries(fields)) await field(page, name).fill(value);
    if (!caregiver) await page.getByRole("radio", { name: "Feminino", exact: true }).click();
    await button(page, "Criar conta").click();
    await expect(text(page, "Conta criada. Entre com telefone ou e-mail e senha.")).toBeVisible();
  }
  async function loginByEmail(page: Page, email: string, tryWrongPassword = false) {
    await button(page, "Usar e-mail").click();
    await field(page, "E-mail cadastrado").fill(email);
    if (tryWrongPassword) {
      await field(page, "Senha").fill("SenhaIncorreta123");
      await button(page, "Entrar").click();
      await expect(text(page, "Confira seu telefone ou e-mail e a senha.")).toBeVisible();
    }
    await field(page, "Senha").fill(password);
    await button(page, "Entrar").click();
  }
  await register(page, false);
  await loginByEmail(page, elderEmail, true);
  await elderCare(page, "Vínculos");
  await button(page, "Gerar código por 10 minutos").click();
  const code = await text(page, /^[A-F0-9]{12}$/).innerText();

  const caregiver = await context.newPage();
  try {
    await caregiver.setViewportSize({ width: 1280, height: 900 });
    await register(caregiver, true);
    await loginByEmail(caregiver, caregiverEmail);
    await field(caregiver, "Código de vinculação").fill(code);
    await button(caregiver, "Concluir vinculação").click();
    await expect(text(caregiver, "Pessoa Idosa Ensaio").first()).toBeVisible();
    await tab(page, "Início").click();
    await button(page, "Estou bem hoje").click();
    await expect(button(page, "✓ Aviso enviado")).toBeDisabled();
    await caregiver.reload();
    await button(caregiver, "Acompanhar esta pessoa").click();
    await expect(caregiver.getByRole("heading", { name: "Acompanhamento de hoje" })).toBeVisible();
    await page.reload();
    await expect(button(page, "✓ Aviso enviado")).toBeDisabled();
    await tab(page, "Idoso").click();
    await confirm(page, "Sair da conta");
    await caregiver.reload();
    await expect(button(caregiver, "Acompanhar esta pessoa")).toBeVisible();
    await button(page, "Já tenho conta · Entrar").click();
    await loginByEmail(page, elderEmail);
    await expect(button(page, "✓ Aviso enviado")).toBeDisabled();
    const loggedOut = caregiver.waitForResponse(response =>
      new URL(response.url()).pathname === "/auth/logout" && response.request().method() === "POST");
    await confirm(caregiver, "Sair da conta");
    expect((await loggedOut).ok()).toBeTruthy();
    await caregiver.reload();
    await expect(button(caregiver, "Já tenho conta · Entrar")).toBeVisible();
    await page.reload();
    await expect(button(page, "✓ Aviso enviado")).toBeDisabled();
  } finally {
    await caregiver.close();
  }
});
