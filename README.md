<p align="center">
  <img src="mobile/assets/brand/logo-mark.png" alt="Logo do Cuidali" width="108" />
</p>

<h1 align="center">Cuidali</h1>

<p align="center">Medicamentos, consultas e pedidos de ajuda em uma rotina de cuidado compartilhada.</p>

<p align="center">
  <a href="https://cuidali-production.up.railway.app/"><strong>Experimentar o Cuidali</strong></a>
  · <a href="Kannali_Cuidali_documentacao_v3.pdf">Ler o TCC em PDF</a>
  · <a href="VALIDACAO.md">Ver testes e roteiro da banca</a>
</p>

## Sobre o projeto

O Cuidali é um Trabalho de Conclusão de Curso da equipe Kannali. A pessoa idosa pode organizar a própria rotina e escolher quem a acompanha. Com um vínculo criado por código temporário, cuidadores autorizados podem consultar e atualizar medicamentos, consultas e contatos de emergência, acompanhar as doses do dia e responder a pedidos de ajuda. O acesso vale enquanto o vínculo estiver ativo.

## Demonstração em 90 segundos

Abra o [site publicado](https://cuidali-production.up.railway.app/) e use a seção **Demonstração**. Os dois perfis usam dados fictícios e podem ser explorados sem cadastro.

1. Entre como **Pessoa idosa** e confirme a próxima dose da rotina de Maria.
2. Faça um pedido de ajuda simulado. Saia da demonstração e entre como **Cuidador** na mesma aba.
3. Abra **Alertas**, assuma o pedido e volte ao perfil de Maria para conferir quem está acompanhando.

## O que o Cuidali oferece

| Recurso | Como funciona |
| --- | --- |
| Medicamentos e consultas | Cadastre medicamentos com vários horários, confirme doses e acompanhe os compromissos no calendário. |
| Vínculos e contatos | Compartilhe a rotina com cuidadores autorizados e escolha um contato principal para pedidos de ajuda. |
| Alterações no cuidado | A pessoa idosa pode conferir as mudanças recentes feitas por cuidadores, com identificação e horário. |
| Registro de dor | Marque a região do corpo, indique a intensidade e inclua observações. O cuidador vinculado pode consultar o histórico e registrar que viu o relato. |
| Pedidos de ajuda | A pessoa idosa acompanha o pedido pelo próprio painel. O cuidador pode assumir e concluir o atendimento. Também há um atalho para o discador. |
| Acessibilidade | Preferências de leitura e exibição ficam separadas por perfil. Os registros se adaptam a telas menores. |
| Assistente | Consulte informações da rotina por texto ou voz. A confirmação de uma dose exige uma ação explícita. O histórico de conversas é individual. |

## Como o projeto está organizado

| Pasta | Conteúdo |
| --- | --- |
| [`mobile/`](mobile/) | Interface em Expo, React Native e TypeScript, compartilhada entre a web e o pacote Android. |
| [`backend/`](backend/) | API em PHP com PDO e MySQL/MariaDB, migrações, monitor de atividade e versão web compilada. |
| [`web-push/`](web-push/) | Código das notificações web com Firebase Cloud Messaging. |
| [`deploy/`](deploy/) | Configuração de execução com Apache, Caddy e Docker. |
| [`docs/`](docs/) | Referências da [API](docs/API.md), do [modelo de dados](docs/MODELO.md) e da [recuperação por e-mail](docs/CONFIGURAR-EMAIL.md). |

## Como rodar localmente

Para abrir a versão web incluída no repositório, você precisa de **PHP 8.2 ou superior com a extensão `pdo_mysql`** e um banco **MySQL 8 ou MariaDB**.

1. Clone o repositório e copie a configuração de exemplo.

   ```powershell
   git clone https://github.com/Pedrooliveira1310/Cuidali.git
   cd Cuidali
   Copy-Item backend/.env.example backend/.env
   ```

2. Crie um banco local vazio e configure `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER` e `DB_PASSWORD` em `backend/.env`. Na raiz do projeto, aplique as migrações e inicie o servidor.

   ```powershell
   php backend/migrate.php
   php -S 127.0.0.1:8000 -t backend/public backend/public/index.php
   ```

3. Abra [localhost:8000](http://127.0.0.1:8000/) ou consulte [`/health`](http://127.0.0.1:8000/health) para conferir a API e o banco. Para testar o monitor de atividade e o processamento da fila de avisos, rode `php backend/monitor.php --continuous` em outro terminal.

### Recompilar a versão web

Use uma versão do Node.js compatível com [`mobile/package.json`](mobile/package.json), como Node.js 24.3 ou superior da série 24. Os comandos abaixo devem ser iniciados na raiz do projeto.

```powershell
cd mobile
npm ci
npm run typecheck
npm run export:web -- --output-dir ../web-export
cd ..
node scripts/publish-web.mjs web-export
```

O script de publicação copia os arquivos para `backend/web` e registra no HTML o manifesto, os ícones e os scripts usados pela versão instalável.

## Como verificar a entrega

Na conferência de **3 de dezembro de 2026**, passaram a verificação do TypeScript, **8 testes unitários** e **12 cenários no Chrome**. A página pública e o endpoint `/health` responderam com HTTP 200. O [relatório de validação](VALIDACAO.md) registra os cenários executados, o roteiro para a banca e as verificações pendentes em aparelhos físicos.

| Verificação | Como executar |
| --- | --- |
| TypeScript e testes unitários | Em `mobile/`, rode `npm run typecheck` e `npm run test:unit`. |
| Fluxos no navegador | Em `mobile/`, instale o Chromium com `npx playwright install chromium`. Configure `E2E_WEB_URL` e `E2E_API_URL` para o ambiente de teste e rode `npm run test:e2e`. |
| Integração da API | Use um banco exclusivo com nome terminado em `_test` e rode `php backend/tests/integration.php` com `TEST_ALLOW_RESET=1`. A suíte limpa esse banco. |

## Implantação e APK

O [`Dockerfile`](Dockerfile) serve a aplicação na porta 80. O [`compose.yaml`](compose.yaml) configura a execução com HTTPS via Caddy, banco e monitor. Os procedimentos de configuração do servidor, compilação do APK assinado e integração de notificações estão no [guia de operação](LEIA-ME.md).

E-mail transacional, notificações push e provedores externos do assistente usam configuração própria no servidor. Mantenha credenciais de implantação e chaves de assinatura fora do repositório.
