/**
 * Caixinha Colaborativa — Google Sheets API
 *
 * Este script deve ser colado em Extensões > Apps Script de uma planilha Google.
 * Ele usa a planilha ativa como banco operacional e cria as abas necessárias.
 *
 * Fluxo inicial:
 * 1. Execute setupCaixinha() uma vez no editor e autorize o script.
 * 2. Em Configurações do projeto > Propriedades do script, crie API_TOKEN.
 * 3. Implante como App da Web e use a URL /exec.
 * 4. Envie o token no parâmetro token ou no payload JSON.
 */

const SHEETS = {
  CONFIG: 'CONFIG',
  MEMBERS: 'MEMBROS',
  PAYMENTS: 'APORTES',
  LOANS: 'EMPRESTIMOS',
  INCOME: 'RENDIMENTOS',
  SETTLEMENT: 'RATEIO_FINAL',
  LOG: 'LOG'
};

const HEADERS = {
  CONFIG: ['chave', 'valor', 'descricao'],
  MEMBERS: ['id', 'nome', 'cotas', 'status', 'criado_em', 'atualizado_em'],
  PAYMENTS: ['id', 'membro_id', 'mes', 'pago', 'data_pagamento', 'valor', 'multa', 'observacao', 'atualizado_em'],
  LOANS: ['id', 'membro_id', 'avalista_id', 'data', 'prioridade', 'motivo', 'principal', 'parcelas_total', 'parcelas_pagas', 'taxa_juros', 'status', 'atualizado_em'],
  INCOME: ['id', 'mes', 'tipo', 'descricao', 'valor', 'data_lancamento', 'atualizado_em'],
  SETTLEMENT: ['membro_id', 'nome', 'aporte_nominal', 'fator_participacao', 'lucro_proporcional', 'saldo_devedor', 'resgate_liquido', 'atualizado_em'],
  LOG: ['timestamp', 'usuario', 'acao', 'entidade', 'entidade_id', 'detalhes']
};

function doGet(e) {
  try {
    authorize_(e && e.parameter && e.parameter.token);
    const action = (e && e.parameter && e.parameter.action) || 'health';
    if (action === 'health') return json_({ ok: true, service: 'caixinha-sheets', timestamp: new Date().toISOString() });
    if (action === 'readAll') return json_({ ok: true, data: readAll_() });
    if (action === 'config') return json_({ ok: true, data: readConfig_() });
    return json_({ ok: false, error: 'Ação GET desconhecida.' });
  } catch (err) {
    return json_({ ok: false, error: err.message });
  }
}

function doPost(e) {
  try {
    const payload = parsePayload_(e);
    authorize_(payload.token);
    const action = payload.action;
    if (action === 'setup') return json_({ ok: true, data: setupCaixinha() });
    if (action === 'upsertMember') return json_({ ok: true, data: upsertMember_(payload) });
    if (action === 'recordPayment') return json_({ ok: true, data: recordPayment_(payload) });
    if (action === 'createLoan') return json_({ ok: true, data: createLoan_(payload) });
    if (action === 'markInstallment') return json_({ ok: true, data: markInstallment_(payload) });
    if (action === 'addIncome') return json_({ ok: true, data: addIncome_(payload) });
    if (action === 'saveSettlement') return json_({ ok: true, data: saveSettlement_(payload.rows || []) });
    if (action === 'replaceAll') return json_({ ok: true, data: replaceAll_(payload.snapshot || {}) });
    if (action === 'log') return json_({ ok: true, data: log_(payload) });
    return json_({ ok: false, error: 'Ação POST desconhecida.' });
  } catch (err) {
    return json_({ ok: false, error: err.message });
  }
}

