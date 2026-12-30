import { Plus } from 'lucide-react';
import { useEffect, useState } from 'react';
import { decidirCompra, excluirCompra, mudarFin, novoId, reabrirCompra, salvarCompra } from '../nucleo/acoes';
import { MESES, liberaEm, podeComprar, reservaAte, resumoMes, tetoDoMes, valorDesistido } from '../nucleo/calculos';
import { ANO, dataCurta, deDate, mesDe, nomeMes, trimestreDe } from '../nucleo/datas';
import { useDados } from '../nucleo/loja';
import { cfg, compras, emReais, numero, valor, type Compra, type Dados } from '../nucleo/tipos';
import { Dinheiro } from '../ui/Dinheiro';
import { Folha } from '../ui/Folha';
import { Campo, Entrada, Secao, Vazio } from '../ui/pecas';
import { useHoje } from '../ui/hoje';
import { ir } from '../ui/rota';
import { Navegar } from './Agenda';

export function Financas({ arg }: { arg?: string }) {
  const d = useDados();
  const atual = mesDe(useHoje());
  const mes = arg && MESES.includes(arg) ? arg : MESES.includes(atual) ? atual : atual < ANO ? MESES[0] : MESES[11];
  const f = valor<Record<string, unknown>>(d, `fin-${mes}`, {});
  const r = resumoMes(d, mes);
  const i = MESES.indexOf(mes);
  const padrao = numero(cfg(d).tetos?.[String(trimestreDe(mes + '-01'))]);
  const ver = (n: number) => { if (MESES[i + n]) ir(`/financas/${MESES[i + n]}`); };
  const campo = (rotulo: string, c: string) => <Dinheiro key={mes + c} rotulo={rotulo} valor={f[c]} mudar={(v) => mudarFin(mes, c, v)} />;
  return (
    <>
      <header className="titulo"><h1>Finanças</h1></header>
      <div className="conteudo estreito">
        <Navegar titulo={nomeMes(mes)} antes={() => ver(-1)} depois={() => ver(1)} inicio={i === 0} fim={i === 11} />
        <dl className="numeros quatro" aria-label="Resumo do mês">
          <Numero nome="Saídas" v={r?.saidas} />
          <Numero nome="Sobra" v={r?.sobra} nota={r ? (r.sobra < 0 ? 'Saiu mais do que entrou' : r.guardado ? 'Já descontado o valor guardado' : undefined) : undefined} alerta={!!r && r.sobra < 0} />
          <Numero nome={r?.folga != null && r.folga < 0 ? 'Cartão acima do teto' : 'Folga no cartão'} v={r?.folga == null ? undefined : Math.abs(r.folga)} vazio={r && !r.teto ? 'Sem teto' : 'Sem fatura'}
            nota={tetoDoMes(d, mes) ? `Teto de ${emReais(tetoDoMes(d, mes))}` : undefined} alerta={r?.folga != null && r.folga < 0} />
          <Numero nome="Reserva acumulada" v={reservaAte(d, mes)} nota={`Até ${nomeMes(mes).split(' ')[0].toLowerCase()}`} />
        </dl>
        <Secao titulo="Lançamentos do mês">
          <div className="campos">
            {campo('Renda líquida', 'renda')}
            {campo('Financiamentos e fixos', 'fixos')}
            {campo('Fatura do cartão', 'cartao')}
            {campo('Outros gastos', 'outros')}
            {campo('Valor guardado', 'reserva')}
            <Dinheiro key={mes + 'teto'} rotulo="Teto do cartão" valor={f.teto} mudar={(v) => mudarFin(mes, 'teto', v)} placeholder={padrao ? padrao.toLocaleString('pt-BR') : ''} dica={padrao ? 'Vazio usa o do trimestre.' : undefined} />
          </div>
        </Secao>
        <Campo rotulo="Nota do mês" dica="Tudo nesta tela é salvo enquanto você digita.">
          {(a) => <textarea {...a} rows={2} value={String(f.nota ?? '')} onChange={(e) => mudarFin(mes, 'nota', e.target.value)} />}
        </Campo>
        <Fila d={d} />
        <Grafico d={d} mes={mes} />
      </div>
    </>
  );
}
function Numero({ nome, v, nota, vazio = 'Sem lançamento', alerta }: { nome: string; v?: number; nota?: string; vazio?: string; alerta?: boolean }) {
  return <div className={alerta ? 'alerta' : ''}><dt>{nome}</dt><dd className="valor">{v === undefined ? <span className="sem">{vazio}</span> : emReais(v)}{nota && <small>{nota}</small>}</dd></div>;
}

