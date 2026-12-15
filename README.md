Caixinha Colaborativa

Aplicação single-file para gestão de aportes, empréstimos internos, rendimentos CDB e rateio proporcional. Nesta versão, o Google Sheets é a fonte única dos dados operacionais: o frontend não usa localStorage, dados seed ou backup/restauração JSON.

Arquitetura

Plain Text


.
├── index.html                 # frontend HTML + CSS + JS embutidos
├── api/
│   └── sheets.js              # proxy Vercel -> Apps Script
├── vercel.json                # cabeçalhos para evitar cache do frontend
├── apps-script/
│   └── Code.gs                # API vinculada ao Google Sheets
├── docs/
│   └── IMPLANTACAO.md
├── README.md
└── .gitignore



O navegador chama somente /api/sheets. A função Vercel lê GOOGLE_SHEETS_API_URL e GOOGLE_SHEETS_API_TOKEN no ambiente server-side e encaminha as requisições ao Apps Script. A URL do Apps Script e o token não são expostos no HTML público.

Comportamento dos dados

Ao entrar, a aplicação começa com um estado vazio e executa health seguido de readAll. Se a planilha estiver vazia, o dashboard permanece zerado e informa que não há registros. Cadastros, alterações e lançamentos são enviados automaticamente ao Sheets através de replaceAll depois da sincronização inicial. Uma fila de escrita evita perder edições enquanto outra gravação está em andamento. A autenticação Master apresentada no HTML é apenas uma barreira operacional; não é segurança bancária nem substitui controles de servidor.

Recursos da interface

•
Página inicial pública, separada do dashboard, com hero visual e carrossel animado em SVG/CSS inline.

•
O botão “Abrir dashboard” abre primeiro a tela de login; o dashboard só é liberado após autenticação.

•
A redefinição de senha ocorre em formulário interno, com frase de recuperação, confirmação da nova senha e olho para mostrar/ocultar caracteres; a credencial fica apenas na sessão do navegador.

•
Dashboard principal vazio quando não existem registros na planilha.

•
Matriz de aportes, empréstimos, rendimentos, rateio e participantes.

•
Área de participantes separada da aba Config. Master, com edição de nome/cotas e ativação ou inativação sem apagar o histórico.

•
Ficha individual acessível pelo ícone de olho no dashboard principal, na matriz de Aportes e na aba Participantes.

•
Relatório profissional pelo botão Relatório PDF, com impressão A4 horizontal, cabeçalho repetido, cards, resumos, insights, tabelas, quebras inteligentes e sem páginas residuais em branco.

•
PDFs dos participantes em A4 vertical, sem páginas em branco, com dados cadastrais, histórico de aportes, correção e empréstimos vinculados.

•
Tema claro/escuro com alternância no cabeçalho, preservado durante a sessão.

•
Manual de acesso, uso, remuneração e responsabilidades dentro da ficha, com compartilhamento separado via WhatsApp e e-mail.

•
PDF profissional do manual e regulamento, independente dos recibos de aportes.

•
Recibos administrativos independentes, com competência, data, cotas, valor nominal e campos de assinatura; cada aporte pago pode ser impresso separadamente na ficha individual.

•
Exportação Excel em .xls compatível com Excel e LibreOffice, com métricas e tabelas estilizadas.

•
CSV/TSV continuam disponíveis apenas como ferramentas de intercâmbio com o Sheets; não são fonte de persistência da aplicação.

•
Cada pagamento mantém sua data no Sheets. O saldo corrigido é calculado aporte a aporte, aplicando as taxas mensais registradas pelo Master em CONFIG na chave taxas_correcao.

•
Na matriz de Aportes, cada competência possui um campo para a data real de pagamento. Marcar o botão não usa mais a data do clique como verdade econômica; a data deve ser conferida ou corrigida pelo Master.

•
Multa e mora incidem somente sobre competências ainda não pagas após o vencimento. Um aporte efetivamente pago não recebe multa apenas porque foi lançado no sistema depois.

•
A tabela de participantes possui o ícone de olho para extrato individual, com histórico de aportes, taxa acumulada, correção, saldo corrigido e empréstimos vinculados. O extrato pode ser impresso/salvo em PDF A4 vertical, compartilhado via WhatsApp ou encaminhado por e-mail.

•
O manual da ficha explica que a remuneração pode reunir correção mensal dos aportes, juros de empréstimos internos, rendimentos líquidos de CDB/aplicação aprovada e multas previstas. O operador Master designado pelo grupo registra essas informações e apresenta a prestação de contas; os membros devem conferir os comprovantes e aprovar conforme o regulamento.

•
O campo da taxa de correção recebe percentual. Assim, 1,0107 significa 1,0107% ao mês. Se a fonte oficial apresentar o índice 1,0107 como fator, a taxa equivalente é 1,07%, e deve ser informado 1,07 no campo. A diferença deve ser confirmada no regulamento ou na fonte econômica antes do fechamento.

Publicação

1.
Faça commit de index.html, api/sheets.js, apps-script/Code.gs, README.md e docs/IMPLANTACAO.md no repositório GitHub.

2.
Na Vercel, importe o repositório como projeto estático, sem build command e com a raiz como diretório de saída.

3.
Em Settings > Environment Variables, configure:

•
GOOGLE_SHEETS_API_URL: URL /exec do Web App do Apps Script, sem query string;

•
GOOGLE_SHEETS_API_TOKEN: mesmo valor de API_TOKEN nas propriedades do Apps Script.



4.
Marque Production, Preview e Development conforme necessário e faça Redeploy.

O arquivo vercel.json instrui a Vercel a entregar / e /index.html com Cache-Control: no-store. Depois de alterar arquivos no GitHub, confirme uma nova implantação com o commit correto antes de testar o domínio de produção.

Google Sheets

1.
Crie a planilha oficial e abra Extensões > Apps Script.

2.
Cole apps-script/Code.gs e execute setupCaixinha() uma vez.

3.
Confirme as abas CONFIG, MEMBROS, APORTES, EMPRESTIMOS, RENDIMENTOS, RATEIO_FINAL e LOG.

4.
Crie a propriedade de script API_TOKEN.

5.
Publique como App da Web, copie a URL /exec e configure-a apenas na Vercel.

Consulte docs/IMPLANTACAO.md para o passo a passo completo, permissões, testes, diagnóstico e checklist.

