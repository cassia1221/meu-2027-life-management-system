import { useState } from 'react';
import { hojeLocal } from '../../../src/nucleo/datas';
import { Entrada, Segmentos } from '../../../src/ui/pecas';
import { AREAS, type Area } from '../conteudo';
import { obra } from '../conteudo/obras';
import { COLECOES_INICIAIS, OBJETIVOS } from '../conteudo/programa';
import { areaDoDia, minutosDoDia, NOMES_DIAS, ORDEM_DIAS, planoInicial, tituloDaArea, type Grade } from '../nucleo/agenda';
import { salvarVarios } from '../nucleo/loja';
import { descobertaDoDia } from '../nucleo/recomendar';
import { novoId, type Intensidade } from '../nucleo/tipos';
import { Capa, Credito, Figura, enviar } from '../ui/comum';

export const INTENSIDADES: [Intensidade, string][] = [['leve', 'Leve, 10 min'], ['moderada', 'Moderada, 20 min'], ['intensa', 'Intensa, 30 min']];
export const Escolhas = <T extends string>({ opcoes, valor, mudar, rotulo }: { opcoes: [T, string][]; valor: T[]; mudar: (v: T[]) => void; rotulo: string }) => (
  <div className="escolhas" role="group" aria-label={rotulo}>{opcoes.map(([v, n]) => <button type="button" key={v} aria-pressed={valor.includes(v)} onClick={() => mudar(valor.includes(v) ? valor.filter((x) => x !== v) : [...valor, v])}>{n}</button>)}</div>
);
const PASSOS = 6;
export function Inicio() {
  const [passo, setPasso] = useState(0);
  const [nome, setNome] = useState('');
  const [interesses, setInteresses] = useState<Area[]>(Object.keys(AREAS) as Area[]);
  const [objetivos, setObjetivos] = useState<string[]>([]);
  const [intensidade, setIntensidade] = useState<Intensidade>('moderada');
  const [grade, setGrade] = useState<Grade>(ORDEM_DIAS.map((dia) => ({ dia, ativo: true, hora: dia === 6 ? '20:00' : dia === 0 ? '17:00' : '20:30' })));
  const hoje = hojeLocal(), capa = obra('monet-sombrinha');
  const primeira = descobertaDoDia(hoje, [], interesses);
  const mudarDia = (dia: number, m: Partial<Grade[number]>) => setGrade(grade.map((g) => (g.dia === dia ? { ...g, ...m } : g)));

  async function concluir() {
    await salvarVarios([
      ...planoInicial(grade, interesses, intensidade, hoje, novoId).map((t) => ({ tipo: 'tarefa' as const, id: t.id, v: t })),
      ...COLECOES_INICIAIS.map((n) => { const id = novoId(); return { tipo: 'colecao' as const, id, v: { id, nome: n } }; }),
      { tipo: 'perfil', id: 'eu', v: { nome: nome.trim(), interesses, objetivos, intensidade, hora: grade[0].hora, lembretes: true, inicio: hoje } },
    ]);
    enviar(primeira.rota);
  }
  const avancar = () => { scrollTo(0, 0); if (passo === PASSOS - 1) void concluir(); else setPasso(passo + 1); };
  return (
    <main className={`inicio passo-${passo}`}>
      {passo === 0 && capa && <figure className="inicio-capa"><Figura obra={capa} prioridade /><Credito o={capa} /></figure>}
      <form className="inicio-texto" onSubmit={(e) => { e.preventDefault(); avancar(); }}>
        {passo > 0 && <p className="chapeu">Passo {passo} de {PASSOS - 1}</p>}
        {passo === 0 && <>
          <h1 className="titulo-marca">Menos feed, <em>mais vida</em></h1>
          <p className="abertura">Uma revista de cultura feita para você, com uma edição por dia. Ela tem fim, para que você possa fechar a tela e viver o resto.</p>
          <p>Nos próximos passos, você escolhe os assuntos, os horários e o ritmo. Tudo pode ser mudado depois.</p>
          <Entrada rotulo="Como quer ser chamada?" value={nome} maxLength={40} onChange={(e) => setNome(e.target.value)} autoComplete="given-name" />
        </>}
        {passo === 1 && <><h1>O que desperta a sua curiosidade?</h1><p>As áreas marcadas orientam as descobertas e as sugestões. As demais continuam abertas.</p>
          <Escolhas rotulo="Interesses" opcoes={(Object.keys(AREAS) as Area[]).map((a) => [a, AREAS[a].nome])} valor={interesses} mudar={setInteresses} /></>}
        {passo === 2 && <><h1>Quando você tem tempo?</h1><p>Desmarque os dias de descanso. Eles ficarão livres, sem cobrança.</p>
          <ul className="grade-dias">{grade.map((g) => <li key={g.dia}>
            <label><input type="checkbox" checked={g.ativo} onChange={(e) => mudarDia(g.dia, { ativo: e.target.checked })} />{NOMES_DIAS[g.dia]}</label>
            {g.ativo ? <input type="time" aria-label={`Horário de ${NOMES_DIAS[g.dia]}`} required value={g.hora} onChange={(e) => mudarDia(g.dia, { hora: e.target.value })} /> : <span className="legenda">Descanso</span>}
          </li>)}</ul></>}
        {passo === 3 && <><h1>O que você busca?</h1><p>Seus objetivos aparecem na revisão de cada mês, para que você avalie o caminho.</p>
          <Escolhas rotulo="Objetivos" opcoes={OBJETIVOS.map((o) => [o, o])} valor={objetivos} mudar={setObjetivos} />
          <h2>Em que ritmo?</h2><Segmentos rotulo="Intensidade" valor={intensidade} opcoes={INTENSIDADES} mudar={setIntensidade} /></>}
        {passo === 4 && <><h1>A sua semana</h1><p>Este é o calendário inicial. Cada atividade pode ser editada, adiada ou retirada.</p>
          <ul className="previa">{grade.map((g) => { const a = areaDoDia(g.dia, interesses); return <li key={g.dia}><span>{NOMES_DIAS[g.dia]}</span>{g.ativo ? <><strong>{tituloDaArea(a)}</strong><span className="legenda">{g.hora}, {a === 'cinema' ? 90 : minutosDoDia(g.dia === 6 ? 5 : g.dia, intensidade)} min</span></> : <span className="legenda">Descanso</span>}</li>; })}</ul></>}
        {passo === 5 && <><h1>{nome.trim() ? `${nome.trim()}, a` : 'A'} sua primeira descoberta</h1>
          <div className="primeira"><Capa item={primeira} prioridade /><p className="chapeu">{AREAS[primeira.area].nome}</p><h2>{primeira.titulo}</h2><p>{primeira.sub}. Leva cerca de {primeira.min} minutos.</p></div></>}
        <div className="acoes fixas">
          {passo > 0 && <button type="button" className="botao claro" onClick={() => { scrollTo(0, 0); setPasso(passo - 1); }}>Voltar</button>}
          <button className="botao" disabled={(passo === 1 && !interesses.length)}>{passo === 0 ? 'Começar' : passo === 4 ? 'Criar calendário' : passo === 5 ? 'Abrir a descoberta' : 'Continuar'}</button>
        </div>
        {passo === 0 && <p className="legenda">Já usa o aplicativo? <a href="#/ajustes">Restaure um backup</a>.</p>}
      </form>
    </main>
  );
}
