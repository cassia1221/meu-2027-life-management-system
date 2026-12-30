import { useState } from 'react';
import { avisar } from '../../../src/nucleo/avisos';
import { dataCurta, dataLonga, hojeLocal, intervaloSemana, segundaDe, somarDias } from '../../../src/nucleo/datas';
import { Folha } from '../../../src/ui/Folha';
import { useHoje } from '../../../src/ui/hoje';
import { Campo, Entrada, Marcador } from '../../../src/ui/pecas';
import { DESAFIOS_DIA, DESAFIOS_SEMANA, OFFLINE } from '../conteudo/programa';
import { duracao } from '../nucleo/agenda';
import { comecar } from '../nucleo/foco';
import { conquistas, indicadores, tempoPorAtividade } from '../nucleo/indicadores';
import { excluir, salvar, useEstado } from '../nucleo/loja';
import { doDia, semanaDoAno } from '../nucleo/recomendar';
import { ATIVIDADES, novoId, todos, um, type Atividade } from '../nucleo/tipos';
import { Topo, enviar } from '../ui/comum';

export function MenosFeed() {
  const e = useEstado(), hoje = useHoje(), seg = segundaDe(hoje);
  const [reg, setReg] = useState(false);
  const base = Math.abs(doDia(OFFLINE.map((_, i) => i), hoje));
  const [n, setN] = useState(base);
  const [min, setMin] = useState(30);
  const sug = OFFLINE[n % OFFLINE.length], ind = indicadores(e);
  const tempo = tempoPorAtividade(e, seg, somarDias(seg, 6)), maior = Math.max(60, ...tempo.map((t) => t.min));
  const redes = tempo[0].min, vida = tempo.slice(1).reduce((s, t) => s + t.min, 0);
  const recentes = [...todos(e, 'sessao')].filter((s) => s.dia >= seg).sort((a, b) => b.dia.localeCompare(a.dia));
  return (
    <div className="conteudo menos">
      <Topo titulo="Menos feed, mais vida" />
      <section className="sair" aria-labelledby="t-sair">
        <p className="chapeu">Agora</p><h2 id="t-sair">{sug[0]}</h2>
        <div className="sair-opcoes"><button type="button" onClick={() => setN(n + 1)}>Outra sugestão</button><label>Por <select value={min} onChange={(x) => setMin(Number(x.target.value))}>{[15, 30, 60, 120].map((x) => <option key={x} value={x}>{duracao(x)}</option>)}</select></label></div>
        <button type="button" className="botao sobre largo" onClick={() => comecar({ modo: 'offline', min, titulo: sug[0], i: n % OFFLINE.length })}>Sair da tela. Viver o momento.</button>
      </section>
      <section aria-labelledby="t-des"><div className="secao-topo"><h2 id="t-des">Pequenas missões</h2></div>
        <div className="missoes"><Missao id={`d-${hoje}`} rotulo="Hoje" lista={DESAFIOS_DIA} inicial={doDia(DESAFIOS_DIA.map((_, i) => i), hoje)} /><Missao id={`s-${seg}`} rotulo="Nesta semana" lista={DESAFIOS_SEMANA} inicial={semanaDoAno(seg) % DESAFIOS_SEMANA.length} semanal /></div>
        <p className="legenda">São convites. Nada acontece se você não os aceitar.</p></section>
      <section aria-labelledby="t-tempo"><div className="secao-topo"><h2 id="t-tempo">Como estou investindo meu tempo?</h2></div>
        <p>{redes + vida === 0 ? 'Nenhum registro nesta semana.' : `Nesta semana, ${duracao(vida)} com o que escolheu e ${redes ? duracao(redes) : 'nenhum minuto'} em redes sociais.`}</p>
        {redes + vida > 0 && <ul className="barras tempo" aria-label={`Tempo por atividade, semana de ${intervaloSemana(seg)}`}>{tempo.map((t) => <li key={t.id} title={`${t.nome}: ${duracao(t.min)}`}><span>{t.nome}</span><span className="trilho" aria-hidden="true"><i className={t.id === 'redes' ? 'redes' : ''} style={{ width: `${(t.min / maior) * 100}%` }} /></span><span>{t.min ? duracao(t.min) : 'sem registro'}</span></li>)}</ul>}
        <button type="button" className="botao claro" onClick={() => setReg(true)}>Registrar tempo</button>
        <p className="legenda">O registro é manual. Um aplicativo web não tem acesso ao Tempo de Uso do iPhone; consulte-o em Ajustes, Tempo de Uso, e anote aqui se quiser comparar.</p>
        {recentes.length > 0 && <details><summary>Registros desta semana ({recentes.length})</summary><ul className="linhas">{recentes.map((s) => <li key={s.id}><div className="linha-corpo"><strong>{ATIVIDADES[s.atividade]}, {duracao(s.min)}</strong><span className="legenda">{dataCurta(s.dia)}{s.nota && `. ${s.nota}`}</span></div><button type="button" className="botao mini" onClick={() => avisar('Registro excluído.', excluir('sessao', s.id))}>Excluir</button></li>)}</ul></details>}
      </section>
      <section aria-labelledby="t-ind"><div className="secao-topo"><h2 id="t-ind">O que você vem construindo</h2></div>
        <dl className="indicadores">{([['Dias de curiosidade', ind.dias], ['Horas de conhecimento', ind.horas.toLocaleString('pt-BR')], ['Obras conhecidas', ind.obras], ['Artistas estudados', ind.artistas], ['Pensadores explorados', ind.pensadores], ['Experiências culturais', ind.experiencias], ['Descobertas registradas', ind.descobertas]] as const).map(([r, v]) => <div key={r}><dt>{r}</dt><dd>{v}</dd></div>)}</dl></section>
      <section aria-labelledby="t-mar"><div className="secao-topo"><h2 id="t-mar">Marcos</h2></div><ul className="marcos">{conquistas(e).map((c) => <li key={c.id} className={c.dia ? 'sim' : undefined}><strong>{c.nome}</strong><span>{c.texto}</span><span className="legenda">{c.dia ? dataLonga(c.dia) : 'Ainda por viver'}</span></li>)}</ul></section>
      {reg && <Registrar onFechar={() => setReg(false)} />}
    </div>
  );
}
function Missao({ id, rotulo, lista, inicial, semanal }: { id: string; rotulo: string; lista: string[]; inicial: number; semanal?: boolean }) {
  const d = um(useEstado(), 'desafio', id) ?? { id, i: inicial, feito: false };
  return (
    <div className={d.feito ? 'missao feita' : 'missao'}><p className="chapeu">{rotulo}</p><h3>{lista[d.i % lista.length]}</h3>
      <Marcador redondo marcado={d.feito} onClick={() => { void salvar('desafio', id, { ...d, feito: !d.feito }); if (!d.feito && semanal) { avisar('Que bom. Se quiser, conte como foi no acervo.'); } }}>{d.feito ? 'Vivida' : 'Marcar como vivida'}</Marcador>
      {d.feito ? <button type="button" className="ligacao" onClick={() => { const n = novoId(); void salvar('nota', n, { id: n, titulo: lista[d.i % lista.length].replace(/\.$/, ''), texto: '', categoria: 'Experiência', tags: ['fora da tela'], dia: hojeLocal(), fonte: '', favorito: false, colecoes: [] }); enviar(`/acervo/nota/${n}`); }}>Contar como foi</button>
        : <button type="button" className="ligacao" onClick={() => void salvar('desafio', id, { ...d, i: (d.i + 1) % lista.length })}>Trocar</button>}
    </div>
  );
}
function Registrar({ onFechar }: { onFechar: () => void }) {
  const [a, setA] = useState<Atividade>('leitura');
  const [h, setH] = useState(''), [m, setM] = useState('');
  const [dia, setDia] = useState(hojeLocal()), [nota, setNota] = useState(''), [erro, setErro] = useState('');
  return (
    <Folha titulo="Registrar tempo" onFechar={onFechar} sujo={!!(h || m || nota)} onSalvar={() => {
      const min = Math.round((Number(h) || 0) * 60 + (Number(m) || 0));
      if (min < 1 || min > 1440) return setErro('Informe um tempo entre 1 minuto e 24 horas.');
      const id = novoId(); void salvar('sessao', id, { id, dia, min, atividade: a, nota: nota.trim() }); avisar('Tempo registrado.'); onFechar();
    }}>
      <Campo rotulo="Atividade">{(p) => <select {...p} value={a} onChange={(x) => setA(x.target.value as Atividade)}>{(Object.keys(ATIVIDADES) as Atividade[]).map((x) => <option key={x} value={x}>{ATIVIDADES[x]}</option>)}</select>}</Campo>
      <div className="par"><Entrada rotulo="Horas" type="number" inputMode="numeric" min={0} max={24} value={h} erro={erro} onChange={(x) => { setH(x.target.value); setErro(''); }} /><Entrada rotulo="Minutos" type="number" inputMode="numeric" min={0} max={1440} value={m} onChange={(x) => { setM(x.target.value); setErro(''); }} /></div>
      <Entrada rotulo="Dia" type="date" required max={hojeLocal()} value={dia} onChange={(x) => setDia(x.target.value)} />
      <Entrada rotulo="Observação" value={nota} maxLength={200} onChange={(x) => setNota(x.target.value)} />
    </Folha>
  );
}
