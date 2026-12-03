import {advanceTo} from "./elder-steps";
import {test,expect} from '@playwright/test';
const base=process.env.E2E_API_URL||'http://127.0.0.1:8010';

test('demonstração e ações principais do idoso aparecem sem rolar no celular',async({page})=>{
 await page.setViewportSize({width:390,height:664});
 await page.goto('/');
 for(const name of ['Pessoa idosa','Cuidador']){
  await expect(page.getByRole('button',{name,exact:true})).toBeInViewport({ratio:0.95});
 }
 await page.getByRole('button',{name:'Pessoa idosa',exact:true}).click();
 for(const name of ['Estou bem hoje','Registrar dor','✓ Já tomei','Abrir calendário','Próximo']){
  await expect(page.getByRole('button',{name,exact:true})).toBeInViewport({ratio:0.95});
 }
});

test('preferências de acessibilidade persistem e a leitura usa a tela atual',async({page})=>{
 await page.setViewportSize({width:320,height:568});
 await page.addInitScript(()=>{
  const spoken:string[]=[];
  Object.defineProperty(window,'cuidaliSpokenForTest',{value:spoken});
  Object.defineProperty(window,'SpeechSynthesisUtterance',{value:class {
   constructor(public text:string) {}
  }});
  Object.defineProperty(window,'speechSynthesis',{value:{
   cancel:()=>{},
   speak:(value:SpeechSynthesisUtterance)=>spoken.push(value.text),
  }});
 });
 await page.goto('/');
 await page.getByRole('button',{name:'Pessoa idosa',exact:true}).click();
 await expect(page.getByText('Ouvir',{exact:true})).toBeVisible();
 await expect(page.getByText('Acessibilidade',{exact:true})).toBeVisible();
 const hello=page.getByRole('heading',{name:'Olá, Maria',exact:true});
 const regular=await hello.evaluate(node=>parseFloat(getComputedStyle(node).fontSize));
 await page.getByRole('button',{name:'Acessibilidade',exact:true}).click();
 await page.getByRole('radio',{name:'Muito grande',exact:true}).click();
 await page.getByRole('radio',{name:'Automático',exact:true}).click();
 await page.emulateMedia({colorScheme:'dark'});
 await page.getByRole('switch',{name:'Alto contraste',exact:true}).click();
 await page.getByRole('switch',{name:'Texto em negrito',exact:true}).click();
 await page.getByRole('switch',{name:'Botões maiores',exact:true}).click();
 const close=page.getByRole('button',{name:'Fechar acessibilidade',exact:true});
 await close.click();
 await expect(hello).toHaveCSS('color','rgb(255, 255, 255)');
 expect(await hello.evaluate(node=>parseFloat(getComputedStyle(node).fontSize))).toBeGreaterThan(regular);
 await expect(page.getByRole('button',{name:'Registrar dor',exact:true})).toHaveCSS('min-height','54px');
 await page.getByRole('button',{name:'Ler tela em voz alta',exact:true}).click();
 await expect(page.getByRole('button',{name:'Parar leitura',exact:true})).toBeVisible();
 expect(await page.evaluate(()=>Reflect.get(window,'cuidaliSpokenForTest').join(' '))).toContain('Maria');
 await page.getByRole('button',{name:'Parar leitura',exact:true}).click();
 await page.reload();
 await page.getByRole('button',{name:'Acessibilidade',exact:true}).click();
 await expect(page.getByRole('radio',{name:'Muito grande',exact:true})).toBeChecked();
 await expect(page.getByRole('radio',{name:'Automático',exact:true})).toBeChecked();
 for(const name of ['Alto contraste','Texto em negrito','Botões maiores'])
  await expect(page.getByRole('switch',{name,exact:true})).toBeChecked();
});

test('pessoa idosa e cuidador mantêm preferências de acessibilidade separadas',async({page})=>{
 const button=(name:string)=>page.getByRole('button',{name,exact:true});
 const radio=(name:string)=>page.getByRole('radio',{name,exact:true});
 const toggle=(name:string)=>page.getByRole('switch',{name,exact:true});
 const elderOptions=['Alto contraste','Texto em negrito','Botões maiores'];
 await page.goto('/');
 await button('Pessoa idosa').click();
 await button('Acessibilidade').click();
 await radio('Muito grande').click();
 for(const option of elderOptions) await toggle(option).click();
 await button('Fechar acessibilidade').click();

 await page.getByRole('tab',{name:'Idoso',exact:true}).click();
 await button('Ver como cuidador').click();
 await button('Acessibilidade').click();
 await expect(radio('Normal')).toBeChecked();
 await expect(radio('Claro')).toBeChecked();
 for(const option of elderOptions) await expect(toggle(option)).not.toBeChecked();
 await radio('Grande').click();
 await radio('Escuro').click();
 await button('Fechar acessibilidade').click();
 await page.reload();
 await expect(button('Ver como pessoa idosa')).toBeVisible();
 await button('Acessibilidade').click();
 await expect(radio('Grande')).toBeChecked();
 await expect(radio('Escuro')).toBeChecked();
 for(const option of elderOptions) await expect(toggle(option)).not.toBeChecked();

 await button('Fechar acessibilidade').click();
 await button('Ver como pessoa idosa').click();
 await button('Acessibilidade').click();
 await expect(radio('Muito grande')).toBeChecked();
 await expect(radio('Claro')).toBeChecked();
 for(const option of elderOptions) await expect(toggle(option)).toBeChecked();
});

