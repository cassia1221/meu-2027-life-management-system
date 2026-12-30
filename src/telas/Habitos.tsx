import { Check } from 'lucide-react';
import { useState } from 'react';
import { alternarDia, excluirHabito, novoId, salvarHabito } from '../nucleo/acoes';
import { conflitoHabito, consistencia, diasFeitos, execucao, habitosNaSemana, marcado } from '../nucleo/calculos';
import { INICIAIS, SEMANAS, dataLonga, diasDaSemana, intervaloSemana, segundaDe } from '../nucleo/datas';
import { ler, useDados } from '../nucleo/loja';
import { LIMITE, ehMinima, emPct, habitos, ligado, nomePilar, numero, plural, type Habito } from '../nucleo/tipos';
import { Folha } from '../ui/Folha';
import { useHoje } from '../ui/hoje';
import { Entrada, EscolhaPilar, Navegar, Secao, Segmentos, Troca, Vazio } from '../ui/elementos';

export function Habitos() {
  const d = useDados(), hoje = useHoje(), atual = SEMANAS.includes(segundaDe(hoje)) ? segundaDe(hoje) : SEMANAS[0];
  const [seg, setSeg] = useState(atual);
  const [aberto, setAberto] = useState<Habito | null>(null);
  const [troca, setTroca] = useState<Habito | null>(null);
  const i = SEMANAS.indexOf(seg), minima = ehMinima(d, seg), l = habitosNaSemana(d, seg);
  const ex = execucao(d, seg), co = consistencia(d, hoje);
  const espera = habitos(d).filter((h) => ligado(h.off)), ativos = habitos(d).length - espera.length;
  const tentar = (h: Habito) => { if (salvarHabito(h)) { setAberto(null); setTroca(null); } else setTroca(h); };
  const c = troca && conflitoHabito(d, troca);
  return (
    <>
      <header className="topo"><div><h1>Hábitos</h1><p className="nota">{ativos} de {LIMITE.habitos} ativos</p></div>
        <button type="button" className="texto" onClick={() => setAberto({ id: novoId('h'), nome: '', pilar: 'saude', alvo: 3, min: 1, off: '' })}>Novo hábito</button></header>
      <Navegar titulo={intervaloSemana(seg) + (minima ? ', mínima' : '')} antes={i > 0 ? () => setSeg(SEMANAS[i - 1]) : undefined} depois={seg < atual ? () => setSeg(SEMANAS[i + 1]) : undefined} />
      {!l.length && <Vazio>{habitos(d).length ? 'Nenhum hábito ativo nesta semana.' : 'Comece por um hábito pequeno, com um piso possível em semana difícil.'}</Vazio>}
      {l.map(({ h, alvo, piso }) => (
        <section key={h.id} className="habito" aria-label={h.nome}>
          <button type="button" className="abrir" aria-label={`Editar: ${h.nome}`} onClick={() => setAberto(h)}>
            <span className="corpo"><span className="nome">{h.nome}</span><small>{minima ? `Piso de ${plural(piso, 'dia', 'dias')}` : `Alvo de ${plural(alvo, 'dia', 'dias')}, piso de ${piso}`}</small></span>
            <span className="valor">{diasFeitos(d, h.id, seg)} de {minima ? piso : alvo}</span></button>
          <div className="dias">{diasDaSemana(seg).map((dia, n) => {
            const m = marcado(d, h.id, dia);
            return <button type="button" key={dia} role="checkbox" aria-checked={m} aria-label={dataLonga(dia)} disabled={dia > hoje} className={dia === hoje ? 'hoje' : ''} onClick={() => alternarDia(h.id, dia)}><span>{INICIAIS[n]}</span><i>{m && <Check strokeWidth={3} aria-hidden="true" />}</i></button>;
          })}</div>
        </section>
      ))}
      {l.length > 0 && <dl className="pares"><div><dt>Execução da semana</dt><dd>{ex === null ? 'Sem registro' : emPct(ex)}</dd></div><div><dt>Consistência</dt><dd>{co === null ? 'Sem dados' : emPct(co)}</dd></div></dl>}
      {espera.length > 0 && <Secao titulo="Em espera"><p className="nota">Não contam na consistência.</p><ul className="lista">{espera.map((h) => (
        <li key={h.id} className="linha"><button type="button" className="abrir" aria-label={`Editar: ${h.nome}`} onClick={() => setAberto(h)}><span className="corpo">{h.nome}<small>{nomePilar(h.pilar)}</small></span></button>
          <button type="button" className="texto" aria-label={`Ativar: ${h.nome}`} onClick={() => tentar({ ...h, off: '' })}>Ativar</button></li>))}</ul></Secao>}
      {aberto && <HabitoFolha key={aberto.id} h={aberto} salvar={tentar} fechar={() => setAberto(null)} />}
      {c && <Troca titulo="Qual hábito fica em espera?" motivo={c.motivo} opcoes={c.opcoes.map((x) => ({ id: x.id, nome: x.nome }))} fechar={() => setTroca(null)}
        escolher={(id) => { salvarHabito({ ...habitos(ler()).find((x) => x.id === id)!, off: '1' }); tentar(troca!); }} />}
    </>
  );
}
function HabitoFolha({ h, salvar, fechar }: { h: Habito; salvar: (h: Habito) => void; fechar: () => void }) {
  const d = useDados();
  const [x, setX] = useState({ ...h, alvo: String(h.alvo), min: String(h.min) });
  const [mexeu, setMexeu] = useState(false);
  const [erro, setErro] = useState('');
  const existe = habitos(d).some((y) => y.id === h.id);
  const por = (p: Partial<typeof x>) => { setX({ ...x, ...p }); setErro(''); setMexeu(true); };
  function conferir() {
    const alvo = numero(x.alvo), min = numero(x.min);
    if (!x.nome.trim()) return setErro('Escreva o hábito.');
    if (![alvo, min].every((n) => Number.isInteger(n) && n >= 1 && n <= 7)) return setErro('Alvo e piso vão de 1 a 7 dias.');
    if (min > alvo) return setErro('O piso não pode passar do alvo.');
    salvar({ ...x, nome: x.nome.trim(), alvo, min });
  }
  return (
    <Folha titulo={existe ? 'Editar hábito' : 'Novo hábito'} onFechar={fechar} onSalvar={conferir} sujo={mexeu}
      perigo={existe && <button type="button" className="botao claro" onClick={() => { excluirHabito(h.id); fechar(); }}>Excluir</button>}>
      <Entrada rotulo="Hábito" value={x.nome} onChange={(e) => por({ nome: e.target.value })} />
      <div className="dois"><Entrada rotulo="Alvo, em dias" inputMode="numeric" value={x.alvo} onChange={(e) => por({ alvo: e.target.value })} /><Entrada rotulo="Piso, em dias" inputMode="numeric" value={x.min} onChange={(e) => por({ min: e.target.value })} /></div>
      <EscolhaPilar valor={x.pilar} mudar={(pilar) => por({ pilar })} />
      <Segmentos rotulo="Situação" valor={ligado(x.off) ? '1' : ''} opcoes={[['', 'Ativo'], ['1', 'Em espera']]} mudar={(off) => por({ off })} />
      {erro && <p className="erro" role="alert">{erro}</p>}
    </Folha>
  );
}
