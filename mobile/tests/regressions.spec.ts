import {advanceTo} from "./elder-steps";
import { test, expect, Page, Route } from "@playwright/test";
import type {User} from "../src/api";
const base = process.env.E2E_API_URL || "http://127.0.0.1:8000";
const elder:User = {
  id: 1,
  name: "Pessoa protegida",
  phone: "11900000001",
  role: "elder",
  sex: "female",
};
const caregiver:User = {
  id: 2,
  name: "Cuidador fictício",
  phone: "11900000002",
  role: "caregiver",
};
const dashboard = {
  elder,
  date: "2026-10-23",
  last_activity: null,
  doses: [
    {
      time_id: 1,
      time: "08:00",
      name: "Remédio protegido",
      dosage: "50 mg",
      status: "unconfirmed",
    },
  ],
  appointments: [],
  dose_history: [],
};
async function setup(
  page: Page,
  user = elder,
  handler?: (route: Route, path: string) => Promise<boolean>,
) {
  await page.route(base + "/**", async (route) => {
    const path = new URL(route.request().url()).pathname;
    if(!/^\/(health|auth|me|links|link-codes|elders|notifications)(\/|$)/.test(path)) {await route.continue();return;}
    if(path==='/me') {await route.fulfill({status:401,json:{error:'Entre na sua conta.'}});return;}
    if (handler && (await handler(route, path))) return;
    const body =
      path === "/auth/login"
        ? { token: user.role + "-token", user }
        : path.endsWith("/dashboard")
          ? dashboard
          : path === "/links"
            ? {
                items: [
                  { id: 1, name: "Pessoa A" },
                  { id: 3, name: "Pessoa B" },
                ],
              }
            : { items: [] };
    await route.fulfill({ json: body });
  });
  page.on("dialog", (d) => d.accept());
  await page.goto("/");
  await page.getByRole("button", { name: "Já tenho conta · Entrar" }).click();
  await page.getByLabel("Telefone com DDD", { exact: true }).fill(user.phone);
  await page.getByLabel("Senha", { exact: true }).fill("SenhaTeste123");
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
}
async function open(page: Page, name: string) {
  await page.getByRole("tab", { name: /^(Idoso|Cuidados)$/ }).click();
  await page.getByRole("button", { name, exact: true }).click();
}
test("lista da pessoa idosa agrupa registros enquanto cabem e mantém o restante acessível", async ({page}) => {
  let medications = Array.from({length:2}, (_, i) => ({
    id:i+1, name:`Remédio de teste ${i+1}`, dosage:"Dose fictícia", active:1,
    start_date:"2026-10-23", end_date:"2027-10-23", times:[{id:i+1,time:"08:00"}],
  }));
  await setup(page, elder, async (route, path) => {
    if (path !== "/elders/1/medications") return false;
    await route.fulfill({json:{items:medications}});
    return true;
  });
  await open(page, "Medicamentos");
  const cards = page.getByTestId("care-record");
  const next = page.getByRole("button",{name:"Próximo",exact:true});
  const previous = page.getByRole("button",{name:"Anterior",exact:true});
  await expect(cards).toHaveCount(2);
  await expect(cards.last()).toBeInViewport({ratio:0.95});
  await expect(next).toHaveCount(0);

  medications = Array.from({length:6}, (_, i) => ({
    ...medications[0], id:i+1, name:`Remédio de teste ${i+1}`,
  }));
  await open(page, "Medicamentos");
  await expect(next).toBeEnabled();
  const firstGroup = await cards.count();
  expect(firstGroup).toBeGreaterThan(1);
  await next.click();
  await expect(cards.first()).toContainText(`Remédio de teste ${firstGroup+1}`);
  await previous.click();
  await expect(cards.first()).toContainText("Remédio de teste 1");

  await page.setViewportSize({width:390,height:500});
  await expect(cards).toHaveCount(1);
  for (let index = 0; index < medications.length; index++) {
    await expect(cards.first()).toContainText(medications[index].name);
    if (index < medications.length - 1) await next.click();
  }
  await expect(next).toBeDisabled();
});

