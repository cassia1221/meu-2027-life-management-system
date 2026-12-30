import { useState } from 'react';
import { decidirCompra, excluirCompra, mudarMes, novoId, reabrirCompra, salvarCompra } from '../nucleo/acoes';
import { MESES, liberaEm, mesFinanceiro, mesesCobertos, reservaAcumulada, tetoDoMes, textoMeses, valorDesistido } from '../nucleo/calculos';
import { mesDe, nomeMes } from '../nucleo/datas';
import { useDados } from '../nucleo/loja';
import { compras, emNumero, emReais, numero, valor, type Compra } from '../nucleo/tipos';
import { Folha } from '../ui/Folha';
import { useHoje } from '../ui/hoje';
import { Dobra, Entrada, Navegar, Secao, Texto, Vazio } from '../ui/elementos';
import { ir } from '../ui/rota';

const CAMPOS = [['renda', 'Renda líquida'], ['fixos', 'Financiamentos e fixos'], ['cartao', 'Fatura do cartão'], ['outros', 'Outros gastos'], ['reserva', 'Valor guardado']] as const;
const curto = (m: string) => nomeMes(m).slice(0, 3).toLowerCase();
const escrito = (v: unknown) => (v == null || v === '' ? '' : numero(v).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }));

export function Financas({ arg }: { arg?: string }) {
  const d = useDados(), hoje = useHoje();
  const mes = MESES.find((m) => m === arg) ?? MESES.find((m) => m === mesDe(hoje)) ?? MESES[0], i = MESES.indexOf(mes);
  const f = valor<Record<string, unknown>>(d, `fin-${mes}`, {}), r = mesFinanceiro(d, mes), cobre = mesesCobertos(d);
  const vai = (n: number) => (MESES[i + n] ? () => ir(`/financas/${MESES[i + n]}`) : undefined);
  const teto = tetoDoMes(d, mes);
  return (
    <>
      <header><h1>Finanças</h1></header>
      <Navegar titulo={nomeMes(mes)} antes={vai(-1)} depois={vai(1)} />
      <dl className="quatro" aria-label="Resumo do mês">
        <div><dt>Saídas</dt><dd>{r ? emReais(r.saidas) : 'Sem registro'}</dd></div>
        <div><dt>{r && r.sobra < 0 ? 'Faltou' : 'Sobra'}</dt><dd className={r && r.sobra < 0 ? 'alerta' : ''}>{r ? emReais(Math.abs(r.sobra)) : 'Sem registro'}</dd></div>
        <div><dt>{r?.folga == null ? 'Cartão' : r.folga < 0 ? 'Cartão acima do teto' : 'Folga no cartão'}</dt><dd className={r?.folga != null && r.folga < 0 ? 'alerta' : ''}>{!r ? 'Sem registro' : r.folga === null ? 'Sem teto' : emReais(Math.abs(r.folga))}</dd></div>
        <div><dt>Reserva acumulada</dt><dd>{emReais(reservaAcumulada(d))}</dd></div>
      </dl>
      <p className="nota">{cobre === null ? 'Preencha um mês para saber quantos meses de despesas a reserva cobre.' : `A reserva cobre ${textoMeses(cobre)} de despesas.`}</p>
      <Secao titulo="Lançamentos do mês">
        <div className="dois">
          {CAMPOS.map(([c, nome]) => <Dinheiro key={mes + c} rotulo={nome} atual={f[c]} mudar={(v) => mudarMes(mes, c, v)} />)}
          <Dinheiro key={`${mes}teto`} rotulo="Teto do cartão" atual={f.teto} vazio={escrito(teto || null)} mudar={(v) => mudarMes(mes, 'teto', v)} />
        </div>
        <Texto rotulo="Nota do mês" dica="Salvo enquanto você digita." value={String(f.nota ?? '')} onChange={(e) => mudarMes(mes, 'nota', e.target.value)} />
      </Secao>
      <Grafico mes={mes} />
      <Fila />
    </>
  );
}
function Dinheiro({ rotulo, atual, vazio, mudar }: { rotulo: string; atual: unknown; vazio?: string; mudar: (v: number | null) => void }) {
  const [t, setT] = useState<string | null>(null);
  return <Entrada rotulo={rotulo} inputMode="decimal" placeholder={vazio || '0,00'} value={t ?? escrito(atual)} onBlur={() => setT(null)}
    onFocus={() => setT(escrito(atual))}
    onChange={(e) => { setT(e.target.value); mudar(/\d/.test(e.target.value) ? Math.abs(numero(e.target.value)) : null); }} />;
}
/** Arredonda o topo da escala para um número limpo. */
const topo = (n: number) => { const p = 10 ** Math.floor(Math.log10(n)); return [1, 2, 3, 4, 5, 6, 8, 10].map((x) => x * p).find((x) => x >= n)!; };
function Grafico({ mes }: { mes: string }) {
  const d = useDados(), l = MESES.map((m) => ({ m, x: mesFinanceiro(d, m) })), sel = l.find((y) => y.m === mes)!.x;
  const max = Math.max(0, ...l.flatMap(({ x }) => (x ? [x.renda, x.saidas] : [])));
  if (!max) return <Secao titulo="Renda e saídas no ano"><Vazio>O gráfico aparece depois do primeiro mês preenchido.</Vazio></Secao>;
  const t = topo(max);
  return (
    <Secao titulo="Renda e saídas no ano">
      <p className="legenda"><span><i className="renda" />Renda{sel && ` ${emReais(sel.renda)}`}</span><span><i className="saida" />Saídas{sel && ` ${emReais(sel.saidas)}`}</span></p>
      <p className="nota">{sel ? `Valores de ${nomeMes(mes).toLowerCase()}. Toque em outro mês para ver o dele.` : `Sem registro em ${nomeMes(mes).toLowerCase()}. Toque em um mês para vê-lo.`}</p>
      <div className="grafico">
        <small className="teto-eixo">R$ {emNumero(t)}</small>
        <div className="colunas-mes" role="img" aria-label="Renda e saídas por mês. Os valores estão na tabela abaixo.">
          {l.map(({ m, x }) => <div key={m} className={m === mes ? 'sel' : ''} title={x ? `${nomeMes(m)}: renda ${emReais(x.renda)}, saídas ${emReais(x.saidas)}` : `${nomeMes(m)}: sem registro`} onClick={() => ir(`/financas/${m}`)}>{x && <><i className="renda" style={{ height: `${(x.renda / t) * 100}%` }} /><i className="saida" style={{ height: `${(x.saidas / t) * 100}%` }} /></>}</div>)}
        </div>
        <div className="eixo" aria-hidden="true">{l.map(({ m }) => (m === mes ? <b key={m}>{curto(m)[0].toUpperCase()}</b> : <span key={m}>{curto(m)[0].toUpperCase()}</span>))}</div>
      </div>
      <Dobra titulo="Ver em tabela">
        <table><thead><tr><th scope="col">Mês</th><th scope="col">Renda</th><th scope="col">Saídas</th><th scope="col">Guardado</th></tr></thead>
          <tbody>{l.filter(({ x }) => x).map(({ m, x }) => <tr key={m}><th scope="row">{curto(m)}</th>{[x!.renda, x!.saidas, x!.guardado].map((n, j) => <td key={j}>{n.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td>)}</tr>)}</tbody></table>
      </Dobra>
    </Secao>
  );
}
function Fila() {
  const d = useDados();
  useHoje(); // atualiza a tela na virada do dia
  const agora = Date.now(), l = compras(d).map((c, i) => ({ c, i }));
  const [aberta, setAberta] = useState<{ c: Compra; i: number | null } | null>(null);
  const espera = l.filter((x) => !x.c.res).sort((a, b) => liberaEm(a.c) - liberaEm(b.c)), decididas = l.filter((x) => x.c.res).reverse(), desistido = valorDesistido(compras(d));
  const quando = (c: Compra) => new Date(liberaEm(c)).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }).replace(',', ', às');
  return (
    <Secao titulo="Fila de compras" lado={<button type="button" className="texto" onClick={() => setAberta({ c: { id: novoId('w'), texto: '', valor: 0, t: Date.now() }, i: null })}>Incluir</button>}>
      <p className="nota">Até R$ 500,00, espera de 48 horas. Acima disso, 7 dias.</p>
      {!espera.length && <Vazio>Nenhuma compra em espera.</Vazio>}
      <ul className="lista">{espera.map(({ c, i }) => (
        <li key={c.id ?? i} className="linha compra">
          <button type="button" className="abrir" aria-label={`Editar: ${c.texto}`} onClick={() => setAberta({ c, i })}><span className="corpo">{c.texto}<small>{agora < liberaEm(c) ? `Liberada em ${quando(c)}` : 'Prazo cumprido. A decisão é sua.'}</small></span><span className="valor">{emReais(numero(c.valor))}</span></button>
          <div className="acoes"><button type="button" className="texto" aria-label={`Desisti: ${c.texto}`} onClick={() => decidirCompra(i, 'Desisti')}>Desisti</button>{agora >= liberaEm(c) && <button type="button" className="texto" aria-label={`Comprei: ${c.texto}`} onClick={() => decidirCompra(i, 'Comprei')}>Comprei</button>}</div>
        </li>))}</ul>
      {desistido > 0 && <p className="quadro">{emReais(desistido)} em compras das quais você desistiu.</p>}
      {decididas.length > 0 && <Dobra titulo="Decididas" valor={decididas.length}><ul className="lista">{decididas.map(({ c, i }) => <li key={c.id ?? i} className="linha correcao"><span className="corpo">{c.texto}<small>{c.res}, {emReais(numero(c.valor))}</small></span><button type="button" className="texto" aria-label={`Reabrir: ${c.texto}`} onClick={() => reabrirCompra(i)}>Reabrir</button></li>)}</ul></Dobra>}
      {aberta && <CompraFolha {...aberta} fechar={() => setAberta(null)} />}
    </Secao>
  );
}
function CompraFolha({ c, i, fechar }: { c: Compra; i: number | null; fechar: () => void }) {
  const [texto, setTexto] = useState(c.texto), [preco, setPreco] = useState(escrito(c.valor || null)), [erro, setErro] = useState('');
  function salvar() {
    if (!texto.trim() || numero(preco) <= 0) return setErro('Informe o item e o valor.');
    salvarCompra(i, { ...c, texto: texto.trim(), valor: numero(preco), ...(i === null ? { t: Date.now() } : {}) });
    fechar();
  }
  return (
    <Folha titulo={i === null ? 'Incluir na fila' : 'Editar compra'} onFechar={fechar} onSalvar={salvar} sujo={texto !== c.texto || numero(preco) !== numero(c.valor)}
      perigo={i !== null && <button type="button" className="botao claro" onClick={() => { excluirCompra(i); fechar(); }}>Excluir</button>}>
      <Entrada rotulo="Item" value={texto} onChange={(e) => { setTexto(e.target.value); setErro(''); }} />
      <Entrada rotulo="Valor total" dica="O preço inteiro, sem dividir em parcelas." inputMode="decimal" value={preco} onChange={(e) => { setPreco(e.target.value); setErro(''); }} />
      {erro && <p className="erro" role="alert">{erro}</p>}
    </Folha>
  );
}
