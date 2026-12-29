import { Check, Pencil, Plus } from 'lucide-react';
import { useState } from 'react';
import { alternarDia, bloqueioHabito, excluirHabito, novoId, salvarHabito } from '../nucleo/acoes';
import { avisar } from '../nucleo/avisos';
import { diasFeitos, execucaoSemana, habitosDaSemana, marcado } from '../nucleo/calculos';
import { INICIAIS, dataLonga, diasDaSemana, intervaloSemana, segundaDe, somarDias } from '../nucleo/datas';
import { useDados } from '../nucleo/loja';
import { emPct, habitos, ligado, modoDa, type Habito } from '../nucleo/tipos';
import { Folha } from '../ui/Folha';
import { Campo, Entrada, Secao, Segmentos, SelPilar, Vazio } from '../ui/pecas';
import { useHoje } from '../ui/hoje';
import { Navegar, tituloSemana } from './Agenda';

const vezes = (n: number) => `${n} ${n === 1 ? 'dia' : 'dias'}`;
export function Habitos() {
  const d = useDados();
  const hoje = useHoje();
  const [segunda, setSegunda] = useState(segundaDe(hoje));
  const [editando, setEditando] = useState<Habito | null>(null);
  const [bloqueio, setBloqueio] = useState<string | null>(null);
  const minima = modoDa(d, segunda) === 'minima';
  const ativos = habitosDaSemana(d, segunda);
  const espera = habitos(d).filter((h) => ligado(h.off));
  const exec = execucaoSemana(d, segunda);
  function ativar(h: Habito) {
    const b = salvarHabito({ ...h, off: '' });
    setBloqueio(b);
    if (!b) avisar('Hábito ativado a partir desta semana.', () => salvarHabito(h));
  }
  return (
    <>
      <header className="titulo">
        <h1>Hábitos</h1>
        <button type="button" className="botao" onClick={() => setEditando({ id: novoId('h'), nome: '', pilar: 'pessoal', alvo: 3, min: 1, off: '' })}><Plus />Novo hábito</button>
      </header>
      <div className="conteudo estreito">
        <Navegar titulo={tituloSemana(segunda, hoje)} sub={intervaloSemana(segunda)} antes={() => setSegunda(somarDias(segunda, -7))} depois={() => setSegunda(somarDias(segunda, 7))} />
        <p className="legenda centro">{minima ? 'Semana mínima: cumprir o piso vale 100%.' : 'Semana normal: a referência é o alvo.'} {segunda <= hoje && (exec === null ? 'Ainda sem registro.' : `Execução: ${emPct(exec)}.`)}</p>
        {!ativos.length && <Vazio>Nenhum hábito ativo nesta semana.</Vazio>}
        {ativos.map(({ h, alvo, min }) => (
          <section key={h.id} className="habito" aria-label={h.nome}>
            <div className="habito-topo">
              <h2>{h.nome}<small>{vezes(diasFeitos(d, h.id, segunda))} na semana. Alvo {alvo}, piso {min}.</small></h2>
              <button type="button" className="icone" aria-label={`Editar: ${h.nome}`} onClick={() => setEditando(h)}><Pencil /></button>
            </div>
            <div className="grade">
              {diasDaSemana(segunda).map((dia, i) => {
                const m = marcado(d, h.id, dia);
                return (
                  <button type="button" key={dia} role="checkbox" aria-checked={m} aria-label={dataLonga(dia)} disabled={dia > hoje && !m}
                    className={dia === hoje ? 'e-hoje' : ''} onClick={() => alternarDia(h.id, dia)}>
                    <span>{INICIAIS[i]}</span><b>{m ? <Check strokeWidth={3} /> : Number(dia.slice(8))}</b>
                  </button>
                );
              })}
            </div>
          </section>
        ))}
        <Secao titulo="Em espera">
          {bloqueio && <p className="erro" role="alert">{bloqueio}</p>}
          {espera.length ? (
            <>
              <p className="legenda">Não contam na consistência.</p>
              <ul className="lista">{espera.map((h) => (
                <li key={h.id} className="linha">
                  <button type="button" className="linha-texto" onClick={() => setEditando(h)}><span>{h.nome}</span><small>Alvo {h.alvo}, piso {h.min}</small></button>
                  <button type="button" className="botao mini" aria-label={`Ativar: ${h.nome}`} onClick={() => ativar(h)}>Ativar</button>
                </li>
              ))}</ul>
            </>
          ) : <Vazio>Nenhum hábito em espera.</Vazio>}
        </Secao>
      </div>
      {editando && <HabitoFolha key={editando.id} habito={editando} onFechar={() => setEditando(null)} />}
    </>
  );
}

function HabitoFolha({ habito, onFechar }: { habito: Habito; onFechar: () => void }) {
  const d = useDados();
  const [h, setH] = useState(habito);
  const [erro, setErro] = useState('');
  const novo = !habito.nome;
  const bloqueio = bloqueioHabito(d, h);
  const Dias = ({ rotulo, campo, dica, ate }: { rotulo: string; campo: 'alvo' | 'min'; dica: string; ate: number }) => (
    <Campo rotulo={rotulo} dica={dica}>{(a) => (
      <select {...a} value={h[campo]} onChange={(e) => { const n = Number(e.target.value); setH({ ...h, [campo]: n, ...(campo === 'alvo' && h.min > n ? { min: n } : {}) }); }}>
        {Array.from({ length: ate }, (_, i) => <option key={i} value={i + 1}>{vezes(i + 1)}</option>)}
      </select>
    )}</Campo>
  );
  return (
    <Folha titulo={novo ? 'Novo hábito' : 'Editar hábito'} onFechar={onFechar} sujo={h !== habito}
      onSalvar={() => {
        if (!h.nome.trim()) return setErro('Dê um nome ao hábito.');
        if (!salvarHabito({ ...h, nome: h.nome.trim() })) onFechar();
      }}
      perigo={!novo && <button type="button" className="botao claro" onClick={() => { excluirHabito(h.id); onFechar(); }}>Excluir</button>}>
      <Entrada rotulo="Hábito" value={h.nome} erro={erro} onChange={(e) => { setH({ ...h, nome: e.target.value }); setErro(''); }} />
      {Dias({ rotulo: 'Alvo por semana', campo: 'alvo', dica: 'Referência da semana normal.', ate: 7 })}
      {Dias({ rotulo: 'Piso por semana', campo: 'min', dica: 'Referência da semana mínima.', ate: h.alvo })}
      <SelPilar valor={h.pilar} mudar={(pilar) => setH({ ...h, pilar })} />
      <Segmentos rotulo="Situação" valor={ligado(h.off) ? '1' : ''} opcoes={[['', 'Ativo'], ['1', 'Em espera']]} mudar={(off) => setH({ ...h, off })} />
      {bloqueio && <p className="erro" role="alert">{bloqueio}</p>}
      {!novo && <p className="legenda">Mudanças valem desta semana em diante. Excluir também retira o hábito das semanas passadas; para manter o histórico, use "Em espera".</p>}
    </Folha>
  );
}