/* Gráfico anual. Tocar em um mês abre o mês; a tabela traz os mesmos valores. */
const curto = (n: number) => (n >= 1000 ? `${(n / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} mil` : String(n));
function topo(n: number) {
  const p = 10 ** Math.floor(Math.log10(Math.max(n, 1)));
  return [1, 2, 4, 6, 8, 10].map((x) => x * p).find((x) => x >= n)!;
}
function Grafico({ d, mes }: { d: Dados; mes: string }) {
  const [foco, setFoco] = useState<string | null>(null);
  const l = MESES.map((m) => ({ m, r: resumoMes(d, m) }));
  const com = l.filter((x) => x.r);
  const max = topo(Math.max(...com.flatMap((x) => [x.r!.renda, x.r!.saidas]), 1));
  const visto = l.find((x) => x.m === (foco ?? mes))!;
  return (
    <Secao titulo="Renda e saídas no ano">
      {!com.length ? <Vazio>O gráfico aparece depois do primeiro mês lançado.</Vazio> : (
        <>
          <p className="legenda">{nomeMes(visto.m)}: {visto.r ? `renda de ${emReais(visto.r.renda)} e saídas de ${emReais(visto.r.saidas)}.` : 'sem lançamento.'}</p>
          <p className="legenda-g"><span>Renda</span><span>Saídas</span></p>
          <div className="grafico" aria-hidden="true">
            <div className="eixo">{[0, max / 2, max].map((v) => <span key={v} style={{ bottom: `${(v / max) * 100}%` }}>{curto(v)}</span>)}</div>
            <div className="plot" onPointerLeave={() => setFoco(null)}>
              {l.map(({ m, r }) => (
                <div key={m} className={'coluna' + (m === mes ? ' sel' : '')} onPointerEnter={(e) => { if (e.pointerType === 'mouse') setFoco(m); }} onClick={() => ir(`/financas/${m}`)}>
                  <div>{r && <><i style={{ height: `${(r.renda / max) * 100}%` }} /><i style={{ height: `${(r.saidas / max) * 100}%` }} /></>}</div>
                  <span>{nomeMes(m).charAt(0)}</span>
                </div>
              ))}
            </div>
          </div>
          <details>
            <summary>Ver em tabela</summary>
            <table>
              <thead><tr><th scope="col">Mês</th><th scope="col">Renda</th><th scope="col">Saídas</th></tr></thead>
              <tbody>{com.map(({ m, r }) => <tr key={m}><th scope="row">{nomeMes(m).split(' ')[0]}</th><td>{emReais(r!.renda)}</td><td>{emReais(r!.saidas)}</td></tr>)}</tbody>
            </table>
          </details>
        </>
      )}
    </Secao>
  );
}

