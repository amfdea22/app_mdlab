/* =========================================================
   MEDLAB — Ícones, mapa do app e componentes reutilizáveis
   ========================================================= */
(function () {
  const svg = (d, extra = '') => `<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}>${d}</svg>`;

  const I = {
    home: svg('<path d="M3 11l9-8 9 8"/><path d="M5 10v10h5v-6h4v6h5V10"/>'),
    clock: svg('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 3"/>'),
    calendar: svg('<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>'),
    file: svg('<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>'),
    user: svg('<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>'),
    search: svg('<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>'),
    camera: svg('<path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="4"/>'),
    shield: svg('<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="m9 12 2 2 4-4"/>'),
    star: svg('<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>'),
    cart: svg('<path d="M6 6h15l-2 8H8z"/><path d="M6 6 5 3H2"/><circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/>'),
    bell: svg('<path d="M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8"/><path d="M10 20a2 2 0 0 0 4 0"/>'),
    back: svg('<path d="m15 18-6-6 6-6"/>'),
    chevron: svg('<path d="m9 18 6-6-6-6"/>'),
    plus: svg('<path d="M12 5v14M5 12h14"/>'),
    check: svg('<path d="m5 12 5 5L20 7"/>'),
    x: svg('<path d="M18 6 6 18M6 6l12 12"/>'),
    trash: svg('<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/>'),
    drop: svg('<path d="M12 3s7 7.5 7 12a7 7 0 0 1-14 0c0-4.5 7-12 7-12z"/>'),
    flask: svg('<path d="M9 3h6M10 3v6L4 19a1 1 0 0 0 1 2h14a1 1 0 0 0 1-2l-6-10V3"/><path d="M7 15h10"/>'),
    list: svg('<path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/>'),
    moon: svg('<path d="M21 13A9 9 0 1 1 11 3a7 7 0 0 0 10 10z"/>'),
    pin: svg('<path d="M12 21s-7-6.5-7-12a7 7 0 0 1 14 0c0 5.5-7 12-7 12z"/><circle cx="12" cy="9" r="2.5"/>'),
    truck: svg('<path d="M3 6h11v10H3zM14 9h4l3 3v4h-7"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/>'),
    download: svg('<path d="M12 3v12m0 0 5-5m-5 5-5-5M4 21h16"/>'),
    share: svg('<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/>'),
    eye: svg('<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'),
    users: svg('<circle cx="9" cy="8" r="3.5"/><path d="M2 21a7 7 0 0 1 14 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M22 21a7 7 0 0 0-4-6.3"/>'),
    type: svg('<path d="M4 7V4h16v3M9 20h6M12 4v16"/>'),
    help: svg('<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.7M12 17h.01"/>'),
    phone: svg('<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/>'),
    whatsapp: svg('<path d="M3 21l1.7-5A8.5 8.5 0 1 1 8 19.3z"/><path d="M9 9.5c0 3 2.5 5.5 5.5 5.5l1.5-1.5-2-1-1 1c-1 0-2.5-1.5-2.5-2.5l1-1-1-2z"/>'),
    lock: svg('<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>'),
    alert: svg('<path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17h.01"/>'),
    gift: svg('<rect x="3" y="8" width="18" height="4"/><path d="M5 12v9h14v-9M12 8v13M12 8S10 3 7.5 4.5 9 8 12 8zM12 8s2-5 4.5-3.5S15 8 12 8z"/>')
  };

  /* Mapa do app: espelha a Arquitetura de Informação publicada no Google Sites */
  const SITEMAP = [
    { id: 'inicio', n: '1', label: 'Início', titulo: 'Início', sub: 'Home / Exames e Orçamentos', icon: 'home', cor: '#0F4C81', rota: '#/inicio', itens: [
      { code: '1.1', label: 'Buscar Exame', rota: '#/inicio/buscar', icon: 'search', desc: 'Preços claros, sem cadastro' },
      { code: '1.2', label: 'Enviar Foto da Guia Médica', rota: '#/inicio/guia', icon: 'camera', desc: 'Câmera guiada + triagem' },
      { code: '1.3', label: 'Convênios Aceitos', rota: '#/inicio/convenios', icon: 'shield', desc: 'Consulta rápida de cobertura' },
      { code: '1.4', label: 'Check-ups e Rotina', rota: '#/inicio/checkups', icon: 'star', desc: 'Pacotes com desconto' }
    ]},
    { id: 'preparo', n: '2', label: 'Preparo', titulo: 'Preparo e Orientações', sub: 'Jejum, coletas e lembretes', icon: 'clock', cor: '#F59E0B', rota: '#/preparo', itens: [
      { code: '2.1', label: 'Tempo de Jejum', rota: '#/preparo/jejum', icon: 'clock', desc: 'Calculadora de jejum' },
      { code: '2.2', label: 'Coleta de Urina e Fezes', rota: '#/preparo/coleta', icon: 'flask', desc: 'Passo a passo ilustrado' },
      { code: '2.3', label: 'Checklist Pré-Exame', rota: '#/preparo/checklist', icon: 'list', desc: 'Confirmação obrigatória' },
      { code: '2.4', label: 'Lembrete Noturno', rota: '#/preparo/lembrete', icon: 'moon', desc: 'Aviso na véspera' }
    ]},
    { id: 'agendar', n: '3', label: 'Agendar', titulo: 'Agendamento', sub: 'Reserve em menos de 3 minutos', icon: 'calendar', cor: '#1E88E5', rota: '#/agendar', itens: [
      { code: '3.1', label: 'Unidade Brasília Teimosa', rota: '#/agendar/unidade', icon: 'pin', desc: 'Coleta presencial' },
      { code: '3.2', label: 'Coleta Domiciliar', rota: '#/agendar/domiciliar', icon: 'truck', desc: 'Em casa ou no trabalho' },
      { code: '3.3', label: 'Escolher Data e Horário', rota: '#/agendar/horarios', icon: 'calendar', desc: 'Horários em tempo real' },
      { code: '3.4', label: 'Meus Agendamentos', rota: '#/agendar/meus', icon: 'list', desc: 'Reagendar ou cancelar' }
    ]},
    { id: 'laudos', n: '4', label: 'Laudos', titulo: 'Meus Laudos', sub: 'Resultados seguros e sem papel', icon: 'file', cor: '#2E7D32', rota: '#/laudos', itens: [
      { code: '4.1', label: 'Alertas de Laudo Pronto', rota: '#/laudos/alertas', icon: 'bell', desc: 'Notificações' },
      { code: '4.2', label: 'Visualizar no Celular', rota: '#/laudos?acao=ver', icon: 'eye', desc: 'CPF + código' },
      { code: '4.3', label: 'Baixar PDF', rota: '#/laudos?acao=baixar', icon: 'download', desc: 'Acesso offline' },
      { code: '4.4', label: 'Compartilhar com o Médico', rota: '#/laudos?acao=compartilhar', icon: 'share', desc: 'WhatsApp ou e-mail' }
    ]},
    { id: 'perfil', n: '5', label: 'Perfil', titulo: 'Perfil e Acessibilidade', sub: 'LGPD, família e leitura', icon: 'user', cor: '#0F4C81', rota: '#/perfil', itens: [
      { code: '5.1', label: 'Meus Dados e LGPD', rota: '#/perfil/dados', icon: 'lock', desc: 'Consentimento e segurança' },
      { code: '5.2', label: 'Dependentes e Idosos', rota: '#/perfil/dependentes', icon: 'users', desc: 'Gestão familiar' },
      { code: '5.3', label: 'Acessibilidade (Visual e Auditiva)', rota: '#/perfil/acessibilidade', icon: 'type', desc: 'Voz, daltonismo, Libras e alertas' },
      { code: '5.4', label: 'Ajuda e Contato', rota: '#/perfil/ajuda', icon: 'help', desc: 'Fale com a recepção' }
    ]}
  ];

  const S = () => MEDLAB.store;

  const C = {
    menuList(itens) {
      return `<div class="menu-list">${itens.map(it => `
        <a class="menu-item" href="${it.rota}">
          <span class="menu-num">${it.code}</span>
          <span class="menu-txt"><strong>${it.label}</strong><small class="sec">${it.desc}</small></span>
          <span class="menu-chev">${I.chevron}</span>
        </a>`).join('')}</div>`;
    },

    jejumBadge(h) {
      return h ? `<span class="badge badge-amber"><span class="dot"></span>Jejum ${h}h</span>` : `<span class="badge badge-green"><span class="dot"></span>Sem jejum</span>`;
    },

    examCard(e) {
      const inCart = S().state.cart.includes(e.id);
      return `<div class="card exam-card">
        <a class="exam-main" href="#/inicio/exame/${e.id}">
          <strong>${S().esc(e.nome)}</strong>
          <span class="exam-meta">${C.jejumBadge(e.jejum)}<span class="badge">${e.prazo} ${e.prazo > 1 ? 'dias úteis' : 'dia útil'}</span></span>
        </a>
        <div class="exam-side">
          <span class="price">${S().money(e.preco)}</span>
          <button class="btn btn-sm ${inCart ? 'btn-ok' : 'btn-primario'}" data-action="toggleCart" data-id="${e.id}" aria-pressed="${inCart}">
            ${inCart ? 'No orçamento' : 'Adicionar'}
          </button>
        </div>
      </div>`;
    },

    empty(icon, titulo, texto, acao = '') {
      return `<div class="empty"><strong>${titulo}</strong><p>${texto}</p>${acao ? `<div class="empty-actions">${acao}</div>` : ''}</div>`;
    },

    statusChip(status) {
      const map = {
        agendado: ['Agendado', 'blue'], realizado: ['Realizado', 'green'], cancelado: ['Cancelado', 'gray'],
        pronto: ['Pronto', 'green'], analise: ['Em análise', 'amber'],
        enviada: ['Enviada', 'blue'], leitura: ['Em leitura', 'amber'], orcada: ['Orçamento pronto', 'green']
      };
      const [l, c] = map[status] || [status, 'gray'];
      return `<span class="chip chip-${c}">${l}</span>`;
    },

    profileSwitcher() {
      return '';
    },

    stepper(atual, passos) {
      return `<ol class="stepper">${passos.map((p, i) => `
        <li class="${i + 1 < atual ? 'done' : ''} ${i + 1 === atual ? 'current' : ''}"><span>${i + 1 < atual ? '✓' : i + 1}</span>${p}</li>`).join('')}</ol>`;
    },

    toggle(id, label, checked, action, desc = '') {
      return `<label class="toggle-row" for="${id}">
        <span><strong>${label}</strong>${desc ? `<small class="sec">${desc}</small>` : ''}</span>
        <input type="checkbox" class="switch" id="${id}" ${checked ? 'checked' : ''} data-change="${action}">
      </label>`;
    },

    /* QR Code visual determinístico em SVG (21×21 módulos) */
    qrCode(text, size = 168) {
      const n = 21;
      let seed = 2166136261;
      for (let i = 0; i < text.length; i++) seed = Math.imul(seed ^ text.charCodeAt(i), 16777619) >>> 0;
      const rand = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return (seed >>> 24) & 1; };
      const cells = Array.from({ length: n }, () => Array(n).fill(0));
      const finder = (r0, c0) => {
        for (let r = -1; r <= 7; r++) for (let c = -1; c <= 7; c++) {
          const rr = r0 + r, cc = c0 + c;
          if (rr < 0 || rr >= n || cc < 0 || cc >= n) continue;
          const border = r === 0 || r === 6 || c === 0 || c === 6;
          const inner = r >= 2 && r <= 4 && c >= 2 && c <= 4;
          const outer = r === -1 || r === 7 || c === -1 || c === 7;
          cells[rr][cc] = outer ? 0 : (border || inner ? 1 : 0);
        }
      };
      for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) cells[r][c] = rand();
      finder(0, 0); finder(0, n - 7); finder(n - 7, 0);
      for (let i = 8; i < n - 8; i++) { cells[6][i] = i % 2 === 0 ? 1 : 0; cells[i][6] = i % 2 === 0 ? 1 : 0; }
      let rects = '';
      for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
        if (cells[r][c]) rects += `<rect x="${c + 2}" y="${r + 2}" width="1" height="1"/>`;
      }
      return `<svg class="qr-svg" width="${size}" height="${size}" viewBox="0 0 ${n + 4} ${n + 4}" role="img" aria-label="QR Code ${S().esc(text)}">
        <rect width="${n + 4}" height="${n + 4}" rx="1.5" fill="#FFFFFF"/>
        <g fill="#0F172A">${rects}</g>
      </svg>`;
    },

    /* Gráfico de evolução clínica em SVG */
    trendChart(h) {
      const vals = h.pontos.map(p => p[1]);
      const all = h.refMax ? vals.concat([h.refMax]) : vals;
      const min = Math.min(...all) * 0.9, max = Math.max(...all) * 1.06;
      const span = Math.max(0.01, max - min);
      const W = 320, H = 128, padX = 28, padT = 22, padB = 26;
      const x = (i) => padX + (i * (W - padX * 2)) / Math.max(1, h.pontos.length - 1);
      const y = (v) => padT + ((max - v) / span) * (H - padT - padB);
      const pts = h.pontos.map((p, i) => [x(i), y(p[1]), p[0], p[1]]);
      const line = pts.map(p => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
      const area = `${pts[0][0].toFixed(1)},${H - padB} ${line} ${pts[pts.length - 1][0].toFixed(1)},${H - padB}`;
      const refY = h.refMax ? y(h.refMax) : null;
      const first = vals[0], last = vals[vals.length - 1];
      const delta = last - first;
      const badge = h.refMax && last > h.refMax
        ? `<span class="chip chip-amber">Acima da referência</span>`
        : (delta < 0 && h.refMax ? `<span class="chip chip-green">Tendência em queda</span>` : `<span class="chip chip-green">Dentro da referência</span>`);
      return `<div class="card trend-card">
        <div class="row-between">
          <div><small class="kicker">Evolução histórica</small><strong>${S().esc(h.nome)}</strong></div>
          ${badge}
        </div>
        <svg class="trend-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Evolução de ${S().esc(h.nome)}">
          ${refY !== null ? `<line x1="${padX}" y1="${refY.toFixed(1)}" x2="${W - padX}" y2="${refY.toFixed(1)}" stroke="#D97706" stroke-dasharray="4 3" stroke-width="1.2"/>
            <text x="${W - padX}" y="${(refY - 4).toFixed(1)}" text-anchor="end" font-size="9" font-weight="700" fill="#B45309">Ref. ${h.refMax}</text>` : ''}
          <polygon points="${area}" fill="rgba(30, 136, 229, 0.12)"/>
          <polyline points="${line}" fill="none" stroke="#1E88E5" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
          ${pts.map(([px, py, lbl, val], i) => `
            <circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${i === pts.length - 1 ? 4.5 : 3.5}" fill="${i === pts.length - 1 ? '#0F4C81' : '#FFFFFF'}" stroke="#1E88E5" stroke-width="2"/>
            <text x="${px.toFixed(1)}" y="${(py - 8).toFixed(1)}" text-anchor="middle" font-size="10" font-weight="800" fill="currentColor">${String(val).replace('.', ',')}</text>
            <text x="${px.toFixed(1)}" y="${H - 8}" text-anchor="middle" font-size="9.5" fill="#64748B">${lbl}</text>`).join('')}
        </svg>
        <small class="muted">Últimos 4 exames registrados (${S().esc(h.un)})</small>
      </div>`;
    }
  };

  MEDLAB.I = I;
  MEDLAB.SITEMAP = SITEMAP;
  MEDLAB.C = C;
})();