function setupCaixinha() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  Object.keys(SHEETS).forEach(function(key) {
    const name = SHEETS[key];
    const sheet = ss.getSheetByName(name) || ss.insertSheet(name);
    ensureHeader_(sheet, HEADERS[key]);
    sheet.setFrozenRows(1);
    sheet.autoResizeColumns(1, HEADERS[key].length);
  });
  const config = getSheet_(SHEETS.CONFIG);
  if (config.getLastRow() === 1) {
    config.getRange(2, 1, 8, 3).setValues([
      ['valor_cota', 100, 'Valor nominal de cada cota mensal'],
      ['taxa_juros', 0.03, 'Juros simples ao mês'],
      ['limite_pct', 0.80, 'Limite sem avalista'],
      ['multa_pct', 0.02, 'Multa fixa por atraso'],
      ['mora_dia', 0.001, 'Juros de mora por dia'],
      ['mes_atual', 1, 'Mês corrente do ciclo'],
      ['inicio_ciclo', '2026-01-01', 'Data de início do ciclo'],
      ['nome_grupo', 'Caixinha Colaborativa', 'Nome usado nos relatórios']
    ]);
  }
  log_({ action: 'setup', entity: 'system', entityId: '', details: 'Estrutura inicial criada' });
  return { sheets: Object.values(SHEETS), spreadsheetId: ss.getId() };
}

function readAll_() {
  return {
    config: readConfig_(),
    membros: rowsAsObjects_(getSheet_(SHEETS.MEMBERS)),
    aportes: rowsAsObjects_(getSheet_(SHEETS.PAYMENTS)),
    emprestimos: rowsAsObjects_(getSheet_(SHEETS.LOANS)),
    rendimentos: rowsAsObjects_(getSheet_(SHEETS.INCOME)),
    rateio: rowsAsObjects_(getSheet_(SHEETS.SETTLEMENT))
  };
}

function readConfig_() {
  const rows = rowsAsObjects_(getSheet_(SHEETS.CONFIG));
  const out = {};
  rows.forEach(function(row) { if (row.chave) out[row.chave] = row.valor; });
  return out;
}

function upsertMember_(p) {
  requireFields_(p, ['nome', 'cotas']);
  const id = p.id || Utilities.getUuid();
  const sheet = getSheet_(SHEETS.MEMBERS);
  const rows = rowsAsObjects_(sheet);
  const now = new Date();
  const found = rows.findIndex(function(row) { return String(row.id) === String(id); });
  const values = [id, p.nome, Number(p.cotas), p.status || 'ativo', p.criado_em || now, now];
  if (found < 0) sheet.appendRow(values); else sheet.getRange(found + 2, 1, 1, values.length).setValues([values]);
  log_({ action: found < 0 ? 'create' : 'update', entity: 'member', entityId: id, details: JSON.stringify({ nome: p.nome, cotas: p.cotas }) });
  return { id: id };
}

function recordPayment_(p) {
  requireFields_(p, ['membro_id', 'mes', 'pago']);
  const sheet = getSheet_(SHEETS.PAYMENTS);
  const rows = rowsAsObjects_(sheet);
  const existing = rows.find(function(row) { return String(row.membro_id) === String(p.membro_id) && Number(row.mes) === Number(p.mes); });
  const id = existing ? existing.id : Utilities.getUuid();
  const values = [id, p.membro_id, Number(p.mes), Boolean(p.pago), p.data_pagamento || '', Number(p.valor || 0), Number(p.multa || 0), p.observacao || '', new Date()];
  const index = rows.findIndex(function(row) { return String(row.id) === String(id); });
  if (index < 0) sheet.appendRow(values); else sheet.getRange(index + 2, 1, 1, values.length).setValues([values]);
  log_({ action: 'upsert', entity: 'payment', entityId: id, details: JSON.stringify({ membro_id: p.membro_id, mes: p.mes, pago: p.pago }) });
  return { id: id };
}

function createLoan_(p) {
  requireFields_(p, ['membro_id', 'principal', 'parcelas_total']);
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const id = p.id || Utilities.getUuid();
    const sheet = getSheet_(SHEETS.LOANS);
    const now = new Date();
    const values = [id, p.membro_id, p.avalista_id || '', p.data || now, p.prioridade || 'normal', p.motivo || '', Number(p.principal), Number(p.parcelas_total), Number(p.parcelas_pagas || 0), Number(p.taxa_juros || readConfig_().taxa_juros || 0.03), p.status || 'ativo', now];
    sheet.appendRow(values);
    log_({ action: 'create', entity: 'loan', entityId: id, details: JSON.stringify({ membro_id: p.membro_id, principal: p.principal }) });
    return { id: id };
  } finally {
    lock.releaseLock();
  }
}

