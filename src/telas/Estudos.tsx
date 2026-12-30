import { Plus } from 'lucide-react';
import { useState } from 'react';
import { excluirSessao, mudarConcurso, novoId, salvarSessao } from '../nucleo/acoes';
import { acertoPorDisciplina, horasDaSemana, horasDoAno } from '../nucleo/calculos';
import { dataCompleta, difDias, diaValido, segundaDe } from '../nucleo/datas';
import { useDados } from '../nucleo/loja';
import { cfg, emNumero, emPct, numero, sessoes, valor, type Dados, type Sessao } from '../nucleo/tipos';
import { Folha } from '../ui/Folha';
import { Barra, Campo, Entrada, Secao, Segmentos, Vazio } from '../ui/pecas';
import { useHoje } from '../ui/hoje';

export const duracao = (min: number) => { const h = Math.floor(min / 60), m = Math.round(min % 60); return h ? `${h} h${m ? ` ${m} min` : ''}` : `${m} min`; };
export function Estudos() {
  const d = useDados();
  const hoje = useHoje();
  const [edita, setEdita] = useState<{ i: number | null; s: Sessao } | null>(null);
  const [todas, setTodas] = useState(false);
  const semana = horasDaSemana(d, segundaDe(hoje)), alvo = numero(cfg(d).estudoSem);
  const disc = acertoPorDisciplina(d);
  const q = disc.reduce((s, x) => s + x.q, 0), a = disc.reduce((s, x) => s + x.a, 0);
  const lista = sessoes(d).map((s, i) => ({ s, i })).sort((x, y) => y.s.data.localeCompare(x.s.data) || y.i - x.i);
  return (
    <>
      <header className="titulo"><h1>Estudos</h1></header>
      <div className="conteudo estreito">
        <button type="button" className="botao largo" onClick={() => setEdita({ i: null, s: { id: novoId('s'), data: hoje, min: 30, d: '', tema: '', q: 0, a: 0 } })}><Plus />Registrar sessão</button>
        <div>
          <dl className="numeros tres" aria-label="Resumo dos estudos">
            <div><dt>Nesta semana</dt><dd>{emNumero(semana)} h</dd></div>
            <div><dt>No ano</dt><dd>{emNumero(horasDoAno(d))} h</dd></div>
            <div><dt>Acerto geral</dt><dd>{q ? emPct(a / q) : <span className="sem">Sem questões</span>}</dd></div>
          </dl>
          {alvo > 0 && <><Barra valor={Math.min(1, semana / alvo)} rotulo="Horas da semana" /><p className="legenda">{emNumero(semana)} de {emNumero(alvo)} horas nesta semana.</p></>}
        </div>
        <Secao titulo="Acerto por disciplina">
          {!disc.length ? <Vazio>Aparece quando houver sessões com questões.</Vazio> : (
            <ul className="lista">{disc.map((x) => (
              <li key={x.nome} className="disciplina"><div><span>{x.nome}</span><span className="num">{emPct(x.taxa)}</span></div><Barra valor={x.taxa} rotulo={`Acerto em ${x.nome}`} /><small>{x.a} de {x.q} questões</small></li>
            ))}</ul>
          )}
        </Secao>
        <Secao titulo="Sessões">
          {!lista.length && <Vazio>Nenhuma sessão registrada. Um bloco de 30 minutos já conta.</Vazio>}
          <ul className="lista">{(todas ? lista : lista.slice(0, 6)).map(({ s, i }) => (
            <li key={s.id ?? i}><button type="button" className="linha-botao" onClick={() => setEdita({ i, s })}>
              <span>{s.d || 'Sem disciplina'}{s.tema ? `: ${s.tema}` : ''}<small>{dataCompleta(s.data)}{numero(s.q) ? ` · ${numero(s.a)} de ${numero(s.q)} questões` : ''}</small></span><span className="num">{duracao(numero(s.min))}</span>
            </button></li>
          ))}</ul>
          {lista.length > 6 && !todas && <button type="button" className="botao claro" onClick={() => setTodas(true)}>Ver todas as {lista.length}</button>}
        </Secao>
        <Concurso d={d} hoje={hoje} />
      </div>
      {edita && <SessaoFolha {...edita} usadas={[...new Set(sessoes(d).map((s) => s.d?.trim()).filter(Boolean) as string[])].sort()} hoje={hoje} onFechar={() => setEdita(null)} />}
    </>
  );
}

