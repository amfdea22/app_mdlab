/* =========================================================
   MENU 2 — Preparo e Orientações
   MENU 3 — Agendamento
   ========================================================= */
(function () {
  const { route, actions } = MEDLAB;
  const I = MEDLAB.I, C = MEDLAB.C, S = MEDLAB.store, D = MEDLAB.data, UI = MEDLAB.ui;
  const esc = S.esc;
  const hm = (d) => `${S.pad(d.getHours())}:${S.pad(d.getMinutes())}`;
  const nextAppt = (pid) => S.state.appointments
    .filter(a => a.status === 'agendado' && (!pid || a.profileId === pid))
    .sort((a, b) => S.apptDate(a) - S.apptDate(b))[0];

  function checklistItems(exames, profile) {
    const s = S.cartSummary(exames);
    const it = [{ k: 'preparo', label: 'Li e entendi o preparo dos meus exames' }];
    if (s.jejum) it.push({ k: 'jejum', label: `Vou cumprir ${s.jejum}h de jejum (água liberada)` });
    it.push({ k: 'doc', label: 'Vou levar documento oficial com foto' });
    it.push({ k: 'pedido', label: 'Vou levar o pedido médico (se houver)' });
    if (profile && profile.convenio && profile.convenio !== 'Particular') it.push({ k: 'carteirinha', label: `Vou levar a carteirinha do ${profile.convenio}` });
    const extra = s.amostras.filter(a => a !== 'sangue');
    if (extra.length) it.push({ k: 'amostra', label: `Vou levar a amostra de ${extra.join(' e ')} coletada conforme orientação` });
    return it;
  }
  MEDLAB.checklistItems = checklistItems;

  /* Helper compartilhado para atualizar a contagem regressiva do jejum a cada 1s */
  function startFastingTicker(coletaDate, horas, prefix) {
    const upd = () => {
      const card = document.getElementById(`${prefix}Card`);
      const timer = document.getElementById(`${prefix}Timer`);
      const label = document.getElementById(`${prefix}Label`);
      const sub = document.getElementById(`${prefix}Sub`);
      const bar = document.getElementById(`${prefix}Bar`);
      if (!timer) return;
      const r = S.fastingRule(coletaDate, horas);
      timer.textContent = r.timer;
      if (label) label.textContent = r.label;
      if (sub) sub.textContent = r.sublabel;
      if (bar) bar.style.width = `${r.progress}%`;
      if (card) {
        card.classList.toggle('nofast', r.status === 'nofast' || r.status === 'done');
        card.classList.toggle('is-active', r.status === 'active');
      }
    };
    upd();
    const id = setInterval(upd, 1000);
    return () => clearInterval(id);
  }

  function fastingCountdownHTML(coletaDate, horas, prefix) {
    const r = S.fastingRule(coletaDate, horas);
    return `
      <div class="countdown-box" aria-live="off">
        <div class="row-between">
          <small id="${prefix}Label" class="countdown-label">${r.label}</small>
          <span class="countdown-pill">${horas ? `${horas}h` : 'Livre'}</span>
        </div>
        <div id="${prefix}Timer" class="countdown-timer">${r.timer}</div>
        ${horas ? `<div class="progress countdown-progress"><span id="${prefix}Bar" style="width:${r.progress}%"></span></div>` : ''}
        <small id="${prefix}Sub" class="countdown-sub">${r.sublabel}</small>
      </div>`;
  }

  /* ======================= MENU 2 ======================= */
  route('/preparo', () => {
    const p = S.activeProfile(), a = nextAppt(p && p.id);
    const cart = S.cartSummary();
    const horas = a ? S.cartSummary(a.exames).jejum : (cart.jejum || 12);
    const coleta = a ? S.apptDate(a) : S.nextCollectionDate('07:00');
    const rule = S.fastingRule(coleta, horas);
    const f = rule.inicio;
    const diaLabel = (d) => d.toDateString() === new Date().toDateString() ? 'Hoje' : `${S.DIAS[d.getDay()]}, ${S.fmtDate(d)}`;
    const waTexto = [
      'MEDLAB Diagnósticos — Guia de Preparo',
      a ? `Próxima coleta: ${S.fmtDateLong(a.data)} às ${a.hora}` : null,
      a ? (f ? `Jejum: iniciar às ${hm(f)} (${horas}h de jejum). Água liberada.` : 'Seus exames não exigem jejum.') : 'Jejum: Colesterol/Triglicerídeos (12h), Glicemia (8h), TGO/TGP/B12/Ferritina (4h), Hemograma/TSH (sem jejum). Água pura sempre liberada.',
      'Levar: documento oficial com foto, pedido médico e carteirinha do convênio (se houver).'
    ].filter(Boolean).join('\n');
    return {
      title: 'Preparo e Orientações', sub: 'Jejum, coletas e lembretes', tab: 'preparo',
      html: `
        <div id="prepCard" class="card fasting-card ${rule.status === 'nofast' || rule.status === 'done' ? 'nofast' : ''} ${rule.status === 'active' ? 'is-active' : ''}">
          <div class="row-between">
            <small class="kicker">${a ? `Sua próxima coleta · ${S.fmtDateLong(a.data)} às ${a.hora}` : `Tempo de jejum · ${cart.items.length ? 'seu orçamento' : 'referência 12h'}`}</small>
            ${!a ? `<a class="fast-edit-link" href="#/preparo/jejum?h=${horas}&hora=07:00">Ajustar horário ›</a>` : ''}
          </div>
          ${f ? `<p class="fast-big">Comece o jejum às <b>${hm(f)}</b> <small class="muted">(${diaLabel(f)})</small></p>`
              : `<p class="fast-big">Seus exames não exigem jejum</p>`}
          ${fastingCountdownHTML(coleta, horas, 'prep')}
          ${!a ? `<small class="hint">Simulação para coleta às 07:00 (${diaLabel(coleta)}). Prevalece sempre o maior jejum entre os exames.</small>` : ''}
        </div>
        ${C.menuList(MEDLAB.SITEMAP[1].itens)}
        <div class="actions-compact no-print">
          <button class="btn btn-primario btn-compact" data-action="baixarPreparoPDF" data-tipo="completo">${I.download} Baixar PDF dos preparos</button>
          <a class="btn btn-ok btn-compact" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(waTexto)}">${I.whatsapp} Enviar para WhatsApp</a>
        </div>`,
      mount: () => startFastingTicker(coleta, horas, 'prep')
    };
  });

  /* 2.1 Tempo de Jejum */
  route('/preparo/jejum', (params, query) => {
    const grupos = [12, 8, 4, 0].map(h => ({ h, ex: D.exames.filter(e => e.jejum === h) }));
    const cart = S.cartSummary();
    const horas = query.h !== undefined ? +query.h : (cart.jejum || 12);
    const hora = query.hora || '07:00';
    const coleta = S.nextCollectionDate(hora);
    const inicio = horas ? new Date(coleta.getTime() - horas * 3600000) : coleta;
    const diaTexto = inicio.toDateString() === new Date().toDateString() ? 'de hoje' : (inicio.getDate() !== coleta.getDate() ? 'da noite anterior' : 'do dia da coleta');
    return {
      title: '2.1 Tempo de Jejum', sub: 'Regras visuais em horas por exame', tab: 'preparo', back: '#/preparo',
      html: `
        <div id="calcCard" class="card calc">
          <h3>${I.clock} Calculadora de jejum</h3>
          <div class="row">
            <label class="field grow"><span>Horário da coleta</span><input type="time" value="${hora}" data-change="jejumCalc" id="jcHora" step="1800"></label>
            <label class="field grow"><span>Jejum</span><select data-change="jejumCalc" id="jcHoras">
              ${[0, 4, 8, 12].map(h => `<option value="${h}" ${h === horas ? 'selected' : ''}>${h ? h + ' horas' : 'Sem jejum'}</option>`).join('')}</select></label>
          </div>
          <div class="calc-result ${horas ? '' : 'nofast'}">
            ${horas ? `<span>Pare de comer às</span><b>${hm(inicio)}</b><span>${diaTexto} (coleta às ${hora})</span>` : `<b>Pode comer normalmente</b><span>Exame sem exigência de jejum</span>`}
          </div>
          ${fastingCountdownHTML(coleta, horas, 'calc')}
          <p class="ok-text">Água pura liberada durante todo o jejum. Regra clínica: prevalece o maior jejum entre os exames (12h &gt; 8h &gt; 4h &gt; 0h).</p>
          ${cart.items.length ? `<small class="muted">Seu orçamento atual exige <b>${cart.jejum ? cart.jejum + 'h' : 'nenhum jejum'}</b> (maior jejum entre os exames).</small>` : ''}
        </div>
        ${grupos.map(g => `
          <div class="card fast-group ${g.h ? 'amber' : 'green'}">
            <div class="fast-head"><span class="fast-h">${g.h ? g.h + 'h' : 'Livre'}</span><strong>${g.h ? `Jejum de ${g.h} horas` : 'Sem jejum obrigatório'}</strong></div>
            <ul>${g.ex.map(e => `<li><a href="#/inicio/exame/${e.id}">${esc(e.nome)}</a></li>`).join('')}</ul>
          </div>`).join('')}
        <div class="card"><h3>O que evitar durante o jejum</h3><p>Café, chá, sucos, chiclete, bala e cigarro. Bebida alcoólica: suspender 72h antes de colesterol, triglicerídeos e TGO/TGP.</p>
        <p><b>Remédios de uso contínuo:</b> mantenha, salvo orientação do seu médico.</p></div>
        <div class="row no-print">
          <button class="btn btn-primario grow" data-action="baixarPreparoPDF" data-tipo="jejum" data-hora="${hora}" data-horas="${horas}" data-inicio="${hm(inicio)}">${I.download} Baixar PDF do jejum</button>
          <button class="btn btn-secundario" data-action="imprimirPreparo">Imprimir</button>
        </div>`,
      mount: () => startFastingTicker(coleta, horas, 'calc')
    };
  });
  actions.baixarPreparoPDF = (b) => {
    const tipo = b.dataset.tipo || 'completo';
    const opts = b.dataset.hora ? { hora: b.dataset.hora, horas: +b.dataset.horas, inicio: b.dataset.inicio } : {};
    const blob = MEDLAB.pdf.preparoPDF(tipo, opts);
    MEDLAB.app.download(blob, `preparo-medlab-${tipo}.pdf`);
    UI.toast('PDF de preparo salvo no dispositivo');
  };
  actions.imprimirPreparo = () => window.print();
  actions.jejumCalc = () => {
    const h = document.getElementById('jcHoras').value, hora = document.getElementById('jcHora').value || '07:00';
    location.hash = `#/preparo/jejum?h=${h}&hora=${hora}`;
  };

  /* 2.2 Coleta de Urina e Fezes */
  route('/preparo/coleta', (params, query) => {
    const t = query.t === 'fezes' ? 'fezes' : 'urina';
    const inst = D.coletaInstrucoes[t];
    const checks = S.state.prepChecks[t] || [];
    const feitos = inst.passos.filter((_, i) => checks[i]).length;
    return {
      title: '2.2 Coleta de Urina e Fezes', sub: 'Passo a passo ilustrado', tab: 'preparo', back: '#/preparo',
      html: `
        <div class="seg" role="tablist">
          <a class="seg-btn ${t === 'urina' ? 'active' : ''}" href="#/preparo/coleta?t=urina" role="tab">Urina</a>
          <a class="seg-btn ${t === 'fezes' ? 'active' : ''}" href="#/preparo/coleta?t=fezes" role="tab">Fezes</a>
        </div>
        <h3 class="mt">${inst.titulo}</h3>
        <div class="progress big"><span style="width:${Math.round(feitos / inst.passos.length * 100)}%"></span></div>
        <small class="muted">${feitos} de ${inst.passos.length} passos concluídos</small>
        <ol class="steps">${inst.passos.map((txt, i) => `
          <li class="${checks[i] ? 'done' : ''}">
            <button data-action="coletaCheck" data-t="${t}" data-i="${i}" aria-pressed="${!!checks[i]}">
              <span class="step-n">${checks[i] ? '✓' : i + 1}</span><span class="grow">${txt}</span>
            </button></li>`).join('')}</ol>
        ${feitos === inst.passos.length ? `<div class="banner banner-green"><span><strong>Tudo certo</strong><small>Leve a amostra à unidade dentro do prazo indicado.</small></span></div>` : ''}
        <div class="row no-print">
          <button class="btn btn-primario grow" data-action="baixarPreparoPDF" data-tipo="coleta">${I.download} Baixar PDF da coleta</button>
          <button class="btn btn-secundario" data-action="imprimirPreparo">Imprimir</button>
        </div>
        <button class="btn btn-texto btn-block no-print" data-action="coletaReset" data-t="${t}">Recomeçar passo a passo</button>`
    };
  });
  actions.coletaCheck = (b) => {
    const { t, i } = b.dataset; const arr = S.state.prepChecks[t] = S.state.prepChecks[t] || [];
    arr[+i] = !arr[+i]; S.save(); MEDLAB.app.render(true);
  };
  actions.coletaReset = (b) => { S.state.prepChecks[b.dataset.t] = []; S.save(); MEDLAB.app.render(); };

  /* 2.3 Checklist Pré-Exame */
  route('/preparo/checklist', () => {
    const p = S.activeProfile(), a = nextAppt(p && p.id);
    if (!a) return {
      title: '2.3 Checklist Pré-Exame', sub: 'Confirmação obrigatória', tab: 'preparo', back: '#/preparo',
      html: `<div class="banner banner-blue">${I.list}<span><strong>Como funciona</strong><small>Antes de concluir um agendamento, você confirma estes itens. Assim ninguém perde a viagem.</small></span></div>
        <div class="card"><ul class="check-preview">${checklistItems(S.state.cart.length ? S.state.cart : ['glicemia', 'eas'], p).map(i => `<li>☐ ${esc(i.label)}</li>`).join('')}</ul></div>
        ${C.empty('calendar', 'Nenhuma coleta agendada', 'Quando você agendar, o checklist da sua coleta aparece aqui.', `<a class="btn btn-primario" href="#/agendar">Agendar coleta</a>`)}`
    };
    const prof = S.state.profiles.find(x => x.id === a.profileId);
    const items = checklistItems(a.exames, prof);
    const ok = items.filter(i => a.checklist[i.k]).length;
    return {
      title: '2.3 Checklist Pré-Exame', sub: 'Confira antes de sair de casa', tab: 'preparo', back: '#/preparo',
      html: `
        <div class="card"><small class="muted">Coleta de ${esc(prof ? prof.nome : '')}</small><strong>${S.fmtDateLong(a.data)} às ${a.hora}</strong></div>
        <div class="progress big"><span style="width:${Math.round(ok / items.length * 100)}%"></span></div>
        <div class="card checklist">${items.map(i => `
          <label class="check big"><input type="checkbox" ${a.checklist[i.k] ? 'checked' : ''} data-change="apptCheck" data-id="${a.id}" data-k="${i.k}"><span>${esc(i.label)}</span></label>`).join('')}</div>
        ${ok === items.length ? `<div class="banner banner-green">${I.check}<span><strong>Pronto para a coleta!</strong><small>Até ${S.parseISO(a.data).getDate() === new Date().getDate() ? 'logo' : 'lá'} 💙</small></span></div>` : ''}`
    };
  });
  actions.apptCheck = (inp) => {
    const a = S.state.appointments.find(x => x.id === inp.dataset.id);
    a.checklist[inp.dataset.k] = inp.checked; S.save(); MEDLAB.app.render(true);
  };

  /* 2.4 Lembrete Noturno */
  route('/preparo/lembrete', () => {
    const r = S.state.reminders, perm = MEDLAB.push.permission();
    const futuros = S.state.appointments.filter(a => a.status === 'agendado');
    return {
      title: '2.4 Lembrete Noturno', sub: 'Aviso na véspera da coleta', tab: 'preparo', back: '#/preparo',
      html: `
        <div class="card">
          ${C.toggle('remOn', 'Lembretes de jejum', r.enabled, 'remToggle', 'Aviso na noite anterior com a hora de começar o jejum')}
          <label class="field"><span>Horário do lembrete da véspera</span><input type="time" value="${r.noite}" data-change="remHora" ${r.enabled ? '' : 'disabled'}></label>
          ${C.toggle('remManha', 'Lembrete 1h antes da coleta', r.manha, 'remManha', 'Inclui a lista do que levar')}
        </div>
        <div class="card">
          <div class="row-between"><strong>Notificações do celular</strong>${{ granted: '<span class="chip chip-green">Permitidas</span>', denied: '<span class="chip chip-gray">Bloqueadas</span>', default: '<span class="chip chip-amber">Não ativadas</span>', unsupported: '<span class="chip chip-gray">Indisponível</span>' }[perm]}</div>
          ${perm === 'default' ? `<button class="btn btn-primario btn-block" data-action="pedirPermissao">${I.bell} Permitir notificações</button>` : ''}
          ${perm === 'denied' ? '<small class="muted">Libere nas configurações do navegador. Os lembretes continuam aparecendo dentro do app.</small>' : ''}
          <button class="btn btn-secundario btn-block" data-action="remTeste">Testar lembrete agora</button>
        </div>
        <div class="section-head"><h3>Lembretes programados</h3></div>
        ${futuros.length ? `<div class="stack">${futuros.map(a => {
          const v = S.apptDate(a); v.setDate(v.getDate() - 1); const [h, m] = r.noite.split(':'); v.setHours(+h, +m);
          const f = S.fastingStart(a);
          return `<div class="card rem"><span class="rem-ico">${I.moon}</span><span class="grow"><strong>${S.fmtDate(v)} às ${r.noite}</strong>
            <small class="muted">Coleta ${S.fmtDate(a.data)} ${a.hora}${f ? ' · jejum a partir de ' + hm(f) : ' · sem jejum'}</small></span>
            ${r.enabled ? (r.sent[a.id + ':noite'] ? '<span class="chip chip-green">Enviado</span>' : '<span class="chip chip-blue">Agendado</span>') : '<span class="chip chip-gray">Desligado</span>'}</div>`;
        }).join('')}</div>` : C.empty('moon', 'Sem coletas futuras', 'Agende uma coleta e o lembrete é programado automaticamente.')}
        <p class="hint sec">ℹ️ Protótipo: os lembretes disparam enquanto o app estiver aberto. Em produção, seriam enviados por push/WhatsApp pelo servidor.</p>`
    };
  });
  actions.remToggle = (i) => { S.state.reminders.enabled = i.checked; S.save(); MEDLAB.app.render(true); };
  actions.remManha = (i) => { S.state.reminders.manha = i.checked; S.save(); };
  actions.remHora = (i) => { S.state.reminders.noite = i.value || '21:00'; S.state.reminders.sent = {}; S.save(); UI.toast('Horário do lembrete atualizado'); MEDLAB.app.render(true); };
  actions.remTeste = () => S.notify('Lembrete MEDLAB (teste)', 'Amanhã tem coleta. Comece o jejum no horário indicado — água liberada.', '#/preparo');

  /* ======================= MENU 3 ======================= */
  const FKEY = 'medlab_flow';
  const flow = () => {
    if (!MEDLAB.flow) { try { MEDLAB.flow = JSON.parse(sessionStorage.getItem(FKEY)); } catch (e) { /* */ } }
    if (!MEDLAB.flow) MEDLAB.flow = { step: 1, modalidade: '', endereco: {}, data: '', hora: '', checklist: {} };
    return MEDLAB.flow;
  };
  const saveFlow = () => sessionStorage.setItem(FKEY, JSON.stringify(MEDLAB.flow));
  const resetFlow = () => { MEDLAB.flow = null; sessionStorage.removeItem(FKEY); };

  route('/agendar', () => {
    const f = flow(), p = S.activeProfile();
    const meus = S.state.appointments.filter(a => a.status === 'agendado');
    return {
      title: 'Agendamento', sub: 'Reserve em menos de 3 minutos', tab: 'agendar',
      html: `
        ${f.step > 1 || f.modalidade ? `<a class="banner banner-blue" href="#/agendar/novo">${I.calendar}<span><strong>Continuar agendamento</strong><small>Você parou na etapa ${f.step} de 4</small></span>${I.chevron}</a>` : ''}
        <div class="photo-grid">
          <a class="photo-card" href="#/agendar/unidade">
            <img src="img/unidade-medlab.jpg" alt="Unidade Brasília Teimosa">
            <div class="photo-card-body"><strong>Na unidade</strong><small>Brasília Teimosa · 06:30</small></div>
          </a>
          <a class="photo-card" href="#/agendar/domiciliar">
            <img src="img/coleta-domiciliar.jpg" alt="Coleta domiciliar">
            <div class="photo-card-body"><strong>Em casa</strong><small>Coleta domiciliar</small></div>
          </a>
        </div>
        ${C.menuList(MEDLAB.SITEMAP[2].itens.map(i => i.code === '3.4' ? { ...i, desc: meus.length ? `${meus.length} agendamento(s) ativo(s)` : i.desc } : i))}
        ${S.state.cart.length ? `<a class="btn btn-primario btn-block btn-lg" href="#/agendar/novo">${I.calendar} Agendar meu orçamento (${S.state.cart.length})</a>` : ''}`
    };
  });

  /* 3.1 Unidade Brasília Teimosa */
  route('/agendar/unidade', () => {
    const U = D.unidade;
    return {
      title: '3.1 Unidade Brasília Teimosa', sub: 'Coleta presencial com horários da manhã', tab: 'agendar', back: '#/agendar',
      html: `
        <a class="map-card" href="${U.mapsUrl}" target="_blank" rel="noopener" aria-label="Abrir mapa">
          <div class="map-photo">
            <img src="img/unidade-medlab.jpg" alt="Recepção da Unidade MEDLAB Brasília Teimosa">
            <span class="map-badge">${I.pin} Brasília Teimosa</span>
          </div>
          <div class="map-info"><strong>${esc(U.nome)}</strong><small>${esc(U.endereco)}</small><span class="link">Como chegar no mapa ›</span></div>
        </a>
        <div class="card"><h3>Horário de funcionamento</h3>
          <table class="hours">${U.horario.map(([d, h]) => `<tr><td>${d}</td><td>${h}</td></tr>`).join('')}</table>
          <p class="warn-text">${U.coletaJejum} — pacientes em jejum têm prioridade.</p></div>
        <div class="card"><h3>Diferenciais da unidade</h3><ul class="tips"><li>Atendimento sem fila com horário marcado</li><li>Sem taxa adicional</li><li>Prioridade legal para idosos, gestantes e PcD</li></ul></div>
        <button class="btn btn-primario btn-block btn-lg" data-action="iniciarFlow" data-m="unidade">Agendar na unidade</button>`
    };
  });

  /* 3.2 Coleta Domiciliar */
  route('/agendar/domiciliar', () => ({
    title: '3.2 Coleta Domiciliar', sub: 'Agendamento em casa ou no trabalho', tab: 'agendar', back: '#/agendar',
    html: `
      <div class="visual-banner">
        <img src="img/coleta-domiciliar.jpg" alt="Profissional MEDLAB em coleta domiciliar">
        <div class="visual-banner-overlay">
          <span class="hero-pill">Conforto e segurança</span>
          <h2>Coleta no conforto de casa</h2>
          <p>Equipe qualificada em Brasília Teimosa (grátis), Pina, Boa Viagem e região.</p>
        </div>
      </div>
      <div class="card"><h3>${I.truck} Como funciona</h3>
        <ol class="mini-steps"><li>Você escolhe o endereço e o horário</li><li>Nossa equipe confirma pelo WhatsApp</li><li>O(a) coletador(a) chega com material descartável</li><li>O laudo sai no app, como na unidade</li></ol></div>
      <div class="card"><h3>${I.pin} Bairros atendidos e taxa</h3>
        <table class="hours">${D.bairrosDomiciliar.map(b => `<tr><td>${b.nome}</td><td>${b.taxa ? S.money(b.taxa) : '<b class="ok-text">Grátis</b>'}</td></tr>`).join('')}</table></div>
      <div class="banner banner-blue">${I.users}<span><strong>Ideal para idosos, gestantes e crianças</strong><small>Agende em nome de um dependente em Perfil › Dependentes.</small></span></div>
      <button class="btn btn-primario btn-block btn-lg" data-action="iniciarFlow" data-m="domiciliar">${I.calendar} Agendar coleta em casa</button>`
  }));

  actions.iniciarFlow = (b) => {
    const f = flow(); f.modalidade = b.dataset.m; f.hora = ''; f.step = 1; saveFlow();
    location.hash = '#/agendar/novo';
  };

  /* Seletor de data e horário (reutilizado em 3.3, fluxo e reagendamento) */
  function dateStrip(ctx, sel, modalidade) {
    const days = [];
    const d0 = new Date(); d0.setHours(0, 0, 0, 0);
    for (let i = 0; i < 14; i++) { const d = new Date(d0); d.setDate(d0.getDate() + i); days.push(d); }
    return `<div class="date-strip" role="listbox" aria-label="Escolha a data">${days.map(d => {
      const iso = S.isoDate(d), slots = S.availableSlots(iso, modalidade), livres = slots.filter(s => s.livre).length;
      return `<button class="date-btn ${iso === sel ? 'active' : ''}" ${livres ? '' : 'disabled'} data-action="pickDate" data-ctx="${ctx}" data-date="${iso}" role="option" aria-selected="${iso === sel}">
        <small>${S.DIAS_CURTOS[d.getDay()]}</small><b>${d.getDate()}</b><small>${livres ? livres + ' vagas' : (d.getDay() === 0 ? 'fechado' : 'lotado')}</small></button>`;
    }).join('')}</div>`;
  }
  function slotGrid(ctx, data, modalidade, sel) {
    if (!data) return '<p class="muted center">Escolha uma data acima para ver os horários.</p>';
    const slots = S.availableSlots(data, modalidade);
    if (!slots.length) return '<p class="muted center">Sem horários nesta data.</p>';
    return `<div class="slot-grid">${slots.map(s => `
      <button class="slot ${s.hora === sel ? 'active' : ''}" ${s.livre ? '' : 'disabled'} data-action="pickSlot" data-ctx="${ctx}" data-hora="${s.hora}" aria-pressed="${s.hora === sel}">
        ${s.hora}${s.livre ? '' : '<small>ocupado</small>'}</button>`).join('')}</div>
      <small class="muted">🟢 Horários sincronizados com a recepção (simulação).</small>`;
  }
  const ctxObj = (ctx) => ctx === 'flow' ? flow() : (MEDLAB.tmp[ctx] = MEDLAB.tmp[ctx] || {});
  actions.pickDate = (b) => { const o = ctxObj(b.dataset.ctx); o.data = b.dataset.date; o.hora = ''; if (b.dataset.ctx === 'flow') saveFlow(); MEDLAB.app.render(true); };
  actions.pickSlot = (b) => { const o = ctxObj(b.dataset.ctx); o.hora = b.dataset.hora; if (b.dataset.ctx === 'flow') saveFlow(); MEDLAB.app.render(true); };

  /* 3.3 Escolher Data e Horário (consulta de disponibilidade) */
  route('/agendar/horarios', () => {
    const o = ctxObj('browse'); o.modalidade = o.modalidade || 'unidade';
    return {
      title: '3.3 Escolher Data e Horário', sub: 'Horários disponíveis em tempo real', tab: 'agendar', back: '#/agendar',
      html: `
        <div class="seg">
          <button class="seg-btn ${o.modalidade === 'unidade' ? 'active' : ''}" data-action="browseMod" data-m="unidade">${I.pin} Unidade</button>
          <button class="seg-btn ${o.modalidade === 'domiciliar' ? 'active' : ''}" data-action="browseMod" data-m="domiciliar">${I.truck} Em casa</button>
        </div>
        ${dateStrip('browse', o.data, o.modalidade)}
        ${o.data ? `<h3 class="mt">${S.fmtDateLong(o.data)}</h3>` : ''}
        ${slotGrid('browse', o.data, o.modalidade, o.hora)}
        ${o.hora ? `<button class="btn btn-primario btn-block btn-lg" data-action="browseGo">${I.calendar} Reservar ${S.fmtDate(o.data)} às ${o.hora}</button>` : ''}`
    };
  });
  actions.browseMod = (b) => { const o = ctxObj('browse'); o.modalidade = b.dataset.m; o.hora = ''; MEDLAB.app.render(true); };
  actions.browseGo = () => {
    const o = ctxObj('browse'), f = flow();
    Object.assign(f, { modalidade: o.modalidade, data: o.data, hora: o.hora, step: 1 }); saveFlow();
    location.hash = '#/agendar/novo';
  };

  /* Fluxo guiado (stepper) */
  route('/agendar/novo', () => {
    const gate = MEDLAB.app.requireProfile(); if (gate) return gate;
    const f = flow(), p = S.activeProfile(), s = S.cartSummary();
    const passos = ['Exames', 'Local', 'Horário', 'Confirmar'];
    let body = '';

    if (f.step === 1) {
      body = `
        <h3>Para quem é a coleta?</h3>
        ${S.state.profiles.length > 1 ? C.profileSwitcher() : `<div class="card row"><span class="avatar">${esc(p.nome[0])}</span><strong>${esc(p.nome)}</strong></div>`}
        <a class="link" href="#/perfil/dependentes">+ Agendar para um familiar</a>
        <h3 class="mt">Exames</h3>
        ${s.items.length ? `<div class="card">${s.items.map(e => `<div class="cart-row"><span class="grow">${esc(e.nome)}</span><span>${S.money(e.preco)}</span>
            <button class="icon-btn" data-action="cartRemove" data-id="${e.id}" aria-label="Remover">${I.x}</button></div>`).join('')}
            <div class="row-between total"><span>Total estimado</span><span>${S.money(s.total)}</span></div></div>
            <a class="link" href="#/inicio/buscar">+ Adicionar mais exames</a>`
        : C.empty('flask', 'Nenhum exame selecionado', 'Escolha os exames ou envie a foto da guia.', `<a class="btn btn-primario" href="#/inicio/buscar">${I.search} Buscar exames</a><a class="btn btn-secundario" href="#/inicio/guia">${I.camera} Enviar guia</a>`)}
        <button class="btn btn-primario btn-block btn-lg" data-action="flowNext" ${s.items.length ? '' : 'disabled'}>Continuar</button>`;
    } else if (f.step === 2) {
      const e = f.endereco || {};
      body = `
        <h3>Onde será a coleta?</h3>
        <div class="radio-cards">
          <label class="radio-card ${f.modalidade === 'unidade' ? 'active' : ''}"><input type="radio" name="mod" value="unidade" ${f.modalidade === 'unidade' ? 'checked' : ''} data-change="flowMod">
            <span class="mod-ico">${I.pin}</span><span><strong>Unidade Brasília Teimosa</strong><small>Sem taxa · abre 06:30</small></span></label>
          <label class="radio-card ${f.modalidade === 'domiciliar' ? 'active' : ''}"><input type="radio" name="mod" value="domiciliar" ${f.modalidade === 'domiciliar' ? 'checked' : ''} data-change="flowMod">
            <span class="mod-ico">${I.truck}</span><span><strong>Coleta domiciliar</strong><small>Em casa ou no trabalho</small></span></label>
        </div>
        ${f.modalidade === 'domiciliar' ? `
        <form class="card form" id="addrForm" data-submit="flowNext">
          <label class="field"><span>Rua / Avenida *</span><input name="rua" required value="${esc(e.rua || '')}" autocomplete="address-line1"></label>
          <div class="row"><label class="field" style="width:34%"><span>Número *</span><input name="numero" required value="${esc(e.numero || '')}"></label>
          <label class="field grow"><span>Bairro *</span><select name="bairro" required><option value="">Selecione</option>${D.bairrosDomiciliar.map(b => `<option ${e.bairro === b.nome ? 'selected' : ''} value="${b.nome}">${b.nome} (${b.taxa ? S.money(b.taxa) : 'grátis'})</option>`).join('')}</select></label></div>
          <label class="field"><span>Complemento</span><input name="complemento" value="${esc(e.complemento || '')}" placeholder="Apto, bloco, empresa"></label>
          <label class="field"><span>Ponto de referência</span><input name="referencia" value="${esc(e.referencia || '')}" placeholder="Ex.: perto da praça"></label>
        </form>` : ''}
        <div class="row"><button class="btn btn-secundario" data-action="flowBack">Voltar</button>
        <button class="btn btn-primario grow" data-action="flowNext" ${f.modalidade ? '' : 'disabled'}>Continuar</button></div>`;
    } else if (f.step === 3) {
      body = `
        <h3>Escolha o dia</h3>
        ${dateStrip('flow', f.data, f.modalidade)}
        ${f.data ? `<h3 class="mt">Horários · ${S.fmtDateLong(f.data)}</h3>` : ''}
        ${slotGrid('flow', f.data, f.modalidade, f.hora)}
        ${s.jejum ? `<p class="warn-text">⏰ Seus exames pedem ${s.jejum}h de jejum: prefira os primeiros horários da manhã.</p>` : ''}
        <div class="row"><button class="btn btn-secundario" data-action="flowBack">Voltar</button>
        <button class="btn btn-primario grow" data-action="flowNext" ${f.data && f.hora ? '' : 'disabled'}>Continuar</button></div>`;
    } else {
      const fake = { exames: S.state.cart, data: f.data, hora: f.hora };
      const ini = S.fastingStart(fake);
      const bairro = D.bairrosDomiciliar.find(b => b.nome === (f.endereco || {}).bairro);
      const taxa = f.modalidade === 'domiciliar' && bairro ? bairro.taxa : 0;
      const items = checklistItems(S.state.cart, p);
      const allOk = items.every(i => f.checklist[i.k]);
      body = `
        <div class="card summary">
          <div class="sum-row"><span>${I.user}</span><span><small>Paciente</small><strong>${esc(p.nome)}</strong></span></div>
          <div class="sum-row"><span>${I.calendar}</span><span><small>Data e horário</small><strong>${S.fmtDateLong(f.data)} às ${f.hora}</strong></span></div>
          <div class="sum-row"><span>${f.modalidade === 'unidade' ? I.pin : I.truck}</span><span><small>Local</small><strong>${f.modalidade === 'unidade' ? 'Unidade Brasília Teimosa' : `${esc(f.endereco.rua)}, ${esc(f.endereco.numero)} — ${esc(f.endereco.bairro)}`}</strong></span></div>
          <div class="sum-row"><span>${I.flask}</span><span><small>${s.items.length} exame(s)</small><strong>${s.items.map(e => esc(e.nome)).join(', ')}</strong></span></div>
          <div class="sum-row"><span>${I.clock}</span><span><small>Jejum</small><strong>${ini ? `${s.jejum}h · comece às ${hm(ini)} de ${S.DIAS[ini.getDay()]}` : 'Não precisa de jejum'}</strong></span></div>
          <div class="row-between total"><span>Total estimado${taxa ? ' (inclui taxa ' + S.money(taxa) + ')' : ''}</span><span>${S.money(s.total + taxa)}</span></div>
        </div>
        <h3>${I.list} Checklist pré-exame <small class="req">obrigatório</small></h3>
        <div class="card checklist">${items.map(i => `
          <label class="check big"><input type="checkbox" ${f.checklist[i.k] ? 'checked' : ''} data-change="flowCheck" data-k="${i.k}"><span>${esc(i.label)}</span></label>`).join('')}</div>
        ${allOk ? '' : '<p class="warn-text">Marque todos os itens para confirmar. Isso evita que você perca a viagem. 💙</p>'}
        <div class="row"><button class="btn btn-secundario" data-action="flowBack">Voltar</button>
        <button class="btn btn-primario grow btn-lg" data-action="flowConfirm" ${allOk ? '' : 'disabled'}>${I.check} Confirmar agendamento</button></div>`;
    }

    return {
      title: 'Novo agendamento', sub: `Etapa ${f.step} de 4 · ${passos[f.step - 1]}`, tab: 'agendar', back: '#/agendar',
      html: C.stepper(f.step, passos) + body
    };
  });

  actions.flowMod = (inp) => { const f = flow(); f.modalidade = inp.value; f.hora = ''; saveFlow(); MEDLAB.app.render(true); };
  actions.flowCheck = (inp) => { const f = flow(); f.checklist[inp.dataset.k] = inp.checked; saveFlow(); MEDLAB.app.render(true); };
  actions.flowBack = () => { const f = flow(); f.step = Math.max(1, f.step - 1); saveFlow(); MEDLAB.app.render(); };
  actions.flowNext = () => {
    const f = flow();
    if (f.step === 2 && f.modalidade === 'domiciliar') {
      const form = document.getElementById('addrForm');
      if (!form.reportValidity()) return;
      f.endereco = Object.fromEntries(new FormData(form));
    }
    if (f.step === 3) {
      const slot = S.availableSlots(f.data, f.modalidade).find(x => x.hora === f.hora);
      if (!slot || !slot.livre) { UI.toast('Esse horário acabou de ser ocupado. Escolha outro.', 'erro'); f.hora = ''; saveFlow(); return MEDLAB.app.render(); }
    }
    f.step = Math.min(4, f.step + 1); saveFlow(); MEDLAB.app.render();
    window.scrollTo(0, 0);
  };
  actions.flowConfirm = () => {
    const f = flow(), p = S.activeProfile();
    const bairro = D.bairrosDomiciliar.find(b => b.nome === (f.endereco || {}).bairro);
    const s = S.cartSummary();
    const pagoPix = !!(S.state.pixPaid && Math.abs(S.state.pixPaid.total - s.total) < 0.01);
    const a = {
      id: S.uid('a'), profileId: p.id, exames: S.state.cart.slice(), modalidade: f.modalidade,
      endereco: f.modalidade === 'domiciliar' ? f.endereco : null, data: f.data, hora: f.hora,
      status: 'agendado', checklist: { ...f.checklist }, criadoEm: Date.now(),
      codigo: 'ML-' + Math.random().toString(36).slice(2, 6).toUpperCase(),
      taxa: f.modalidade === 'domiciliar' && bairro ? bairro.taxa : 0,
      pagoPix
    };
    S.state.appointments.push(a);
    S.state.cart = [];
    S.state.pixPaid = null;
    S.save(); resetFlow();
    fetch('/api/agendamentos', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Medlab-Client': 'medlab-pwa-v1' }, body: JSON.stringify({ id: a.id, paciente: p.nome, data: a.data, hora: a.hora, modalidade: a.modalidade, jejum: s.jejum }) }).catch(() => {});
    S.syncEmail('agendamento_confirmado', { paciente: p.nome, email: p.email, assunto: `Agendamento ${a.codigo} — ${S.fmtDate(a.data)} às ${a.hora}`, resumo: `${s.items.map(e => e.nome).join(', ')} (${a.modalidade})` });
    S.notify('Agendamento confirmado ✅', `${S.fmtDate(a.data)} às ${a.hora} · código ${a.codigo}`, '#/agendar/comprovante/' + a.id);
    location.hash = '#/agendar/comprovante/' + a.id;
  };

  /* Comprovante */
  route('/agendar/comprovante/:id', (params) => {
    const a = S.state.appointments.find(x => x.id === params.id);
    if (!a) return { redirect: '#/agendar/meus' };
    const p = S.state.profiles.find(x => x.id === a.profileId);
    const s = S.cartSummary(a.exames), ini = S.fastingStart(a);
    const items = checklistItems(a.exames, p), ok = items.filter(i => a.checklist[i.k]).length;
    return {
      title: 'Comprovante', sub: 'Apresente na recepção', tab: 'agendar', back: '#/agendar/meus',
      html: `
        <div class="ticket">
          <div class="ticket-top">
            <div class="row">${C.statusChip(a.status)}${a.pagoPix ? '<span class="chip chip-green">Pré-pago Pix</span>' : ''}${S.state.settings.somenteTexto ? '<span class="chip chip-blue">Chamada visual / Texto</span>' : ''}</div>
            <span class="ticket-code">${a.codigo}</span>
          </div>
          <h2>${S.fmtDateLong(a.data)}</h2><p class="ticket-time">${a.hora}</p>
          <p>${esc(p ? p.nome : '')}</p>
          <p class="muted">${a.modalidade === 'unidade' ? 'Unidade Brasília Teimosa' : `${esc(a.endereco.rua)}, ${esc(a.endereco.numero)} — ${esc(a.endereco.bairro)}`}</p>
          ${a.status === 'agendado' ? `
          <div class="ticket-qr">
            ${C.qrCode(`MEDLAB|CHECKIN|${a.codigo}|${a.data}|${a.hora}`, 152)}
            <small class="muted">Check-in expresso: apresente este QR Code na recepção</small>
          </div>` : ''}
          <div class="ticket-sep"></div>
          <ul class="ticket-list">${s.items.map(e => `<li>${esc(e.nome)}</li>`).join('')}</ul>
          <div class="row-between total"><span>Total estimado</span><span>${S.money(s.total + (a.taxa || 0))}</span></div>
          <small class="muted">Sincronizado com ${esc(D.unidade.email)}</small>
        </div>
        ${a.status === 'agendado' ? `
        <div class="card fasting-card ${ini ? '' : 'nofast'}">${ini ? `<p class="fast-big">Jejum a partir de <b>${hm(ini)}</b></p><small>${S.DIAS[ini.getDay()]}, ${S.fmtDate(ini)} · água liberada</small>` : `<p class="fast-big">Sem jejum obrigatório</p>`}</div>
        <a class="card row no-print" href="#/preparo/checklist">${I.list}<span class="grow"><strong>Checklist pré-exame</strong><small class="muted">${ok} de ${items.length} confirmados</small></span>${I.chevron}</a>
        <div class="row no-print">
          <button class="btn btn-primario grow" data-action="baixarComprovantePDF" data-id="${a.id}">${I.download} Baixar PDF</button>
          <button class="btn btn-secundario" data-action="imprimirComprovante">Imprimir</button>
        </div>
        <div class="btn-grid no-print">
          <button class="btn btn-secundario" data-action="addCalendar" data-id="${a.id}">${I.calendar} Salvar na agenda</button>
          ${a.modalidade === 'unidade' ? `<a class="btn btn-secundario" href="${D.unidade.mapsUrl}" target="_blank" rel="noopener">${I.pin} Como chegar</a>` : `<a class="btn btn-secundario" href="#/perfil/ajuda">${I.whatsapp} Falar c/ equipe</a>`}
          <a class="btn btn-secundario" href="#/agendar/reagendar/${a.id}">${I.clock} Reagendar</a>
          <button class="btn btn-perigo-sec" data-action="cancelAppt" data-id="${a.id}">${I.x} Cancelar</button>
        </div>` : `
        <div class="row no-print">
          <button class="btn btn-primario grow" data-action="baixarComprovantePDF" data-id="${a.id}">${I.download} Baixar PDF</button>
          <button class="btn btn-secundario" data-action="imprimirComprovante">Imprimir</button>
        </div>`}`
    };
  });

  actions.baixarComprovantePDF = (b) => {
    const a = S.state.appointments.find(x => x.id === b.dataset.id);
    if (!a) return;
    const p = S.state.profiles.find(x => x.id === a.profileId);
    const blob = MEDLAB.pdf.comprovantePDF(a, p);
    MEDLAB.app.download(blob, `comprovante-medlab-${a.codigo}.pdf`);
    UI.toast('Comprovante em PDF salvo no dispositivo');
  };
  actions.imprimirComprovante = () => window.print();

  actions.addCalendar = (b) => {
    const a = S.state.appointments.find(x => x.id === b.dataset.id);
    const d = S.apptDate(a), end = new Date(d.getTime() + 30 * 60000);
    const fmt = (x) => x.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
    const ini = S.fastingStart(a);
    const desc = `Código ${a.codigo}. ${ini ? 'Jejum a partir de ' + hm(ini) + '. ' : ''}Leve documento com foto e pedido médico.`;
    const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//MEDLAB//App//PT-BR', 'BEGIN:VEVENT', 'UID:' + a.id + '@medlab',
      'DTSTAMP:' + fmt(new Date()), 'DTSTART:' + fmt(d), 'DTEND:' + fmt(end), 'SUMMARY:Coleta MEDLAB Diagnósticos',
      'LOCATION:' + (a.modalidade === 'unidade' ? D.unidade.endereco : `${a.endereco.rua}, ${a.endereco.numero} - ${a.endereco.bairro}`),
      'DESCRIPTION:' + desc, 'BEGIN:VALARM', 'TRIGGER:-PT12H', 'ACTION:DISPLAY', 'DESCRIPTION:Lembrete de jejum MEDLAB', 'END:VALARM',
      'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    MEDLAB.app.download(new Blob([ics], { type: 'text/calendar' }), `coleta-medlab-${a.data}.ics`);
  };
  actions.cancelAppt = async (b) => {
    if (!await UI.confirm('Cancelar agendamento?', 'O horário será liberado para outro paciente. Você pode agendar de novo quando quiser.', 'Cancelar agendamento', true)) return;
    const a = S.state.appointments.find(x => x.id === b.dataset.id);
    a.status = 'cancelado'; S.save();
    fetch(`/api/agendamentos/${a.id}/cancelar`, { method: 'POST', headers: { 'X-Medlab-Client': 'medlab-pwa-v1' } }).catch(() => {});
    S.syncEmail('agendamento_cancelado', { assunto: `Cancelamento ${a.codigo} — ${S.fmtDate(a.data)} às ${a.hora}` });
    UI.toast('Agendamento cancelado.', 'info'); MEDLAB.app.render();
  };

  /* Reagendar */
  route('/agendar/reagendar/:id', (params) => {
    const a = S.state.appointments.find(x => x.id === params.id);
    if (!a || a.status !== 'agendado') return { redirect: '#/agendar/meus' };
    const o = ctxObj('resched');
    if (o.id !== a.id) { o.id = a.id; o.data = ''; o.hora = ''; }
    return {
      title: 'Reagendar', sub: `Atual: ${S.fmtDate(a.data)} às ${a.hora}`, tab: 'agendar', back: '#/agendar/comprovante/' + a.id,
      html: `${dateStrip('resched', o.data, a.modalidade)}${o.data ? `<h3 class="mt">${S.fmtDateLong(o.data)}</h3>` : ''}${slotGrid('resched', o.data, a.modalidade, o.hora)}
        <button class="btn btn-primario btn-block btn-lg" data-action="reschedConfirm" ${o.data && o.hora ? '' : 'disabled'}>Confirmar novo horário</button>`
    };
  });
  actions.reschedConfirm = () => {
    const o = ctxObj('resched'), a = S.state.appointments.find(x => x.id === o.id);
    a.data = o.data; a.hora = o.hora;
    Object.keys(S.state.reminders.sent).filter(k => k.startsWith(a.id)).forEach(k => delete S.state.reminders.sent[k]);
    S.save(); MEDLAB.tmp.resched = null;
    S.syncEmail('agendamento_reagendado', { assunto: `Reagendamento ${a.codigo} — ${S.fmtDate(a.data)} às ${a.hora}` });
    UI.toast('Agendamento remarcado ✓'); location.hash = '#/agendar/comprovante/' + a.id;
  };

  /* 3.4 Meus Agendamentos */
  route('/agendar/meus', (params, query) => {
    const gate = MEDLAB.app.requireProfile(); if (gate) return gate;
    const tab = query.t === 'hist' ? 'hist' : 'prox';
    const all = S.state.appointments.slice().sort((a, b) => S.apptDate(a) - S.apptDate(b));
    const list = tab === 'prox' ? all.filter(a => a.status === 'agendado') : all.filter(a => a.status !== 'agendado').reverse();
    return {
      title: '3.4 Meus Agendamentos', sub: 'Confirmar, reagendar ou cancelar', tab: 'agendar', back: '#/agendar',
      html: `
        <div class="seg"><a class="seg-btn ${tab === 'prox' ? 'active' : ''}" href="#/agendar/meus">Próximos</a><a class="seg-btn ${tab === 'hist' ? 'active' : ''}" href="#/agendar/meus?t=hist">Histórico</a></div>
        ${list.length ? `<div class="stack">${list.map(a => {
          const p = S.state.profiles.find(x => x.id === a.profileId);
          return `<a class="card appt" href="#/agendar/comprovante/${a.id}">
            <span class="next-date"><b>${S.parseISO(a.data).getDate()}</b>${S.MESES[S.parseISO(a.data).getMonth()]}</span>
            <span class="grow"><strong>${a.hora} · ${a.modalidade === 'unidade' ? 'Unidade' : 'Domiciliar'}</strong>
            <small class="muted">${esc(p ? p.nome.split(' ')[0] : '')} · ${a.exames.length} exame(s) · ${a.codigo}</small></span>
            ${C.statusChip(a.status)}</a>`;
        }).join('')}</div>` : C.empty('calendar', tab === 'prox' ? 'Nenhum agendamento ativo' : 'Histórico vazio', 'Agende sua coleta em poucos toques.', `<a class="btn btn-primario" href="#/agendar">Agendar agora</a>`)}`
    };
  });
})();
