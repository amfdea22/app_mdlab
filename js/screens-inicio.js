/* =========================================================
   MENU 1 — Início (Home / Exames e Orçamentos)
   + Orçamento, Cadastro/Consentimento LGPD e Notificações
   ========================================================= */
(function () {
  const { route, actions } = MEDLAB;
  const I = MEDLAB.I, C = MEDLAB.C, S = MEDLAB.store, D = MEDLAB.data;
  const esc = S.esc;
  const menu = MEDLAB.SITEMAP[0];

  /* ---------------- Boas-vindas / Onboarding (3 slides) ---------------- */
  const SLIDES = [
    {
      img: 'img/hero-lab.jpg',
      tag: 'Autoatendimento MEDLAB',
      titulo: 'Preços claros sem precisar de cadastro',
      texto: 'Consulte valores particulares, prazos de entrega e tempo de jejum em segundos — sem enfrentar filas no WhatsApp.'
    },
    {
      img: 'img/unidade-medlab.jpg',
      tag: 'Coleta presencial ou em casa',
      titulo: 'Agende e faça check-in por QR Code',
      texto: 'Envie a foto da guia médica, reserve seu horário em Brasília Teimosa ou solicite coleta domiciliar com lembrete noturno.'
    },
    {
      img: 'img/checkup-care.jpg',
      tag: 'Resultados digitais (LGPD)',
      titulo: 'Laudos em PDF e evolução no celular',
      texto: 'Receba aviso assim que o exame ficar pronto, acompanhe o histórico em gráficos e envie direto para o seu médico.'
    }
  ];

  route('/boas-vindas', (params, query) => {
    const idx = Math.max(0, Math.min(SLIDES.length - 1, +(query.s || 0)));
    const sl = SLIDES[idx];
    const last = idx === SLIDES.length - 1;
    return {
      title: 'Bem-vindo à MEDLAB', sub: 'Apresentação',
      hideHeader: true, hideNav: true,
      html: `
        <div class="onb-screen">
          <div class="onb-media">
            <img src="${sl.img}" alt="${esc(sl.titulo)}">
            <div class="onb-media-overlay">
              <div class="row-between">
                <span class="hero-pill">MEDLAB Diagnósticos</span>
                <button class="onb-skip" data-action="onbFinish" data-dest="#/inicio">Pular</button>
              </div>
              <span class="onb-step-label">${idx + 1} de ${SLIDES.length}</span>
            </div>
          </div>
          <div class="onb-body">
            <div>
              <small class="kicker">${sl.tag}</small>
              <h1>${sl.titulo}</h1>
              <p class="muted">${sl.texto}</p>
            </div>
            <div class="onb-dots" role="tablist" aria-label="Etapas">
              ${SLIDES.map((_, i) => `<a class="onb-dot ${i === idx ? 'active' : ''}" href="#/boas-vindas?s=${i}" aria-label="Slide ${i + 1}"></a>`).join('')}
            </div>
            <div class="stack">
              ${last
                ? `<button class="btn btn-primario btn-block btn-lg" data-action="onbFinish" data-dest="#/inicio">Começar agora</button>
                   <button class="btn btn-secundario btn-block" data-action="onbFinish" data-dest="#/login">Já tenho conta — Entrar</button>`
                : `<a class="btn btn-primario btn-block btn-lg" href="#/boas-vindas?s=${idx + 1}">Próximo</a>`}
            </div>
          </div>
        </div>`
    };
  });

  actions.onbFinish = (btn) => {
    S.state.seenOnboarding = true;
    S.save();
    location.hash = btn.dataset.dest || '#/inicio';
  };

  /* ---------------- Home ---------------- */
  route('/inicio', () => {
    const st = S.state, p = S.activeProfile();
    const proximo = st.appointments
      .filter(a => a.status === 'agendado' && (!p || a.profileId === p.id))
      .sort((a, b) => S.apptDate(a) - S.apptDate(b))[0];
    const prontos = p ? st.results.filter(r => r.profileId === p.id && S.resultReady(r) && Date.now() - r.liberaEm < 7 * 86400000) : [];
    const populares = ['hemograma', 'glicemia', 'lipidico', 'tsh'].map(S.exam);

    return {
      title: 'Início', sub: 'Exames e Orçamentos', tab: 'inicio',
      html: `
        <section class="hero hero-photo" style="--hero-img:url('../img/hero-lab.jpg')">
          <div class="hero-top">
            <span class="hero-pill">Brasília Teimosa · Recife</span>
            ${p ? `<a class="hero-user-pill" href="#/perfil"><span class="mini-av">${esc(p.nome[0])}</span>${esc(p.nome.split(' ')[0])}</a>`
                : `<a class="hero-user-pill" href="#/login">Área do Paciente</a>`}
          </div>
          <p class="hero-hello">Olá${p ? ', ' + esc(p.nome.split(' ')[0]) : ''}</p>
          <h2>Cuidar da sua saúde ficou simples e rápido</h2>
          <form class="search-box" data-submit="homeSearch" role="search">
            ${I.search}
            <input name="q" type="search" placeholder="Buscar exame (ex.: glicose, tireoide)" aria-label="Buscar exame">
            <button class="btn btn-primario btn-sm" type="submit">Buscar</button>
          </form>
          ${C.profileSwitcher()}
        </section>

        ${!p ? `<a class="login-teaser" href="#/login">
          <span class="grow"><small class="kicker">Área do Paciente</small><strong>Acesse seus laudos e agendamentos</strong><small>Entre com seu CPF ou crie sua conta em menos de 1 minuto</small></span>
          <span class="teaser-cta">Entrar</span>
        </a>` : ''}

        ${prontos.length ? `<a class="banner banner-green" href="#/laudos"><span><small class="kicker">Resultados liberados</small><strong>${prontos.length} laudo${prontos.length > 1 ? 's' : ''} pronto${prontos.length > 1 ? 's' : ''}</strong><small>Toque para visualizar no celular ou baixar em PDF</small></span>${I.chevron}</a>` : ''}

        ${proximo ? `<a class="card next-appt" href="#/agendar/comprovante/${proximo.id}">
          <span class="next-date"><b>${S.parseISO(proximo.data).getDate()}</b>${S.MESES[S.parseISO(proximo.data).getMonth()]}</span>
          <span class="grow"><small class="kicker sec">Próxima coleta</small><strong>${S.fmtDateLong(proximo.data)} às ${proximo.hora}</strong>
          <small class="muted">${proximo.modalidade === 'unidade' ? 'Unidade Brasília Teimosa' : 'Coleta domiciliar'}${(() => { const f = S.fastingStart(proximo); return f ? ` · jejum a partir de ${S.pad(f.getHours())}:${S.pad(f.getMinutes())}` : ''; })()}</small></span>
          ${I.chevron}</a>` : ''}

        <a class="cta-guia" href="#/inicio/guia">
          <span class="grow"><small class="kicker">Orçamento rápido · 1.2</small><strong>Enviar foto da guia médica</strong><small>A recepção monta seu orçamento sem precisar digitar nomes técnicos</small></span>
          <span class="cta-pill">Enviar</span>
        </a>

        <div class="quick-grid">
          ${menu.itens.filter(i => i.code !== '1.2').map(i => `
            <a class="quick" href="${i.rota}">
              <div class="quick-top">
                <span class="quick-badge">${i.code}</span>
                <span class="quick-arrow" aria-hidden="true">${I.chevron}</span>
              </div>
              <strong>${i.label}</strong>
              <small class="sec muted">${i.desc}</small>
              <span class="quick-cta">Acessar ›</span>
            </a>`).join('')}
          <a class="quick quick-amber" href="#/preparo/jejum">
            <div class="quick-top">
              <span class="quick-badge">2.1</span>
              <span class="quick-arrow" aria-hidden="true">${I.chevron}</span>
            </div>
            <strong>Tempo de Jejum</strong>
            <small class="sec muted">Calculadora de preparo</small>
            <span class="quick-cta">Calcular ›</span>
          </a>
        </div>

        <div class="section-head"><h3>Como você prefere coletar?</h3><a href="#/agendar">Agendar</a></div>
        <div class="photo-grid">
          <a class="photo-card" href="#/agendar/unidade">
            <img src="img/unidade-medlab.jpg" alt="Unidade MEDLAB Brasília Teimosa" loading="lazy">
            <div class="photo-card-body"><strong>Unidade Brasília Teimosa</strong><small>Abre às 06:30 · Sem taxa</small></div>
          </a>
          <a class="photo-card" href="#/agendar/domiciliar">
            <img src="img/coleta-domiciliar.jpg" alt="Coleta domiciliar MEDLAB" loading="lazy">
            <div class="photo-card-body"><strong>Coleta Domiciliar</strong><small>Em casa ou no trabalho</small></div>
          </a>
        </div>

        <div class="section-head">
          <h3>Check-ups mais procurados</h3>
          <div class="carousel-ctrl">
            <button class="carousel-pause-btn" data-action="toggleCarouselSpeed" aria-pressed="false" title="Rolar mais rápido">1x · Mais rápido</button>
            <button class="carousel-pause-btn" data-action="toggleCarousel" aria-pressed="false">Pausar</button>
            <a href="#/inicio/checkups">Ver todos</a>
          </div>
        </div>
        <div id="checkupCarousel" class="carousel-viewport" aria-label="Check-ups mais procurados">
          <div class="carousel-track">
            ${[0, 1].map(dup => D.checkups.map(c => { const pr = S.checkupPrice(c); return `
              <a class="checkup-mini" href="#/inicio/checkups#${c.id}" ${dup ? 'aria-hidden="true" tabindex="-1"' : ''}>
                <div class="checkup-mini-media">
                  <img src="${c.img}" alt="${dup ? '' : esc(c.nome)}" loading="lazy">
                  <span class="discount-pill">-${Math.round(c.desconto * 100)}%</span>
                </div>
                <div class="checkup-mini-body">
                  <small class="kicker">${esc(c.tag)}</small>
                  <strong>${c.nome}</strong>
                  <small class="muted">${c.exames.length} exames</small>
                  <span class="price">${S.money(pr.final)}</span>
                </div>
              </a>`; }).join('')).join('')}
          </div>
        </div>

        <a class="btn btn-ok btn-lg btn-whatsapp" target="_blank" rel="noopener" href="https://wa.me/${D.unidade.whatsapp}?text=${encodeURIComponent('Olá MEDLAB! Gostaria de atendimento pelo WhatsApp.')}">
          ${I.whatsapp} Falar no WhatsApp
        </a>
      `
    };
  });

  actions.toggleCarousel = (btn) => {
    const vp = document.getElementById('checkupCarousel');
    if (!vp) return;
    const paused = vp.classList.toggle('paused');
    btn.setAttribute('aria-pressed', paused);
    btn.textContent = paused ? 'Continuar' : 'Pausar';
  };

  actions.toggleCarouselSpeed = (btn) => {
    const vp = document.getElementById('checkupCarousel');
    if (!vp) return;
    const fast = vp.classList.toggle('fast');
    vp.classList.remove('paused');
    const pauseBtn = document.querySelector('[data-action="toggleCarousel"]');
    if (pauseBtn) {
      pauseBtn.setAttribute('aria-pressed', 'false');
      pauseBtn.textContent = 'Pausar';
    }
    btn.setAttribute('aria-pressed', fast);
    btn.textContent = fast ? '2x · Rápido' : '1x · Mais rápido';
  };

  actions.homeSearch = (form) => {
    const q = form.q.value.trim();
    location.hash = '#/inicio/buscar' + (q ? '?q=' + encodeURIComponent(q) : '');
  };

  /* ---------------- 1.1 Buscar Exame ---------------- */
  const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  function filterExams(q, cat) {
    const n = norm(q || '');
    return D.exames.filter(e => (!cat || e.categoria === cat) && (!n || norm(e.nome + ' ' + e.apelidos + ' ' + e.categoria).includes(n)));
  }
  function examListHTML(q, cat) {
    const list = filterExams(q, cat);
    return list.length ? list.map(C.examCard).join('') :
      C.empty('search', 'Nenhum exame encontrado', 'Tente outro termo ou envie a foto da guia que a recepção encontra para você.',
        `<a class="btn btn-primario" href="#/inicio/guia">${I.camera} Enviar foto da guia</a>`);
  }

  route('/inicio/buscar', (params, query) => {
    const cats = [...new Set(D.exames.map(e => e.categoria))];
    const q = query.q || '', cat = query.cat || '';
    return {
      title: '1.1 Buscar Exame', sub: 'Preços claros, sem cadastro', tab: 'inicio', back: '#/inicio',
      html: `
        <div class="search-box sticky-search">
          ${I.search}
          <input id="examSearch" type="search" value="${esc(q)}" placeholder="Nome do exame ou termo popular" aria-label="Buscar exame" data-input="examSearch" autocomplete="off">
        </div>
        <div class="chips" role="tablist">
          <button class="chip-btn ${!cat ? 'active' : ''}" data-action="examCat" data-cat="">Todos</button>
          ${cats.map(c => `<button class="chip-btn ${cat === c ? 'active' : ''}" data-action="examCat" data-cat="${esc(c)}">${esc(c)}</button>`).join('')}
        </div>
        <p class="hint sec">Valores particulares transparentes. Com convênio, a cobertura é confirmada na recepção.</p>
        <div id="examList" class="stack">${examListHTML(q, cat)}</div>`,
      mount(root) {
        const input = root.querySelector('#examSearch');
        if (q) input.focus();
      }
    };
  });

  let searchTimer;
  actions.examSearch = (input) => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      const cat = (document.querySelector('.chip-btn.active') || {}).dataset?.cat || '';
      document.getElementById('examList').innerHTML = examListHTML(input.value, cat);
      history.replaceState(null, '', '#/inicio/buscar' + (input.value ? '?q=' + encodeURIComponent(input.value) : '') + (cat ? (input.value ? '&' : '?') + 'cat=' + encodeURIComponent(cat) : ''));
    }, 150);
  };
  actions.examCat = (btn) => {
    document.querySelectorAll('.chip-btn').forEach(b => b.classList.toggle('active', b === btn));
    actions.examSearch(document.getElementById('examSearch'));
  };

  actions.toggleCart = (btn) => {
    const id = btn.dataset.id, st = S.state;
    const i = st.cart.indexOf(id);
    if (i >= 0) { st.cart.splice(i, 1); MEDLAB.ui.toast('Removido do orçamento', 'info'); }
    else { st.cart.push(id); MEDLAB.ui.toast('Adicionado ao orçamento'); }
    S.save();
    const inCart = i < 0;
    // Atualiza o botão sem recarregar a tela (mantém foco e rolagem)
    document.querySelectorAll(`[data-action="toggleCart"][data-id="${id}"]`).forEach(b => {
      b.className = 'btn btn-sm ' + (inCart ? 'btn-ok' : 'btn-primario') + (b.classList.contains('btn-block') ? ' btn-block' : '');
      b.setAttribute('aria-pressed', inCart);
      b.textContent = inCart ? 'No orçamento' : 'Adicionar';
    });
    MEDLAB.app.refreshChrome();
  };

  /* ---------------- Detalhe do exame ---------------- */
  route('/inicio/exame/:id', (params) => {
    const e = S.exam(params.id);
    if (!e) return { redirect: '#/inicio/buscar' };
    const inCart = S.state.cart.includes(e.id);
    const amostraLabel = { sangue: 'Sangue', urina: 'Urina', fezes: 'Fezes' }[e.amostra];
    return {
      title: e.nome, sub: '1.1 Buscar Exame', tab: 'inicio', back: '#/inicio/buscar',
      html: `
        <div class="card detail-hero">
          <span class="kicker">${esc(e.categoria)}</span>
          <h2>${esc(e.nome)}</h2>
          <p class="price-lg">${S.money(e.preco)} <small>particular</small></p>
        </div>
        <div class="info-grid">
          <div class="info ${e.jejum ? 'info-amber' : 'info-green'}"><span class="info-big">${e.jejum ? e.jejum + 'h' : 'Livre'}</span><small>${e.jejum ? 'de jejum' : 'Sem jejum'}</small></div>
          <div class="info"><span class="info-big">${e.prazo}d</span><small>${e.prazo > 1 ? 'dias úteis' : 'dia útil'} p/ laudo</small></div>
          <div class="info"><span class="info-big">${amostraLabel}</span><small>Tipo de amostra</small></div>
        </div>
        <div class="card">
          <h3>Orientações de preparo</h3>
          <p>${esc(e.preparo)}</p>
          ${e.jejum ? '<p class="ok-text">Ingestão de água liberada durante o jejum.</p>' : ''}
          ${e.amostra !== 'sangue' ? `<a class="link" href="#/preparo/coleta?t=${e.amostra}">Ver passo a passo da coleta ›</a>` : `<a class="link" href="#/preparo/jejum">Calcular horário do jejum ›</a>`}
        </div>
        <button class="btn btn-block ${inCart ? 'btn-ok' : 'btn-primario'}" data-action="toggleCart" data-id="${e.id}">${inCart ? 'No orçamento' : 'Adicionar ao orçamento'}</button>
        <a class="btn btn-block btn-secundario" href="#/orcamento">Ver orçamento</a>`
    };
  });

  /* ---------------- 1.2 Enviar Foto da Guia ---------------- */
  MEDLAB.tmp = MEDLAB.tmp || {};
  const guiaStatus = (g) => {
    const t = Date.now() - g.enviadaEm;
    return t < 25000 ? 'enviada' : t < 60000 ? 'leitura' : 'orcada';
  };

  route('/inicio/guia', () => {
    const gate = MEDLAB.app.requireProfile(); if (gate) return gate;
    const p = S.activeProfile();
    const pend = MEDLAB.tmp.guia;
    const minhas = S.state.guias.filter(g => g.profileId === p.id);
    return {
      title: '1.2 Enviar Foto da Guia', sub: 'Câmera guiada + triagem pela recepção', tab: 'inicio', back: '#/inicio',
      html: `
        ${C.profileSwitcher()}
        ${!pend ? `
        <div class="card guia-frame-demo">
          <div class="frame"><p>Enquadre a guia médica inteira dentro desta área</p></div>
          <ul class="tips">
            <li>Escolha um local bem iluminado, sem sombras sobre o papel</li>
            <li>Mantenha a guia reta ocupando toda a largura da imagem</li>
            <li>Confira se a letra do médico está nítida antes de enviar</li>
          </ul>
        </div>
        <label class="btn btn-primario btn-block btn-lg" for="guiaCam">Tirar foto da guia</label>
        <input id="guiaCam" type="file" accept="image/*" capture="environment" class="visually-hidden" data-change="guiaFile">
        <label class="btn btn-secundario btn-block" for="guiaGal">Escolher da galeria</label>
        <input id="guiaGal" type="file" accept="image/*" class="visually-hidden" data-change="guiaFile">
        ` : `
        <div class="card">
          <img class="guia-preview" src="${pend.dataUrl}" alt="Pré-visualização da guia">
          <div class="quality">
            <span class="${pend.okLuz ? 'ok' : 'warn'}">Iluminação: ${pend.okLuz ? 'adequada' : (pend.brilho < 90 ? 'escura' : 'estourada')}</span>
            <span class="${pend.okNitidez ? 'ok' : 'warn'}">Nitidez: ${pend.okNitidez ? 'adequada' : 'baixa'}</span>
            <span class="${pend.okRes ? 'ok' : 'warn'}">Resolução: ${pend.w}×${pend.h}</span>
          </div>
          ${!(pend.okLuz && pend.okNitidez && pend.okRes) ? '<p class="warn-text">Recomendamos tirar outra foto para evitar atraso no orçamento.</p>' : ''}
          <label class="field"><span>Observação para a recepção (opcional)</span>
            <textarea id="guiaObs" rows="2" maxlength="300" placeholder="Ex.: tenho convênio Hapvida"></textarea></label>
          <div class="row">
            <button class="btn btn-secundario" data-action="guiaDescartar">Tirar outra</button>
            <button class="btn btn-primario grow" data-action="guiaEnviar">Enviar para a recepção</button>
          </div>
        </div>`}

        <div class="section-head"><h3>Minhas guias</h3></div>
        <div id="guiaList" class="stack">${guiaListHTML(minhas)}</div>`,
      mount() {
        const t = setInterval(() => {
          const el = document.getElementById('guiaList');
          if (el) el.innerHTML = guiaListHTML(S.state.guias.filter(g => g.profileId === S.state.activeProfileId));
        }, 5000);
        return () => clearInterval(t);
      }
    };
  });

  function guiaListHTML(list) {
    if (!list.length) return C.empty('camera', 'Nenhuma guia enviada', 'Suas guias e o status de leitura aparecem aqui.');
    return list.slice().reverse().map(g => {
      const stt = guiaStatus(g);
      const s = S.cartSummary(g.examesSugeridos);
      return `<div class="card guia-item">
        <img src="${g.imagem}" alt="Guia enviada">
        <div class="grow">
          <div class="row-between">${C.statusChip(stt)}<small class="muted">${S.fmtDateTime(g.enviadaEm)}</small></div>
          ${stt === 'orcada' ? `<p><strong>${s.items.length} exames · ${S.money(s.total)}</strong></p>
            <small class="muted">${s.items.map(e => e.nome).join(', ')}</small>
            <div class="row mt-sm">
              <button class="btn btn-sm btn-primario" data-action="guiaAddCart" data-id="${g.id}">Usar este orçamento</button>
              <button class="btn btn-sm btn-perigo-sec" data-action="guiaExcluir" data-id="${g.id}">Excluir</button>
            </div>`
          : `<p class="muted">${stt === 'enviada' ? 'Recebida. Aguardando a recepção…' : 'A recepção está lendo seu pedido médico…'}</p>
             <div class="progress"><span style="width:${stt === 'enviada' ? 33 : 66}%"></span></div>
             <div class="row mt-sm">
               <button class="btn btn-sm btn-perigo-sec" data-action="guiaExcluir" data-id="${g.id}">Excluir</button>
             </div>`}
        </div>
      </div>`;
    }).join('');
  }

  actions.guiaFile = (input) => {
    const file = input.files && input.files[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) return MEDLAB.ui.toast('Envie uma imagem (foto).', 'erro');
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const max = 1280, scale = Math.min(1, max / Math.max(img.width, img.height));
        const cv = document.createElement('canvas');
        cv.width = Math.round(img.width * scale); cv.height = Math.round(img.height * scale);
        const ctx = cv.getContext('2d');
        ctx.drawImage(img, 0, 0, cv.width, cv.height);
        // Análise de qualidade em miniatura (brilho médio + variância do Laplaciano)
        const sw = 256, sh = Math.max(1, Math.round(256 * cv.height / cv.width));
        const sc = document.createElement('canvas'); sc.width = sw; sc.height = sh;
        const sctx = sc.getContext('2d'); sctx.drawImage(cv, 0, 0, sw, sh);
        const px = sctx.getImageData(0, 0, sw, sh).data;
        const g = new Float32Array(sw * sh); let soma = 0;
        for (let i = 0; i < sw * sh; i++) { g[i] = 0.299 * px[i * 4] + 0.587 * px[i * 4 + 1] + 0.114 * px[i * 4 + 2]; soma += g[i]; }
        const brilho = soma / (sw * sh);
        let n = 0, m = 0, m2 = 0;
        for (let y = 1; y < sh - 1; y++) for (let x = 1; x < sw - 1; x++) {
          const i = y * sw + x;
          const l = 4 * g[i] - g[i - 1] - g[i + 1] - g[i - sw] - g[i + sw];
          n++; const d = l - m; m += d / n; m2 += d * (l - m);
        }
        const nitidez = n ? m2 / n : 0;
        MEDLAB.tmp.guia = {
          dataUrl: cv.toDataURL('image/jpeg', 0.7), w: img.width, h: img.height, brilho, nitidez,
          okLuz: brilho > 90 && brilho < 235, okNitidez: nitidez > 60, okRes: Math.min(img.width, img.height) >= 600
        };
        MEDLAB.app.render();
      };
      img.onerror = () => MEDLAB.ui.toast('Não foi possível ler a imagem.', 'erro');
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  };
  actions.guiaDescartar = () => { MEDLAB.tmp.guia = null; MEDLAB.app.render(); };
  actions.guiaEnviar = () => {
    const pend = MEDLAB.tmp.guia; if (!pend) return;
    const pool = [['hemograma', 'glicemia', 'lipidico', 'triglicerides', 'tsh'], ['hemograma', 'eas', 'epf', 'ferritina'], ['glicemia', 'glicada', 'creatinina', 'ureia']];
    const obs = (document.getElementById('guiaObs') || {}).value || '';
    S.state.guias.push({
      id: S.uid('g'), profileId: S.state.activeProfileId, imagem: pend.dataUrl,
      obs, enviadaEm: Date.now(),
      examesSugeridos: pool[S.state.guias.length % pool.length]
    });
    const prof = S.activeProfile();
    fetch('/api/guias', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Medlab-Client': 'medlab-pwa-v1' }, body: JSON.stringify({ paciente: prof ? prof.nome : 'Paciente', obs }) }).catch(() => {});
    S.syncEmail('nova_guia', { paciente: prof ? prof.nome : 'Paciente', email: prof && prof.email, assunto: 'Nova guia médica enviada pelo app', resumo: obs || 'Foto da guia enviada para orçamento.' });
    MEDLAB.tmp.guia = null; S.save();
    MEDLAB.ui.toast(`Guia enviada e sincronizada com ${D.unidade.email}`);
    MEDLAB.app.render();
  };
  actions.guiaAddCart = (btn) => {
    const g = S.state.guias.find(x => x.id === btn.dataset.id);
    g.examesSugeridos.forEach(id => { if (!S.state.cart.includes(id)) S.state.cart.push(id); });
    S.save(); location.hash = '#/orcamento';
  };
  actions.guiaExcluir = async (btn) => {
    if (!await MEDLAB.ui.confirm('Excluir guia e orçamento?', 'A foto da guia e o orçamento associado serão removidos desta lista.', 'Excluir', true)) return;
    S.state.guias = S.state.guias.filter(x => x.id !== btn.dataset.id);
    S.save();
    MEDLAB.ui.toast('Guia excluída', 'info');
    MEDLAB.app.render(true);
  };

  /* ---------------- 1.3 Convênios ---------------- */
  route('/inicio/convenios', () => {
    const p = S.activeProfile();
    const listHTML = (q) => {
      const n = norm(q || '');
      const l = D.convenios.filter(c => !n || norm(c.nome + c.tipo).includes(n));
      return l.length ? l.map(c => `<div class="card conv ${p && p.convenio === c.nome ? 'conv-mine' : ''}">
          <div class="row-between"><strong>${esc(c.nome)}</strong>${p && p.convenio === c.nome ? '<span class="chip chip-green">Meu plano</span>' : `<span class="chip chip-blue">${esc(c.tipo)}</span>`}</div>
          <small class="muted">Documentos: ${esc(c.docs)}</small></div>`).join('')
        : C.empty('shield', 'Convênio não encontrado', 'Fale com a recepção para confirmar a cobertura.',
          `<a class="btn btn-primario" href="#/perfil/ajuda">${I.whatsapp} Falar com a recepção</a>`);
    };
    MEDLAB.tmp.convList = listHTML;
    return {
      title: '1.3 Convênios Aceitos', sub: 'Consulta rápida de cobertura', tab: 'inicio', back: '#/inicio',
      html: `
        <div class="search-box">${I.search}<input type="search" placeholder="Buscar seu plano de saúde" aria-label="Buscar convênio" data-input="convSearch"></div>
        <p class="hint sec">Lista ilustrativa. Leve sempre carteirinha, documento com foto e pedido médico.</p>
        <div id="convList" class="stack">${listHTML('')}</div>`
    };
  });
  actions.convSearch = (input) => { document.getElementById('convList').innerHTML = MEDLAB.tmp.convList(input.value); };

  /* ---------------- 1.4 Check-ups ---------------- */
  route('/inicio/checkups', () => ({
    title: '1.4 Check-ups e Rotina', sub: 'Pacotes preventivos com desconto', tab: 'inicio', back: '#/inicio',
    html: `
      <div class="visual-banner">
        <img src="img/checkup-care.jpg" alt="Cuidado preventivo e saúde em família">
        <div class="visual-banner-overlay">
          <span class="hero-pill">Até 15% OFF</span>
          <h2>Prevenção em poucos toques</h2>
          <p>Pacotes prontos para consultas de rotina com desconto aplicado automaticamente no orçamento.</p>
        </div>
      </div>
      <div class="stack">${D.checkups.map(c => {
      const pr = S.checkupPrice(c), s = S.cartSummary(c.exames);
      const todos = c.exames.every(id => S.state.cart.includes(id));
      return `<article class="card checkup-pro" id="${c.id}">
        <div class="checkup-pro-media">
          <img src="${c.img}" alt="${esc(c.nome)}" loading="lazy">
          <span class="checkup-tag">${esc(c.tag)}</span>
          <span class="discount-pill">-${Math.round(c.desconto * 100)}% OFF</span>
        </div>
        <div class="checkup-pro-body">
          <div class="row-between">
            <h3>${c.nome}</h3>
            <small class="muted">${c.exames.length} exames</small>
          </div>
          <p class="muted sec">${c.descricao}</p>
          <ul class="exam-tags">${c.exames.map(id => `<li>${esc(S.exam(id).nome)}</li>`).join('')}</ul>
          <div class="checkup-pro-footer">
            <span>${C.jejumBadge(s.jejum)}</span>
            <span class="price-block"><s>${S.money(pr.cheio)}</s><b>${S.money(pr.final)}</b></span>
          </div>
          <button class="btn btn-block ${todos ? 'btn-ok' : 'btn-primario'}" data-action="addCheckup" data-id="${c.id}" ${todos ? 'disabled' : ''}>
            ${todos ? 'Pacote no orçamento' : 'Adicionar pacote ao orçamento'}</button>
        </div>
      </article>`;
    }).join('')}</div>`,
    mount() {
      const h = location.hash.split('#')[2];
      if (h) { const el = document.getElementById(h); el && el.scrollIntoView({ block: 'start' }); }
    }
  }));
  actions.addCheckup = (btn) => {
    const c = D.checkups.find(x => x.id === btn.dataset.id);
    c.exames.forEach(id => { if (!S.state.cart.includes(id)) S.state.cart.push(id); });
    S.save(); MEDLAB.ui.toast(`${c.nome} adicionado ✓ (desconto aplicado)`);
    MEDLAB.app.render();
  };

  /* ---------------- Orçamento ---------------- */
  route('/orcamento', () => {
    const s = S.cartSummary(), p = S.activeProfile();
    if (!s.items.length) return {
      title: 'Meu Orçamento', tab: 'inicio', back: '#/inicio',
      html: C.empty('cart', 'Seu orçamento está vazio', 'Adicione exames pelo catálogo, por um check-up ou envie a foto da guia.',
        `<a class="btn btn-primario" href="#/inicio/buscar">${I.search} Buscar exames</a><a class="btn btn-secundario" href="#/inicio/guia">${I.camera} Enviar guia</a>`)
    };
    const texto = `Olá MEDLAB! Gostaria de confirmar este orçamento:\n${s.items.map(e => `• ${e.nome} — ${S.money(e.preco)}`).join('\n')}\nTotal: ${S.money(s.total)}`;
    return {
      title: 'Meu Orçamento', sub: `${s.items.length} exame${s.items.length > 1 ? 's' : ''}`, tab: 'inicio', back: '#/inicio',
      html: `
        <div class="card">
          ${s.items.map(e => `<div class="cart-row">
            <span class="grow"><strong>${esc(e.nome)}</strong><small class="muted">${e.jejum ? 'Jejum ' + e.jejum + 'h' : 'Sem jejum'} · ${e.prazo} dia(s)</small></span>
            <span>${S.money(e.preco)}</span>
            <button class="icon-btn" data-action="cartRemove" data-id="${e.id}" aria-label="Remover ${esc(e.nome)}">${I.trash}</button>
          </div>`).join('')}
          <div class="cart-total">
            <div class="row-between"><span>Subtotal</span><span>${S.money(s.subtotal)}</span></div>
            ${s.descontos.map(d => `<div class="row-between ok-text"><span>${I.gift} Desconto ${esc(d.nome)}</span><span>- ${S.money(d.valor)}</span></div>`).join('')}
            <div class="row-between total"><span>Total particular</span><span>${S.money(s.total)}</span></div>
          </div>
        </div>
        <div class="info-grid">
          <div class="info ${s.jejum ? 'info-amber' : 'info-green'}"><span class="info-big">${s.jejum}h</span><small>${s.jejum ? 'jejum máximo' : 'sem jejum'}</small></div>
          <div class="info"><span class="info-big">${s.prazo}</span><small>dia(s) p/ laudo</small></div>
          <div class="info"><span class="info-big">${s.amostras.length}</span><small>tipo(s) de amostra</small></div>
        </div>
        ${p && p.convenio && p.convenio !== 'Particular' ? `<div class="banner banner-blue"><span><strong>Convênio ${esc(p.convenio)}</strong><small>Os valores podem ser cobertos pelo plano. A recepção confirma na coleta.</small></span></div>` : ''}
        ${S.state.pixPaid && Math.abs(S.state.pixPaid.total - s.total) < 0.01 ? `
          <div class="banner banner-green"><span><small class="kicker">Pagamento adiantado</small><strong>Pré-pago via Pix (${S.money(s.total)})</strong><small>Código ${esc(S.state.pixPaid.codigo)} · apresente o QR Code na chegada</small></span></div>` : ''}
        <a class="btn btn-primario btn-block btn-lg" href="#/agendar/novo">Agendar coleta</a>
        ${!(S.state.pixPaid && Math.abs(S.state.pixPaid.total - s.total) < 0.01) ? `
          <button class="btn btn-pix btn-block" data-action="abrirPix">Adiantar pagamento via Pix (opcional)</button>` : ''}
        <a class="btn btn-secundario btn-block" target="_blank" rel="noopener" href="https://wa.me/${D.unidade.whatsapp}?text=${encodeURIComponent(texto)}">Enviar orçamento no WhatsApp</a>
        <a class="btn btn-secundario btn-block" href="mailto:${D.unidade.email}?subject=${encodeURIComponent('Orçamento de exames — MEDLAB')}&body=${encodeURIComponent(texto)}">Enviar orçamento para ${D.unidade.email}</a>
        <button class="btn btn-texto btn-block" data-action="cartClear">Limpar orçamento</button>`
    };
  });
  function crc16ccitt(str) {
    let crc = 0xFFFF;
    for (let i = 0; i < str.length; i++) {
      crc ^= str.charCodeAt(i) << 8;
      for (let j = 0; j < 8; j++) crc = (crc & 0x8000) ? ((crc << 1) ^ 0x1021) : (crc << 1);
      crc &= 0xFFFF;
    }
    return crc.toString(16).toUpperCase().padStart(4, '0');
  }

  actions.abrirPix = async () => {
    const s = S.cartSummary();
    const txid = 'MEDLAB' + Date.now().toString(36).slice(-6).toUpperCase();
    const valorStr = s.total.toFixed(2);
    const base = `00020126420014br.gov.bcb.pix0120pix@medlab.recife.br52040000530398654${String(valorStr.length).padStart(2, '0')}${valorStr}5802BR5919MEDLAB DIAGNOSTICOS6006RECIFE62${String(txid.length + 4).padStart(2, '0')}05${String(txid.length).padStart(2, '0')}${txid}6304`;
    const pixCode = base + crc16ccitt(base);
    const ok = await MEDLAB.ui.modal({
      titulo: 'Pix Copia e Cola',
      html: `
        <div class="pix-box">
          <p class="muted">Escaneie o QR Code ou copie o código no app do seu banco. Adiantar o pagamento evita fila no caixa.</p>
          <div class="qr-wrap">${C.qrCode(pixCode, 176)}</div>
          <div class="pix-amount"><small>Valor total</small><strong>${S.money(s.total)}</strong></div>
          <label class="field"><span>Código Pix Copia e Cola</span>
            <textarea id="pixCodeArea" rows="3" readonly class="pix-code">${pixCode}</textarea></label>
          <button type="button" class="btn btn-secundario btn-block" data-action="copiarPix">Copiar código Pix</button>
        </div>`,
      botoes: [
        { label: 'Fechar', valor: false },
        { label: 'Confirmar pagamento (simulação)', valor: true, tipo: 'ok' }
      ]
    });
    if (ok) {
      S.state.pixPaid = { total: s.total, codigo: txid, pagoEm: Date.now() };
      S.save();
      S.syncEmail('pix_confirmado', { assunto: `Pagamento Pix confirmado (${txid})`, resumo: `Valor: ${S.money(s.total)}` });
      MEDLAB.ui.toast('Pagamento Pix confirmado (simulação)');
      MEDLAB.app.render();
    }
  };
  actions.copiarPix = async () => {
    const el = document.getElementById('pixCodeArea');
    if (!el) return;
    try { await navigator.clipboard.writeText(el.value); } catch (e) { el.select(); document.execCommand('copy'); }
    MEDLAB.ui.toast('Código Pix copiado');
  };
  actions.cartRemove = (btn) => { S.state.cart = S.state.cart.filter(id => id !== btn.dataset.id); S.state.pixPaid = null; S.save(); MEDLAB.app.render(); };
  actions.cartClear = async () => {
    if (await MEDLAB.ui.confirm('Limpar orçamento?', 'Todos os exames serão removidos.', 'Limpar', true)) {
      S.state.cart = []; S.state.pixPaid = null; S.save(); MEDLAB.app.render();
    }
  };

  /* ---------------- Área de Login + Criar Conta (LGPD) ---------------- */
  route('/cadastro', (params, query) => ({
    redirect: '#/login?tab=criar' + (query.next ? '&next=' + encodeURIComponent(query.next) : '')
  }));

  route('/login', (params, query) => {
    if (S.state.loggedIn && S.titular()) return { redirect: query.next || '#/inicio' };
    const tab = query.tab === 'criar' ? 'criar' : 'entrar';
    const next = query.next || '#/inicio';
    const t = S.titular();
    const modoOtp = query.modo === 'otp';
    const loginOtp = MEDLAB.tmp.loginOtp;

    return {
      title: 'Área do Paciente', sub: 'Login MEDLAB Diagnósticos',
      hideHeader: true, hideNav: true,
      html: `
        <div class="login-screen">
          <div class="login-hero">
            <img src="img/hero-lab.jpg" alt="Laboratório MEDLAB Diagnósticos">
            <div class="login-hero-overlay">
              <a class="login-back-pill" href="#/inicio">${I.back} Ver exames sem login</a>
              <div class="login-brand">
                <div>
                  <span class="hero-pill">Área do Paciente</span>
                  <h1>MEDLAB Diagnósticos</h1>
                  <p>Agende coletas, acompanhe seu jejum e acesse seus laudos em PDF.</p>
                </div>
              </div>
            </div>
          </div>

          <div class="login-body">
            <div class="seg" role="tablist">
              <a class="seg-btn ${tab === 'entrar' ? 'active' : ''}" href="#/login?tab=entrar&next=${encodeURIComponent(next)}" role="tab">Entrar</a>
              <a class="seg-btn ${tab === 'criar' ? 'active' : ''}" href="#/login?tab=criar&next=${encodeURIComponent(next)}" role="tab">Criar conta</a>
            </div>

            ${tab === 'entrar' ? `
              <div class="card login-card">
                ${t ? `<div class="banner banner-blue">${I.user}<span><strong>Conta encontrada neste aparelho</strong><small>${esc(t.nome)} · CPF ${S.hideCPF(t.cpf)}</small></span></div>` : ''}

                <div class="login-mode-tabs">
                  <a class="chip-btn ${!modoOtp ? 'active' : ''}" href="#/login?tab=entrar&next=${encodeURIComponent(next)}">CPF e senha</a>
                  <a class="chip-btn ${modoOtp ? 'active' : ''}" href="#/login?tab=entrar&modo=otp&next=${encodeURIComponent(next)}">Código rápido</a>
                </div>

                ${!modoOtp ? `
                <form class="form" data-submit="fazerLogin" novalidate>
                  <input type="hidden" name="next" value="${esc(next)}">
                  <label class="field"><span>CPF *</span>
                    <input name="cpf" required inputmode="numeric" data-mask="cpf" value="${t ? S.maskCPF(t.cpf) : ''}" placeholder="000.000.000-00" autocomplete="username"></label>
                  <label class="field"><span>Senha *</span>
                    <div class="pwd-wrap">
                      <input id="loginPwd" name="senha" type="password" required placeholder="Digite sua senha" autocomplete="current-password">
                      <button type="button" class="pwd-toggle" data-action="togglePwd" data-target="loginPwd" aria-label="Mostrar senha">${I.eye}</button>
                    </div></label>
                  <p class="form-error" id="loginError" role="alert"></p>
                  <button class="btn btn-primario btn-block btn-lg" type="submit">${I.lock} Entrar na minha conta</button>
                </form>` : `
                ${!loginOtp ? `
                <form class="form" data-submit="loginOtpEnviar" novalidate>
                  <input type="hidden" name="next" value="${esc(next)}">
                  <label class="field"><span>CPF cadastrado *</span>
                    <input name="cpf" required inputmode="numeric" data-mask="cpf" value="${t ? S.maskCPF(t.cpf) : ''}" placeholder="000.000.000-00"></label>
                  <p class="form-error" id="loginError" role="alert"></p>
                  <button class="btn btn-primario btn-block btn-lg" type="submit">${I.bell} Enviar código rápido</button>
                </form>` : `
                <div class="banner banner-green">${I.bell}<span><strong>Código enviado!</strong><small>Protótipo: use o código <b class="otp-demo">${loginOtp.code}</b></small></span></div>
                <form class="form" data-submit="loginOtpVerificar" novalidate>
                  <input type="hidden" name="next" value="${esc(next)}">
                  <label class="field"><span>Código de 6 dígitos</span>
                    <input name="code" required inputmode="numeric" maxlength="6" class="otp-input" placeholder="000000" autofocus></label>
                  <p class="form-error" id="loginError" role="alert"></p>
                  <button class="btn btn-primario btn-block btn-lg" type="submit">${I.check} Confirmar e entrar</button>
                </form>`}`}

                <div class="login-divider"><span>ou acesso rápido para demonstração</span></div>
                <button class="btn btn-demo btn-block" type="button" data-action="entrarDemo" data-next="${esc(next)}">
                  Entrar com conta demo (Maria da Silva)
                </button>
              </div>
              <a class="btn btn-texto btn-block" href="#/inicio/buscar">Continuar sem login (ver preços de exames) ›</a>
            ` : `
              <div class="banner banner-blue">${I.lock}<span><strong>Por que pedimos seus dados?</strong><small>Para agendar coletas, emitir laudos e enviar lembretes. Consultar preços continua livre.</small></span></div>
              <form class="card form" data-submit="cadastrar" novalidate>
                <input type="hidden" name="next" value="${esc(next)}">
                <label class="field"><span>Nome completo *</span><input name="nome" required autocomplete="name" placeholder="Maria da Silva"></label>
                <label class="field"><span>E-mail (para cópia de laudos e avisos) *</span><input name="email" type="email" required autocomplete="email" placeholder="seuemail@exemplo.com"></label>
                <label class="field"><span>CPF *</span><input name="cpf" required inputmode="numeric" data-mask="cpf" placeholder="000.000.000-00"></label>
                <div class="row">
                  <label class="field grow"><span>Nascimento *</span><input name="nascimento" type="date" required max="${S.isoDate(new Date())}"></label>
                  <label class="field grow"><span>Celular *</span><input name="celular" required inputmode="tel" data-mask="phone" placeholder="(81) 90000-0000"></label>
                </div>
                <label class="field"><span>Crie uma senha (mín. 4 dígitos) *</span>
                  <div class="pwd-wrap">
                    <input id="cadPwd" name="senha" type="password" required minlength="4" placeholder="Ex.: 1234" autocomplete="new-password">
                    <button type="button" class="pwd-toggle" data-action="togglePwd" data-target="cadPwd" aria-label="Mostrar senha">${I.eye}</button>
                  </div></label>
                <label class="field"><span>Convênio</span><select name="convenio">${D.convenios.map(c => `<option>${esc(c.nome)}</option>`).join('')}</select></label>
                <label class="field"><span>Nº da carteirinha (se convênio)</span><input name="carteirinha" inputmode="numeric"></label>
                <label class="check"><input type="checkbox" name="lgpd" required>
                  <span>Li e concordo com o <a href="#" data-action="verTermo">Termo de Consentimento</a> para tratamento dos meus dados de saúde (LGPD, Art. 11). *</span></label>
                <label class="check"><input type="checkbox" name="comunicacoes"><span>Quero receber lembretes e novidades por WhatsApp (opcional).</span></label>
                <p class="form-error" id="formError" role="alert"></p>
                <button class="btn btn-primario btn-block btn-lg" type="submit">Criar conta e entrar</button>
              </form>
            `}
          </div>
        </div>`
    };
  });

  actions.togglePwd = (btn) => {
    const inp = document.getElementById(btn.dataset.target);
    if (!inp) return;
    inp.type = inp.type === 'password' ? 'text' : 'password';
  };

  actions.fazerLogin = (form) => {
    const f = Object.fromEntries(new FormData(form));
    const err = (m) => { form.querySelector('#loginError').textContent = m; MEDLAB.ui.toast(m, 'erro'); };
    const cpf = S.onlyDigits(f.cpf);
    if (!S.validCPF(cpf)) return err('CPF inválido. Confira os números.');
    const t = S.titular();
    if (!t || t.cpf !== cpf) return err('CPF não encontrado neste aparelho. Crie sua conta ou use a conta demo.');
    if (t.senha && !S.checkSecret(f.senha, t.senha, t.cpf)) return err('Senha incorreta. Tente novamente ou use o Código rápido.');
    S.state.loggedIn = true;
    S.state.activeProfileId = t.id;
    S.save();
    MEDLAB.ui.toast(`Bem-vindo(a) de volta, ${t.nome.split(' ')[0]}! 💙`);
    location.hash = f.next || '#/inicio';
  };

  actions.loginOtpEnviar = (form) => {
    const err = (m) => { form.querySelector('#loginError').textContent = m; MEDLAB.ui.toast(m, 'erro'); };
    const cpf = S.onlyDigits(form.cpf.value);
    const t = S.titular();
    if (!t || t.cpf !== cpf) return err('CPF não encontrado. Crie uma conta ou use a conta demo.');
    const code = String(Math.floor(100000 + Math.random() * 900000));
    MEDLAB.tmp.loginOtp = { code, cpf };
    MEDLAB.ui.toast(`Código enviado: ${code}`, 'info', 6000);
    MEDLAB.app.render();
  };

  actions.loginOtpVerificar = (form) => {
    const pend = MEDLAB.tmp.loginOtp;
    if (!pend || form.code.value.trim() !== pend.code) {
      form.querySelector('#loginError').textContent = 'Código incorreto.';
      return MEDLAB.ui.toast('Código incorreto.', 'erro');
    }
    const t = S.titular();
    S.state.loggedIn = true;
    S.state.activeProfileId = t.id;
    S.state.auth = { verifiedCpf: t.cpf, verifiedAt: Date.now() };
    MEDLAB.tmp.loginOtp = null;
    S.save();
    MEDLAB.ui.toast(`Bem-vindo(a), ${t.nome.split(' ')[0]}! ✓`);
    location.hash = form.next.value || '#/inicio';
  };

  actions.entrarDemo = (btn) => {
    const t = S.seedDemoAccount();
    MEDLAB.ui.toast(`Conectado como ${t.nome} (conta demo) ✓`);
    location.hash = btn.dataset.next || '#/inicio';
  };

  actions.verTermo = (el, ev) => {
    ev.preventDefault();
    MEDLAB.ui.modal({
      titulo: 'Termo de Consentimento (LGPD)',
      html: `<div class="termo">
        <p><b>Controlador:</b> MEDLAB Diagnósticos — Brasília Teimosa, Recife/PE.</p>
        <p><b>Dados tratados:</b> nome, CPF, data de nascimento, celular, convênio, imagens de pedidos médicos e resultados de exames (dados sensíveis de saúde).</p>
        <p><b>Finalidades:</b> orçamento, agendamento, realização de exames, emissão e entrega de laudos e lembretes de preparo.</p>
        <p><b>Base legal:</b> consentimento específico e tutela da saúde (Art. 11, I e II, "f" da Lei 13.709/2018).</p>
        <p><b>Seus direitos:</b> acesso, correção, portabilidade, revogação do consentimento e exclusão, disponíveis em Perfil › Meus Dados e LGPD.</p>
        <p><b>Segurança:</b> acesso a laudos protegido por CPF + código de verificação; comunicação criptografada (HTTPS/TLS).</p>
        <p class="muted">Protótipo acadêmico: neste app os dados ficam salvos apenas no seu aparelho.</p></div>`
    });
  };

  actions.cadastrar = (form) => {
    const f = Object.fromEntries(new FormData(form));
    const err = (m) => { form.querySelector('#formError').textContent = m; MEDLAB.ui.toast(m, 'erro'); };
    if (f.nome.trim().length < 3) return err('Informe seu nome completo.');
    if (!f.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())) return err('Informe um e-mail válido.');
    if (!S.validCPF(f.cpf)) return err('CPF inválido. Confira os números.');
    if (!f.nascimento) return err('Informe a data de nascimento.');
    if (S.onlyDigits(f.celular).length < 10) return err('Celular inválido.');
    if (!f.senha || f.senha.length < 4) return err('Crie uma senha com pelo menos 4 caracteres.');
    if (!form.lgpd.checked) return err('É necessário aceitar o Termo de Consentimento.');
    const id = S.uid('p');
    const cpfClean = S.onlyDigits(f.cpf);
    const emailClean = f.email.trim().toLowerCase();
    S.state.profiles = S.state.profiles.filter(p => !p.titular);
    S.state.profiles.unshift({ id, titular: true, parentesco: 'Titular', nome: f.nome.trim(), email: emailClean, cpf: cpfClean, senha: S.hashSecret(f.senha, cpfClean), nascimento: f.nascimento, celular: S.onlyDigits(f.celular), convenio: f.convenio, carteirinha: f.carteirinha });
    S.state.loggedIn = true;
    S.state.activeProfileId = id;
    S.state.consent = { aceitoEm: Date.now(), versao: '1.0', comunicacoes: !!form.comunicacoes.checked, compartilharMedico: true };
    S.seedResults(id);
    S.save();
    S.syncEmail('novo_cadastro', { paciente: f.nome.trim(), email: emailClean, assunto: `Novo cadastro de paciente: ${f.nome.trim()}`, resumo: `Convênio: ${f.convenio}` });
    MEDLAB.ui.toast('Conta criada e sincronizada com a MEDLAB!');
    location.hash = f.next || '#/inicio';
  };

  /* ---------------- Notificações (central) ---------------- */
  function notifScreen(isLaudos) {
    const st = S.state, perm = MEDLAB.push.permission();
    const list = st.notifications;
    return {
      title: isLaudos ? '4.1 Alertas de Laudo Pronto' : 'Notificações', sub: 'Avisos de laudos e lembretes',
      tab: isLaudos ? 'laudos' : null, back: isLaudos ? '#/laudos' : '#/inicio',
      html: `
        ${perm !== 'granted' ? `<div class="banner banner-amber">${I.bell}<span><strong>Ative as notificações</strong><small>${perm === 'unsupported' ? 'Seu navegador não suporta notificações; os avisos aparecem aqui no app.' : 'Receba o aviso assim que o laudo for liberado.'}</small></span>
          ${perm === 'default' ? '<button class="btn btn-sm btn-primario" data-action="pedirPermissao">Ativar</button>' : ''}</div>` : `<div class="banner banner-green">${I.check}<span><strong>Notificações ativadas</strong><small>Você será avisado(a) mesmo com o app em segundo plano (enquanto aberto).</small></span></div>`}
        ${list.length ? `<div class="row-between"><small class="muted">${list.filter(n => !n.lida).length} não lida(s)</small><button class="btn btn-texto btn-sm" data-action="lerTodas">Marcar todas como lidas</button></div>
        <div class="stack">${list.map(n => `
          <a class="card notif ${n.lida ? '' : 'unread'}" href="${n.link || '#/notificacoes'}" data-action="abrirNotif" data-id="${n.id}">
            <strong>${esc(n.titulo)}</strong><small>${esc(n.texto)}</small><small class="muted">${S.fmtDateTime(n.criadaEm)}</small>
          </a>`).join('')}</div>`
        : C.empty('bell', 'Nenhum alerta ainda', 'Quando um laudo ficar pronto ou houver lembrete de jejum, ele aparece aqui.')}`
    };
  }
  route('/notificacoes', () => notifScreen(false));
  route('/laudos/alertas', () => { const g = MEDLAB.app.requireProfile(); return g || notifScreen(true); });

  actions.pedirPermissao = async () => {
    const r = await MEDLAB.push.request();
    MEDLAB.ui.toast(r === 'granted' ? 'Notificações ativadas ✓' : 'Permissão não concedida', r === 'granted' ? 'ok' : 'info');
    MEDLAB.app.render();
  };
  actions.lerTodas = () => { S.state.notifications.forEach(n => n.lida = true); S.save(); MEDLAB.app.render(); };
  actions.abrirNotif = (el) => {
    const n = S.state.notifications.find(x => x.id === el.dataset.id);
    if (n) { n.lida = true; S.save(); MEDLAB.app.refreshChrome(); }
    return 'default';
  };
})();
