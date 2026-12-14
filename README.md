# Caixinha Colaborativa

Aplicação estática de gestão de aportes, empréstimos internos, rendimentos CDB e rateio final.

## Estrutura

```text
.
├── index.html
├── apps-script/
│   └── Code.gs
├── docs/
│   └── IMPLANTACAO.md
├── README.md
└── .gitignore
```

## Publicação

1. Publique este repositório privado no GitHub.
2. Na Vercel, abra **New Project > Import Git Repository**.
3. Selecione o repositório.
4. Use configuração estática, sem build command.
5. Clique em **Deploy**.

## Google Sheets

1. Crie uma planilha oficial.
2. Abra **Extensões > Apps Script**.
3. Copie `apps-script/Code.gs` para o editor.
4. Execute `setupCaixinha()` uma vez.
5. Configure `API_TOKEN` em **Configurações do projeto > Propriedades do script**.
6. Publique o Apps Script em **Implantar > Nova implantação > App da Web**.

O arquivo HTML continua operando offline com `localStorage`, CSV/TSV e backup JSON. O Apps Script disponibiliza uma API para uma futura sincronização online controlada.

Consulte o arquivo `Roteiro_Implantacao_GitHub_Vercel_GoogleSheets.md` entregue junto do projeto para o passo a passo completo.