test("confirmar dose pelo lembrete atualiza o progresso do painel", async ({ page }) => {
  let taken = false;
  const due = {...dashboard.doses[0],time:"00:00"};
  await setup(page, elder, async (route, path) => {
    if (path === "/notifications") {
      await route.fulfill({json:{date:dashboard.date,doses:taken?[]:[due]}});
    } else if (path === "/elders/1/doses/1") {
      taken = route.request().postDataJSON().status === "taken";
      await route.fulfill({json:{message:"Dose registrada."}});
    } else if (path === "/elders/1/dashboard") {
      await route.fulfill({json:{...dashboard,doses:[{...due,status:taken?"taken":due.status}]}});
    } else {
      return false;
    }
    return true;
  });
  const progress = page.getByRole("progressbar", {name:"Doses confirmadas"});
  await expect(progress).toHaveAttribute("aria-valuenow","0");
  await page.getByRole("button", {name:"Já tomei",exact:true}).click();
  await expect(progress).toHaveAttribute("aria-valuenow","1");
  await expect(page.getByText("Lembrete de medicamento",{exact:true})).toHaveCount(0);
});
test("lembrete do idoso respeita o chat e o fechamento após a mudança de altura", async ({ page }) => {
  const first = {...dashboard.doses[0], time:"00:00"};
  const second = {...first,time_id:2,name:"Outro medicamento"};
  let doses = [first];
  await page.clock.install();
  await setup(page, elder, async (route, path) => {
    if (path !== "/notifications") return false;
    await route.fulfill({json:{date:dashboard.date,doses}});
    return true;
  });
  const reminder = page.getByText("Lembrete de medicamento",{exact:true});
  const closeReminder = page.getByRole("button",{name:"Fechar lembrete",exact:true});
  await expect(reminder).toBeVisible();
  await closeReminder.click();
  await page.getByRole("tab",{name:"Assistente",exact:true}).click();
  const draft = page.getByLabel("Mensagem para o assistente",{exact:true});
  await draft.fill("Quais são");
  doses = [first,second];
  await page.setViewportSize({width:390,height:370});
  await page.clock.fastForward(21_000);
  await expect(reminder).toHaveCount(0);
  await expect(draft).toBeFocused();
  await draft.pressSequentially(" meus cuidados?");
  await expect(draft).toHaveValue("Quais são meus cuidados?");

  await page.getByRole("button",{name:"Fechar assistente",exact:true}).click();
  await page.setViewportSize({width:390,height:844});
  await page.clock.fastForward(21_000);
  await expect(reminder).toBeVisible();
  await expect(page.getByText("00:00 · Outro medicamento · 50 mg",{exact:true})).toBeVisible();
  await closeReminder.click();
  await page.setViewportSize({width:390,height:370});
  await page.clock.fastForward(21_000);
  await expect(reminder).toHaveCount(0);
});
test("inputs web, formatação do telefone, autocomplete e senha visível", async ({
  page,
  context,
  browserName,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Continuar", exact: true }).click();
  const phone = page.getByLabel("Telefone com DDD", { exact: true });
  await expect(phone).toHaveAttribute("type", "tel");
  await phone.pressSequentially("abc+55 (11) 99999-0000@");
  await expect(phone).toHaveValue("+55 (11) 99999-0000");
  await phone.selectText();
  const formattedPhone = "xyz+55 (21) 98888-0000!@";
  if (browserName === "chromium") {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.evaluate(value => navigator.clipboard.writeText(value),formattedPhone);
    await phone.press("Control+V");
  } else {
    await page.keyboard.insertText(formattedPhone);
  }
  await expect(phone).toHaveValue("+55 (21) 98888-0000");
  await expect(phone).toHaveAttribute("autocomplete", "tel");
  await expect(
    page.getByLabel("Nome completo", { exact: true }),
  ).toHaveAttribute("autocomplete", "name");
  await expect(page.getByLabel("Nascimento", { exact: true })).toHaveAttribute(
    "type",
    "date",
  );
  const password = page.getByLabel("Senha", {
    exact: true,
  });
  await expect(password).toHaveAttribute("autocomplete", "new-password");
  await expect(password).toHaveAttribute("type", "password");
  const showPassword=page.getByRole("button",{name:"Mostrar senha"});
  await expect(showPassword.locator('img[src*="icone-mostrar-senha"]')).toHaveCount(1);
  await expect(page.getByText("Mostrar senha",{exact:true})).toHaveCount(0);
  await showPassword.click();
  await expect(password).toHaveAttribute("type", "text");
  const hidePassword=page.getByRole("button",{name:"Ocultar senha"});
  await expect(hidePassword.locator('img[src*="icone-ocultar-senha"]')).toHaveCount(1);
  await hidePassword.click();
  await expect(password).toHaveAttribute("type", "password");
  await page.getByRole("button", { name: "Já tenho conta · Entrar" }).click();
  await expect(page.getByLabel("Senha", { exact: true })).toHaveAttribute(
    "autocomplete",
    "current-password",
  );
  await page.route(base + "/auth/login", (route) =>
    route.fulfill({
      status: 422,
      json: { error: "Informe telefone com DDD (10 a 15 dígitos)." },
    }),
  );
  await page
    .getByLabel("Telefone com DDD", { exact: true })
    .fill("11999990000");
  await page.getByLabel("Senha", { exact: true }).fill("SenhaTeste123");
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await expect(
    page.getByLabel("Telefone com DDD", { exact: true }),
  ).toBeFocused();
  await expect(
    page.getByLabel("Telefone com DDD", { exact: true }),
  ).toHaveAttribute("aria-invalid", "true");
});
test("horários individuais, duplicados, datas e bloqueio durante salvamento", async ({
  page,
}) => {
  let resolveSave!: () => void;
  await setup(page, caregiver, async (route, path) => {
    if (path.endsWith("/medications") && route.request().method() === "POST") {
      await new Promise<void>((resolve) => {
        resolveSave = resolve;
      });
      await route.fulfill({ json: { message: "Medicamento salvo." } });
      return true;
    }
    return false;
  });
  await page
    .getByRole("button", { name: "Acompanhar esta pessoa" })
    .first()
    .click();
  await open(page, "Medicamentos");
  await expect(
    page.getByRole("tab", { name: "Cuidados", exact: true }),
  ).toHaveAttribute("aria-selected", "true");
  await page
    .getByRole("button", { name: "Adicionar medicamento", exact: true })
    .click();
  await expect(
    page.getByLabel("Início do uso", { exact: true }),
  ).toHaveAttribute("type", "date");
  await expect(page.getByLabel("Horário 1", { exact: true })).toHaveAttribute(
    "type",
    "time",
  );
  await expect(
    page.getByRole("button", { name: "Remover horário 1", exact: true }),
  ).toBeDisabled();
  await page.getByLabel("Medicamento", { exact: true }).fill("Teste");
  await page.getByLabel("Dosagem", { exact: true }).fill("1 comprimido");
  await page.getByLabel("Horário 1", { exact: true }).fill("08:00");
  await page
    .getByRole("button", { name: "Adicionar horário", exact: true })
    .click();
  await page.getByLabel("Horário 2", { exact: true }).fill("08:00");
  await page.getByLabel("Início do uso", { exact: true }).fill("2026-10-23");
  await page.getByLabel("Fim do uso", { exact: true }).fill("2026-10-22");
  await page.getByRole("button", { name: "Salvar", exact: true }).click();
  await expect(page.getByText("Não repita horários.")).toBeVisible();
  await expect(page.getByLabel("Horário 1", { exact: true })).toBeFocused();
  await page.getByLabel("Horário 2", { exact: true }).fill("20:00");
  await page.getByRole("button", { name: "Salvar", exact: true }).click();
  await expect(
    page.getByText(
      "O fim do tratamento deve ser igual ou posterior ao início.",
    ),
  ).toBeVisible();
  await expect(page.getByLabel("Fim do uso", { exact: true })).toBeFocused();
  await page.getByLabel("Fim do uso", { exact: true }).fill("2026-10-24");
  await page.getByRole("button", { name: "Salvar", exact: true }).click();
  await expect(page.getByLabel("Medicamento", { exact: true })).toBeDisabled();
  resolveSave();
  await expect(page.getByText("Medicamento salvo.")).toBeVisible();
});
test("atualização offline preserva dados e bloqueia doses; revogação limpa tela", async ({
  page,
}) => {
  let mode = "ok";
  await setup(page, elder, async (route, path) => {
    if (path.endsWith("/dashboard") && mode !== "ok") {
      if (mode === "offline") await route.abort();
      else await route.fulfill({ status: 403, json: { error: "Sem vínculo" } });
      return true;
    }
    return false;
  });
  await expect(
    page.getByText("Remédio protegido", { exact: false }),
  ).toBeVisible();
  mode = "offline";
  await page
    .getByRole("button", { name: "Atualizar dados", exact: true })
    .click();
  await expect(
    page.getByText(/Não foi possível atualizar os dados/),
  ).toBeVisible();
  await expect(
    page.getByText("Remédio protegido", { exact: false }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "✓ Já tomei", exact: true }),
  ).toBeDisabled();
  mode = "ok";
  await page
    .getByRole("button", { name: "Tentar novamente", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "✓ Já tomei", exact: true }),
  ).toBeEnabled();
  mode = "denied";
  await page
    .getByRole("button", { name: "Atualizar dados", exact: true })
    .click();
  await expect(
    page.getByText("Remédio protegido", { exact: false }),
  ).toHaveCount(0);
});
for (const layout of ["menu do celular", "barra recolhida no computador"] as const) {
  test(`cuidador sem vínculos sai pelo ${layout}`, async ({ page }) => {
    const desktop = layout === "barra recolhida no computador";
    await page.setViewportSize(desktop ? { width: 1280, height: 900 } : { width: 390, height: 844 });
    await setup(page, caregiver, async (route, path) => {
      if (path !== "/links") return false;
      await route.fulfill({ json: { items: [] } });
      return true;
    });
    if (desktop) {
      await page.getByRole("button", { name: "Recolher menu", exact: true }).click();
    } else {
      await page.getByRole("button", { name: "Abrir menu", exact: true }).click();
    }
    const revoked = page.waitForResponse(response =>
      new URL(response.url()).pathname === "/auth/logout" && response.request().method() === "POST");
    await page.getByRole("button", { name: "Sair da conta", exact: true }).click();
    expect((await revoked).ok()).toBeTruthy();
    await expect(page.getByText("Você saiu da conta.", { exact: true })).toBeVisible();
    await page.reload();
    await expect(page.getByRole("button", { name: "Já tenho conta · Entrar", exact: true })).toBeVisible();
  });
}

