import { avisar } from '../../../src/nucleo/avisos';
import { deDate } from '../../../src/nucleo/datas';
import { ocorrencias } from './agenda';
import { lerFoco } from './foco';
import { ler } from './loja';
import { perfil, todos } from './tipos';

/*
 * Um aplicativo web só consegue agendar aviso enquanto está aberto. O aviso garantido, com o aplicativo
 * fechado, vem do calendário do aparelho (ver ics.ts), e a tela de ajustes diz isso com clareza.
 */
export const permissao = () => (typeof Notification === 'undefined' ? 'indisponivel' : Notification.permission);
export const pedirPermissao = async () => (typeof Notification === 'undefined' ? 'indisponivel' : Notification.requestPermission());
const avisados = new Set<string>();
async function verificar() {
  const p = perfil(ler());
  if (!p?.lembretes || lerFoco()) return; // nenhum aviso durante concentração ou modo offline
  const agora = new Date(), hoje = deDate(agora);
  for (const o of ocorrencias(todos(ler(), 'tarefa'), hoje, hoje)) {
    if (o.feita || !o.tarefa.hora) continue;
    const [h, m] = o.tarefa.hora.split(':').map(Number);
    const falta = h * 60 + m - (agora.getHours() * 60 + agora.getMinutes());
    const id = `${o.tarefa.id}-${hoje}-${o.tarefa.hora}`;
    if (falta < 0 || falta > 10 || avisados.has(id)) continue;
    avisados.add(id);
    const texto = falta ? `Começa em ${falta} min.` : 'Começa agora.';
    if (permissao() === 'granted') {
      const reg = await navigator.serviceWorker?.getRegistration().catch(() => undefined);
      if (reg) { await reg.showNotification(o.tarefa.titulo, { body: texto, icon: 'icone-192.png', tag: id }); continue; }
    }
    avisar(`${o.tarefa.titulo}. ${texto}`);
  }
}
export function iniciarLembretes() { void verificar(); setInterval(() => void verificar(), 30000); }
