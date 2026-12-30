import { useState } from 'react';
import { excluirSessao, mudarConcurso, novoId, salvarSessao } from '../nucleo/acoes';
import { horasDaSemana, porDisciplina, totalDeEstudos } from '../nucleo/calculos';
import { dataCurta, diaValido, segundaDe } from '../nucleo/datas';
import { useDados } from '../nucleo/loja';
import { cfg, emNumero, emPct, numero, plural, sessoes, valor, type Sessao } from '../nucleo/tipos';
import { Folha } from '../ui/Folha';
import { useHoje } from '../ui/hoje';
import { Barra, Entrada, Ir, Secao, Texto, Vazio } from '../ui/elementos';

const DISCIPLINAS = ['Português', 'Direito Constitucional', 'Direito Administrativo', 'Direito Civil', 'Processo Civil', 'Direito Penal', 'Processo Penal', 'Legislação', 'Discursiva'];
const ETAPAS = [['banca', 'Contratação da banca'], ['edital', 'Publicação do edital'], ['insc', 'Fim das inscrições'], ['prova', 'Prova objetiva'], ['disc', 'Prova discursiva']] as const;

export function Estudos() {
  const d = useDados(), hoje = useHoje(), t = totalDeEstudos(d), alvo = numero(cfg(d).estudoSem), disc = porDisciplina(d);
  const exame = valor<Record<string, string>>(d, 'exam', {});
  const [aberta, setAberta] = useState<{ s: Sessao; i: number | null } | null>(null);
  const [todas, setTodas] = useState(false);
  const l = sessoes(d).map((s, i) => ({ s, i })).sort((a, b) => b.s.data.localeCompare(a.s.data) || b.i - a.i);
  return (
    <>
      <header className="topo"><h1>Estudos</h1></header>
      <dl className="quatro" aria-label="Resumo dos estudos">
        <div><dt>Nesta semana</dt><dd>{emNumero(horasDaSemana(d, segundaDe(hoje)))}{alvo ? ` de ${emNumero(alvo)}` : ''} h</dd></div>
        <div><dt>No ano</dt><dd>{emNumero(t.horas)} h</dd></div>
        <div><dt>Questões</dt><dd>{emNumero(t.questoes)}</dd></div>
        <div><dt>Acerto geral</dt><dd>{t.acerto === null ? 'Sem dados' : emPct(t.acerto)}</dd></div>
      </dl>
      <button type="button" className="botao largo" onClick={() => setAberta({ s: { id: novoId('s'), data: hoje, min: 30, d: l[0]?.s.d ?? '', tema: '', q: 0, a: 0 }, i: null })}>Registrar sessão</button>
      <Secao titulo="Acerto por disciplina">
        {disc.length ? <><p className="nota">A mais fraca vem primeiro.</p><ul className="pilares">{disc.map((x) => <li key={x.nome}><span>{x.nome}</span><span className="valor">{emPct(x.taxa)} em {plural(x.q, 'questão', 'questões')}</span><Barra valor={x.taxa} /></li>)}</ul></> : <Vazio>Registre questões e acertos para ver onde estudar primeiro.</Vazio>}
      </Secao>
      <Secao titulo="Sessões">
        {l.length ? <ul className="lista">{(todas ? l : l.slice(0, 5)).map(({ s, i }) => <Ir key={s.id ?? i} titulo={s.d?.trim() || 'Sem disciplina'} detalhe={[dataCurta(s.data), s.tema?.trim(), numero(s.q) > 0 && `${numero(s.a)} de ${numero(s.q)} acertos`].filter(Boolean).join(', ')} valor={`${numero(s.min)} min`} onClick={() => setAberta({ s, i })} />)}</ul> : <Vazio>Nenhuma sessão registrada.</Vazio>}
        {l.length > 5 && !todas && <button type="button" className="botao claro largo" onClick={() => setTodas(true)}>Ver todas as {l.length}</button>}
      </Secao>
      <Secao titulo="Etapas do concurso">
        <p className="nota">Preencha só com datas publicadas em fonte oficial. Elas aparecem na Agenda.</p>
        {ETAPAS.map(([k, nome]) => <Entrada key={k} rotulo={nome} type="date" value={exame[k] ?? ''} onChange={(e) => mudarConcurso(k, e.target.value)} />)}
        <Texto rotulo="Nota" value={exame.nota ?? ''} onChange={(e) => mudarConcurso('nota', e.target.value)} />
      </Secao>
      {aberta && <SessaoFolha {...aberta} nomes={[...new Set([...sessoes(d).map((s) => s.d?.trim() ?? '').filter(Boolean), ...DISCIPLINAS])]} fechar={() => setAberta(null)} />}
    </>
  );
}
function SessaoFolha({ s, i, nomes, fechar }: { s: Sessao; i: number | null; nomes: string[]; fechar: () => void }) {
  const [inicial] = useState({ data: s.data, min: String(numero(s.min) || ''), d: s.d ?? '', tema: s.tema ?? '', q: String(numero(s.q) || ''), a: String(numero(s.a) || '') });
  const [x, setX] = useState(inicial), [erro, setErro] = useState('');
  const por = (p: Partial<typeof x>) => { setX({ ...x, ...p }); setErro(''); };
  function salvar() {
    const min = numero(x.min), q = numero(x.q), a = numero(x.a);
    if (!diaValido(x.data)) return setErro('Informe a data.');
    if (min <= 0 || min > 1440) return setErro('Informe os minutos estudados.');
    if (q < 0 || a < 0 || !Number.isInteger(q) || !Number.isInteger(a)) return setErro('Questões e acertos são números inteiros.');
    if (a > q) return setErro('Os acertos não podem passar das questões.');
    salvarSessao(i, { ...s, data: x.data, min, d: x.d.trim(), tema: x.tema.trim(), q, a });
    fechar();
  }
  return (
    <Folha titulo={i === null ? 'Registrar sessão' : 'Editar sessão'} onFechar={fechar} onSalvar={salvar} sujo={x !== inicial}
      perigo={i !== null && <button type="button" className="botao claro" onClick={() => { excluirSessao(i); fechar(); }}>Excluir</button>}>
      <div className="dois"><Entrada rotulo="Data" type="date" value={x.data} onChange={(e) => por({ data: e.target.value })} /><Entrada rotulo="Minutos" inputMode="numeric" value={x.min} onChange={(e) => por({ min: e.target.value })} /></div>
      <Entrada rotulo="Disciplina" list="disciplinas" value={x.d} onChange={(e) => por({ d: e.target.value })} /><datalist id="disciplinas">{nomes.map((n) => <option key={n} value={n} />)}</datalist>
      <Entrada rotulo="Tema" value={x.tema} onChange={(e) => por({ tema: e.target.value })} />
      <div className="dois"><Entrada rotulo="Questões" inputMode="numeric" value={x.q} onChange={(e) => por({ q: e.target.value })} /><Entrada rotulo="Acertos" inputMode="numeric" value={x.a} onChange={(e) => por({ a: e.target.value })} /></div>
      {erro && <p className="erro" role="alert">{erro}</p>}
    </Folha>
  );
}
