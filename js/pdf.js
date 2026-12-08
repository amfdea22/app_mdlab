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

  MEDLAB.pdf = { laudoPDF };
})();