test("sair offline encerra localmente e informa falha de revogação", async ({
  page,
}) => {
  await setup(page, elder, async (route, path) => {
    if (path === "/auth/logout") {
      await route.abort();
      return true;
    }
    return false;
  });
  await page.getByRole("tab", { name: "Idoso", exact: true }).click();
  await (await advanceTo(page,page.getByRole("button",{name:"Sair da conta",exact:true}))).click();
  await expect(
    page.getByText(/Não foi possível revogar a sessão no servidor/),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Já tenho conta · Entrar", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("tab", { name: "Idoso", exact: true }),
  ).toHaveCount(0);
});
test("remoção de outro vínculo preserva seleção e remoção do atual a limpa", async ({
  page,
}) => {
  await setup(page, caregiver);
  await page
    .getByRole("button", { name: "Acompanhar esta pessoa" })
    .first()
    .click();
  await open(page, "Vínculos");
  await page.getByRole("button", { name: "Remover vínculo" }).nth(1).click();
  await page.getByRole("tab", { name: "Início", exact: true }).click();
  await expect(
    page.getByText("Remédio protegido", { exact: false }),
  ).toBeVisible();
  await open(page, "Vínculos");
  await page.getByRole("button", { name: "Remover vínculo" }).first().click();
  await page.getByRole("tab", { name: "Início", exact: true }).click();
  await expect(page.getByText("Quem você vai acompanhar?")).toBeVisible();
});
test("idoso remove cuidador e mantém dados próprios", async ({ page }) => {
  await setup(page);
  await open(page, "Vínculos");
  await (await advanceTo(page,page.getByRole("button",{name:"Remover vínculo",exact:true}).first())).click();
  await page.getByRole("tab", { name: "Início", exact: true }).click();
  await expect(
    page.getByText("Remédio protegido", { exact: false }),
  ).toBeVisible();
});
test("sessão expirada volta à autenticação com mensagem", async ({ page }) => {
  let expired = false;
  await setup(page, elder, async (route, path) => {
    if (expired && path.endsWith("/dashboard")) {
      await route.fulfill({ status: 401, json: { error: "Expirada" } });
      return true;
    }
    return false;
  });
  await expect(
    page.getByText("Remédio protegido", { exact: false }),
  ).toBeVisible();
  expired = true;
  await page
    .getByRole("button", { name: "Atualizar dados", exact: true })
    .click();
  await expect(
    page.getByText("Sua sessão expirou. Entre novamente."),
  ).toBeVisible();
  await expect(
    page.getByText("Remédio protegido", { exact: false }),
  ).toHaveCount(0);
});
test("mapa conserva o ponto marcado ao girar, com observação multilinha e largura móvel", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await setup(page);
  await open(page, "Dores");
  await page
    .getByRole("button", { name: "Registrar uma dor", exact: true })
    .click();
  await expect(page.getByText("Toque no corpo para marcar a dor.", {exact:true})).toBeVisible();
  await page
    .getByRole("button", { name: "Abdômen", exact: true })
    .first()
    .click();
  await page.getByRole("button", { name: "Costas", exact: true }).click();
  await expect(page.getByText("Local: Abdômen · Frente", {exact:true})).toBeVisible();
  await page.getByTestId("pain-body-map").getByRole("button", {name:"Lombar",exact:true}).click();
  await expect(page.getByText("2 regiões marcadas", {exact:true})).toBeVisible();
  await page.getByRole("button", { name: "Frente", exact: true }).click();
  await expect(page.getByTestId("pain-body-map").getByRole("button",{name:"Abdômen",exact:true})).toHaveAttribute("aria-pressed","true");
  await expect(page.getByText("2 regiões marcadas", {exact:true})).toBeVisible();
  await page.getByTestId("pain-body-map").getByRole("button",{name:"Região íntima",exact:true}).click();
  await expect(page.getByRole("button",{name:"Feminina",exact:true})).toHaveCount(0);
  await expect(page.getByRole("button",{name:"Pênis",exact:true})).toHaveCount(0);
  await page.getByRole("button",{name:"Vulva",exact:true}).click();
  await expect(page.getByText("3 regiões marcadas",{exact:true})).toBeVisible();
  await page.getByRole("button",{name:"Desmarcar Vulva",exact:true}).click();
  await expect(page.getByText("2 regiões marcadas",{exact:true})).toBeVisible();
  await page.getByRole("button",{name:"Vulva",exact:true}).click();
  await page.getByRole("button",{name:"Limpar seleção íntima",exact:true}).click();
  await expect(page.getByText("2 regiões marcadas",{exact:true})).toBeVisible();
  const notes = await advanceTo(page,page.getByLabel("Observação", { exact: true }));
  await expect(notes).toHaveJSProperty("tagName","TEXTAREA");
  await notes.fill("Começou hoje");
  await page.setViewportSize({width:320,height:390});
  await expect(notes).toBeFocused();
  await notes.pressSequentially(" ao acordar");
  await page.setViewportSize({width:320,height:740});
  await expect(notes).toHaveValue("Começou hoje ao acordar");
  await page.getByRole("button",{name:"Voltar · Voltar ao corpo",exact:true}).click();
  await expect(page.getByText("2 regiões marcadas",{exact:true})).toBeVisible();
  await expect(page.getByTestId("pain-body-map").getByRole("button",{name:"Abdômen",exact:true})).toHaveAttribute("aria-pressed","true");
  await page.getByTestId("pain-body-map").getByRole("button",{name:"Peito",exact:true}).click();
  await expect(page.getByText("3 regiões marcadas",{exact:true})).toBeVisible();
  await expect(await advanceTo(page,notes)).toHaveValue("Começou hoje ao acordar");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBeTruthy();
  await page.screenshot({ path: "test-results/mapa-320.png", fullPage: true });
});
test("SOS sem principal abre contatos; interruptor desabilitado durante envio", async ({
  page,
}) => {
  let release!: () => void;
  await setup(page, elder, async (route, path) => {
    if (path.endsWith("/contacts") && route.request().method() === "POST") {
      await new Promise<void>((resolve) => {
        release = resolve;
      });
      await route.fulfill({ json: { message: "Contato salvo." } });
      return true;
    }
    return false;
  });
  await page.getByRole("tab", { name: "SOS", exact: true }).click();
  await page
    .getByRole("button", { name: "Escolher ou cadastrar contato", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Adicionar contato", exact: true })
    .click();
  await page.getByLabel("Nome do contato", { exact: true }).fill("Fictício");
  await (await advanceTo(page,page.getByLabel("Telefone com DDD",{exact:true}))).fill("11999990000");
  await (await advanceTo(page,page.getByLabel("Parentesco",{exact:true}))).fill("Filho");
  const save = await advanceTo(page,page.getByRole("button",{name:"Salvar",exact:true}));
  await save.click();
  await expect(save).toBeDisabled();
  release();
  await expect(page.getByText("Contato salvo.")).toBeVisible();
});
test("SOS bloqueia outro envio enquanto aguarda a resposta", async ({page}) => {
  await page.setViewportSize({width:844,height:390});
  let release!:()=>void;
  let sent=0;
  await setup(page,elder,async (route,path)=>{
    if (path.endsWith("/contacts")) {
      await route.fulfill({json:{items:[{id:1,name:"Contato de teste",relationship:"Família",phone:"11900000000",is_primary:1}]}});
      return true;
    }
    if (!path.endsWith("/sos") || route.request().method()!=="POST") return false;
    sent++;
    await new Promise<void>(resolve=>{release=resolve;});
    await route.fulfill({json:{message:"Pedido enviado."}});
    return true;
  });
  await page.getByRole("tab",{name:"SOS",exact:true}).click();
  const button=page.getByRole("button",{name:"SOS: pedir ajuda a Contato de teste"});
  await button.click();
  await expect(button).toBeDisabled();
  await expect.poll(()=>sent).toBe(1);
  await expect(page.getByRole("button",{name:"Ligar para Contato de teste"})).toBeDisabled();
  release();
  await expect(page.getByText("Pedido enviado.",{exact:true})).toBeVisible();
  await expect(button).toBeEnabled();
  const overflow=await page.getByTestId("elder-content").evaluate(el=>el.scrollHeight-el.clientHeight);
  expect(overflow).toBeLessThanOrEqual(2);
});
test("cuidador pode abrir os alertas no celular sem suporte a notificações", async ({page}) => {
  await page.addInitScript(()=>Object.defineProperty(window,"Notification",{value:undefined,configurable:true}));
  await setup(page,caregiver);
  await page.getByRole("button",{name:"Acompanhar esta pessoa",exact:true}).first().click();
  await page.getByRole("tab",{name:"Cuidados",exact:true}).click();
  await expect(page.getByRole("heading",{name:"Notificações de cuidado"})).toBeVisible();
  await expect(page.getByText(/notificações estão indisponíveis neste navegador/i)).toBeVisible();
  await page.getByRole("button",{name:"Abrir alertas",exact:true}).click();
  await expect(page.getByRole("tab",{name:"Alertas",exact:true})).toHaveAttribute("aria-selected","true");
});
test("retorno à aba e mudança do dia atualizam dados", async ({ page }) => {
  await page.clock.install({ time: new Date("2026-10-23T20:00:00Z") });
  let requests = 0;
  await setup(page, elder, async (route, path) => {
    if (path.endsWith("/dashboard")) requests++;
    return false;
  });
  await expect(
    page.getByText("Remédio protegido", { exact: false }),
  ).toBeVisible();
  const initial = requests;
  await page.evaluate(() =>
    document.dispatchEvent(new Event("visibilitychange")),
  );
  await expect.poll(() => requests).toBeGreaterThan(initial);
  const beforeMidnight = requests;
  await page.clock.setSystemTime(new Date("2026-10-24T03:01:00Z"));
  await page.clock.runFor(1100);
  await expect.poll(() => requests).toBeGreaterThan(beforeMidnight);
});
test("401 atrasado após saída e novo login não encerra sessão nova", async ({
  page,
}) => {
  let logins = 0,
    dashboards = 0,
    release!: () => void;
  await setup(page, elder, async (route, path) => {
    if (path === "/auth/login") {
      expect(route.request().headers().authorization).toBeUndefined();
      await route.fulfill({
        json: { user: elder, token: `session-${++logins}` },
      });
      return true;
    }
    if (path.endsWith("/dashboard") && ++dashboards === 2) {
      await new Promise<void>((resolve) => {
        release = resolve;
      });
      await route.fulfill({
        status: 401,
        json: { error: "Sessão antiga expirada" },
      });
      return true;
    }
    return false;
  });
  await expect(
    page.getByText("Remédio protegido", { exact: false }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Atualizar dados", exact: true })
    .click();
  await expect.poll(() => !!release).toBeTruthy();
  await page.getByRole("tab", { name: "Idoso", exact: true }).click();
  await (await advanceTo(page,page.getByRole("button",{name:"Sair da conta",exact:true}))).click();
  await page
    .getByRole("button", { name: "Já tenho conta · Entrar", exact: true })
    .click();
  await page.getByLabel("Telefone com DDD", { exact: true }).fill(elder.phone);
  await page.getByLabel("Senha", { exact: true }).fill("SenhaTeste123");
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await expect(
    page.getByText("Remédio protegido", { exact: false }),
  ).toBeVisible();
  const response = page.waitForResponse((r) => r.status() === 401);
  release();
  await response;
  await page
    .getByRole("button", { name: "Atualizar dados", exact: true })
    .click();
  await expect(
    page.getByRole("tab", { name: "Idoso", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("Sua sessão expirou. Entre novamente."),
  ).toHaveCount(0);
});