const ETAPAS = [['banca', 'Contratação da banca'], ['edital', 'Edital'], ['insc', 'Fim das inscrições'], ['prova', 'Prova'], ['disc', 'Discursiva']] as const;
function Concurso({ d, hoje }: { d: Dados; hoje: string }) {
  const x = valor<Record<string, unknown>>(d, 'exam', {});
  const falta = (v: unknown) => { if (!diaValido(v)) return undefined; const n = difDias(hoje, v); return n > 1 ? `Em ${n} dias.` : n === 1 ? 'Amanhã.' : n === 0 ? 'Hoje.' : 'Já passou.'; };
  return (
    <Secao titulo="Etapas do concurso">
      <p className="legenda">Preencha conforme a publicação oficial. O que não saiu fica em branco.</p>
      <div className="campos etapas-concurso">
        {ETAPAS.map(([c, nome]) => {
          const v = String(x[c] ?? '');
          // Um backup antigo pode trazer texto no lugar da data; ele é mostrado, não descartado.
          return <Entrada key={c} rotulo={nome} type={v && !diaValido(v) ? 'text' : 'date'} value={v} dica={falta(v)} onChange={(e) => mudarConcurso(c, e.target.value)} />;
        })}
      </div>
      <Campo rotulo="Anotações do concurso" dica="Salvo enquanto você digita.">{(p) => <textarea {...p} rows={3} value={String(x.nota ?? '')} onChange={(e) => mudarConcurso('nota', e.target.value)} />}</Campo>
    </Secao>
  );
}

function SessaoFolha({ i, s, usadas, hoje, onFechar }: { i: number | null; s: Sessao; usadas: string[]; hoje: string; onFechar: () => void }) {
  const [x, setX] = useState(s);
  const txt = (v: unknown) => (numero(v) ? String(numero(v)) : '');
  const [erro, setErro] = useState<Record<string, string>>({});
  const por = (p: Partial<Sessao>) => { setX({ ...x, ...p }); setErro({}); };
  const inteiro = (v: string) => Number(v.replace(/\D/g, '').slice(0, 4));
  return (
    <Folha titulo={i === null ? 'Registrar sessão' : 'Editar sessão'} onFechar={onFechar} sujo={x !== s}
      onSalvar={() => {
        const e: Record<string, string> = {};
        if (!diaValido(x.data) || x.data > hoje) e.data = 'Informe uma data até hoje.';
        if (numero(x.min) <= 0) e.min = 'Informe os minutos.';
        if (numero(x.min) > 1440) e.min = 'O dia tem 1.440 minutos.';
        if (numero(x.a) > numero(x.q)) e.a = 'Os acertos não podem passar das questões.';
        if (Object.keys(e).length) return setErro(e);
        salvarSessao(i, { ...x, min: numero(x.min), d: x.d?.trim() ?? '', tema: x.tema?.trim() ?? '', q: numero(x.q), a: numero(x.a) });
        onFechar();
      }}
      perigo={i !== null && <button type="button" className="botao claro" onClick={() => { excluirSessao(i); onFechar(); }}>Excluir</button>}>
      <div className="campo">
        <Segmentos rotulo="Duração" valor={String(numero(x.min))} opcoes={[['30', '30 min'], ['60', '1 h'], ['90', '1 h 30']]} mudar={(v) => por({ min: Number(v) })} />
        <Entrada rotulo="Minutos" inputMode="numeric" value={txt(x.min)} erro={erro.min} onChange={(e) => por({ min: inteiro(e.target.value) })} />
      </div>
      <Entrada rotulo="Disciplina" value={x.d ?? ''} list="disciplinas" onChange={(e) => por({ d: e.target.value })} />
      <datalist id="disciplinas">{usadas.map((u) => <option key={u} value={u} />)}</datalist>
      <Entrada rotulo="Tema" value={x.tema ?? ''} dica="Opcional." onChange={(e) => por({ tema: e.target.value })} />
      <div className="campos">
        <Entrada rotulo="Questões" inputMode="numeric" value={txt(x.q)} onChange={(e) => por({ q: inteiro(e.target.value) })} />
        <Entrada rotulo="Acertos" inputMode="numeric" value={txt(x.a)} erro={erro.a} onChange={(e) => por({ a: inteiro(e.target.value) })} />
      </div>
      <Entrada rotulo="Data" type="date" max={hoje} value={x.data} erro={erro.data} onChange={(e) => por({ data: e.target.value })} />
    </Folha>
  );
}
