/* =========================================================
   MEDLAB — Estado, persistência (localStorage) e utilitários
   ========================================================= */
(function () {
  const KEY = 'medlab_app_v1';

  const defaultState = () => ({
    version: 1,
    seenOnboarding: false,
    loggedIn: false,
    profiles: [],            // [{id, nome, cpf, email, senha, nascimento, celular, convenio, carteirinha, parentesco, titular}]
    activeProfileId: null,
    consent: null,           // {aceitoEm, versao, compartilharMedico, comunicacoes}
    auth: { verifiedCpf: null, verifiedAt: null },
    cart: [],                // ids de exames
    pixPaid: null,           // {total, codigo, pagoEm}
    guias: [],               // {id, profileId, imagem, obs, enviadaEm, examesSugeridos}
    appointments: [],        // {id, profileId, exames, modalidade, endereco, data, hora, status, checklist, criadoEm, codigo, taxa, pagoPix}
    results: [],             // {id, profileId, titulo, exames, coletaEm, liberaEm, analitos, notified}
    notifications: [],       // {id, titulo, texto, link, criadaEm, lida}
    reminders: { enabled: true, noite: '21:00', manha: true, sent: {} },
    prepChecks: {},          // {"urina": [true,false,...]}
    settings: {
      fontScale: 1, dark: false, contraste: false, simplificado: false, reduzirMovimento: false,
      espacamento: false, daltonismo: 'nenhum', focoReforcado: false,
      vozAtiva: false, vozVelocidade: 1,
      alertasVisuais: false, somenteTexto: false, vlibras: false
    }
  });

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return defaultState();
      const s = Object.assign(defaultState(), JSON.parse(raw));
      if (s.profiles && s.profiles.length && !s.profiles.some(p => p.id === s.activeProfileId)) {
        s.activeProfileId = (s.profiles.find(p => p.titular) || s.profiles[0]).id;
      }
      return s;
    } catch (e) {
      console.warn('Estado corrompido, reiniciando.', e);
      return defaultState();
    }
  }

  const state = load();

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch (e) {
      MEDLAB.ui && MEDLAB.ui.toast('Armazenamento cheio. Remova guias antigas.', 'erro');
    }
  }

  function reset() {
    localStorage.removeItem(KEY);
    Object.keys(state).forEach(k => delete state[k]);
    Object.assign(state, defaultState());
  }

  /* ---------------- Utilitários ---------------- */
  const uid = (p = 'id') => p + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  const esc = (s) => String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

  const money = (v) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

  const pad = (n) => String(n).padStart(2, '0');
  const isoDate = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parseISO = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
  const DIAS_CURTOS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
  const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  const fmtDate = (s) => { const d = typeof s === 'string' ? parseISO(s) : s; return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`; };
  const fmtDateLong = (s) => { const d = parseISO(s); return `${DIAS[d.getDay()]}, ${d.getDate()} de ${MESES[d.getMonth()]}`; };
  const fmtDateTime = (ts) => { const d = new Date(ts); return `${fmtDate(d)} às ${pad(d.getHours())}:${pad(d.getMinutes())}`; };
  const apptDate = (a) => { const d = parseISO(a.data); const [h, m] = a.hora.split(':').map(Number); d.setHours(h, m, 0, 0); return d; };

  function onlyDigits(s) { return String(s || '').replace(/\D/g, ''); }
  function maskCPF(s) {
    const d = onlyDigits(s).slice(0, 11);
    return d.replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d{1,2})$/, '$1-$2');
  }
  function maskPhone(s) {
    const d = onlyDigits(s).slice(0, 11);
    if (d.length <= 10) return d.replace(/(\d{2})(\d)/, '($1) $2').replace(/(\d{4})(\d)/, '$1-$2');
    return d.replace(/(\d{2})(\d)/, '($1) $2').replace(/(\d{5})(\d)/, '$1-$2');
  }
  function validCPF(cpf) {
    const c = onlyDigits(cpf);
    if (c.length !== 11 || /^(\d)\1{10}$/.test(c)) return false;
    let s = 0;
    for (let i = 0; i < 9; i++) s += +c[i] * (10 - i);
    let r = (s * 10) % 11; if (r === 10) r = 0;
    if (r !== +c[9]) return false;
    s = 0;
    for (let i = 0; i < 10; i++) s += +c[i] * (11 - i);
    r = (s * 10) % 11; if (r === 10) r = 0;
    return r === +c[10];
  }
  function hideCPF(cpf) { const c = onlyDigits(cpf); return c ? `***.${c.slice(3, 6)}.${c.slice(6, 9)}-**` : '—'; }
  function age(nasc) {
    if (!nasc) return null;
    const b = parseISO(nasc), n = new Date();
    let a = n.getFullYear() - b.getFullYear();
    if (n.getMonth() < b.getMonth() || (n.getMonth() === b.getMonth() && n.getDate() < b.getDate())) a--;
    return a;
  }

  /* ---------------- Domínio ---------------- */
  const exam = (id) => MEDLAB.data.exames.find(e => e.id === id);
  const activeProfile = () => state.loggedIn ? (state.profiles.find(p => p.id === state.activeProfileId) || state.profiles.find(p => p.titular) || null) : null;
  const titular = () => state.profiles.find(p => p.titular) || null;

  /* Resumo do orçamento. Aplica automaticamente o desconto dos check-ups
     quando todos os exames do pacote estão no orçamento. */
  function cartSummary(ids = state.cart) {
    const items = ids.map(exam).filter(Boolean);
    const subtotal = items.reduce((s, e) => s + e.preco, 0);
    const restantes = new Set(ids);
    const descontos = [];
    MEDLAB.data.checkups
      .map(c => ({ c, ...checkupPrice(c) }))
      .sort((a, b) => (b.cheio - b.final) - (a.cheio - a.final))
      .forEach(({ c, cheio, final }) => {
        if (c.exames.every(id => restantes.has(id))) {
          c.exames.forEach(id => restantes.delete(id));
          descontos.push({ nome: c.nome, valor: Math.round((cheio - final) * 100) / 100 });
        }
      });
    const desconto = descontos.reduce((s, d) => s + d.valor, 0);
    const jejum = items.reduce((m, e) => Math.max(m, e.jejum), 0);
    const prazo = items.reduce((m, e) => Math.max(m, e.prazo), 0);
    const amostras = [...new Set(items.map(e => e.amostra))];
    return { items, subtotal, descontos, desconto, total: subtotal - desconto, jejum, prazo, amostras };
  }

  function checkupPrice(c) {
    const cheio = c.exames.reduce((s, id) => s + exam(id).preco, 0);
    return { cheio, final: Math.round(cheio * (1 - c.desconto) * 100) / 100 };
  }

  function notify(titulo, texto, link) {
    const n = { id: uid('n'), titulo, texto, link: link || '', criadaEm: Date.now(), lida: false };
    state.notifications.unshift(n);
    state.notifications = state.notifications.slice(0, 50);
    save();
    MEDLAB.push && MEDLAB.push.show(titulo, texto, link);
    return n;
  }

  /* Ocupação simulada e determinística dos horários (como se viesse da recepção) */
  function slotTaken(dateISO, hora, modalidade) {
    let h = 0;
    const key = dateISO + hora + modalidade;
    for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0;
    const ocupadoPorOutros = h % 100 < 35;
    const ocupadoPorMim = state.appointments.some(a => a.status === 'agendado' && a.data === dateISO && a.hora === hora && a.modalidade === modalidade);
    return ocupadoPorOutros || ocupadoPorMim;
  }

  function availableSlots(dateISO, modalidade) {
    const d = parseISO(dateISO);
    if (d.getDay() === 0) return [];
    let slots = MEDLAB.data.slots[modalidade].slice();
    if (d.getDay() === 6) slots = slots.filter(s => s <= '09:30');
    const now = new Date();
    if (isoDate(now) === dateISO) {
      const nowStr = `${pad(now.getHours())}:${pad(now.getMinutes())}`;
      slots = slots.filter(s => s > nowStr);
    }
    return slots.map(s => ({ hora: s, livre: !slotTaken(dateISO, s, modalidade) }));
  }

  function fastingStart(a) {
    const s = cartSummary(a.exames);
    if (!s.jejum) return null;
    return new Date(apptDate(a).getTime() - s.jejum * 3600 * 1000);
  }

  function formatDuration(ms) {
    const totalSec = Math.max(0, Math.floor(ms / 1000));
    const d = Math.floor(totalSec / 86400);
    const h = Math.floor((totalSec % 86400) / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    const s = totalSec % 60;
    const hms = `${pad(h)}:${pad(m)}:${pad(s)}`;
    return {
      d, h, m, s,
      text: d > 0 ? `${d}d ${hms}` : hms,
      short: d > 0 ? `${d}d ${h}h ${pad(m)}min` : `${h}h ${pad(m)}min`
    };
  }

  function nextCollectionDate(hora = '07:00', now = new Date()) {
    const [hh, mm] = (hora || '07:00').split(':').map(Number);
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hh || 0, mm || 0, 0, 0);
    if (d.getTime() <= now.getTime()) d.setDate(d.getDate() + 1);
    return d;
  }

  /* Regra de negócio do Tempo de Jejum:
     - Prevalece o maior jejum entre os exames (12h > 8h > 4h > 0h)
     - Estados: 'nofast' (0h), 'pre' (aguardando início), 'active' (em jejum), 'done' (coleta atingida) */
  function fastingRule(coletaDate, jejumHoras, now = new Date()) {
    const horas = Math.max(0, Number(jejumHoras) || 0);
    if (!horas) {
      return {
        status: 'nofast', horas: 0, inicio: null, coleta: coletaDate,
        progress: 100, timer: '00:00:00',
        label: 'Sem jejum obrigatório',
        sublabel: 'Alimentação normal liberada · água sempre liberada'
      };
    }
    const inicio = new Date(coletaDate.getTime() - horas * 3600 * 1000);
    const nowMs = now.getTime(), iniMs = inicio.getTime(), colMs = coletaDate.getTime();
    if (nowMs < iniMs) {
      const dur = formatDuration(iniMs - nowMs);
      return {
        status: 'pre', horas, inicio, coleta: coletaDate,
        progress: 0, timer: dur.text,
        label: 'Contagem para iniciar o jejum',
        sublabel: `Início em ${dur.short} · água liberada`
      };
    }
    if (nowMs < colMs) {
      const rem = formatDuration(colMs - nowMs);
      const elapsed = formatDuration(nowMs - iniMs);
      const progress = Math.min(100, Math.max(0, Math.round(((nowMs - iniMs) / (colMs - iniMs)) * 100)));
      return {
        status: 'active', horas, inicio, coleta: coletaDate,
        progress, timer: rem.text,
        label: 'Em jejum · tempo restante para coleta',
        sublabel: `Cumprido: ${elapsed.short} de ${horas}h · água pura liberada`
      };
    }
    return {
      status: 'done', horas, inicio, coleta: coletaDate,
      progress: 100, timer: '00:00:00',
      label: 'Jejum concluído',
      sublabel: 'Horário da coleta atingido'
    };
  }

  /* Laudos de demonstração criados no cadastro do perfil */
  const ANALITOS = {
    hemograma: [
      ['Hemácias', '4,82', 'milhões/mm³', '4,50 a 5,90', ''],
      ['Hemoglobina', '14,2', 'g/dL', '13,5 a 17,5', ''],
      ['Hematócrito', '42,1', '%', '41,0 a 53,0', ''],
      ['Leucócitos', '6.800', '/mm³', '4.000 a 11.000', ''],
      ['Plaquetas', '245.000', '/mm³', '150.000 a 450.000', '']
    ],
    glicemia: [['Glicose', '92', 'mg/dL', '70 a 99', '']],
    lipidico: [
      ['Colesterol total', '212', 'mg/dL', 'Desejável < 190', 'alto'],
      ['HDL', '48', 'mg/dL', '> 40', ''],
      ['LDL', '138', 'mg/dL', 'Desejável < 130', 'alto'],
      ['VLDL', '26', 'mg/dL', '< 30', '']
    ],
    triglicerides: [['Triglicerídeos', '131', 'mg/dL', '< 150', '']],
    tsh: [['TSH', '2,10', 'µUI/mL', '0,40 a 4,00', '']],
    t4l: [['T4 livre', '1,12', 'ng/dL', '0,70 a 1,80', '']]
  };

  function seedResults(profileId) {
    const day = 86400000, now = Date.now();
    state.results.push(
      { id: uid('l'), profileId, titulo: 'Hemograma completo', exames: ['hemograma'], coletaEm: now - 12 * day, liberaEm: now - 11 * day, notified: true },
      { id: uid('l'), profileId, titulo: 'Glicemia e perfil lipídico', exames: ['glicemia', 'lipidico', 'triglicerides'], coletaEm: now - 3 * day, liberaEm: now - 2 * day, notified: true },
      { id: uid('l'), profileId, titulo: 'Tireoide (TSH e T4 livre)', exames: ['tsh', 't4l'], coletaEm: now - 2 * 3600000, liberaEm: now + 2 * 60000, notified: false }
    );
  }

  const HISTORICO = {
    glicemia: { nome: 'Glicose em jejum', un: 'mg/dL', refMax: 99, pontos: [['Jun', 104], ['Ago', 98], ['Out', 95], ['Atual', 92]] },
    lipidico: { nome: 'Colesterol total', un: 'mg/dL', refMax: 190, pontos: [['Jun', 234], ['Ago', 226], ['Out', 219], ['Atual', 212]] },
    hemograma: { nome: 'Hemoglobina', un: 'g/dL', refMax: 17.5, pontos: [['Jun', 13.6], ['Ago', 13.9], ['Out', 14.0], ['Atual', 14.2]] },
    tsh: { nome: 'TSH', un: 'µUI/mL', refMax: 4.0, pontos: [['Jun', 2.8], ['Ago', 2.5], ['Out', 2.3], ['Atual', 2.1]] }
  };

  const resultReady = (r) => Date.now() >= r.liberaEm;
  const resultRows = (r) => r.exames.map(id => ({ exame: exam(id), analitos: ANALITOS[id] || [['Resultado', 'Normal', '', 'Ver laudo', '']] }));
  const resultHistory = (r) => r.exames.map(id => HISTORICO[id]).filter(Boolean);

  /* Hash determinístico com sal para não guardar senha em texto puro no localStorage */
  function hashSecret(pwd, salt = 'medlab_v1') {
    const str = `${salt}:${String(pwd || '')}`;
    let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
    for (let i = 0; i < str.length; i++) {
      const ch = str.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return 'h$' + (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
  }
  function checkSecret(pwd, stored, salt = 'medlab_v1') {
    if (!stored) return true;
    return stored.startsWith('h$') ? hashSecret(pwd, salt) === stored : stored === pwd;
  }

  function syncEmail(tipo, dados = {}) {
    const p = activeProfile() || titular();
    const payload = {
      tipo,
      destino: MEDLAB.data.unidade.email,
      paciente: (dados.paciente || (p && p.nome) || 'Visitante'),
      replyTo: dados.email || (p && p.email) || '',
      assunto: dados.assunto || `MEDLAB App — ${tipo}`,
      resumo: dados.resumo || '',
      dados
    };
    return fetch('/api/email/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Medlab-Client': 'medlab-pwa-v1' },
      body: JSON.stringify(payload)
    }).catch(() => null);
  }

  function seedDemoAccount() {
    let t = titular();
    if (!t) {
      const id = uid('p');
      t = { id, titular: true, parentesco: 'Titular', nome: 'Maria da Silva', cpf: '52998224725', email: 'maria.silva@exemplo.com', senha: hashSecret('1234', '52998224725'), nascimento: '1986-04-15', celular: '81998765432', convenio: 'Hapvida', carteirinha: '88492011' };
      state.profiles = [t];
      state.consent = { aceitoEm: Date.now(), versao: '1.0', comunicacoes: true, compartilharMedico: true };
      seedResults(id);
    }
    if (!state.appointments.some(a => a.status === 'agendado' && a.profileId === t.id)) {
      const amanha = new Date(); amanha.setDate(amanha.getDate() + 1);
      if (amanha.getDay() === 0) amanha.setDate(amanha.getDate() + 1);
      state.appointments.push({
        id: uid('a'), profileId: t.id, exames: ['hemograma', 'glicemia', 'lipidico'], modalidade: 'unidade',
        endereco: null, data: isoDate(amanha), hora: '07:30', status: 'agendado',
        checklist: { preparo: true, jejum: true, doc: true, pedido: true, carteirinha: true },
        criadoEm: Date.now() - 3600000, codigo: 'ML-842B', taxa: 0
      });
    }
    state.loggedIn = true;
    state.activeProfileId = t.id;
    save();
    return t;
  }

  MEDLAB.store = {
    state, save, reset, uid, esc, money, pad, isoDate, parseISO, fmtDate, fmtDateLong, fmtDateTime,
    DIAS, DIAS_CURTOS, MESES, apptDate, onlyDigits, maskCPF, maskPhone, validCPF, hideCPF, age,
    exam, activeProfile, titular, cartSummary, checkupPrice, notify, availableSlots, fastingStart,
    fastingRule, nextCollectionDate,
    seedResults, seedDemoAccount, resultReady, resultRows, resultHistory, hashSecret, checkSecret, syncEmail
  };
})();
