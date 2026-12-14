# Implantação da Caixinha Colaborativa com GitHub, Vercel e Google Sheets

## 1. Arquitetura do repositório

Use o GitHub como origem do código, a Vercel como hospedagem do frontend e o Google Sheets como banco operacional por meio de um Apps Script Web App.

```text
caixinha-colaborativa/
├── index.html
├── apps-script/
│   └── Code.gs
├── README.md
└── .gitignore
```

### Função de cada item

- `index.html`: aplicação completa com HTML, CSS e JavaScript embutidos.
- `apps-script/Code.gs`: API do Google Sheets para leitura, gravação e auditoria.
- `README.md`: instruções rápidas para o repositório.
- `.gitignore`: evita publicar backups e arquivos locais.

O Apps Script não é executado pela Vercel. Ele deve ser copiado para o editor de Apps Script vinculado à planilha. A Vercel hospeda apenas o `index.html`.

## 2. Criar o repositório no GitHub pela interface gráfica

1. Acesse [github.com/new](https://github.com/new).
2. Informe o nome `caixinha-colaborativa`.
3. Escolha **Private** para proteger regras, nomes e estrutura do grupo.
4. Marque **Add a README file**.
5. Clique em **Create repository**.
6. No repositório, clique em **Add file > Upload files**.
7. Envie o arquivo `index.html`.
8. Crie a pasta `apps-script` usando **Add file > Create new file**.
9. No campo do nome, digite `apps-script/Code.gs`.
10. Cole o conteúdo do arquivo `Code.gs` entregue junto com este roteiro.
11. Faça o commit na branch `main`.
12. Edite o `README.md` e cole o conteúdo do README entregue junto com o projeto.

O repositório deverá apresentar esta árvore:

```text
caixinha-colaborativa/
├── index.html
├── apps-script/
│   └── Code.gs
└── README.md
```

Não coloque o JSON de backup no repositório. O backup contém dados financeiros e deve ficar em armazenamento privado.

## 3. Publicar o frontend na Vercel conectado ao GitHub

1. Acesse [vercel.com/new](https://vercel.com/new).
2. Clique em **Import Git Repository**.
3. Conecte sua conta GitHub.
4. Selecione `caixinha-colaborativa`.
5. Informe um nome de projeto, por exemplo `caixinha-colaborativa`.
6. Em **Framework Preset**, selecione **Other** ou deixe a detecção estática.
7. Deixe o **Build Command** vazio.
8. Deixe o diretório de saída como raiz (`.`), se a interface solicitar.
9. Clique em **Deploy**.
10. Aguarde a implantação e copie a URL `https://seu-projeto.vercel.app`.

Como existe um `index.html` na raiz, a Vercel serve a aplicação como site estático. Cada commit novo na branch conectada gera uma nova implantação automática.

### Atualizações futuras

1. Edite `index.html` no GitHub ou localmente.
2. Faça commit na branch `main`.
3. A Vercel criará uma implantação automática.
4. Verifique a URL de produção e a aba **Deployments** antes de compartilhar a nova versão.

## 4. Criar a planilha oficial

1. Acesse [sheets.google.com](https://sheets.google.com).
2. Crie uma planilha em branco chamada `Caixinha Colaborativa — Controle Oficial`.
3. Compartilhe a planilha somente com o Tesoureiro, o Fiscal e os participantes que precisam consultar.
4. Abra **Extensões > Apps Script**.
5. Apague o conteúdo inicial do editor.
6. Abra o arquivo `apps-script/Code.gs` no repositório.
7. Copie todo o conteúdo para o editor do Apps Script.
8. Clique em **Salvar projeto**.
9. Dê ao projeto o nome `Caixinha Colaborativa API`.

## 5. Inicializar as abas do Google Sheets

1. No editor do Apps Script, selecione a função `setupCaixinha` no menu de funções.
2. Clique em **Executar**.
3. Na primeira execução, clique em **Revisar permissões**.
4. Escolha a conta proprietária da planilha.
5. Se o Google mostrar um aviso de aplicativo não verificado, clique em **Avançado** e depois em **Ir para Caixinha Colaborativa API**, se essa for a instalação privada do grupo.
6. Autorize o acesso à planilha.
7. Volte para o Google Sheets e confirme a criação das abas:

```text
CONFIG
MEMBROS
APORTES
EMPRESTIMOS
RENDIMENTOS
RATEIO_FINAL
LOG
```

A função também cria os cabeçalhos, congela a primeira linha e insere parâmetros iniciais na aba `CONFIG`.

## 6. Criar o token da API

O token impede que qualquer pessoa que descubra a URL altere a planilha.

1. No editor do Apps Script, clique em **Configurações do projeto**.
2. Localize **Propriedades do script**.
3. Clique em **Adicionar propriedade do script**.
4. Em propriedade, digite `API_TOKEN`.
5. Gere uma senha aleatória longa, por exemplo com pelo menos 32 caracteres.
6. Cole o valor em **Valor**.
7. Clique em **Salvar propriedades do script**.

Não coloque esse token no GitHub. Não o coloque no `README.md`. Se o frontend for integrado depois, o token deverá ser protegido por um backend ou por uma camada de autenticação. Colocar o token diretamente no JavaScript público permite que qualquer visitante o copie.

## 7. Publicar o Apps Script como Web App

O arquivo `Code.gs` contém `doGet(e)` e `doPost(e)`, requisitos para uma implantação Web App.

1. No editor do Apps Script, clique em **Implantar > Nova implantação**.
2. Em **Selecionar tipo**, escolha **App da Web**.
3. Em **Executar como**, escolha a conta proprietária do script.
4. Em **Quem tem acesso**, selecione a opção compatível com o grupo:
   - **Qualquer pessoa com a conta Google**, para uso restrito a contas autenticadas; ou
   - **Qualquer pessoa**, somente se o token e a validação de dados estiverem bem protegidos.
5. Clique em **Implantar**.
6. Copie a URL que termina em `/exec`.
7. Guarde essa URL fora do repositório se a política do grupo exigir.

A URL `/dev` é de teste e exige acesso de edição ao script. Para a aplicação publicada, use a URL `/exec`.

## 8. Testar o Web App

Substitua os valores abaixo:

```text
URL = https://script.google.com/macros/s/SEU_DEPLOYMENT_ID/exec
TOKEN = valor definido em API_TOKEN
```

### Teste de saúde

Abra no navegador:

```text
URL?action=health&token=TOKEN
```

A resposta esperada é semelhante a:

```json
{
  "ok": true,
  "service": "caixinha-sheets"
}
```

### Ler todos os dados

```text
URL?action=readAll&token=TOKEN
```

A resposta contém `config`, `membros`, `aportes`, `emprestimos`, `rendimentos` e `rateio`.

### Teste de gravação com Apps Script

A forma mais simples é executar as funções internas pelo próprio editor. Para uma chamada HTTP, use um cliente que permita `POST` JSON, como Postman ou Insomnia.

Exemplo de payload para cadastrar membro:

```json
{
  "token": "TOKEN",
  "action": "upsertMember",
  "nome": "Novo Participante",
  "cotas": 1,
  "status": "ativo"
}
```

Exemplo de payload para registrar pagamento:

```json
{
  "token": "TOKEN",
  "action": "recordPayment",
  "membro_id": "ID_DO_MEMBRO",
  "mes": 3,
  "pago": true,
  "data_pagamento": "2026-03-05",
  "valor": 100,
  "multa": 0
}
```

Exemplo de payload para lançar rendimento:

```json
{
  "token": "TOKEN",
  "action": "addIncome",
  "mes": 3,
  "tipo": "CDB",
  "descricao": "CDB liquidez diária — março",
  "valor": 18.75
}
```

Exemplo de payload para baixar uma parcela:

```json
{
  "token": "TOKEN",
  "action": "markInstallment",
  "id": "ID_DO_CONTRATO"
}
```

Cada operação grava uma linha na aba `LOG`.

## 9. Integrar o `index.html` com o Apps Script

O HTML entregue continua funcionando com `localStorage`, CSV/TSV e backup JSON. A integração online deve ser feita em uma segunda etapa.

Adicione ao JavaScript do frontend uma URL de configuração, sem colocar o token no código público:

```js
const SHEETS_API_URL = 'https://script.google.com/macros/s/SEU_DEPLOYMENT_ID/exec';
```

A chamada de leitura pode ser feita assim:

```js
async function lerGoogleSheets(token) {
  const url = `${SHEETS_API_URL}?action=readAll&token=${encodeURIComponent(token)}`;
  const resposta = await fetch(url);
  const dados = await resposta.json();
  if (!dados.ok) throw new Error(dados.error || 'Falha na leitura');
  return dados.data;
}
```

Para uma operação financeira, não armazene o token no `localStorage` e não o deixe fixo no JavaScript publicado. Use um backend intermediário, autenticação Google ou uma camada de sessão com expiração.

O Apps Script funciona como uma API, mas a política de CORS e os redirecionamentos do Google podem limitar chamadas diretas feitas pelo navegador. Teste o fluxo no domínio da Vercel antes de trocar a persistência local por gravação online.

## 10. Checklist de produção

- [ ] Repositório GitHub criado como privado.
- [ ] `index.html` está na raiz.
- [ ] `apps-script/Code.gs` foi copiado para o Apps Script.
- [ ] `setupCaixinha()` executou sem erro.
- [ ] Todas as sete abas foram criadas.
- [ ] A propriedade `API_TOKEN` foi configurada.
- [ ] O Web App foi publicado como `/exec`.
- [ ] O endpoint `health` respondeu com `ok: true`.
- [ ] A URL da Vercel abriu em HTTPS.
- [ ] O login Master funcionou.
- [ ] A matriz foi exportada e importada no Sheets.
- [ ] O backup JSON foi guardado fora do GitHub.
- [ ] O Tesoureiro e o Fiscal revisaram as permissões.

## Referências oficiais

- [Google Apps Script — Web Apps](https://developers.google.com/apps-script/guides/web)
- [Google Apps Script — Deployments](https://developers.google.com/apps-script/concepts/deployments)
- [Google Sheets — Apps Script](https://support.google.com/docs/answer/2942256)
- [Vercel — Deploy pela dashboard](https://vercel.com/docs/getting-started-with-vercel)
- [Vercel — Deployments](https://vercel.com/docs/deployments)
