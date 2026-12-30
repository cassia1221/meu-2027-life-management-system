import { useState } from 'react';
import { alternarPreparo, excluirDaCarreira, mudarCarreira, novoId, salvarNaCarreira } from '../nucleo/acoes';
import { DECISAO, FIM_DO_ANO, PONTO_DE_VIRADA, despesaMedia, diferencaDoPiso, fimResidencia, mesesCobertos, metaDeCarreira, paz, podeContratar, realizados, textoDiferenca, textoMeses } from '../nucleo/calculos';
import { dataCurta, dataLonga, difDias } from '../nucleo/datas';
import { useDados } from '../nucleo/loja';
import { ALVO_CONTRATOS, ALVO_CONVERSAS, PISO_RENDA, PREPARO, SITUACOES, carreira, emReais, numero, type Contato, type Contrato, type Proposta, type SituacaoContato } from '../nucleo/tipos';
import { Folha } from '../ui/Folha';
import { useHoje } from '../ui/hoje';
import { Barra, Entrada, Escolha, Ir, Marcar, Secao, Segmentos, Vazio, Voltar } from '../ui/elementos';

type Aberta = { tipo: 'contatos'; x: Contato } | { tipo: 'propostas'; x: Proposta } | { tipo: 'contratos'; x: Contrato };
const porData = <T extends { data: string }>(l: T[] = []) => [...l].sort((a, b) => (b.data || '').localeCompare(a.data || ''));