/* Fila de compras */
function useAgora() {
  const [n, setN] = useState(Date.now);
  useEffect(() => {
    const f = () => setN(Date.now());
    const i = setInterval(f, 30000);
    document.addEventListener('visibilitychange', f);
    return () => { clearInterval(i); document.removeEventListener('visibilitychange', f); };
  }, []);
  return n;
}
const quando = (ms: number) => { const x = new Date(ms); return `${dataCurta(deDate(x))}, às ${x.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`; };
function Fila({ d }: { d: Dados }) {
  const agora = useAgora();
  const [edita, setEdita] = useState<{ i: number | null; c: Compra } | null>(null);
  const todas = compras(d).map((c, i) => ({ c, i }));
  const espera = todas.filter((x) => !x.c.res).sort((a, b) => liberaEm(a.c) - liberaEm(b.c));
  const decididas = todas.filter((x) => x.c.res).sort((a, b) => (b.c.resEm ?? b.c.t) - (a.c.resEm ?? a.c.t));
  const desistido = valorDesistido(compras(d));
  return (
    <Secao titulo="Fila de compras" acao={<button type="button" className="icone" aria-label="Nova compra na fila" onClick={() => setEdita({ i: null, c: { id: novoId('w'), texto: '', valor: 0, t: Date.now() } })}><Plus /></button>}>
      <p className="legenda">Até R$ 500,00, espera de 48 horas. Acima disso, 7 dias.</p>
      {desistido > 0 && <p className="nota fila-soma">Desistências somam {emReais(desistido)}.</p>}
      {!espera.length && <Vazio>Nenhuma compra em espera.</Vazio>}
      <ul className="lista">
        {espera.map(({ c, i }) => {
          const livre = podeComprar(c, agora);
          return (
            <li key={c.id ?? i} className="compra">
              <button type="button" className="linha-texto" onClick={() => setEdita({ i, c })}><span>{c.texto}</span><small>{emReais(numero(c.valor))} · {livre ? 'Prazo cumprido' : `Espera até ${quando(liberaEm(c))}`}</small></button>
              <div className="acoes">
                <button type="button" className="botao mini" aria-label={`Desisti: ${c.texto}`} onClick={() => decidirCompra(i, 'Desisti')}>Desisti</button>
                {livre && <button type="button" className="botao mini" aria-label={`Comprei: ${c.texto}`} onClick={() => decidirCompra(i, 'Comprei')}>Comprei</button>}
              </div>
            </li>
          );
        })}
      </ul>
      {decididas.length > 0 && (
        <details>
          <summary>Decididas ({decididas.length})</summary>
          <ul className="lista">{decididas.map(({ c, i }) => (
            <li key={c.id ?? i} className="linha"><span className="linha-texto"><span>{c.texto}</span><small>{c.res} · {emReais(numero(c.valor))}</small></span>
              <button type="button" className="botao mini" aria-label={`Reabrir: ${c.texto}`} onClick={() => reabrirCompra(i)}>Reabrir</button></li>
          ))}</ul>
        </details>
      )}
      {edita && <CompraFolha {...edita} onFechar={() => setEdita(null)} />}
    </Secao>
  );
}
function CompraFolha({ i, c, onFechar }: { i: number | null; c: Compra; onFechar: () => void }) {
  const [x, setX] = useState(c);
  const [erro, setErro] = useState<{ texto?: string; valor?: string }>({});
  return (
    <Folha titulo={i === null ? 'Nova compra na fila' : 'Editar compra'} onFechar={onFechar} sujo={x !== c}
      onSalvar={() => {
        const e = { texto: x.texto.trim() ? undefined : 'Escreva o que você quer comprar.', valor: numero(x.valor) > 0 ? undefined : 'Informe o valor.' };
        if (e.texto || e.valor) return setErro(e);
        // A espera conta de quando a compra entra na fila, não de quando a folha abriu.
        salvarCompra(i, { ...x, texto: x.texto.trim(), ...(i === null ? { t: Date.now() } : {}) });
        onFechar();
      }}
      perigo={i !== null && <button type="button" className="botao claro" onClick={() => { excluirCompra(i); onFechar(); }}>Excluir</button>}>
      <Entrada rotulo="O que comprar" value={x.texto} erro={erro.texto} onChange={(e) => { setX({ ...x, texto: e.target.value }); setErro({}); }} />
      <Dinheiro rotulo="Valor" valor={x.valor || null} mudar={(n) => { setX({ ...x, valor: n ?? 0 }); setErro({}); }} />
      {erro.valor && <p className="erro" role="alert">{erro.valor}</p>}
      {numero(x.valor) > 0 && <p className="nota">Espera de {numero(x.valor) <= 500 ? '48 horas' : '7 dias'}{i === null ? '.' : `, até ${quando(liberaEm(x))}.`}</p>}
    </Folha>
  );
}
