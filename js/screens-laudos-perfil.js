/* =========================================================
   MENU 4 — Meus Laudos (OTP, visualizador, PDF, compartilhar)
   MENU 5 — Perfil e Acessibilidade (LGPD, dependentes, a11y, ajuda)
   ========================================================= */
(function () {
  const { route, actions } = MEDLAB;
  const I = MEDLAB.I, C = MEDLAB.C, S = MEDLAB.store, D = MEDLAB.data, UI = MEDLAB.ui;
  const esc = S.esc;

  /* ---------------- Verificação OTP (LGPD Art. 11) ---------------- */
  const OTP_TTL = 15 * 60 * 1000; // 15 minutos
  function isAuthed() {
    const t = S.titular(), a = S.state.auth;
    return !!(t && a && a.verifiedCpf === t.cpf && a.verifiedAt && (Date.now() - a.verifiedAt) < OTP_TTL);
  }

  function authGate(next) {
    const req = MEDLAB.app.requireProfile();
    if (req) return req;
    if (isAuthed()) return null;
    return { redirect: '#/laudos/entrar?next=' + encodeURIComponent(next || location.hash || '#/laudos') };
  }

  route('/laudos/entrar', (params, query) => {
    const t = S.titular();
    if (!t) return MEDLAB.app.requireProfile();
    if (isAuthed()) return { redirect: query.next || '#/laudos' };
    const pend = MEDLAB.tmp.otp;
    return {
      title: 'Acesso seguro aos laudos', sub: 'Proteção de dados de saúde (LGPD)', tab: 'laudos', back: '#/inicio',
      html: `
        <div class="banner banner-blue">${I.lock}<span><strong>Autenticação em 2 passos</strong><small>Conforme Art. 11 da LGPD, confirmamos seu CPF e um código rápido enviado ao seu celular.</small></span></div>
        ${!pend ? `
        <form class="card form" data-submit="otpEnviar">
          <input type="hidden" name="next" value="${esc(query.next || '#/laudos')}">
          <label class="field"><span>CPF do titular *</span>
            <input name="cpf" required inputmode="numeric" data-mask="cpf" value="${S.maskCPF(t.cpf)}" placeholder="000.000.000-00"></label>
          <p class="muted">Enviaremos um código de 6 dígitos para <b>${S.maskPhone(t.celular)}</b>.</p>
          <p class="form-error" id="otpErr" role="alert"></p>
          <button class="btn btn-primario btn-block btn-lg" type="submit">${I.lock} Enviar código</button>
        </form>` : `
        <div class="banner banner-green">${I.bell}<span><strong>Código simulado enviado!</strong><small>Neste protótipo, use o código: <b class="otp-demo">${pend.code}</b></small></span></div>
        <form class="card form" data-submit="otpVerificar">
          <input type="hidden" name="next" value="${esc(query.next || '#/laudos')}">
          <label class="field"><span>Digite o código de 6 dígitos</span>
            <input name="code" required inputmode="numeric" maxlength="6" autocomplete="one-time-code" class="otp-input" placeholder="000000" autofocus></label>
          <p class="form-error" id="otpErr" role="alert"></p>
          <button class="btn btn-primario btn-block btn-lg" type="submit">${I.check} Acessar meus laudos</button>
          <button class="btn btn-texto btn-block" type="button" data-action="otpReenviar">Reenviar código</button>
        </form>`}`
    };
  });

  actions.otpEnviar = (form) => {
    const t = S.titular();
    const cpf = S.onlyDigits(form.cpf.value);
    if (cpf !== t.cpf) {
      form.querySelector('#otpErr').textContent = 'CPF não confere com o cadastro do titular.';
      return UI.toast('CPF não confere.', 'erro');
    }
    const code = String(Math.floor(100000 + Math.random() * 900000));
    MEDLAB.tmp.otp = { code, sentAt: Date.now() };
    UI.toast(`Código enviado: ${code}`, 'info', 6000);
    MEDLAB.app.render();
  };
  actions.otpReenviar = () => {
    const code = String(Math.floor(100000 + Math.random() * 900000));
    MEDLAB.tmp.otp = { code, sentAt: Date.now() };
    UI.toast(`Novo código: ${code}`, 'info', 6000);
    MEDLAB.app.render();
  };
  actions.otpVerificar = (form) => {
    const pend = MEDLAB.tmp.otp;
    if (!pend || form.code.value.trim() !== pend.code) {
      form.querySelector('#otpErr').textContent = 'Código incorreto. Tente novamente.';
      return UI.toast('Código incorreto.', 'erro');
    }
    S.state.auth = { verifiedCpf: S.titular().cpf, verifiedAt: Date.now() };
    MEDLAB.tmp.otp = null;
    S.save();
    UI.toast('Acesso liberado por 15 minutos ✓');
    location.hash = form.next.value || '#/laudos';
  };

  /* ======================= MENU 4: MEUS LAUDOS ======================= */
  route('/laudos', (params, query) => {
    const gate = authGate(location.hash); if (gate) return gate;
    const p = S.activeProfile();
    const list = S.state.results.filter(r => r.profileId === p.id).sort((a, b) => b.coletaEm - a.coletaEm);
    const acaoHint = {
      ver: 'Toque em um laudo pronto para visualizar no celular.',
      baixar: 'Toque em "Baixar PDF" em qualquer laudo pronto para salvar offline.',
      compartilhar: 'Toque em "Enviar ao médico" para compartilhar o PDF.'
    }[query.acao];

    return {
      title: 'Meus Laudos', sub: 'Resultados seguros e sem papel', tab: 'laudos',
      html: `
        ${C.profileSwitcher()}
        ${acaoHint ? `<div class="banner banner-blue">${I.file}<span><strong>Atalho rápido</strong><small>${acaoHint}</small></span></div>` : ''}
        <div class="laudo-shortcuts">
          <a class="chip-btn" href="#/laudos/alertas">${I.bell} 4.1 Alertas</a>
          <button class="chip-btn" data-action="simularLaudo">${I.plus} Simular novo laudo</button>
          <button class="chip-btn" data-action="sairLaudos">${I.lock} Bloquear</button>
        </div>
        ${list.length ? `<div class="stack">${list.map(r => {
          const pronto = S.resultReady(r);
          return `<div class="card laudo-card">
            <div class="row-between">
              <strong>${esc(r.titulo)}</strong>
              ${C.statusChip(pronto ? 'pronto' : 'analise')}
            </div>
            <small class="muted">Coleta em ${S.fmtDateTime(r.coletaEm)} · ${r.exames.length} exame(s)</small>
            ${pronto ? `
              <div class="laudo-actions">
                <a class="btn btn-sm btn-primario" href="#/laudos/${r.id}">${I.eye} Visualizar</a>
                <button class="btn btn-sm btn-secundario" data-action="baixarLaudo" data-id="${r.id}">${I.download} PDF</button>
                <button class="btn btn-sm btn-secundario" data-action="compartilharLaudo" data-id="${r.id}">${I.share} Médico</button>
              </div>`
            : `<p class="muted">Liberação prevista em instantes…</p>
               <button class="btn btn-sm btn-texto" data-action="liberarAgora" data-id="${r.id}">Simular liberação agora</button>`}
          </div>`;
        }).join('')}</div>`
        : C.empty('file', 'Nenhum laudo encontrado', 'Os resultados deste perfil aparecerão aqui assim que liberados.')}`
    };
  });

  route('/laudos/:id', (params) => {
    const gate = authGate(location.hash); if (gate) return gate;
    const r = S.state.results.find(x => x.id === params.id);
    if (!r) return { redirect: '#/laudos' };
    const p = S.state.profiles.find(x => x.id === r.profileId);
    const rows = S.resultRows(r);
    const hist = S.resultHistory(r);
    return {
      title: '4.2 Visualizar Laudo', sub: r.titulo, tab: 'laudos', back: '#/laudos',
      html: `
        <div class="card laudo-header">
          <div class="row-between"><span class="badge badge-green"><span class="dot"></span>Assinado digitalmente</span><small class="muted">Nº ${r.id.slice(-8).toUpperCase()}</small></div>
          <h2>${esc(r.titulo)}</h2>
          <p><strong>${esc(p ? p.nome : '')}</strong> · CPF ${p ? S.hideCPF(p.cpf) : '—'}</p>
          <small class="muted">Coleta: ${S.fmtDateTime(r.coletaEm)} · Liberação: ${S.fmtDateTime(r.liberaEm)}</small>
        </div>
        ${rows.map(({ exame, analitos }) => `
          <div class="card">
            <h3>${esc(exame.nome)}</h3>
            <div class="table-wrap"><table class="res-table">
              <thead><tr><th>Analito</th><th>Resultado</th><th>Referência</th></tr></thead>
              <tbody>${analitos.map(([nome, val, un, ref, flag]) => `
                <tr class="${flag ? 'flag' : ''}">
                  <td>${esc(nome)}</td>
                  <td><b>${esc(val)}</b> <small>${esc(un)}</small>${flag ? ' <span class="chip chip-amber">Atenção</span>' : ''}</td>
                  <td><small class="muted">${esc(ref)}</small></td>
                </tr>`).join('')}</tbody>
            </table></div>
            <small class="muted">Amostra: ${exame.amostra} · Método automatizado</small>
          </div>`).join('')}
        ${hist.length ? `<div class="section-head"><h3>Acompanhamento evolutivo</h3></div><div class="stack">${hist.map(C.trendChart).join('')}</div>` : ''}
        <p class="hint sec">A interpretação dos resultados deve ser feita exclusivamente pelo seu médico.</p>
        <div class="row">
          <button class="btn btn-primario grow" data-action="baixarLaudo" data-id="${r.id}">${I.download} 4.3 Baixar PDF</button>
          <button class="btn btn-secundario grow" data-action="compartilharLaudo" data-id="${r.id}">${I.share} 4.4 Enviar ao médico</button>
        </div>
        <button class="btn btn-secundario btn-block" data-action="lerTela">Ouvir este laudo em voz alta</button>`
    };
  });

  function makeLaudoPdf(id) {
    const r = S.state.results.find(x => x.id === id);
    const p = S.state.profiles.find(x => x.id === r.profileId);
    return { r, p, blob: MEDLAB.pdf.laudoPDF(r, p), filename: `laudo-medlab-${r.id.slice(-6)}.pdf` };
  }

  actions.baixarLaudo = (b) => {
    const { blob, filename } = makeLaudoPdf(b.dataset.id);
    MEDLAB.app.download(blob, filename);
    UI.toast('PDF salvo no dispositivo ✓');
  };

  actions.compartilharLaudo = async (b) => {
    const { r, p, blob, filename } = makeLaudoPdf(b.dataset.id);
    const file = new File([blob], filename, { type: 'application/pdf' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ title: `Laudo MEDLAB — ${r.titulo}`, text: `Laudo de ${p ? p.nome : 'paciente'} (${r.titulo}).`, files: [file] });
        return;
      } catch (e) { if (e.name === 'AbortError') return; }
    }
    const msg = `Olá Dr(a)., segue meu laudo da MEDLAB Diagnósticos (${r.titulo}, coleta em ${S.fmtDate(new Date(r.coletaEm))}).`;
    UI.modal({
      titulo: '4.4 Compartilhar com o Médico',
      html: `<p>Escolha como deseja enviar o laudo <b>${esc(r.titulo)}</b>:</p>
        <div class="stack">
          <a class="btn btn-primario btn-block" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(msg)}">${I.whatsapp} Enviar mensagem no WhatsApp</a>
          <a class="btn btn-secundario btn-block" href="mailto:?subject=${encodeURIComponent('Laudo MEDLAB — ' + r.titulo)}&body=${encodeURIComponent(msg)}">Enviar por e-mail</a>
          <button class="btn btn-secundario btn-block" data-action="baixarLaudo" data-id="${r.id}">${I.download} Baixar PDF para anexar</button>
        </div>`,
      botoes: [{ label: 'Fechar', valor: true }]
    });
  };

  actions.liberarAgora = (b) => {
    const r = S.state.results.find(x => x.id === b.dataset.id);
    if (!r) return;
    r.liberaEm = Date.now() - 1000;
    S.save();
    UI.tick();
    MEDLAB.app.render();
  };

  actions.simularLaudo = () => {
    const p = S.activeProfile();
    S.state.results.unshift({
      id: S.uid('l'), profileId: p.id, titulo: 'Check-up rápido (glicemia e hemograma)',
      exames: ['hemograma', 'glicemia'], coletaEm: Date.now() - 3600000, liberaEm: Date.now() - 1000, notified: false
    });
    S.save(); UI.tick(); MEDLAB.app.render();
  };

  actions.sairLaudos = () => {
    S.state.auth = { verifiedCpf: null, verifiedAt: null };
    S.save(); UI.toast('Acesso aos laudos bloqueado.', 'info');
    location.hash = '#/inicio';
  };

  /* ======================= MENU 5: PERFIL E ACESSIBILIDADE ======================= */
  route('/perfil', () => {
    const p = S.activeProfile(), st = S.state;
    return {
      title: 'Perfil e Acessibilidade', sub: 'LGPD, família e leitura', tab: 'perfil',
      html: `
        ${p ? `<div class="card profile-hero-modern">
          <div class="row">
            <span class="avatar lg">${esc(p.nome[0])}</span>
            <div class="grow">
              <strong>${esc(p.nome)}</strong>
              <small class="muted">${esc(p.parentesco || 'Titular')} · ${esc(p.convenio || 'Particular')}</small>
              <small class="muted">CPF ${S.hideCPF(p.cpf)}</small>
            </div>
            <span class="chip chip-green">Online</span>
          </div>
        </div>` : `
        <div class="visual-banner compact">
          <img src="img/hero-lab.jpg" alt="Área do Paciente MEDLAB">
          <div class="visual-banner-overlay">
            <span class="hero-pill">Área do Paciente</span>
            <h2>Entre na sua conta MEDLAB</h2>
            <p>Agende exames, gerencie dependentes e baixe laudos em PDF.</p>
            <div class="row mt-sm">
              <a class="btn btn-primario btn-sm" href="#/login?next=%23%2Fperfil">${I.lock} Entrar</a>
              <a class="btn btn-glass btn-sm" href="#/login?tab=criar&next=%23%2Fperfil">Criar conta</a>
            </div>
          </div>
        </div>`}
        ${C.profileSwitcher()}
        <div class="card">
          ${C.toggle('quickIdoso', 'Modo leitura fácil (Idoso)', st.settings.fontScale >= 1.25, 'quickIdoso', 'Aumenta a letra e simplifica a tela com um toque')}
          ${C.toggle('quickDark', 'Modo escuro (Noturno)', !!st.settings.dark, 'a11yDark', 'Visual confortável para conferência do jejum à noite')}
        </div>
        ${C.menuList(MEDLAB.SITEMAP[4].itens)}
        <a class="btn btn-secundario btn-block" href="#/agentes">Painel de Agentes (Back-end)</a>
        <a class="btn btn-secundario btn-block" href="#/boas-vindas">Rever apresentação de boas-vindas</a>
        ${p ? `<button class="btn btn-perigo-sec btn-block" data-action="sairConta">Sair da conta</button>` : ''}
        <p class="center muted small-note">MEDLAB Diagnósticos · Brasília Teimosa, Recife (PE)<br>Protótipo funcional v1.1 · Dados salvos localmente</p>`
    };
  });

  actions.sairConta = async () => {
    if (!await UI.confirm('Sair da conta?', 'Seus dados continuam salvos neste aparelho. Você poderá entrar novamente com seu CPF e senha.', 'Sair')) return;
    S.state.loggedIn = false;
    S.state.auth = { verifiedCpf: null, verifiedAt: null };
    S.save();
    UI.toast('Você saiu da conta.', 'info');
    location.hash = '#/login';
  };

  actions.quickIdoso = (inp) => {
    const s = S.state.settings;
    s.fontScale = inp.checked ? 1.25 : 1;
    s.simplificado = inp.checked;
    S.save(); MEDLAB.app.applySettings();
    UI.toast(inp.checked ? 'Modo leitura fácil ativado ✓' : 'Modo padrão restaurado', 'info');
  };

  /* 5.1 Meus Dados e LGPD */
  route('/perfil/dados', () => {
    const gate = MEDLAB.app.requireProfile(); if (gate) return gate;
    const t = S.titular(), c = S.state.consent || {};
    return {
      title: '5.1 Meus Dados e LGPD', sub: 'Privacidade e segurança CPF + código', tab: 'perfil', back: '#/perfil',
      html: `
        <form class="card form" data-submit="salvarDados">
          <h3>Dados cadastrais do titular</h3>
          <label class="field"><span>Nome completo *</span><input name="nome" required value="${esc(t.nome)}"></label>
          <label class="field"><span>CPF (não editável)</span><input value="${S.maskCPF(t.cpf)}" disabled></label>
          <div class="row">
            <label class="field grow"><span>Nascimento</span><input name="nascimento" type="date" value="${esc(t.nascimento || '')}"></label>
            <label class="field grow"><span>Celular</span><input name="celular" inputmode="tel" data-mask="phone" value="${S.maskPhone(t.celular)}"></label>
          </div>
          <label class="field"><span>Convênio</span><select name="convenio">${D.convenios.map(cv => `<option ${t.convenio === cv.nome ? 'selected' : ''}>${esc(cv.nome)}</option>`).join('')}</select></label>
          <label class="field"><span>Nº da carteirinha</span><input name="carteirinha" value="${esc(t.carteirinha || '')}"></label>
          <button class="btn btn-primario btn-block" type="submit">Salvar alterações</button>
        </form>

        <div class="card">
          <h3>${I.lock} Privacidade e LGPD (Art. 11)</h3>
          <p class="muted">Consentimento aceito em <b>${c.aceitoEm ? S.fmtDateTime(c.aceitoEm) : '—'}</b> (versão ${c.versao || '1.0'}).</p>
          ${C.toggle('lgpdCom', 'Lembretes por WhatsApp', !!c.comunicacoes, 'lgpdCom', 'Opcional — você pode desligar a qualquer momento')}
          <div class="stack mt">
            <button class="btn btn-secundario btn-block" data-action="verTermo">${I.file} Ler Termo de Consentimento</button>
            <button class="btn btn-secundario btn-block" data-action="exportarDados">${I.download} Exportar meus dados (JSON)</button>
            <button class="btn btn-perigo-sec btn-block" data-action="excluirConta">${I.trash} Excluir minha conta e dados</button>
          </div>
        </div>`
    };
  });

  actions.salvarDados = (form) => {
    const f = Object.fromEntries(new FormData(form)), t = S.titular();
    if (f.nome.trim().length < 3) return UI.toast('Informe o nome completo.', 'erro');
    t.nome = f.nome.trim(); t.nascimento = f.nascimento; t.celular = S.onlyDigits(f.celular);
    t.convenio = f.convenio; t.carteirinha = f.carteirinha;
    S.save(); UI.toast('Dados atualizados ✓'); MEDLAB.app.render();
  };
  actions.lgpdCom = (i) => { S.state.consent.comunicacoes = i.checked; S.save(); UI.toast('Preferência salva'); };
  actions.exportarDados = () => {
    const blob = new Blob([JSON.stringify(S.state, null, 2)], { type: 'application/json' });
    MEDLAB.app.download(blob, `meus-dados-medlab-${S.isoDate(new Date())}.json`);
    UI.toast('Arquivo exportado ✓');
  };
  actions.excluirConta = async () => {
    if (!await UI.confirm('Excluir todos os seus dados?', 'Agendamentos, guias, dependentes e laudos salvos neste aparelho serão apagados definitivamente (direito previsto na LGPD).', 'Excluir tudo', true)) return;
    S.reset(); MEDLAB.app.applySettings(); UI.toast('Dados excluídos com sucesso.', 'info');
    location.hash = '#/inicio';
  };

  /* 5.2 Dependentes e Idosos */
  route('/perfil/dependentes', () => {
    const gate = MEDLAB.app.requireProfile(); if (gate) return gate;
    const st = S.state;
    return {
      title: '5.2 Dependentes e Idosos', sub: 'Gestão familiar para cuidadores', tab: 'perfil', back: '#/perfil',
      html: `
        <div class="banner banner-blue">${I.users}<span><strong>Cuide de quem você ama</strong><small>Vincule pais, avós ou filhos para agendar exames, conferir o jejum e baixar laudos por eles.</small></span></div>
        <div class="stack">${st.profiles.map(p => {
          const ativo = p.id === st.activeProfileId;
          const idade = S.age(p.nascimento);
          return `<div class="card dep-card ${ativo ? 'active' : ''}">
            <span class="avatar">${esc(p.nome[0])}</span>
            <div class="grow">
              <strong>${esc(p.nome)} ${ativo ? '<span class="chip chip-green">Ativo</span>' : ''}</strong>
              <small class="muted">${esc(p.parentesco || 'Titular')}${idade != null ? ` · ${idade} anos` : ''} · ${esc(p.convenio || 'Particular')}</small>
            </div>
            <div class="dep-btns">
              ${!ativo ? `<button class="btn btn-sm btn-primario" data-action="setProfile" data-id="${p.id}">Usar</button>` : ''}
              ${!p.titular ? `<button class="icon-btn" data-action="delDep" data-id="${p.id}" aria-label="Remover ${esc(p.nome)}">${I.trash}</button>` : ''}
            </div>
          </div>`;
        }).join('')}</div>
        <button class="btn btn-primario btn-block btn-lg" data-action="novoDep">${I.plus} Adicionar familiar</button>`
    };
  });

  actions.novoDep = async () => {
    const res = await UI.modal({
      titulo: 'Adicionar familiar',
      html: `<form id="depForm" class="form">
        <label class="field"><span>Nome completo *</span><input name="nome" required placeholder="Ex.: Dona Josefa"></label>
        <label class="field"><span>Parentesco *</span><select name="parentesco"><option>Mãe</option><option>Pai</option><option>Avó / Avô</option><option>Filho(a)</option><option>Cônjuge</option><option>Outro</option></select></label>
        <label class="field"><span>Data de nascimento</span><input name="nascimento" type="date" max="${S.isoDate(new Date())}"></label>
        <label class="field"><span>CPF (opcional)</span><input name="cpf" inputmode="numeric" data-mask="cpf" placeholder="000.000.000-00"></label>
        <label class="field"><span>Convênio</span><select name="convenio">${D.convenios.map(c => `<option>${esc(c.nome)}</option>`).join('')}</select></label>
      </form>`,
      botoes: [
        { label: 'Cancelar', valor: null },
        { label: 'Salvar familiar', tipo: 'primario',
          antes: (host) => { const f = host.querySelector('#depForm'); if (f.nome.value.trim().length < 2) { UI.toast('Informe o nome.', 'erro'); return false; } return true; },
          valor: (host) => Object.fromEntries(new FormData(host.querySelector('#depForm')))
        }
      ]
    });
    if (!res) return;
    const id = S.uid('p');
    S.state.profiles.push({ id, titular: false, nome: res.nome.trim(), parentesco: res.parentesco, nascimento: res.nascimento, cpf: S.onlyDigits(res.cpf), convenio: res.convenio });
    S.seedResults(id);
    S.state.activeProfileId = id;
    S.save(); UI.toast(`${res.nome.split(' ')[0]} adicionado(a) e selecionado(a) ✓`);
    MEDLAB.app.render();
  };

  actions.delDep = async (b) => {
    const p = S.state.profiles.find(x => x.id === b.dataset.id);
    if (!p || p.titular) return;
    if (!await UI.confirm('Remover familiar?', `${p.nome} será removido(a) da lista.`, 'Remover', true)) return;
    S.state.profiles = S.state.profiles.filter(x => x.id !== p.id);
    if (S.state.activeProfileId === p.id) S.state.activeProfileId = S.titular().id;
    S.save(); UI.toast('Familiar removido.', 'info'); MEDLAB.app.render();
  };

  /* 5.3 Acessibilidade (Visual e Auditiva) */
  const CARTOES_RECEPCAO = [
    { id: 'surdo', titulo: 'Sou pessoa surda', texto: 'Prefiro atendimento escrito, visual ou em Libras. Por favor, escreva ou use o WhatsApp.' },
    { id: 'chamada', titulo: 'Chamada visual', texto: 'Por favor, não me chame apenas por voz. Avise pelo painel visual ou toque no meu ombro.' },
    { id: 'jejum', titulo: 'Estou em jejum', texto: 'Cheguei para coleta de exames em jejum e preciso de atendimento prioritário.' },
    { id: 'guia', titulo: 'Ajuda com a guia', texto: 'Preciso de ajuda para conferir os exames da minha guia médica e confirmar o orçamento.' }
  ];

  route('/perfil/acessibilidade', (params, query) => {
    const s = S.state.settings;
    const aba = query.t === 'auditiva' ? 'auditiva' : 'visual';
    const daltOpcoes = [
      ['nenhum', 'Padrão'],
      ['protanopia', 'Protanopia'],
      ['deuteranopia', 'Deuteranopia'],
      ['tritanopia', 'Tritanopia'],
      ['mono', 'Monocromático']
    ];
    return {
      title: '5.3 Acessibilidade', sub: 'Recursos visuais e auditivos', tab: 'perfil', back: '#/perfil',
      html: `
        <div class="seg" role="tablist" aria-label="Tipo de acessibilidade">
          <a class="seg-btn ${aba === 'visual' ? 'active' : ''}" href="#/perfil/acessibilidade?t=visual" role="tab" aria-selected="${aba === 'visual'}">Visual</a>
          <a class="seg-btn ${aba === 'auditiva' ? 'active' : ''}" href="#/perfil/acessibilidade?t=auditiva" role="tab" aria-selected="${aba === 'auditiva'}">Auditiva</a>
        </div>

        ${aba === 'visual' ? `
        <div class="card">
          <h3>Tamanho da letra</h3>
          <div class="seg" role="radiogroup" aria-label="Tamanho da letra">
            ${[[1, 'Padrão', 'Aa'], [1.15, 'Grande', 'Aa+'], [1.3, 'Extra', 'Aa++']].map(([v, l, ic]) => `
              <button class="seg-btn ${Math.abs((s.fontScale || 1) - v) < 0.05 ? 'active' : ''}" data-action="setFont" data-v="${v}" role="radio" aria-checked="${Math.abs((s.fontScale || 1) - v) < 0.05}">
                <b>${ic}</b><small>${l}</small></button>`).join('')}
          </div>
          <div class="preview-box mt">
            <strong>Prévia de leitura</strong>
            <p>Glicemia em jejum: <b>R$ 10,00</b> · Jejum de 8 horas (água liberada).</p>
          </div>
        </div>

        <div class="card">
          <h3>Leitura em voz alta (Áudio-guia)</h3>
          ${C.toggle('a11yVoz', 'Ativar barra de leitura por voz', !!s.vozAtiva, 'a11yVoz', 'Adiciona um botão fixo no topo para ouvir qualquer tela ou laudo em português')}
          <label class="field"><span>Velocidade da voz</span>
            <select data-change="a11yVozVel">
              ${[[0.8, 'Mais devagar (0,8x)'], [1, 'Normal (1,0x)'], [1.25, 'Mais rápido (1,25x)']].map(([v, l]) => `<option value="${v}" ${Math.abs((s.vozVelocidade || 1) - v) < 0.05 ? 'selected' : ''}>${l}</option>`).join('')}
            </select></label>
          <button class="btn btn-secundario btn-block" data-action="testarVoz">Testar leitura em voz alta</button>
        </div>

        <div class="card">
          <h3>Filtro para daltonismo</h3>
          <div class="chips" role="radiogroup" aria-label="Filtro de cores">
            ${daltOpcoes.map(([k, l]) => `<button class="chip-btn ${(s.daltonismo || 'nenhum') === k ? 'active' : ''}" data-action="setDaltonismo" data-v="${k}" role="radio" aria-checked="${(s.daltonismo || 'nenhum') === k}">${l}</button>`).join('')}
          </div>
          <div class="color-sample" aria-hidden="true">
            <span style="background:#0F4C81">Azul</span>
            <span style="background:#15803D">Verde</span>
            <span style="background:#D97706">Âmbar</span>
            <span style="background:#DC2626">Alerta</span>
          </div>
        </div>

        <div class="card">
          <h3>Contraste, espaçamento e foco</h3>
          ${C.toggle('a11yDark', 'Modo escuro (Noturno)', !!s.dark, 'a11yDark', 'Fundo escuro suave para usar o app à noite')}
          ${C.toggle('a11yContraste', 'Modo alto contraste', !!s.contraste, 'a11yContraste', 'Cores mais fortes e bordas bem definidas')}
          ${C.toggle('a11yEsp', 'Espaçamento ampliado', !!s.espacamento, 'a11yEsp', 'Aumenta espaço entre letras e linhas (dislexia e baixa visão)')}
          ${C.toggle('a11yFoco', 'Foco de teclado reforçado', !!s.focoReforcado, 'a11yFoco', 'Contorno de alta visibilidade ao navegar com teclado ou leitor')}
          ${C.toggle('a11ySimp', 'Modo simplificado', !!s.simplificado, 'a11ySimp', 'Oculta textos secundários para telas mais limpas')}
          ${C.toggle('a11yMov', 'Reduzir animações', !!s.reduzirMovimento, 'a11yMov', 'Transições instantâneas sem movimento')}
        </div>
        ` : `
        <div class="banner banner-blue"><span><small class="kicker">Inclusão auditiva</small><strong>Atendimento 100% visual e em texto</strong><small>Configure alertas visuais, vibração, Libras e cartões para comunicação rápida na recepção.</small></span></div>

        <div class="card">
          <h3>Alertas visuais e vibração</h3>
          ${C.toggle('a11yVisualAlert', 'Alertas visuais e vibração tátil', !!s.alertasVisuais, 'a11yVisualAlert', 'Pisca suavemente a borda da tela, mantém avisos por mais tempo e vibra o aparelho')}
          <button class="btn btn-secundario btn-block" data-action="testarAlertaVisual">Testar alerta visual e vibração</button>
        </div>

        <div class="card">
          <h3>Atendimento sem ligação e Libras</h3>
          ${C.toggle('a11yTexto', 'Preferir atendimento em texto / Libras', !!s.somenteTexto, 'a11yTexto', 'Prioriza WhatsApp escrito, oculta ligações telefônicas e sinaliza chamada visual no comprovante')}
          ${C.toggle('a11yVLibras', 'Ativar tradutor de Libras (VLibras)', !!s.vlibras, 'a11yVLibras', 'Carrega o intérprete virtual oficial VLibras (Gov.br) quando houver conexão à internet')}
        </div>

        <div class="section-head"><h3>Cartões visuais para a recepção</h3></div>
        <p class="hint">Toque em um cartão para exibir a frase em tela cheia no balcão da unidade.</p>
        <div class="comm-grid">
          ${CARTOES_RECEPCAO.map(c => `<button class="comm-card" data-action="abrirCartao" data-id="${c.id}">
            <strong>${c.titulo}</strong><small class="muted">${c.texto}</small></button>`).join('')}
        </div>
        `}

        <button class="btn btn-secundario btn-block" data-action="a11yReset">Restaurar configurações padrão</button>`
    };
  });

  actions.setFont = (b) => { S.state.settings.fontScale = +b.dataset.v; S.save(); MEDLAB.app.applySettings(); MEDLAB.app.render(true); };
  actions.a11yVoz = (i) => {
    S.state.settings.vozAtiva = i.checked; S.save(); MEDLAB.app.applySettings();
    UI.toast(i.checked ? 'Barra de leitura por voz ativada no topo' : 'Leitura por voz desativada', 'info');
  };
  actions.a11yVozVel = (i) => { S.state.settings.vozVelocidade = +i.value; S.save(); UI.toast('Velocidade da voz atualizada'); };
  actions.testarVoz = () => UI.speech.speak('Olá! Bem-vindo à MEDLAB Diagnósticos. A leitura em voz alta está funcionando perfeitamente.');
  actions.setDaltonismo = (b) => { S.state.settings.daltonismo = b.dataset.v; S.save(); MEDLAB.app.applySettings(); MEDLAB.app.render(true); };
  actions.a11yEsp = (i) => { S.state.settings.espacamento = i.checked; S.save(); MEDLAB.app.applySettings(); };
  actions.a11yFoco = (i) => { S.state.settings.focoReforcado = i.checked; S.save(); MEDLAB.app.applySettings(); };
  actions.a11yVisualAlert = (i) => {
    S.state.settings.alertasVisuais = i.checked; S.save();
    if (i.checked) UI.toast('Alertas visuais e vibração ativados');
  };
  actions.testarAlertaVisual = () => {
    const prev = S.state.settings.alertasVisuais;
    S.state.settings.alertasVisuais = true;
    UI.toast('Exemplo de alerta visual: seu laudo está pronto para visualização.', 'ok', 5000);
    S.state.settings.alertasVisuais = prev;
  };
  actions.a11yTexto = (i) => {
    S.state.settings.somenteTexto = i.checked; S.save();
    UI.toast(i.checked ? 'Atendimento em texto e chamada visual ativados' : 'Preferência de texto desativada', 'info');
  };
  actions.a11yVLibras = (i) => {
    S.state.settings.vlibras = i.checked; S.save(); MEDLAB.app.applySettings();
    UI.toast(i.checked ? 'Intérprete VLibras ativado (requer internet)' : 'VLibras ocultado', 'info');
  };
  actions.abrirCartao = (b) => {
    const c = CARTOES_RECEPCAO.find(x => x.id === b.dataset.id);
    if (!c) return;
    UI.modal({
      titulo: c.titulo,
      html: `<div class="comm-fullscreen"><p>${esc(c.texto)}</p><small class="muted">MEDLAB Diagnósticos · Brasília Teimosa</small></div>`,
      botoes: [{ label: 'Fechar cartão', valor: true, tipo: 'primario' }]
    });
  };
  actions.a11yDark = (i) => {
    S.state.settings.dark = i.checked;
    if (i.checked) S.state.settings.contraste = false;
    S.save(); MEDLAB.app.applySettings(); MEDLAB.app.render(true);
  };
  actions.a11yContraste = (i) => {
    S.state.settings.contraste = i.checked;
    if (i.checked) S.state.settings.dark = false;
    S.save(); MEDLAB.app.applySettings(); MEDLAB.app.render(true);
  };
  actions.a11ySimp = (i) => { S.state.settings.simplificado = i.checked; S.save(); MEDLAB.app.applySettings(); };
  actions.a11yMov = (i) => { S.state.settings.reduzirMovimento = i.checked; S.save(); MEDLAB.app.applySettings(); };
  actions.a11yReset = () => {
    UI.speech.stop();
    S.state.settings = {
      fontScale: 1, dark: false, contraste: false, simplificado: false, reduzirMovimento: false,
      espacamento: false, daltonismo: 'nenhum', focoReforcado: false,
      vozAtiva: false, vozVelocidade: 1, alertasVisuais: false, somenteTexto: false, vlibras: false
    };
    S.save(); MEDLAB.app.applySettings(); UI.toast('Acessibilidade restaurada.'); MEDLAB.app.render();
  };

  /* 5.4 Ajuda e Contato */
  route('/perfil/ajuda', () => {
    const U = D.unidade, somenteTexto = !!S.state.settings.somenteTexto;
    return {
      title: '5.4 Ajuda e Contato', sub: 'Suporte rápido com a recepção MEDLAB', tab: 'perfil', back: '#/perfil',
      html: `
        ${somenteTexto ? `<div class="banner banner-green"><span><small class="kicker">Acessibilidade auditiva</small><strong>Modo atendimento em texto ativo</strong><small>Priorizamos o contato escrito via WhatsApp e cartões visuais na recepção.</small></span></div>` : ''}
        <div class="card">
          <h3>Fale com a nossa equipe</h3>
          <p class="muted">Acolhimento humano na unidade Brasília Teimosa sempre que você precisar.</p>
          <div class="stack mt">
            <a class="btn btn-ok btn-block btn-lg" target="_blank" rel="noopener" href="https://wa.me/${U.whatsapp}?text=${encodeURIComponent(somenteTexto ? 'Olá MEDLAB! Prefiro atendimento por texto/WhatsApp.' : 'Olá MEDLAB! Preciso de ajuda pelo aplicativo.')}">WhatsApp da recepção (Texto)</a>
            ${somenteTexto ? `<a class="btn btn-secundario btn-block" href="#/perfil/acessibilidade?t=auditiva">Abrir cartões visuais para a recepção</a>`
                           : `<a class="btn btn-secundario btn-block" href="tel:${U.telefone}">Ligar: ${U.telefoneExibicao}</a>`}
            <a class="btn btn-secundario btn-block" target="_blank" rel="noopener" href="${U.mapsUrl}">Ver unidade no mapa</a>
          </div>
        </div>
        <div class="card">
          <h3>Horário de atendimento</h3>
          <table class="hours">${U.horario.map(([d, h]) => `<tr><td>${d}</td><td>${h}</td></tr>`).join('')}</table>
          <p class="warn-text">${U.coletaJejum}</p>
        </div>
        <div class="section-head"><h3>Perguntas frequentes</h3></div>
        <div class="stack">${D.faq.map(([q, a]) => `<details class="card faq"><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</div>`
    };
  });

  /* ---------------- Painel Operacional de Agentes (Back-end) ---------------- */
  function renderAgentsPanel(data) {
    const host = document.getElementById('agentsHost');
    if (!host) return;
    if (!data) {
      host.innerHTML = `<div class="banner banner-amber"><span><small class="kicker">Back-end offline</small><strong>Servidor Node.js não conectado</strong><small>Execute <code>node server.js</code> na pasta do projeto para ativar os 4 agentes em tempo real.</small></span></div>`;
      return;
    }
    const chipTipo = { ok: 'chip-green', warn: 'chip-amber', info: 'chip-blue' };
    host.innerHTML = `
      <div class="banner banner-green">
        <span><small class="kicker">Back-end Node.js ativo</small><strong>4 Agentes autônomos operando</strong>
        <small>Uptime: ${data.uptimeSec}s · ${data.stats.agendamentosAtivos} agendamento(s) · ${data.stats.laudosProntos} laudo(s) prontos</small></span>
        <button class="btn btn-sm btn-secundario" data-action="reloadAgents">Atualizar</button>
      </div>
      <div class="stack">
        ${data.agents.map(ag => `
          <div class="card agent-card">
            <div class="row-between">
              <div><small class="kicker">${esc(ag.id)}</small><strong>${esc(ag.nome)}</strong></div>
              <span class="chip chip-green">Ativo</span>
            </div>
            <p class="muted small-txt">${esc(ag.papel)}</p>
            <div class="row-between">
              <small class="muted">${ag.runs} execuções · ${ag.handled} ações</small>
              <button class="btn btn-sm btn-primario" data-action="runBackendAgent" data-id="${ag.id}">Executar agora</button>
            </div>
          </div>`).join('')}
      </div>
      <div class="section-head"><h3>Log de eventos em tempo real</h3><small class="muted">${data.events.length} registro(s)</small></div>
      <div class="stack">
        ${data.events.slice(0, 12).map(ev => `
          <div class="card event-row">
            <div class="row-between"><span class="chip ${chipTipo[ev.tipo] || 'chip-blue'}">${esc(ev.agentId)}</span><small class="muted">${S.fmtDateTime(ev.ts)}</small></div>
            <p class="small-txt">${esc(ev.mensagem)}</p>
          </div>`).join('')}
      </div>`;
  }

  async function fetchAgents() {
    try {
      const r = await fetch('/api/agents', { cache: 'no-store' });
      if (!r.ok) throw new Error('offline');
      renderAgentsPanel(await r.json());
    } catch (e) {
      renderAgentsPanel(null);
    }
  }

  route('/agentes', () => ({
    title: 'Agentes Back-end', sub: 'Automação operacional MEDLAB', tab: 'perfil', back: '#/perfil',
    html: `<div id="agentsHost" class="stack"><div class="card"><p class="muted">Conectando aos agentes do back-end...</p></div></div>`,
    mount() {
      fetchAgents();
      const t = setInterval(fetchAgents, 8000);
      return () => clearInterval(t);
    }
  }));

  actions.reloadAgents = () => fetchAgents();
  actions.runBackendAgent = async (b) => {
    try {
      const r = await fetch(`/api/agents/${b.dataset.id}/run`, { method: 'POST' });
      if (!r.ok) throw new Error();
      const d = await r.json();
      UI.toast(`${d.agent.nome} executado`);
      renderAgentsPanel(d.summary);
    } catch (e) {
      UI.toast('Não foi possível acionar o agente. Verifique o servidor Node.js.', 'erro');
    }
  };
})();
