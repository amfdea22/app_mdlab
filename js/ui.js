/* =========================================================
   MEDLAB — Componentes de interface: toast, modal, notificações
   ========================================================= */
(function () {
  const $ = (sel, root = document) => root.querySelector(sel);

  function toast(msg, tipo = 'ok', ms = 3200) {
    const host = $('#toastHost');
    const el = document.createElement('div');
    el.className = 'toast toast-' + tipo;
    el.setAttribute('role', 'status');
    el.textContent = msg;
    host.appendChild(el);
    requestAnimationFrame(() => el.classList.add('show'));
    setTimeout(() => { el.classList.remove('show'); setTimeout(() => el.remove(), 300); }, ms);
  }

  /* Modal genérico. Retorna Promise com o valor do botão clicado. */
  function modal({ titulo, html, botoes = [{ label: 'OK', valor: true, tipo: 'primario' }] }) {
    return new Promise(resolve => {
      const host = $('#modalHost');
      host.innerHTML = `
        <div class="modal-backdrop" data-close="1"></div>
        <div class="modal" role="dialog" aria-modal="true" aria-labelledby="modalTitle">
          <h2 id="modalTitle">${titulo}</h2>
          <div class="modal-body">${html || ''}</div>
          <div class="modal-actions">
            ${botoes.map((b, i) => `<button class="btn btn-${b.tipo || 'secundario'}" data-idx="${i}">${b.label}</button>`).join('')}
          </div>
        </div>`;
      host.classList.add('open');
      const close = (v) => { host.classList.remove('open'); host.innerHTML = ''; resolve(v); };
      host.onclick = (e) => {
        const b = e.target.closest('[data-idx]');
        if (b) {
          const bt = botoes[+b.dataset.idx];
          if (bt.antes && bt.antes(host) === false) return;
          const valor = typeof bt.valor === 'function' ? bt.valor(host) : bt.valor;
          close(valor);
        } else if (e.target.dataset.close) close(null);
      };
      const first = host.querySelector('input, select, textarea, button');
      first && first.focus();
    });
  }

  const confirm = (titulo, texto, ok = 'Confirmar', perigo = false) => modal({
    titulo, html: `<p>${texto}</p>`,
    botoes: [{ label: 'Voltar', valor: false }, { label: ok, valor: true, tipo: perigo ? 'perigo' : 'primario' }]
  });

  /* Notificações do sistema (quando permitido) */
  const push = {
    supported: () => 'Notification' in window,
    permission: () => ('Notification' in window ? Notification.permission : 'unsupported'),
    async request() {
      if (!('Notification' in window)) return 'unsupported';
      return Notification.requestPermission();
    },
    async show(titulo, texto, link) {
      toast(titulo, 'info', 4500);
      if (!('Notification' in window) || Notification.permission !== 'granted') return;
      try {
        const reg = navigator.serviceWorker && await navigator.serviceWorker.getRegistration();
        const opts = { body: texto, icon: 'icons/icon.svg', badge: 'icons/icon.svg', data: { link } };
        if (reg) reg.showNotification(titulo, opts); else new Notification(titulo, opts);
      } catch (e) { /* ignorado */ }
    }
  };

  /* Verificador periódico: lembretes de jejum e liberação de laudos */
  function tick() {
    const S = MEDLAB.store, st = S.state;
    const now = new Date();
    let changed = false;

    // Laudos liberados
    st.results.forEach(r => {
      if (!r.notified && S.resultReady(r)) {
        r.notified = true; changed = true;
        const p = st.profiles.find(x => x.id === r.profileId);
        S.notify('Seu laudo está pronto', `${r.titulo}${p ? ' — ' + p.nome.split(' ')[0] : ''}. Toque para visualizar.`, '#/laudos/' + r.id);
      }
    });

    // Lembretes de jejum (véspera à noite e manhã da coleta)
    if (st.reminders.enabled) {
      st.appointments.filter(a => a.status === 'agendado').forEach(a => {
        const when = S.apptDate(a);
        if (when < now) return;
        const vespera = new Date(when); vespera.setDate(vespera.getDate() - 1);
        const [h, m] = st.reminders.noite.split(':').map(Number);
        vespera.setHours(h, m, 0, 0);
        const inicio = S.fastingStart(a);
        const kNoite = a.id + ':noite', kManha = a.id + ':manha';
        if (now >= vespera && !st.reminders.sent[kNoite]) {
          st.reminders.sent[kNoite] = true; changed = true;
          S.notify('Lembrete: coleta amanhã às ' + a.hora,
            inicio ? `Comece o jejum às ${S.pad(inicio.getHours())}:${S.pad(inicio.getMinutes())}. Água liberada.` : 'Seus exames não exigem jejum. Leve documento com foto.',
            '#/agendar/comprovante/' + a.id);
        }
        const manha = new Date(when.getTime() - 60 * 60000);
        if (st.reminders.manha && now >= manha && !st.reminders.sent[kManha]) {
          st.reminders.sent[kManha] = true; changed = true;
          S.notify('Sua coleta é em 1 hora', 'Leve documento com foto, pedido médico e carteirinha (se convênio).', '#/agendar/comprovante/' + a.id);
        }
      });
      // Marca agendamentos passados como realizados
      st.appointments.forEach(a => {
        if (a.status === 'agendado' && S.apptDate(a).getTime() + 3 * 3600000 < now.getTime()) { a.status = 'realizado'; changed = true; }
      });
    }
    if (changed) { S.save(); MEDLAB.app && MEDLAB.app.refreshChrome(); }
  }

  MEDLAB.ui = { $, toast, modal, confirm, tick };
  MEDLAB.push = push;
})();