export function Carreira() {
  const d = useDados(), hoje = useHoje(), c = carreira(d), m = metaDeCarreira(d);
  const [aberta, setAberta] = useState<Aberta | null>(null);
  const feitas = realizados(d).length, p = paz(d, hoje), contratos = c.contratos ?? [];
  const total = contratos.reduce((s, x) => s + numero(x.liquido), 0);
  const marcos = [['Ponto de virada', PONTO_DE_VIRADA], ['Decisão', DECISAO], ['Fim da residência', fimResidencia(d)], ['Renda', FIM_DO_ANO]] as const;
  const seguinte = marcos.find((x) => x[1] >= hoje)?.[1];
  const cobre = mesesCobertos(d);
  return (
    <>
      <Voltar href="#/metas">Metas</Voltar>
      <header><h1>Decisão de carreira</h1></header>
      <ol className="tempo">{marcos.map(([nome, data]) => {
        const n = difDias(hoje, data);
        return <li key={nome} className={data === seguinte ? 'agora' : n < 0 ? 'passou' : ''}><span className="corpo">{nome}<small>{dataLonga(data).split(', ')[1]}</small></span><span className="falta">{n < 0 ? 'encerrado' : n === 0 ? 'hoje' : <><b>{n}</b> {n === 1 ? 'dia' : 'dias'}</>}</span></li>;
      })}</ol>
      {m && <ul className="lista"><Ir titulo="Meta, etapas e próxima ação" detalhe={m.proxima?.trim() || 'Sem próxima ação'} href={`#/metas/${m.id}`} /></ul>}

      <Secao titulo="Plano A, assessoria" lado={<span className="valor">{feitas} de {ALVO_CONVERSAS}</span>}>
        <div className="tres" role="img" aria-label={`${feitas} de ${ALVO_CONVERSAS} conversas realizadas até 30 de junho`}>{Array.from({ length: ALVO_CONVERSAS }, (_, i) => <i key={i} className={i < feitas ? 'cheia' : ''} />)}</div>
        <ul className="lista">{porData(c.contatos).map((x) => <Ir key={x.id} titulo={x.gabinete} detalhe={x.data && dataCurta(x.data)} valor={SITUACOES.find((s) => s[0] === x.situacao)?.[1] ?? x.situacao} onClick={() => setAberta({ tipo: 'contatos', x })} />)}</ul>
        {!c.contatos?.length && <Vazio>Nenhuma conversa ou candidatura registrada.</Vazio>}
        <button type="button" className="botao claro largo" onClick={() => setAberta({ tipo: 'contatos', x: { id: novoId('c'), data: hoje, gabinete: '', situacao: 'a fazer' } })}>Registrar conversa ou candidatura</button>
      </Secao>

      <Secao titulo="Propostas" lado={<button type="button" className="texto" onClick={() => setAberta({ tipo: 'propostas', x: { id: novoId('p'), data: hoje, gabinete: '', liquido: 0 } })}>Incluir</button>}>
        <ul className="lista">{porData(c.propostas).map((x) => <Ir key={x.id} titulo={emReais(numero(x.liquido))} detalhe={<Comparacao liquido={numero(x.liquido)} nome={x.gabinete} />} onClick={() => setAberta({ tipo: 'propostas', x })} />)}</ul>
        {!c.propostas?.length && <Vazio>Nenhuma proposta recebida.</Vazio>}
      </Secao>

      <Secao titulo="Plano B, inventário" lado={<span className="valor">{PREPARO.filter(([id]) => c.preparo?.includes(id)).length} de {PREPARO.length}</span>}>
        <ul className="lista">{PREPARO.map(([id, nome]) => <Marcar key={id} marcado={!!c.preparo?.includes(id)} titulo={nome} aoMarcar={() => alternarPreparo(id)} />)}</ul>
      </Secao>

      <Secao titulo="Caminho decidido">
        <Segmentos rotulo="Caminho decidido" valor={c.caminho ?? ''} opcoes={[['', 'Ainda não'], ['A', 'Assessoria'], ['B', 'Advocacia']]} mudar={(caminho) => mudarCarreira({ caminho })} />
        {c.caminho && <Entrada rotulo="Data de início" type="date" value={c.inicio ?? ''} onChange={(e) => mudarCarreira({ inicio: e.target.value })} />}
        {!c.caminho && hoje >= DECISAO && <p className="quadro">{cobre === null ? 'Preencha um mês em Finanças para saber quanto tempo a reserva cobre a partir de outubro.' : `Sem renda a partir de outubro, a reserva cobre ${textoMeses(cobre)} de despesas.`}</p>}
      </Secao>

      {podeContratar(d, hoje) && (
        <Secao titulo="Contratos" lado={<button type="button" className="texto" onClick={() => setAberta({ tipo: 'contratos', x: { id: novoId('k'), data: hoje, descricao: '', liquido: 0 } })}>Incluir</button>}>
          <Barra valor={Math.min(1, total / ALVO_CONTRATOS)} /><p className="nota">{emReais(total)} de {emReais(ALVO_CONTRATOS)} líquidos</p>
          <ul className="lista">{porData(contratos).map((x) => <Ir key={x.id} titulo={x.descricao || 'Contrato'} detalhe={x.data && dataCurta(x.data)} valor={emReais(numero(x.liquido))} onClick={() => setAberta({ tipo: 'contratos', x })} />)}</ul>
        </Secao>
      )}

      <Secao titulo="Paz" lado={p.respondidas ? <span className="valor">{p.livres} de {p.respondidas}</span> : undefined}>
        <p className="nota">{p.respondidas ? `Semanas sem trabalho à noite ou no fim de semana, entre as últimas ${p.respondidas === 1 ? 'respondidas (1)' : `${p.respondidas} respondidas`}. O alvo é 3 de 4.` : 'As semanas sem trabalho à noite ou no fim de semana aparecem depois da primeira resposta na revisão semanal.'}</p>
      </Secao>
      {aberta && <Registro key={aberta.x.id} a={aberta} fechar={() => setAberta(null)} />}
    </>
  );
}
function Comparacao({ liquido, nome }: { liquido: number; nome?: string }) {
  const media = despesaMedia(useDados());
  return (
    <>
      {nome && <span className="bloco">{nome}</span>}
      <span className="bloco">{textoDiferenca(diferencaDoPiso(liquido), `do seu piso de ${emReais(PISO_RENDA)}`)}</span>
      <span className="bloco">{media === null ? 'Sem despesas registradas para comparar' : textoDiferenca(liquido - media, `das suas despesas médias de ${emReais(media)}`)}</span>
    </>
  );
}
function Registro({ a, fechar }: { a: Aberta; fechar: () => void }) {
  const d = useDados();
  const [x, setX] = useState<Partial<Contato & Contrato & { liquido: number }>>(a.x);
  const [valor, setValor] = useState('liquido' in a.x && a.x.liquido ? String(a.x.liquido).replace('.', ',') : '');
  const [erro, setErro] = useState('');
  const existe = ((carreira(d)[a.tipo] ?? []) as { id: string }[]).some((y) => y.id === a.x.id);
  const por = (p: typeof x) => { setX({ ...x, ...p }); setErro(''); };
  const comValor = a.tipo !== 'contatos';
  function salvar() {
    if (a.tipo === 'contatos' && !x.gabinete?.trim()) return setErro('Informe o gabinete ou as iniciais.');
    if (a.tipo === 'contatos' && x.situacao !== 'a fazer' && !x.data) return setErro('Informe a data.');
    if (comValor && numero(valor) <= 0) return setErro('Informe um valor maior que zero.');
    salvarNaCarreira(a.tipo, { ...a.x, ...x, ...(comValor ? { liquido: numero(valor) } : {}) });
    fechar();
  }
  return (
    <Folha titulo={{ contatos: 'Conversa ou candidatura', propostas: 'Proposta recebida', contratos: 'Contrato' }[a.tipo]} onFechar={fechar} onSalvar={salvar} sujo={x !== a.x}
      perigo={existe && <button type="button" className="botao claro" onClick={() => { excluirDaCarreira(a.tipo, a.x.id); fechar(); }}>Excluir</button>}>
      {a.tipo === 'contratos' ? <Entrada rotulo="Descrição" dica="Sem o nome do cliente." value={x.descricao ?? ''} onChange={(e) => por({ descricao: e.target.value })} />
        : <Entrada rotulo="Gabinete" dica="Use iniciais no lugar de nomes." value={x.gabinete ?? ''} onChange={(e) => por({ gabinete: e.target.value })} />}
      {comValor && <Entrada rotulo="Valor líquido" inputMode="decimal" value={valor} onChange={(e) => { setValor(e.target.value); por({}); }} />}
      {a.tipo === 'propostas' && numero(valor) > 0 && <p className="quadro"><Comparacao liquido={numero(valor)} /></p>}
      <Entrada rotulo="Data" type="date" value={x.data ?? ''} onChange={(e) => por({ data: e.target.value })} />
      {a.tipo === 'contatos' && <Escolha rotulo="Situação" valor={x.situacao ?? 'a fazer'} opcoes={SITUACOES} mudar={(s) => por({ situacao: s as SituacaoContato })} />}
      {erro && <p className="erro" role="alert">{erro}</p>}
    </Folha>
  );
}
