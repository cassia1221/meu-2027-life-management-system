import type { Tarefa } from './tipos';
import { deDate, somarDias, type Dia } from '../../../src/nucleo/datas';

/* Arquivo iCalendar (RFC 5545), aceito por Apple Calendar e Google Calendar. */
const texto = (s: string) => s.replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/[,;]/g, (c) => '\\' + c);
/** Linhas têm no máximo 75 bytes; as continuações começam com espaço. */
function dobrar(l: string): string {
  const cod = new TextEncoder();
  let r = '', n = 0;
  for (const c of l) {
    const b = cod.encode(c).length;
    if (n + b > 74) { r += '\r\n '; n = 1; }
    r += c; n += b;
  }
  return r;
}
const local = (dia: Dia, hora: string) => `${dia.replace(/-/g, '')}T${hora.replace(':', '')}00`;
/** Horário flutuante, sem fuso: a atividade das 19h30 é às 19h30 onde quer que você esteja. */
export function gerarIcs(ts: Tarefa[], antecedencia = 10, agora = new Date()): string {
  const carimbo = agora.toISOString().replace(/[-:]|\.\d{3}/g, '');
  const SEM = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
  const l = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Menos Feed Mais Vida//PT-BR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:Menos Feed\\, Mais Vida'];
  for (const t of ts) {
    const hora = t.hora || '';
    l.push('BEGIN:VEVENT', `UID:${t.id}@menosfeed`, `DTSTAMP:${carimbo}`, `SUMMARY:${texto(t.titulo)}`);
    if (hora) l.push(`DTSTART:${local(t.data, hora)}`, `DURATION:PT${Math.max(5, t.min)}M`);
    else l.push(`DTSTART;VALUE=DATE:${t.data.replace(/-/g, '')}`, `DTEND;VALUE=DATE:${somarDias(t.data, 1).replace(/-/g, '')}`);
    if (t.rep !== 'nenhuma') {
      const [a, m, d] = t.data.split('-').map(Number);
      const regra = t.rep === 'diaria' ? 'FREQ=DAILY' : t.rep === 'semanal' ? `FREQ=WEEKLY;BYDAY=${SEM[new Date(a, m - 1, d, 12).getDay()]}`
        // Dias 29 a 31: o último dia existente entre 28 e o escolhido, como no aplicativo.
        : d <= 28 ? `FREQ=MONTHLY;BYMONTHDAY=${d}` : `FREQ=MONTHLY;BYMONTHDAY=${Array.from({ length: d - 27 }, (_, i) => 28 + i).join(',')};BYSETPOS=-1`;
      l.push(`RRULE:${regra}${t.ate ? `;UNTIL=${hora ? local(t.ate, '23:59') : t.ate.replace(/-/g, '')}` : ''}`);
      for (const p of t.puladas) l.push(hora ? `EXDATE:${local(p, hora)}` : `EXDATE;VALUE=DATE:${p.replace(/-/g, '')}`);
    }
    if (t.nota) l.push(`DESCRIPTION:${texto(t.nota)}`);
    if (hora) l.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${texto(t.titulo)}`, `TRIGGER:-PT${antecedencia}M`, 'END:VALARM');
    l.push('END:VEVENT');
  }
  l.push('END:VCALENDAR');
  return l.map(dobrar).join('\r\n') + '\r\n';
}
/** Abre o Google Calendar com o evento preenchido. Quem confirma é a pessoa, na própria conta. */
export function linkGoogle(t: Tarefa, dia: Dia): string {
  const fim = () => { const [h, m] = t.hora.split(':').map(Number); const [a, me, d] = dia.split('-').map(Number); const f = new Date(a, me - 1, d, h, m + t.min); return local(deDate(f), `${String(f.getHours()).padStart(2, '0')}:${String(f.getMinutes()).padStart(2, '0')}`); };
  const datas = t.hora ? `${local(dia, t.hora)}/${fim()}` : `${dia.replace(/-/g, '')}/${somarDias(dia, 1).replace(/-/g, '')}`;
  const q = new URLSearchParams({ action: 'TEMPLATE', text: t.titulo, dates: datas, details: t.nota });
  return `https://calendar.google.com/calendar/render?${q}`;
}