function markInstallment_(p) {
  requireFields_(p, ['id']);
  const sheet = getSheet_(SHEETS.LOANS);
  const rows = rowsAsObjects_(sheet);
  const index = rows.findIndex(function(row) { return String(row.id) === String(p.id); });
  if (index < 0) throw new Error('Contrato não encontrado.');
  const row = rows[index];
  const paid = Math.min(Number(row.parcelas_total), Number(row.parcelas_pagas || 0) + 1);
  const status = paid >= Number(row.parcelas_total) ? 'quitado' : 'ativo';
  const values = [row.id, row.membro_id, row.avalista_id || '', row.data, row.prioridade || 'normal', row.motivo || '', Number(row.principal), Number(row.parcelas_total), paid, Number(row.taxa_juros), status, new Date()];
  sheet.getRange(index + 2, 1, 1, values.length).setValues([values]);
  log_({ action: 'installment', entity: 'loan', entityId: p.id, details: JSON.stringify({ parcelas_pagas: paid, status: status }) });
  return { id: p.id, parcelas_pagas: paid, status: status };
}

function addIncome_(p) {
  requireFields_(p, ['mes', 'valor']);
  const id = p.id || Utilities.getUuid();
  getSheet_(SHEETS.INCOME).appendRow([id, Number(p.mes), p.tipo || 'CDB', p.descricao || '', Number(p.valor), p.data_lancamento || new Date(), new Date()]);
  log_({ action: 'create', entity: 'income', entityId: id, details: JSON.stringify({ mes: p.mes, valor: p.valor }) });
  return { id: id };
}

function saveSettlement_(rows) {
  const sheet = getSheet_(SHEETS.SETTLEMENT);
  if (sheet.getLastRow() > 1) sheet.getRange(2, 1, sheet.getLastRow() - 1, HEADERS.SETTLEMENT.length).clearContent();
  if (rows.length) {
    const values = rows.map(function(r) { return [r.membro_id, r.nome, Number(r.aporte_nominal || 0), Number(r.fator_participacao || 0), Number(r.lucro_proporcional || 0), Number(r.saldo_devedor || 0), Number(r.resgate_liquido || 0), new Date()]; });
    sheet.getRange(2, 1, values.length, HEADERS.SETTLEMENT.length).setValues(values);
  }
  log_({ action: 'replace', entity: 'settlement', entityId: '', details: 'Rateio atualizado' });
  return { rows: rows.length };
}