test('preferências antigas ficam disponíveis para a pessoa idosa sem personalizar o cuidador',async({page})=>{
 await page.addInitScript(()=>{
  localStorage.setItem('cuidali.acessibilidade.v1',JSON.stringify({size:'large',contrast:true}));
 });
 const button=(name:string)=>page.getByRole('button',{name,exact:true});
 await page.goto('/');
 await button('Pessoa idosa').click();
 await button('Acessibilidade').click();
 await expect(page.getByRole('radio',{name:'Grande',exact:true})).toBeChecked();
 await expect(page.getByRole('switch',{name:'Alto contraste',exact:true})).toBeChecked();
 await button('Fechar acessibilidade').click();
 await page.getByRole('tab',{name:'Idoso',exact:true}).click();
 await button('Ver como cuidador').click();
 await button('Acessibilidade').click();
 await expect(page.getByRole('radio',{name:'Normal',exact:true})).toBeChecked();
 await expect(page.getByRole('switch',{name:'Alto contraste',exact:true})).not.toBeChecked();
});

test('os dois botões abrem os perfis fictícios sem gravar no banco',async({page})=>{
 const writes:string[]=[];
 page.on('request',request=>{if(request.method()!=='GET') writes.push(request.url());});
 await page.goto('/');
 await expect(page.getByRole('button',{name:'Testar demonstração',exact:true})).toHaveCount(0);
 await expect(page.getByRole('button',{name:'Já tenho conta · Entrar',exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Pessoa idosa',exact:true}).click();
 await expect(page.getByText('1 de 2 doses confirmadas',{exact:true})).toBeVisible();
 await page.getByRole('button',{name:'✓ Já tomei',exact:true}).click();
 await expect(page.getByText('2 de 2 doses confirmadas',{exact:true})).toBeVisible();
 await page.reload();
 await expect(page.getByText('2 de 2 doses confirmadas',{exact:true})).toBeVisible();
 await page.getByRole('tab',{name:'Idoso',exact:true}).click();
 for (const name of ['Medicamentos','Consultas','Dores','Contatos','Vínculos','Meus dados']) {
  const shortcut=page.getByRole('button',{name,exact:true});
  await expect(shortcut).toBeVisible();
  expect((await shortcut.boundingBox())!.height).toBeGreaterThanOrEqual(44);
 }
 await expect(page.getByRole('button',{name:'Ver como cuidador',exact:true})).toBeVisible();
 page.once('dialog',dialog=>dialog.accept());
 await page.getByRole('button',{name:'Sair da demonstração',exact:true}).click();
 await page.getByRole('button',{name:'Cuidador',exact:true}).click();
 await expect(page.getByRole('heading',{name:'Acompanhamento de hoje',exact:true})).toBeVisible();
 await page.getByRole('tab',{name:'Alertas',exact:true}).click();
 await page.getByRole('button',{name:'Vou acompanhar',exact:true}).click();
 await expect(page.getByText('Acompanhado por Ana Silva',{exact:true})).toBeVisible();
 expect(writes).toEqual([]);
});

test('menu de cuidados no celular e barra recolhível no computador',async({page})=>{
 await page.route('**/auth/demo',route=>route.fulfill({json:{items:[]}}));
 await page.goto('/');
 await page.getByRole('button',{name:'Cuidador',exact:true}).click();
 const openMenu=page.getByRole('button',{name:'Abrir menu',exact:true});
 const closeMenu=page.getByRole('button',{name:'Fechar menu',exact:true});
 await openMenu.click();
 await expect(closeMenu).toBeVisible();
 await expect(page.getByRole('button',{name:'Ir para Vínculos',exact:true})).toHaveCount(1);
 await expect(page.getByText('Meus idosos',{exact:true})).toHaveCount(0);
 await expect(page.locator('[aria-controls="cuidali-mobile-menu"]')).toHaveAttribute('aria-expanded','true');
 const routine=page.getByRole('button',{name:'Rotina de cuidados',exact:true});
 await routine.click();
 await expect(routine).toHaveAttribute('aria-expanded','false');
 await expect(page.getByRole('button',{name:'Ir para Consultas',exact:true})).toHaveCount(0);
 await routine.click();
 await page.getByRole('button',{name:'Ir para Consultas',exact:true}).click();
 await expect(closeMenu).toHaveCount(0);
 await expect(page.getByRole('button',{name:'Adicionar consulta',exact:true})).toBeVisible();
 await expect(page.getByRole('tab',{name:'Cuidados',exact:true})).toHaveAttribute('aria-selected','true');
 await expect(page.getByRole('tab',{name:'Alertas',exact:true})).toBeVisible();
 await openMenu.click();
 await expect(closeMenu).toBeVisible();
 await page.keyboard.press('Escape');
 await expect(closeMenu).toHaveCount(0);
 await expect(openMenu).toHaveAttribute('aria-expanded','false');

 await page.setViewportSize({width:1280,height:900});
 const collapse=page.getByRole('button',{name:'Recolher menu',exact:true});
 const expand=page.getByRole('button',{name:'Expandir menu',exact:true});
 await collapse.click();
 await expect(expand).toHaveAttribute('aria-expanded','false');
 await expect(page.getByRole('tab',{name:'Alertas',exact:true})).toBeVisible();
 await expect(page.getByRole('button',{name:'Ir para Medicamentos',exact:true})).toHaveCount(0);
 await page.reload();
 await expand.click();
 await expect(collapse).toHaveAttribute('aria-expanded','true');
 await page.getByRole('button',{name:'Ir para Medicamentos',exact:true}).click();
 await expect(page.getByRole('button',{name:'Adicionar medicamento',exact:true})).toBeVisible();
});

test('entrada, recuperação e textos de privacidade são acessíveis',async({page})=>{
 await page.goto('/');
 await expect(page.getByLabel('Logo Cuidali: cuidado entre gerações')).toBeVisible();
 await page.getByRole('button',{name:'Já tenho conta · Entrar',exact:true}).click();
 await page.getByRole('button',{name:'Esqueci minha senha',exact:true}).click();
 await expect(page.getByText('Recuperar minha senha',{exact:true})).toBeVisible();
 await expect(page.getByLabel('E-mail cadastrado',{exact:true})).toHaveAttribute('type','email');
 await page.getByRole('button',{name:'Voltar · Voltar para entrar',exact:true}).click();
 for (const [label,path] of [['Termos de Uso','/termos-de-uso.html'],['Política de Privacidade','/privacidade.html']]) {
  const link=page.getByRole('link',{name:label,exact:true});
  const href=await link.getAttribute('href');
  expect(new URL(href!).pathname).toBe(path);
  expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(48);
  const [document]=await Promise.all([page.waitForEvent('popup'),link.click()]);
  await document.waitForURL(href!);
  await expect(document.getByRole('heading',{name:label,exact:true})).toBeVisible();
  await document.close();
 }
 await expect(page.getByRole('button',{name:'Esqueci minha senha',exact:true})).toBeVisible();
 await page.screenshot({path:'test-results/redesign-entrada.png',fullPage:true});
});
test('idoso salva perfil, medicamento e consulta mesmo quando o teclado reduz a tela',async({page,request})=>{
 const suffix=String(Date.now()).slice(-8),phone='116'+suffix,email='redesign'+suffix+'@example.com',password='TesteCuidali123';
 const r=await request.post(base+'/auth/register',{data:{role:'elder',name:'Pessoa de teste visual',phone,email,password,birth_date:'1960-01-01',emergency_contact:{name:'Contato fictício',phone:'11900000000',relationship:'Teste'}}});expect(r.status()).toBe(201);
 await page.goto('/');await page.getByRole('button',{name:'Já tenho conta · Entrar',exact:true}).click();
 await page.getByLabel('Telefone com DDD',{exact:true}).fill(phone);await page.getByLabel('Senha',{exact:true}).fill(password);await page.getByRole('button',{name:'Entrar',exact:true}).click();
 await page.getByRole('tab',{name:'Idoso',exact:true}).click();await (await advanceTo(page,page.getByRole('button',{name:'Meus dados',exact:true}))).click();
 await (await advanceTo(page,page.getByLabel('Nome completo',{exact:true}))).fill('Nome corrigido');await (await advanceTo(page,page.getByRole('button',{name:'Salvar meus dados',exact:true}))).click();await expect(page.getByText('Seus dados foram atualizados.',{exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Voltar',exact:true}).click();await page.getByRole('button',{name:'Medicamentos',exact:true}).click();
 await page.getByRole('button',{name:'Adicionar medicamento',exact:true}).click();
 const medication = await advanceTo(page,page.getByLabel('Medicamento',{exact:true}));
 await medication.fill('Medicamento ');
 await page.setViewportSize({width:390,height:370});
 await medication.pressSequentially('cadastrado pelo idoso');
 await page.setViewportSize({width:390,height:844});
 await expect(medication).toHaveValue('Medicamento cadastrado pelo idoso');
 await (await advanceTo(page,page.getByLabel('Dosagem',{exact:true}))).fill('1 comprimido');
 await (await advanceTo(page,page.getByLabel('Horário 1',{exact:true}))).fill('20:00');await (await advanceTo(page,page.getByLabel('Início do uso',{exact:true}))).fill('2026-11-13');await (await advanceTo(page,page.getByLabel('Fim do uso',{exact:true}))).fill('2026-12-13');
 await (await advanceTo(page,page.getByRole('button',{name:'Salvar',exact:true}))).click();await expect(page.getByText('Medicamento salvo.',{exact:true})).toBeVisible();
 await expect(page.getByRole('button',{name:'Editar',exact:true})).toBeVisible();
 await expect(page.getByText('Medicamento cadastrado pelo idoso',{exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Voltar',exact:true}).click();await page.getByRole('button',{name:'Consultas',exact:true}).click();await page.getByRole('button',{name:'Adicionar consulta',exact:true}).click();
 await (await advanceTo(page,page.getByLabel('Médico(a)',{exact:true}))).fill('Dra. Teste');await (await advanceTo(page,page.getByLabel('Especialidade',{exact:true}))).fill('Clínica geral');await (await advanceTo(page,page.getByLabel('Data e hora (São Paulo)',{exact:true}))).fill('2026-12-01T14:00');await (await advanceTo(page,page.getByLabel('Local',{exact:true}))).fill('Clínica fictícia');
 await (await advanceTo(page,page.getByRole('button',{name:'Salvar',exact:true}))).click();await expect(page.getByText('Consulta salva.',{exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Voltar',exact:true}).click();
 await (await advanceTo(page,page.getByRole('button',{name:'Contatos',exact:true}))).click();
 await expect(page.getByText('Contato fictício',{exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Adicionar contato',exact:true}).click();
 await (await advanceTo(page,page.getByLabel('Nome do contato',{exact:true}))).fill('Contato adicionado');
 await (await advanceTo(page,page.getByLabel('Telefone com DDD',{exact:true}))).fill('11900000100');
 await (await advanceTo(page,page.getByLabel('Parentesco',{exact:true}))).fill('Amiga');
 await (await advanceTo(page,page.getByRole('button',{name:'Salvar',exact:true}))).click();
 await expect(page.getByText('Contato salvo.',{exact:true})).toBeVisible();
 await page.reload();
 await page.getByRole('tab',{name:'Idoso',exact:true}).click();
 await (await advanceTo(page,page.getByRole('button',{name:'Contatos',exact:true}))).click();
 await expect(await advanceTo(page,page.getByText('Contato adicionado',{exact:true}))).toBeVisible();
 await page.getByRole('tab',{name:'Início',exact:true}).click();await expect(page.getByText('Olá, Nome',{exact:true})).toBeVisible();await page.screenshot({path:'test-results/redesign-inicio.png',fullPage:true});
});

test('controles do perfil Idoso cabem numa tela baixa sem rolagem', async ({page}) => {
 await page.setViewportSize({width:844,height:390});
 await page.goto('/');
 await page.getByRole('button',{name:'Pessoa idosa',exact:true}).click();
 const dock=page.getByRole('tablist',{name:'Navegação principal'});
 const assertAboveDock=async (name:string)=>{
  const button=page.getByRole('button',{name,exact:true}).last();
  await expect(button).toBeVisible();
  const action=await button.boundingBox();
  const navigation=await dock.boundingBox();
  expect(action!.y+action!.height).toBeLessThanOrEqual(navigation!.y);
 };
 await page.getByRole('tab',{name:'Idoso',exact:true}).click();
 await page.getByRole('button',{name:'Medicamentos',exact:true}).click();
 await assertAboveDock('Desativar');
 await page.getByRole('button',{name:'Adicionar medicamento',exact:true}).click();
 await assertAboveDock('Cancelar');
 await page.getByRole('tab',{name:'Idoso',exact:true}).click();
 await page.getByRole('button',{name:'Vínculos',exact:true}).click();
 await page.getByRole('button',{name:'Gerar código por 10 minutos',exact:true}).click();
 await assertAboveDock('Revogar código');
 await assertAboveDock('Remover vínculo');
 await expect(page.getByRole('button',{name:'Próximo',exact:true})).toHaveCount(0);
 await page.getByRole('tab',{name:'SOS',exact:true}).click();
 await assertAboveDock('Meus pedidos de ajuda');
 const extent=await page.getByTestId('elder-content').evaluate(node=>node.scrollHeight-node.clientHeight);
 expect(extent).toBeLessThanOrEqual(2);
});
