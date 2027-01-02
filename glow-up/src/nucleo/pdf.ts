import { PDFDocument, rgb, StandardFonts, type PDFFont } from 'pdf-lib';
import { dataCompleta, hojeLocal, nomeMes } from '../../../src/nucleo/datas';
import { ORIGENS, porDia, todos, um, type Estado, type Origem } from './tipos';

/** As fontes padrão do PDF cobrem o português, mas não qualquer símbolo. O que faltar é trocado por um equivalente. */
export const latino = (s: string) => s.replace(/[\u2018\u2019]/g, "'").replace(/[\u201C\u201D]/g, '"').replace(/[\u2013\u2014\u2212]/g, '-').replace(/\u2026/g, '...').normalize('NFC').replace(/[^\n\x20-\x7E\xA0-\xFF]/g, '');

export async function dossieEmPdf(e: Estado): Promise<Uint8Array> {
  const d = await PDFDocument.create();
  const [serif, ital, sans, forte] = await Promise.all([StandardFonts.TimesRoman, StandardFonts.TimesRomanItalic, StandardFonts.Helvetica, StandardFonts.HelveticaBold].map((f) => d.embedFont(f)));
  const L = 595, A = 842, M = 62, tinta = rgb(0.17, 0.12, 0.1), vinho = rgb(0.42, 0.13, 0.17), cinza = rgb(0.45, 0.39, 0.34);
  let p = d.addPage([L, A]), y = A - M;
  const nome = um(e, 'perfil', 'eu')?.nome ?? '';
  const escrever = (t: string, f: PDFFont, s: number, o: { cor?: ReturnType<typeof rgb>; x?: number; depois?: number; alt?: number } = {}) => {
    const x = o.x ?? M, larg = L - M - x, alt = o.alt ?? s * 1.5;
    for (const par of latino(t).split('\n')) {
      let linha = '';
      const sair = () => { if (y - alt < M) { p = d.addPage([L, A]); y = A - M; } y -= alt; p.drawText(linha, { x, y, size: s, font: f, color: o.cor ?? tinta }); linha = ''; };
      for (let w of par.split(/\s+/)) {
        // Uma palavra maior que a linha é partida, para não sair da página.
        while (f.widthOfTextAtSize(w, s) > larg) { if (linha) sair(); let n = w.length; while (f.widthOfTextAtSize(w.slice(0, n), s) > larg) n--; linha = w.slice(0, n); sair(); w = w.slice(n); }
        const t2 = linha ? `${linha} ${w}` : w;
        if (f.widthOfTextAtSize(t2, s) > larg) { sair(); linha = w; } else linha = t2;
      }
      if (linha) sair();
    }
    y -= o.depois ?? 0;
  };
  const reservar = (h: number) => { if (y - h < M) { p = d.addPage([L, A]); y = A - M; } };
  p.drawRectangle({ x: 0, y: 0, width: L, height: A, color: rgb(0.17, 0.11, 0.09) });
  const claro = rgb(0.96, 0.93, 0.87);
  p.drawText('Glow Up', { x: M, y: A - 300, size: 64, font: serif, color: claro });
  p.drawText('The Art of Becoming', { x: M, y: A - 332, size: 18, font: ital, color: rgb(0.8, 0.68, 0.5) });
  p.drawText(latino(`Dossiê pessoal${nome ? ` de ${nome}` : ''}`).slice(0, 70), { x: M, y: 110, size: 12, font: sans, color: claro });
  p.drawText(`${dataCompleta(hojeLocal())}. Documento reservado.`, { x: M, y: 92, size: 10, font: sans, color: claro });
  p = d.addPage([L, A]); y = A - M;
  escrever('Como ler', serif, 22, { depois: 6 });
  escrever('Cada linha indica de onde veio: observação feita nas fotografias, informação declarada, hipótese ainda a validar ou direcionamento prático. Nenhuma observação visual equivale a diagnóstico.', sans, 10, { cor: cinza, depois: 14 });
  for (const s of [...todos(e, 'secao')].sort((a, b) => a.ordem - b.ordem)) {
    reservar(90); y -= 14;
    escrever(s.titulo, serif, 20, { depois: 4 });
    for (const t of Object.keys(ORIGENS) as Origem[]) {
      const l = s.itens.filter((i) => i.t === t && i.x.trim());
      if (!l.length) continue;
      reservar(44); y -= 4;
      escrever(ORIGENS[t], forte, 8.5, { cor: vinho, depois: 1 });
      l.forEach((i) => escrever(i.x, sans, 10, { depois: 4 }));
    }
  }
  const metas = todos(e, 'meta');
  if (metas.length) { reservar(90); y -= 14; escrever('Metas', serif, 20, { depois: 4 }); metas.forEach((m) => escrever(`${m.titulo}${m.prazo ? `, até ${dataCompleta(m.prazo)}` : ''}${m.concluida ? ' (concluída)' : ''}`, sans, 10, { depois: 4 })); }
  const cols = porDia(todos(e, 'coloracao'));
  if (cols.length) { reservar(90); y -= 14; escrever('Histórico de coloração', serif, 20, { depois: 4 }); cols.forEach((c) => escrever(`${dataCompleta(c.dia)}: ${[c.marca, c.numeracao, c.oxidante, c.resultado].filter(Boolean).join(', ')}`, sans, 10, { depois: 4 })); }
  const mes = [...todos(e, 'mes')].sort((a, b) => b.id.localeCompare(a.id))[0];
  if (mes) { reservar(90); y -= 14; escrever(`The woman I'm becoming, ${nomeMes(mes.id)}`, serif, 20, { depois: 4 }); [mes.sentir, mes.construindo, mes.abandonando, mes.bem, mes.ajustar].filter((t) => t.trim()).forEach((t) => escrever(t, sans, 10, { depois: 4 })); }
  const n = d.getPageCount();
  d.getPages().forEach((pg, i) => { if (i) pg.drawText(`${i + 1} de ${n}`, { x: L - M - 30, y: 34, size: 8, font: sans, color: cinza }); });
  d.setTitle('Glow Up: dossiê pessoal');
  return d.save();
}