function replaceAll_(snapshot) {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    setupCaixinha();
    const now = new Date();
    const config = snapshot.config || {};
    const configRows = [
      ['valor_cota', Number(config.valorCota || 100), 'Valor nominal de cada cota mensal'],
      ['taxa_juros', Number(config.taxaJuros || 0.03), 'Juros simples ao mês'],
      ['limite_pct', Number(config.limitePct || 0.8), 'Limite sem avalista'],
      ['multa_pct', Number(config.multaPct || 0.02), 'Multa fixa por atraso'],
      ['mora_dia', Number(config.moraDia || 0.001), 'Juros de mora por dia'],
      ['mes_atual', Number(config.mesAtual || 1), 'Mês corrente do ciclo'],
      ['inicio_ciclo', config.inicio || '2026-01-01', 'Data de início do ciclo'],
      ['nome_grupo', config.nomeGrupo || 'Caixinha Colaborativa', 'Nome usado nos relatórios']
    ];
    replaceRows_(SHEETS.CONFIG, configRows);

    const members = snapshot.membros || [];
    replaceRows_(SHEETS.MEMBERS, members.map(function(m) {
      return [m.id, m.nome, Number(m.cotas || 1), String(m.status || 'ativo').toLowerCase() === 'inativo' ? 'inativo' : 'ativo', m.criado_em || now, now];
    }));

    const payments = [];
    members.forEach(function(m) {
      Object.keys(m.pagamentos || {}).forEach(function(month) {
        const item = m.pagamentos[month];
        const paid = item === true || Boolean(item && item.pago);
        payments.push([Utilities.getUuid(), m.id, Number(month), paid, item && item.data || '', Number(item && item.valor || 0), Number(item && item.multa || 0), item && item.observacao || '', now]);
      });
    });
    replaceRows_(SHEETS.PAYMENTS, payments);

    replaceRows_(SHEETS.LOANS, (snapshot.emprestimos || []).map(function(e) {
      const total = Number(e.parcelasTotal || 1);
      const paid = Number(e.parcelasPagas || 0);
      return [e.id || Utilities.getUuid(), e.membroId, e.avalistaId || '', e.data || now, e.prioridade || 'normal', e.motivo || '', Number(e.principal || 0), total, paid, Number(e.taxaJuros || config.taxaJuros || 0.03), paid >= total ? 'quitado' : 'ativo', now];
    }));

    replaceRows_(SHEETS.INCOME, (snapshot.rendimentos || []).map(function(r) {
      return [r.id || Utilities.getUuid(), Number(r.mes || 1), r.tipo || 'CDB', r.descricao || '', Number(r.valor || 0), r.data_lancamento || now, now];
    }));
    log_({ action: 'replaceAll', entity: 'snapshot', entityId: '', details: JSON.stringify({ membros: members.length, pagamentos: payments.length }) });
    return { membros: members.length, pagamentos: payments.length };
  } finally {
    lock.releaseLock();
  }
}

function replaceRows_(sheetName, rows) {
  const sheet = getSheet_(sheetName);
  const width = HEADERS[sheetName === SHEETS.MEMBERS ? 'MEMBERS' : sheetName === SHEETS.PAYMENTS ? 'PAYMENTS' : sheetName === SHEETS.LOANS ? 'LOANS' : sheetName === SHEETS.INCOME ? 'INCOME' : 'CONFIG'].length;
  if (sheet.getLastRow() > 1) sheet.getRange(2, 1, sheet.getLastRow() - 1, width).clearContent();
  if (rows.length) sheet.getRange(2, 1, rows.length, width).setValues(rows);
}

function log_(p) {
  getSheet_(SHEETS.LOG).appendRow([new Date(), Session.getActiveUser().getEmail() || 'web-app', p.action || '', p.entity || '', p.entityId || '', p.details || '']);
  return true;
}

function authorize_(token) {
  const expected = PropertiesService.getScriptProperties().getProperty('API_TOKEN');
  if (!expected) throw new Error('Configure API_TOKEN em Propriedades do script antes de publicar.');
  if (!token || token !== expected) throw new Error('Token inválido.');
}

function parsePayload_(e) {
  if (!e || !e.postData || !e.postData.contents) return {};
  try { return JSON.parse(e.postData.contents); } catch (err) { throw new Error('Payload JSON inválido.'); }
}

function requireFields_(p, fields) { fields.forEach(function(field) { if (p[field] === undefined || p[field] === null || p[field] === '') throw new Error('Campo obrigatório ausente: ' + field); }); }
function getSheet_(name) { const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(name); if (!sheet) throw new Error('Aba ausente: ' + name + '. Execute setupCaixinha().'); return sheet; }
function ensureHeader_(sheet, headers) { sheet.getRange(1, 1, 1, headers.length).setValues([headers]); sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold').setBackground('#dbeafe'); }
function rowsAsObjects_(sheet) { const values = sheet.getDataRange().getValues(); if (values.length <= 1) return []; const headers = values[0].map(String); return values.slice(1).filter(function(row) { return row.some(function(cell) { return cell !== ''; }); }).map(function(row) { const obj = {}; headers.forEach(function(h, i) { obj[h] = row[i]; }); return obj; }); }
function json_(value) { return ContentService.createTextOutput(JSON.stringify(value)).setMimeType(ContentService.MimeType.JSON); }
