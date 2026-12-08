/* =========================================================
   MEDLAB — Roteador SPA, Chrome, Acessibilidade e Eventos
   ========================================================= */
(function () {
  window.MEDLAB = window.MEDLAB || {};
  const routes = [];
  const actions = {};

  function route(pattern, handler) {
    const keys = [];
    const regex = new RegExp('^' + pattern.replace(/:([^/]+)/g, (_, k) => { keys.push(k); return '([^/]+)'; }) + '$');
    routes.push({ pattern, regex, keys, handler });
  }

  function parseHash() {
    const raw = (location.hash || '#/inicio').slice(1);
    const [pathPart, queryPart] = raw.split('?');
    const path = (pathPart || '/inicio').split('#')[0];
    const query = {};
    if (queryPart) {
      new URLSearchParams(queryPart.split('#')[0]).forEach((v, k) => { query[k] = v; });
    }
    return { path, query };
  }

  let cleanup = null;

  function render(keepScroll = false) {
    if (cleanup) { try { cleanup(); } catch (e) { /* */ } cleanup = null; }
    const { path, query } = parseHash();
    let matched = null, params = {};
    for (const r of routes) {
      const m = path.match(r.regex);
      if (m) {
        matched = r;
        r.keys.forEach((k, i) => { params[k] = decodeURIComponent(m[i + 1]); });
        break;
      }
    }
    if (!matched) { location.hash = '#/inicio'; return; }

    const scrollY = window.scrollY;
    const view = matched.handler(params, query);
    if (!view) return;
    if (view.redirect) { location.hash = view.redirect; return; }

    const main = document.getElementById('appMain');
    main.innerHTML = view.html || '';
    document.title = `${view.title} — MEDLAB Diagnósticos`;

    // Header & Nav visibility (e.g. full-bleed Login screen)
    const header = document.getElementById('appHeader');
    const bottomNav = document.getElementById('bottomNav');
    if (header) header.hidden = !!view.hideHeader;
    if (bottomNav) bottomNav.hidden = !!view.hideNav;
    main.classList.toggle('full-bleed', !!view.hideHeader);

    const hTitle = document.getElementById('headerTitle');
    const hSub = document.getElementById('headerSub');
    const backBtn = document.getElementById('backBtn');
    const rawTitle = view.title || 'MEDLAB';
    const codeMatch = rawTitle.match(/^(\d+\.\d+)\s+(.+)$/);
    hTitle.textContent = codeMatch ? codeMatch[2] : rawTitle;
    hSub.textContent = codeMatch
      ? `${codeMatch[1]} · ${view.sub || 'MEDLAB Diagnósticos'}`
      : (view.sub || 'MEDLAB Diagnósticos');
    if (view.back) {
      backBtn.hidden = false;
      backBtn.setAttribute('href', view.back);
    } else {
      backBtn.hidden = true;
    }

    // Anúncio para leitores de tela e parada de leitura anterior ao trocar de rota
    if (!keepScroll) {
      MEDLAB.ui.speech && MEDLAB.ui.speech.stop();
      const sr = document.getElementById('srAnnouncer');
      if (sr) sr.textContent = `Tela ${hTitle.textContent}`;
      main.classList.remove('view-enter');
      void main.offsetWidth;
      main.classList.add('view-enter');
    }

    // Bottom Tab Bar
    document.querySelectorAll('#bottomNav .tab').forEach(a => {
      const active = a.dataset.tab === view.tab;
      a.classList.toggle('active', active);
      if (active) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });

    refreshChrome();
    if (view.mount) cleanup = view.mount(main) || null;
    if (keepScroll) window.scrollTo(0, scrollY); else window.scrollTo(0, 0);
  }

  function refreshChrome() {
    const st = MEDLAB.store.state;
    const cartCount = st.cart.length;
    const unread = st.notifications.filter(n => !n.lida).length;
    const badgeCart = document.getElementById('cartBadge');
    const badgeNotif = document.getElementById('notifBadge');
    if (badgeCart) { badgeCart.textContent = cartCount; badgeCart.hidden = !cartCount; }
    if (badgeNotif) { badgeNotif.textContent = unread; badgeNotif.hidden = !unread; }

    const authBtn = document.getElementById('authHeaderBtn');
    if (authBtn) {
      const p = MEDLAB.store.activeProfile();
      if (p) {
        authBtn.setAttribute('href', '#/perfil');
        authBtn.setAttribute('aria-label', 'Meu perfil: ' + p.nome);
        authBtn.classList.add('logged');
        authBtn.innerHTML = `<span class="mini-av">${MEDLAB.store.esc(p.nome[0])}</span><span>${MEDLAB.store.esc(p.nome.split(' ')[0])}</span>`;
      } else {
        authBtn.setAttribute('href', '#/login');
        authBtn.setAttribute('aria-label', 'Entrar na conta');
        authBtn.classList.remove('logged');
        authBtn.innerHTML = `${MEDLAB.I.user}<span>Entrar</span>`;
      }
    }

    // Barra flutuante de orçamento quando há itens (exceto na própria tela de orçamento ou fluxo)
    const bar = document.getElementById('cartBar');
    const hash = location.hash || '#/inicio';
    const hideBar = !cartCount || hash.startsWith('#/orcamento') || hash.startsWith('#/agendar/novo') || hash.startsWith('#/cadastro') || hash.startsWith('#/login') || hash.startsWith('#/boas-vindas');
    if (bar) {
      bar.hidden = hideBar;
      if (!hideBar) {
        const s = MEDLAB.store.cartSummary();
        bar.innerHTML = `<a href="#/orcamento" class="cart-bar-inner">
          <span class="cart-bar-count">${cartCount}</span>
          <span class="grow"><strong>Ver orçamento</strong><small>${MEDLAB.store.money(s.total)}${s.jejum ? ` · jejum ${s.jejum}h` : ''}</small></span>
          <span class="cart-bar-cta">Agendar ›</span>
        </a>`;
      }
    }
  }

  let vlibrasLoaded = false;
  function syncVLibras(enabled) {
    document.documentElement.classList.toggle('vlibras-off', !enabled);
    let host = document.getElementById('vlibrasHost');
    if (enabled) {
      if (!host) {
        host = document.createElement('div');
        host.id = 'vlibrasHost';
        host.setAttribute('vw', '');
        host.className = 'enabled';
        host.innerHTML = `<div vw-access-button class="active"></div><div vw-plugin-wrapper><div class="vw-plugin-top-wrapper"></div></div>`;
        document.body.appendChild(host);
      }
      host.hidden = false;
      host.style.removeProperty('display');
      if (!vlibrasLoaded && navigator.onLine) {
        vlibrasLoaded = true;
        const sc = document.createElement('script');
        sc.src = 'https://vlibras.gov.br/app/vlibras-plugin.js';
        sc.onload = () => { try { new window.VLibras.Widget('https://vlibras.gov.br/app'); } catch (e) { /* */ } };
        document.body.appendChild(sc);
      }
    } else {
      document.querySelectorAll('[id^="vlibras"], [vw], [vw-access-button], [vw-plugin-wrapper]').forEach(el => {
        el.hidden = true;
        el.style.setProperty('display', 'none', 'important');
      });
    }
    if (enabled) {
      document.querySelectorAll('[id^="vlibras"]').forEach(el => {
        el.hidden = false;
        el.style.removeProperty('display');
      });
    }
  }

  function applySettings() {
    const s = MEDLAB.store.state.settings;
    const root = document.documentElement;
    root.style.setProperty('--font-scale', s.fontScale || 1);
    root.classList.toggle('dark-mode', !!s.dark);
    root.classList.toggle('high-contrast', !!s.contraste && !s.dark);
    root.classList.toggle('simplified', !!s.simplificado);
    root.classList.toggle('reduced-motion', !!s.reduzirMovimento);
    root.classList.toggle('wide-spacing', !!s.espacamento);
    root.classList.toggle('focus-strong', !!s.focoReforcado);
    root.classList.remove('cb-protanopia', 'cb-deuteranopia', 'cb-tritanopia', 'cb-mono');
    if (s.daltonismo && s.daltonismo !== 'nenhum') root.classList.add('cb-' + s.daltonismo);
    const bar = document.getElementById('a11yBar');
    if (bar) bar.hidden = !s.vozAtiva;
    syncVLibras(!!s.vlibras);
  }

  function requireProfile() {
    if (MEDLAB.store.state.loggedIn && MEDLAB.store.titular()) return null;
    return { redirect: '#/login?next=' + encodeURIComponent(location.hash || '#/inicio') };
  }

  function download(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  /* Troca de perfil global e Leitor de Voz */
  actions.lerTela = () => MEDLAB.ui.speech.readPage();
  actions.setProfile = (b) => {
    MEDLAB.store.state.activeProfileId = b.dataset.id;
    MEDLAB.store.save();
    const p = MEDLAB.store.activeProfile();
    MEDLAB.ui.toast(`Perfil ativo: ${p ? p.nome.split(' ')[0] : ''}`, 'info');
    render(true);
  };

  /* Delegação global de eventos */
  function bindEvents() {
    document.addEventListener('click', (e) => {
      const el = e.target.closest('[data-action]');
      if (!el) return;
      const fn = actions[el.dataset.action];
      if (!fn) return;
      const res = fn(el, e);
      if (res !== 'default' && el.tagName === 'A') e.preventDefault();
    });

    document.addEventListener('submit', (e) => {
      const form = e.target.closest('[data-submit]');
      if (!form) return;
      e.preventDefault();
      const fn = actions[form.dataset.submit];
      if (fn) fn(form, e);
    });

    document.addEventListener('change', (e) => {
      const el = e.target.closest('[data-change]');
      if (!el) return;
      const fn = actions[el.dataset.change];
      if (fn) fn(el, e);
    });

    document.addEventListener('input', (e) => {
      const mask = e.target.dataset && e.target.dataset.mask;
      if (mask === 'cpf') e.target.value = MEDLAB.store.maskCPF(e.target.value);
      if (mask === 'phone') e.target.value = MEDLAB.store.maskPhone(e.target.value);
      const act = e.target.dataset && e.target.dataset.input;
      if (act && actions[act]) actions[act](e.target, e);
    });

    window.addEventListener('hashchange', () => render(false));
  }

  function buildNav() {
    const nav = document.getElementById('bottomNav');
    nav.innerHTML = MEDLAB.SITEMAP.map(m => `
      <a class="tab" href="${m.rota}" data-tab="${m.id}">
        <span class="tab-ico">${MEDLAB.I[m.icon]}</span>
        <span class="tab-lbl">${m.label}</span>
      </a>`).join('');
  }

  function init() {
    applySettings();
    buildNav();
    bindEvents();
    MEDLAB.ui.tick();
    setInterval(MEDLAB.ui.tick, 30000);
    if (!location.hash) {
      location.hash = MEDLAB.store.state.seenOnboarding ? '#/inicio' : '#/boas-vindas';
    } else {
      render(false);
    }
    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    }
  }

  MEDLAB.route = route;
  MEDLAB.actions = actions;
  MEDLAB.app = { init, render, refreshChrome, applySettings, requireProfile, download };

  document.addEventListener('DOMContentLoaded', init);
})();
