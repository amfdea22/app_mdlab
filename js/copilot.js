/* =========================================================
   MEDLAB Copilot — Assistente Inteligente de Atendimento
   Treinado com 100% dos dados, regras, exames e ações do app
   ========================================================= */
(function () {
  window.MEDLAB = window.MEDLAB || {};

  const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

  const SUGGESTIONS = [
    'Quanto custa hemograma e glicemia?',
    'Preciso de jejum?',
    'Aceita Hapvida?',
    'Coleta em casa',
    'Quais check-ups têm desconto?',
    'Meus laudos'
  ];

  let history = [];
  let isOpen = false;

  function welcomeMsg() {
    const S = MEDLAB.store, p = S.activeProfile();
    const nome = p ? `, ${p.nome.split(' ')[0]}` : '';
    return {
      role: 'bot',
      text: `Olá${nome}! Sou o MEDLAB Copilot. Posso consultar preços sem cadastro, montar seu orçamento, explicar jejum e preparo, verificar convênios, agendar coletas, consultar seus laudos e ajustar a acessibilidade. Como posso ajudar?`,
      actions: [
        { label: 'Ver exames e preços', nav: '#/inicio/buscar' },
        { label: 'Enviar foto da guia', nav: '#/inicio/guia' },
        { label: 'Agendar coleta', nav: '#/agendar' }
      ]
    };
  }

  function findExams(q) {
    const n = norm(q);
    return MEDLAB.data.exames.filter(e => {
      const words = norm(e.nome + ' ' + e.apelidos).split(/\s+/).filter(w => w.length >= 3);
      return n.includes(norm(e.nome)) || words.some(w => new RegExp(`\\b${w}`).test(n));
    });
  }

  function findCheckups(q) {
    const n = norm(q);
    return MEDLAB.data.checkups.filter(c => n.includes(norm(c.nome)) || n.includes(norm(c.tag)) || (c.id === 'gestante' && /gravida|gesta|pre.?natal/.test(n)) || (c.id === 'homem40' && /homem|prostata|40/.test(n)) || (c.id === 'vitaminas' && /vitamina|cansaco|fadiga/.test(n)) || (c.id === 'diabetes' && /diabet/.test(n)) || (c.id === 'tireoide' && /tireoid|tiroid/.test(n)));
  }

  function findConvenio(q) {
    const n = norm(q);
    return MEDLAB.data.convenios.find(c => n.includes(norm(c.nome.split(' ')[0])));
  }

  function respond(raw) {
    const S = MEDLAB.store, D = MEDLAB.data;
    const q = raw.trim();
    const n = norm(q);
    const p = S.activeProfile();

    // 1. Ações diretas de Acessibilidade
    if (/modo escuro|tema escuro|dark/.test(n)) {
      const ativar = !/desativ|deslig|claro|tirar/.test(n);
      S.state.settings.dark = ativar;
      if (ativar) S.state.settings.contraste = false;
      S.save(); MEDLAB.app.applySettings();
      return {
        text: ativar ? 'Pronto! Ativei o Modo Escuro (Noturno) para deixar a leitura mais confortável.' : 'Modo Escuro desativado. Voltamos ao tema claro.',
        actions: [{ label: 'Configurar acessibilidade', nav: '#/perfil/acessibilidade' }]
      };
    }
    if (/aumentar fonte|letra grande|modo idoso|leitura facil/.test(n)) {
      S.state.settings.fontScale = 1.25; S.state.settings.simplificado = true;
      S.save(); MEDLAB.app.applySettings();
      return {
        text: 'Ativei o Modo Leitura Fácil com fonte ampliada e telas mais limpas.',
        actions: [{ label: 'Ajustar acessibilidade', nav: '#/perfil/acessibilidade' }]
      };
    }
    if (/voz alta|audio.?guia|ler tela|deficiente visual|ceg/.test(n)) {
      S.state.settings.vozAtiva = true; S.save(); MEDLAB.app.applySettings();
      return {
        text: 'Ativei a barra de leitura em voz alta no topo do aplicativo. Você pode tocar em "Ouvir esta tela" em qualquer página ou laudo.',
        actions: [{ label: 'Acessibilidade visual', nav: '#/perfil/acessibilidade?t=visual' }]
      };
    }
    if (/surd|libras|auditiv|nao ouco|sem ligacao/.test(n)) {
      S.state.settings.alertasVisuais = true; S.state.settings.somenteTexto = true;
      S.save(); MEDLAB.app.applySettings();
      return {
        text: 'Ativei os alertas visuais com vibração e o modo atendimento 100% em texto/Libras. Seu comprovante agora sinaliza chamada visual na recepção.',
        actions: [{ label: 'Abrir cartões visuais', nav: '#/perfil/acessibilidade?t=auditiva' }]
      };
    }

    // 2. Saudações
    if (/^(oi|ola|bom dia|boa tarde|boa noite|e ai|hello|hi)\b/.test(n) && n.length < 22) {
      return {
        text: `Olá${p ? ', ' + p.nome.split(' ')[0] : ''}! Em que posso ajudar hoje? Posso informar preços de exames, jejum, convênios, agendamento ou seus laudos.`,
        actions: [
          { label: 'Buscar exames', nav: '#/inicio/buscar' },
          { label: 'Tempo de jejum', nav: '#/preparo/jejum' },
          { label: 'Meus laudos', nav: '#/laudos' }
        ]
      };
    }

    // 3. Falar com humano / recepção / contato
    if (/atendente|humano|recepcao|telefone|whatsapp|contato|falar com/.test(n) && !/guia/.test(n)) {
      const U = D.unidade;
      return {
        text: `Nossa recepção na unidade ${U.nome} atende de segunda a sexta (${U.horario[0][1]}) e sábado (${U.horario[1][1]}). WhatsApp: ${U.whatsappExibicao} · Telefone: ${U.telefoneExibicao}.`,
        actions: [
          { label: 'Abrir Ajuda e Contato', nav: '#/perfil/ajuda' },
          { label: 'Chamar no WhatsApp', external: `https://wa.me/${U.whatsapp}?text=${encodeURIComponent('Olá MEDLAB! Vim pelo Copilot do aplicativo.')}` }
        ]
      };
    }

    // 4. Laudos / Resultados
    if (/laudo|resultado|pdf|medico|saiu|pronto/.test(n)) {
      if (!p) {
        return {
          text: 'Os resultados ficam disponíveis em Meus Laudos com acesso seguro por CPF + código rápido (LGPD), visualização no celular, download em PDF offline e envio direto ao médico.',
          actions: [
            { label: 'Entrar na Área do Paciente', nav: '#/login?next=%23%2Flaudos' },
            { label: 'Acessar Meus Laudos', nav: '#/laudos' }
          ]
        };
      }
      const meus = S.state.results.filter(r => r.profileId === p.id);
      const prontos = meus.filter(S.resultReady);
      const analise = meus.length - prontos.length;
      return {
        text: `Você tem ${prontos.length} laudo(s) pronto(s)${analise ? ` e ${analise} em análise` : ''}. Todos incluem tabela de referência, gráfico de evolução e download em PDF.`,
        actions: [
          { label: 'Abrir Meus Laudos', nav: '#/laudos' },
          { label: 'Ver alertas de laudo', nav: '#/laudos/alertas' }
        ]
      };
    }

    // 5. Guia médica / Foto
    if (/guia|receita|pedido medico|foto|manuscrito/.test(n)) {
      return {
        text: 'Você pode tirar uma foto da guia médica direto pelo app! Verificamos automaticamente iluminação, nitidez e resolução, e a recepção monta o orçamento para você sem precisar digitar nomes difíceis.',
        actions: [{ label: 'Enviar foto da guia agora', nav: '#/inicio/guia' }]
      };
    }

    // 6. Pix / Pagamento / Orçamento
    if (/pix|pagar|pagamento|cartao|orcamento|carrinho/.test(n)) {
      const s = S.cartSummary();
      if (s.items.length) {
        return {
          text: `Seu orçamento atual tem ${s.items.length} exame(s) somando ${S.money(s.total)}${s.desconto ? ` (já com ${S.money(s.desconto)} de desconto)` : ''}. Você pode adiantar o pagamento via Pix Copia e Cola ou pagar na chegada.`,
          actions: [
            { label: 'Abrir Meu Orçamento', nav: '#/orcamento' },
            { label: 'Agendar coleta', nav: '#/agendar/novo' }
          ]
        };
      }
      return {
        text: 'Aceitamos pagamento particular (incluindo Pix Copia e Cola pelo app para evitar fila no caixa) e diversos convênios. Adicione exames para montar seu orçamento sem cadastro.',
        actions: [
          { label: 'Montar orçamento', nav: '#/inicio/buscar' },
          { label: 'Ver convênios aceitos', nav: '#/inicio/convenios' }
        ]
      };
    }

    // 7. Convênios
    const conv = findConvenio(n);
    if (conv || /convenio|plano|plano de saude|carteirinha|aceita/.test(n)) {
      if (conv) {
        return {
          text: `Sim! Atendemos ${conv.nome} (${conv.tipo}). Documentos necessários: ${conv.docs}.`,
          actions: [
            { label: 'Ver todos os convênios', nav: '#/inicio/convenios' },
            { label: 'Agendar coleta', nav: '#/agendar' }
          ]
        };
      }
      const lista = D.convenios.slice(1, 7).map(c => c.nome).join(', ');
      return {
        text: `Atendemos Particular e planos como ${lista}, entre outros. Leve sempre carteirinha, documento com foto e pedido médico.`,
        actions: [{ label: 'Consultar convênios aceitos', nav: '#/inicio/convenios' }]
      };
    }

    // 8. Coleta domiciliar / em casa
    if (/domiciliar|em casa|residencia|trabalho|taxa|bairro|pina|boa viagem/.test(n)) {
      const taxas = D.bairrosDomiciliar.map(b => `${b.nome}: ${b.taxa ? S.money(b.taxa) : 'Grátis'}`).join(' · ');
      return {
        text: `Fazemos Coleta Domiciliar em casa ou no trabalho! Taxas por bairro — ${taxas}. Ideal para idosos, gestantes, crianças e rotinas corridas.`,
        actions: [
          { label: 'Agendar coleta em casa', nav: '#/agendar/domiciliar' },
          { label: 'Ver horários disponíveis', nav: '#/agendar/horarios' }
        ]
      };
    }

    // 9. Unidade / Endereço / Horário de funcionamento
    if (/endereco|onde fica|unidade|brasilia teimosa|horario|abre|fecha|sabado|domingo|funciona/.test(n)) {
      const U = D.unidade;
      return {
        text: `A ${U.nome} fica em ${U.endereco}. Funcionamento: Seg a Sex das 06:30 às 17:00; Sábado das 06:30 às 11:00 (fechado aos domingos). ${U.coletaJejum} com prioridade.`,
        actions: [
          { label: 'Ver Unidade Brasília Teimosa', nav: '#/agendar/unidade' },
          { label: 'Ver horários livres', nav: '#/agendar/horarios' }
        ]
      };
    }

    // 10. Urina / Fezes
    if (/urina|fezes|eas|urocultura|parasitologico|coletar|frasco/.test(n)) {
      const tipo = /fezes|parasitologico/.test(n) ? 'fezes' : 'urina';
      return {
        text: tipo === 'urina'
          ? 'Para urina (EAS/Urocultura): higienize a região, despreze o primeiro jato e colete o jato médio da primeira urina da manhã em frasco estéril. Entregue em até 2 horas.'
          : 'Para parasitológico de fezes: evacue em recipiente limpo (sem contato com água do vaso ou urina), colete porções até a marca do frasco e entregue em até 24h.',
        actions: [
          { label: `Passo a passo (${tipo})`, nav: `#/preparo/coleta?t=${tipo}` },
          { label: 'Ver exames de urina/fezes', nav: '#/inicio/buscar?cat=Urina%20e%20fezes' }
        ]
      };
    }

    // 11. Check-ups
    const checks = findCheckups(n);
    if (/check.?up|pacote|desconto|rotina/.test(n) || checks.length) {
      if (checks.length === 1) {
        const c = checks[0], pr = S.checkupPrice(c);
        return {
          text: `${c.nome} (${c.exames.length} exames): ${c.descricao} De ${S.money(pr.cheio)} por ${S.money(pr.final)} (${Math.round(c.desconto * 100)}% OFF).`,
          actions: [
            { label: `Adicionar ${c.nome}`, addCheckup: c.id },
            { label: 'Ver todos os check-ups', nav: `#/inicio/checkups#${c.id}` }
          ]
        };
      }
      const resumo = D.checkups.slice(0, 4).map(c => `${c.nome} (${S.money(S.checkupPrice(c).final)})`).join(' · ');
      return {
        text: `Temos 6 pacotes de Check-up com até 15% OFF automático no orçamento: ${resumo}, além de Saúde do Homem 40+ e Vitaminas.`,
        actions: [{ label: 'Ver todos os Check-ups', nav: '#/inicio/checkups' }]
      };
    }

    // 12. Exames específicos (busca por nome ou apelido)
    const found = findExams(n);
    if (found.length) {
      const top = found.slice(0, 4);
      const total = top.reduce((s, e) => s + e.preco, 0);
      const maxJejum = top.reduce((m, e) => Math.max(m, e.jejum), 0);
      const linhas = top.map(e => `• ${e.nome}: ${S.money(e.preco)} (${e.jejum ? `jejum ${e.jejum}h` : 'sem jejum'}, ${e.prazo} ${e.prazo > 1 ? 'dias úteis' : 'dia útil'})`).join('\n');
      const extra = top.length > 1 ? `\nTotal dos ${top.length} exames: ${S.money(total)}${maxJejum ? ` · jejum máximo: ${maxJejum}h (água liberada).` : ' · não exigem jejum.'}` : `\nPreparo: ${top[0].preparo}`;
      return {
        text: `${linhas}${extra}`,
        actions: [
          { label: top.length > 1 ? `Adicionar os ${top.length} ao orçamento` : `Adicionar ${top[0].nome}`, addExams: top.map(e => e.id) },
          { label: 'Ver no catálogo', nav: '#/inicio/buscar' }
        ]
      };
    }

    // 13. Jejum / Água / Preparo geral
    if (/jejum|agua|comer|beber|preparo|cafe|remedio|lembrete/.test(n)) {
      const s = S.cartSummary();
      const cartNote = s.items.length ? ` Para os exames no seu orçamento atual, o jejum máximo é de ${s.jejum ? s.jejum + 'h' : '0h (sem jejum)'}.` : '';
      return {
        text: `Água pura é sempre liberada durante o jejum! Evite café, chá, sucos, chiclete e cigarro. Exames como Colesterol e Triglicerídeos pedem 12h; Glicemia pede 8h; Hemograma e TSH não exigem jejum.${cartNote}`,
        actions: [
          { label: 'Abrir Calculadora de Jejum', nav: '#/preparo/jejum' },
          { label: 'Configurar Lembrete Noturno', nav: '#/preparo/lembrete' }
        ]
      };
    }

    // 14. Agendamento / Comprovante / Reagendar / Cancelar
    if (/agend|marcar|horario|reagendar|cancelar|comprovante|qr/.test(n)) {
      const prox = p ? S.state.appointments.find(a => a.status === 'agendado' && a.profileId === p.id) : null;
      if (prox) {
        return {
          text: `Você tem uma coleta agendada para ${S.fmtDateLong(prox.data)} às ${prox.hora} (código ${prox.codigo}). No comprovante há um QR Code para check-in expresso e botões para reagendar ou cancelar.`,
          actions: [
            { label: 'Abrir comprovante + QR Code', nav: `#/agendar/comprovante/${prox.id}` },
            { label: 'Novo agendamento', nav: '#/agendar/novo' }
          ]
        };
      }
      return {
        text: 'Você pode agendar sua coleta em menos de 3 minutos escolhendo Unidade Brasília Teimosa ou Coleta Domiciliar, com horários em tempo real e QR Code de check-in.',
        actions: [
          { label: 'Agendar agora', nav: '#/agendar/novo' },
          { label: 'Consultar horários livres', nav: '#/agendar/horarios' }
        ]
      };
    }

    // 15. LGPD / Segurança / Conta / Login
    if (/lgpd|privacidade|dados|segur|login|entrar|conta|cadastro/.test(n)) {
      return {
        text: 'A MEDLAB segue rigorosamente a LGPD (Art. 11 — dados sensíveis de saúde). Consultar preços não exige cadastro; para laudos usamos autenticação CPF + código rápido, e você pode exportar ou excluir seus dados quando quiser.',
        actions: [
          { label: p ? 'Meus Dados e LGPD' : 'Área de Login', nav: p ? '#/perfil/dados' : '#/login' },
          { label: 'Ver exames sem cadastro', nav: '#/inicio/buscar' }
        ]
      };
    }

    // 16. Fallback inteligente
    return {
      text: 'Posso ajudar com preços de exames (ex.: "quanto custa glicemia?"), jejum e preparo, convênios (ex.: "aceita Hapvida?"), coleta domiciliar, agendamentos, laudos em PDF ou acessibilidade.',
      actions: [
        { label: 'Buscar exames', nav: '#/inicio/buscar' },
        { label: 'Enviar foto da guia', nav: '#/inicio/guia' },
        { label: 'Falar com a recepção', nav: '#/perfil/ajuda' }
      ]
    };
  }

  function renderMessages() {
    const body = document.getElementById('copilotBody');
    if (!body) return;
    const esc = MEDLAB.store.esc;
    body.innerHTML = history.map((m, idx) => `
      <div class="cp-msg cp-${m.role}">
        <div class="cp-bubble">
          <p>${esc(m.text).replace(/\n/g, '<br>')}</p>
          ${m.actions && m.actions.length ? `<div class="cp-actions">${m.actions.map((a, ai) => {
            if (a.external) return `<a class="cp-act" target="_blank" rel="noopener" href="${a.external}">${esc(a.label)}</a>`;
            return `<button class="cp-act" data-cp-msg="${idx}" data-cp-act="${ai}">${esc(a.label)}</button>`;
          }).join('')}</div>` : ''}
          ${m.role === 'bot' ? `<button class="cp-speak" data-cp-speak="${idx}" aria-label="Ouvir resposta">Ouvir</button>` : ''}
        </div>
      </div>`).join('');
    body.scrollTop = body.scrollHeight;
  }

  function send(text) {
    const msg = String(text || '').trim();
    if (!msg) return;
    history.push({ role: 'user', text: msg });
    const reply = respond(msg);
    history.push({ role: 'bot', ...reply });
    renderMessages();
    if (MEDLAB.store.state.settings.vozAtiva) {
      MEDLAB.ui.speech.speak(reply.text);
    }
  }

  function open() {
    if (!history.length) history.push(welcomeMsg());
    isOpen = true;
    const drawer = document.getElementById('copilotDrawer');
    drawer.classList.add('open');
    drawer.setAttribute('aria-hidden', 'false');
    renderMessages();
    const inp = document.getElementById('copilotInput');
    setTimeout(() => inp && inp.focus(), 120);
  }

  function close() {
    isOpen = false;
    const drawer = document.getElementById('copilotDrawer');
    if (!drawer) return;
    drawer.classList.remove('open');
    drawer.setAttribute('aria-hidden', 'true');
  }

  function mount() {
    const shell = document.querySelector('.app-shell');
    if (!shell || document.getElementById('copilotFab')) return;

    const fab = document.createElement('button');
    fab.id = 'copilotFab';
    fab.className = 'copilot-fab';
    fab.setAttribute('aria-label', 'Abrir MEDLAB Copilot');
    fab.innerHTML = `<span class="cp-dot"></span><span>Copilot</span>`;
    fab.onclick = open;
    shell.appendChild(fab);

    const drawer = document.createElement('div');
    drawer.id = 'copilotDrawer';
    drawer.className = 'copilot-drawer';
    drawer.setAttribute('aria-hidden', 'true');
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    drawer.innerHTML = `
      <div class="cp-backdrop" data-cp-close="1"></div>
      <section class="cp-panel" role="dialog" aria-modal="true" aria-label="MEDLAB Copilot">
        <header class="cp-head">
          <div>
            <small class="cp-kicker">Atendimento automatizado</small>
            <h2>MEDLAB Copilot</h2>
          </div>
          <div class="row">
            <button class="cp-head-btn" data-cp-clear="1" title="Nova conversa">Limpar</button>
            <button class="cp-head-btn" data-cp-close="1" aria-label="Fechar Copilot">Fechar</button>
          </div>
        </header>
        <div id="copilotBody" class="cp-body" aria-live="polite"></div>
        <div class="cp-chips">${SUGGESTIONS.map(s => `<button class="cp-chip" data-cp-prompt="${MEDLAB.store.esc(s)}">${MEDLAB.store.esc(s)}</button>`).join('')}</div>
        <form id="copilotForm" class="cp-form">
          <input id="copilotInput" type="text" placeholder="Pergunte sobre exames, jejum, preços, laudos..." autocomplete="off" aria-label="Mensagem para o Copilot">
          ${SpeechRec ? `<button type="button" id="cpMicBtn" class="cp-mic" aria-label="Falar pergunta">Voz</button>` : ''}
          <button type="submit" class="btn btn-primario btn-sm">Enviar</button>
        </form>
      </section>`;
    document.body.appendChild(drawer);

    drawer.addEventListener('click', (e) => {
      if (e.target.dataset.cpClose) return close();
      if (e.target.dataset.cpClear) { history = [welcomeMsg()]; return renderMessages(); }
      const prompt = e.target.closest('[data-cp-prompt]');
      if (prompt) return send(prompt.dataset.cpPrompt);
      const sp = e.target.closest('[data-cp-speak]');
      if (sp) return MEDLAB.ui.speech.speak(history[+sp.dataset.cpSpeak].text);
      const actBtn = e.target.closest('[data-cp-act]');
      if (actBtn) {
        const act = history[+actBtn.dataset.cpMsg].actions[+actBtn.dataset.cpAct];
        if (act.addExams) {
          act.addExams.forEach(id => { if (!MEDLAB.store.state.cart.includes(id)) MEDLAB.store.state.cart.push(id); });
          MEDLAB.store.save(); MEDLAB.app.refreshChrome();
          MEDLAB.ui.toast('Exame(s) adicionado(s) ao orçamento');
          history.push({ role: 'bot', text: 'Pronto! Adicionei ao seu orçamento. Deseja ir para o orçamento ou agendar agora?', actions: [{ label: 'Ver Meu Orçamento', nav: '#/orcamento' }, { label: 'Agendar coleta', nav: '#/agendar/novo' }] });
          return renderMessages();
        }
        if (act.addCheckup) {
          const c = MEDLAB.data.checkups.find(x => x.id === act.addCheckup);
          if (c) {
            c.exames.forEach(id => { if (!MEDLAB.store.state.cart.includes(id)) MEDLAB.store.state.cart.push(id); });
            MEDLAB.store.save(); MEDLAB.app.refreshChrome();
            MEDLAB.ui.toast(`${c.nome} adicionado com desconto`);
            history.push({ role: 'bot', text: `Adicionei o ${c.nome} ao seu orçamento com o desconto aplicado!`, actions: [{ label: 'Ver Meu Orçamento', nav: '#/orcamento' }] });
            return renderMessages();
          }
        }
        if (act.nav) { close(); location.hash = act.nav; }
      }
    });

    drawer.querySelector('#copilotForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const inp = document.getElementById('copilotInput');
      const v = inp.value; inp.value = '';
      send(v);
    });

    const mic = drawer.querySelector('#cpMicBtn');
    if (mic && SpeechRec) {
      mic.onclick = () => {
        const rec = new SpeechRec();
        rec.lang = 'pt-BR'; rec.interimResults = false;
        mic.classList.add('listening'); mic.textContent = 'Ouvindo...';
        rec.onresult = (ev) => { const t = ev.results[0][0].transcript; send(t); };
        rec.onerror = () => MEDLAB.ui.toast('Não foi possível captar o áudio.', 'info');
        rec.onend = () => { mic.classList.remove('listening'); mic.textContent = 'Voz'; };
        rec.start();
      };
    }
  }

  function syncFab() {
    const fab = document.getElementById('copilotFab');
    if (!fab) return;
    const hash = location.hash || '#/inicio';
    const hide = hash.startsWith('#/boas-vindas') || hash.startsWith('#/login');
    fab.hidden = hide;
    const cartBar = document.getElementById('cartBar');
    fab.classList.toggle('above-cart', !!(cartBar && !cartBar.hidden));
  }

  MEDLAB.copilot = { mount, open, close, send, syncFab };
  document.addEventListener('DOMContentLoaded', mount);
})();
