/* =========================================================
   MEDLAB — Gerador de PDF do laudo (sem bibliotecas externas)
   Gera um PDF 1.4 com fontes Helvetica (WinAnsiEncoding).
   ========================================================= */
(function () {
  function latin1(str) {
    return String(str)
      .replace(/[\u2014\u2013]/g, '-').replace(/[\u2018\u2019]/g, "'").replace(/[\u201C\u201D]/g, '"')
      .replace(/\u203A/g, '>').replace(/\u2265/g, '>=').replace(/\u2264/g, '<=').replace(/\u2022/g, '-')
      .replace(/[^\x00-\xFF]/g, '?')
      .replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
  }

  function Page() {
    const ops = [];
    return {
      ops,
      text(x, y, s, size = 10, bold = false, color = [0.12, 0.16, 0.23]) {
        ops.push(`${color.join(' ')} rg BT /${bold ? 'F2' : 'F1'} ${size} Tf ${x} ${y} Td (${latin1(s)}) Tj ET`);
      },
      rect(x, y, w, h, color) { ops.push(`${color.join(' ')} rg ${x} ${y} ${w} ${h} re f`); },
      line(x1, y1, x2, y2, color = [0.8, 0.84, 0.88], width = 0.8) {
        ops.push(`${color.join(' ')} RG ${width} w ${x1} ${y1} m ${x2} ${y2} l S`);
      }
    };
  }

  function build(pages) {
    const objs = [];
    const add = (s) => { objs.push(s); return objs.length; };
    const catalogId = add(null), pagesId = add(null);
    const f1 = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
    const f2 = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
    const kids = [];
    pages.forEach(p => {
      const content = p.ops.join('\n');
      const cId = add(`<< /Length ${content.length} >>\nstream\n${content}\nendstream`);
      kids.push(add(`<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 ${f1} 0 R /F2 ${f2} 0 R >> >> /Contents ${cId} 0 R >>`));
    });
    objs[catalogId - 1] = `<< /Type /Catalog /Pages ${pagesId} 0 R >>`;
    objs[pagesId - 1] = `<< /Type /Pages /Kids [${kids.map(k => k + ' 0 R').join(' ')}] /Count ${kids.length} >>`;

    let out = '%PDF-1.4\n%\xE2\xE3\xCF\xD3\n';
    const offsets = [];
    objs.forEach((o, i) => { offsets.push(out.length); out += `${i + 1} 0 obj\n${o}\nendobj\n`; });
    const xref = out.length;
    out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n`;
    offsets.forEach(off => { out += String(off).padStart(10, '0') + ' 00000 n \n'; });
    out += `trailer\n<< /Size ${objs.length + 1} /Root ${catalogId} 0 R >>\nstartxref\n${xref}\n%%EOF`;

    const bytes = new Uint8Array(out.length);
    for (let i = 0; i < out.length; i++) bytes[i] = out.charCodeAt(i) & 0xFF;
    return new Blob([bytes], { type: 'application/pdf' });
  }

  const BLUE = [0.059, 0.298, 0.506], LIGHT = [0.97, 0.98, 0.99], RED = [0.78, 0.16, 0.16], GRAY = [0.4, 0.45, 0.52];

  function laudoPDF(result, profile) {
    const S = MEDLAB.store, U = MEDLAB.data.unidade;
    const p = Page();
    // Cabeçalho
    p.rect(0, 772, 595, 70, BLUE);
    p.text(40, 810, 'MEDLAB Diagnósticos', 20, true, [1, 1, 1]);
    p.text(40, 790, U.nome + '  |  ' + U.telefoneExibicao, 9, false, [0.85, 0.92, 1]);
    p.text(430, 810, 'LAUDO LABORATORIAL', 10, true, [1, 1, 1]);
    p.text(430, 795, 'Nº ' + result.id.slice(-8).toUpperCase(), 9, false, [0.85, 0.92, 1]);

    // Paciente
    let y = 740;
    p.rect(40, y - 52, 515, 62, LIGHT);
    p.text(52, y - 8, 'Paciente: ' + (profile ? profile.nome : '-'), 11, true);
    p.text(52, y - 24, 'CPF: ' + (profile && profile.cpf ? S.hideCPF(profile.cpf) : 'não informado') +
      '     Nascimento: ' + (profile && profile.nascimento ? S.fmtDate(profile.nascimento) : '-'), 9, false, GRAY);
    p.text(52, y - 38, 'Coleta: ' + S.fmtDateTime(result.coletaEm) + '     Liberação: ' + S.fmtDateTime(result.liberaEm), 9, false, GRAY);
    y -= 80;

    S.resultRows(result).forEach(({ exame, analitos }) => {
      p.text(40, y, exame.nome.toUpperCase(), 11, true, BLUE);
      y -= 8; p.line(40, y, 555, y, BLUE, 1); y -= 16;
      p.text(40, y, 'Analito', 8, true, GRAY); p.text(220, y, 'Resultado', 8, true, GRAY);
      p.text(310, y, 'Unidade', 8, true, GRAY); p.text(400, y, 'Valor de referência', 8, true, GRAY);
      y -= 14;
      analitos.forEach(([nome, val, un, ref, flag]) => {
        p.text(40, y, nome, 10);
        p.text(220, y, val + (flag ? '  *' : ''), 10, true, flag ? RED : [0.12, 0.16, 0.23]);
        p.text(310, y, un, 9, false, GRAY);
        p.text(400, y, ref, 9, false, GRAY);
        y -= 6; p.line(40, y, 555, y); y -= 14;
      });
      p.text(40, y, 'Material: ' + exame.amostra + '   |   Método: automatizado', 8, false, GRAY);
      y -= 28;
    });

    p.text(40, y, '* Valor fora da faixa de referência. Interpretação exclusiva do seu médico.', 8, false, RED);
    // Rodapé
    p.line(40, 90, 555, 90);
    p.text(40, 74, 'Responsável técnico: Dr(a). Responsável Técnico - CRF/CRBM (exemplo)', 8, false, GRAY);
    p.text(40, 62, 'Assinatura digital (simulação). Código de verificação: ' + result.id.toUpperCase(), 8, false, GRAY);
    p.text(40, 50, 'Documento gerado pelo app MEDLAB em ' + S.fmtDateTime(Date.now()) + '. Dados protegidos pela LGPD (Art. 11).', 8, false, GRAY);
    return build([p]);
  }

  function wrapText(text, maxChars = 82) {
    const words = String(text || '').split(/\s+/);
    const lines = [];
    let cur = '';
    words.forEach(w => {
      if ((cur + ' ' + w).trim().length > maxChars) {
        if (cur) lines.push(cur);
        cur = w;
      } else {
        cur = cur ? cur + ' ' + w : w;
      }
    });
    if (cur) lines.push(cur);
    return lines;
  }

  function pdfHeader(p, titulo, subtitulo) {
    const U = MEDLAB.data.unidade;
    p.rect(0, 772, 595, 70, BLUE);
    p.text(40, 810, 'MEDLAB Diagnósticos', 20, true, [1, 1, 1]);
    p.text(40, 790, U.nome + '  |  ' + U.telefoneExibicao, 9, false, [0.85, 0.92, 1]);
    p.text(395, 810, titulo, 10, true, [1, 1, 1]);
    p.text(395, 795, subtitulo, 9, false, [0.85, 0.92, 1]);
  }

  function pdfFooter(p) {
    const S = MEDLAB.store, U = MEDLAB.data.unidade;
    p.line(40, 72, 555, 72);
    p.text(40, 56, U.nome + ' - ' + U.endereco + ' | ' + U.coletaJejum, 8, false, GRAY);
    p.text(40, 44, 'Guia de preparo gerado pelo app MEDLAB em ' + S.fmtDateTime(Date.now()) + '.', 8, false, GRAY);
  }

  function preparoPDF(tipo = 'completo', opts = {}) {
    const S = MEDLAB.store, D = MEDLAB.data, prof = S.activeProfile();
    const pages = [];

    if (tipo === 'jejum' || tipo === 'completo') {
      const p = Page();
      pdfHeader(p, 'GUIA DE PREPARO', 'TEMPO DE JEJUM');
      let y = 744;
      if (prof) {
        p.text(40, y, 'Paciente: ' + prof.nome, 10, true);
        y -= 18;
      }
      if (opts.hora && opts.horas != null) {
        p.rect(40, y - 34, 515, 42, LIGHT);
        p.text(52, y - 10, opts.horas ? `Coleta prevista às ${opts.hora} | Jejum de ${opts.horas} horas` : `Coleta prevista às ${opts.hora} | Sem jejum obrigatório`, 11, true, BLUE);
        p.text(52, y - 25, opts.inicio ? `Parar de comer às ${opts.inicio}. Água pura liberada durante todo o jejum.` : 'Pode alimentar-se normalmente antes da coleta.', 9, false, GRAY);
        y -= 56;
      }

      [12, 8, 4, 0].forEach(h => {
        const list = D.exames.filter(e => e.jejum === h).map(e => e.nome).join(', ');
        p.text(40, y, h ? `JEJUM DE ${h} HORAS` : 'SEM JEJUM OBRIGATÓRIO', 10, true, BLUE);
        y -= 7; p.line(40, y, 555, y, BLUE, 0.8); y -= 14;
        wrapText(list, 88).forEach(ln => { p.text(40, y, ln, 9.5); y -= 14; });
        y -= 10;
      });

      p.rect(40, y - 54, 515, 62, LIGHT);
      p.text(52, y - 10, 'ORIENTAÇÕES IMPORTANTES', 10, true, RED);
      p.text(52, y - 25, '- Água pura está liberada durante o jejum (salvo orientação médica contrária).', 9);
      p.text(52, y - 38, '- Evite café, chá, sucos, chiclete, bala e cigarro. Evite álcool 72h antes de colesterol/TGO/TGP.', 9);
      p.text(52, y - 50, '- Medicamentos de uso contínuo devem ser mantidos, salvo orientação do seu médico.', 9);
      pdfFooter(p);
      pages.push(p);
    }

    if (tipo === 'coleta' || tipo === 'completo') {
      const p = Page();
      pdfHeader(p, 'GUIA DE PREPARO', 'URINA E FEZES');
      let y = 744;
      ['urina', 'fezes'].forEach(key => {
        const inst = D.coletaInstrucoes[key];
        p.text(40, y, inst.titulo.toUpperCase(), 11, true, BLUE);
        y -= 8; p.line(40, y, 555, y, BLUE, 1); y -= 16;
        inst.passos.forEach((passo, idx) => {
          const lines = wrapText(`${idx + 1}. ${passo}`, 86);
          lines.forEach(ln => { p.text(40, y, ln, 9.5); y -= 14; });
          y -= 3;
        });
        y -= 16;
      });
      p.rect(40, y - 42, 515, 50, LIGHT);
      p.text(52, y - 10, 'CHECKLIST ANTES DE SAIR DE CASA', 10, true, BLUE);
      p.text(52, y - 24, '[ ] Documento oficial com foto   [ ] Pedido médico   [ ] Carteirinha do convênio (se houver)', 9);
      p.text(52, y - 37, '[ ] Frasco identificado com nome completo (para exames de urina ou fezes)', 9);
      pdfFooter(p);
      pages.push(p);
    }

    return build(pages);
  }

  function comprovantePDF(appt, profile) {
    const S = MEDLAB.store, U = MEDLAB.data.unidade;
    const s = S.cartSummary(appt.exames), ini = S.fastingStart(appt);
    const p = Page();
    pdfHeader(p, 'COMPROVANTE DE COLETA', 'CÓDIGO ' + appt.codigo);

    let y = 740;
    p.rect(40, y - 58, 515, 68, LIGHT);
    p.text(52, y - 10, 'Paciente: ' + (profile ? profile.nome : '-'), 11, true);
    p.text(52, y - 26, 'Data e horário: ' + S.fmtDateLong(appt.data) + ' às ' + appt.hora, 10, true, BLUE);
    p.text(52, y - 42, 'Local: ' + (appt.modalidade === 'unidade' ? U.nome + ' - ' + U.endereco : `${appt.endereco.rua}, ${appt.endereco.numero} - ${appt.endereco.bairro}`), 9, false, GRAY);
    p.text(52, y - 54, 'Status: ' + appt.status.toUpperCase() + (appt.pagoPix ? '  |  PRÉ-PAGO VIA PIX' : ''), 9, true, appt.pagoPix ? [0.08, 0.5, 0.24] : BLUE);
    y -= 86;

    p.text(40, y, 'EXAMES AGENDADOS', 10, true, BLUE);
    y -= 7; p.line(40, y, 555, y, BLUE, 0.8); y -= 16;
    s.items.forEach(e => {
      p.text(40, y, '- ' + e.nome, 10);
      p.text(470, y, S.money(e.preco), 10, true);
      y -= 16;
    });
    if (appt.taxa) {
      p.text(40, y, '- Taxa de coleta domiciliar', 10);
      p.text(470, y, S.money(appt.taxa), 10, true);
      y -= 16;
    }
    p.line(40, y + 6, 555, y + 6);
    y -= 10;
    p.text(40, y, 'TOTAL ESTIMADO', 10, true, BLUE);
    p.text(470, y, S.money(s.total + (appt.taxa || 0)), 11, true, BLUE);
    y -= 28;

    p.rect(40, y - 42, 515, 50, LIGHT);
    p.text(52, y - 10, 'PREPARO E DOCUMENTOS', 10, true, BLUE);
    p.text(52, y - 24, ini ? `Jejum de ${s.jejum}h: iniciar às ${S.pad(ini.getHours())}:${S.pad(ini.getMinutes())} de ${S.DIAS[ini.getDay()]} (${S.fmtDate(ini)}). Água liberada.` : 'Estes exames não exigem jejum obrigatório.', 9);
    p.text(52, y - 37, 'Leve documento oficial com foto, pedido médico e carteirinha do convênio (se houver).', 9, false, GRAY);

    pdfFooter(p);
    return build([p]);
  }

  MEDLAB.pdf = { laudoPDF, preparoPDF, comprovantePDF };
})();
