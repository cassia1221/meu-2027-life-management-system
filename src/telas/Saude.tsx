import { Plus } from 'lucide-react';
import { useState } from 'react';
import { alternarConsulta, excluirConsulta, mudarSaude, novoId, salvarConsulta } from '../nucleo/acoes';
import { dataCompleta, dataLonga, mesDe, nomeDiaSemana, somarDias } from '../nucleo/datas';
import { useDados } from '../nucleo/loja';
import { consultas, ligado, numero, valor, type Consulta, type Dados, type RegistroSaude } from '../nucleo/tipos';
import { Folha } from '../ui/Folha';
import { Entrada, Marcador, Secao, Vazio } from '../ui/pecas';
import { useHoje } from '../ui/hoje';
import { Navegar } from './Agenda';

const ESCALAS = [['sono', 'Qualidade do sono', 'Muito ruim', 'Muito boa'], ['energia', 'Energia', 'Muito baixa', 'Muito alta'], ['humor', 'Humor', 'Muito baixo', 'Muito bom']] as const;
const registro = (d: Dados, dia: string) => valor<Record<string, RegistroSaude>>(d, `sau-${mesDe(dia)}`, {})[dia.slice(8)] ?? {};

export function Saude() {
  const d = useDados();
  const hoje = useHoje();
  const [escolhido, setDia] = useState<string | null>(null);
  const [edita, setEdita] = useState<Consulta | null>(null);
  const dia = escolhido ?? hoje;
  const r = registro(d, dia);
  const sete = Array.from({ length: 7 }, (_, i) => somarDias(hoje, i - 6)).map((x) => ({ x, r: registro(d, x) }));
  const temAlgo = sete.some((s) => Object.keys(s.r).length);
  const lista = [...consultas(d)].sort((a, b) => Number(a.feito) - Number(b.feito) || (a.data || '9').localeCompare(b.data || '9'));
  const mudarDia = (n: number) => { const x = somarDias(dia, n); setDia(x >= hoje ? null : x); };
  return (
    <>
      <header className="titulo"><h1>Saúde</h1></header>
      <div className="conteudo estreito">
        <Navegar titulo={dataLonga(dia)} sub={dia === hoje ? 'Hoje' : undefined} antes={() => mudarDia(-1)} depois={() => mudarDia(1)} fim={dia === hoje} />
        <div className="saude-dia">
          <Marcador marcado={ligado(r.mov)} onClick={() => mudarSaude(dia, 'mov', ligado(r.mov) ? '' : '1')}>Houve movimento</Marcador>
          {ESCALAS.map(([c, nome, um, cinco]) => (
            <fieldset key={c} className="escala">
              <legend>{nome}</legend>
              <div>{[1, 2, 3, 4, 5].map((n) => <button type="button" key={n} aria-pressed={numero(r[c]) === n} aria-label={`${nome}: ${n}`} onClick={() => mudarSaude(dia, c, numero(r[c]) === n ? '' : n)}>{n}</button>)}</div>
              <p className="legenda" aria-hidden="true"><span>{um}</span><span>{cinco}</span></p>
            </fieldset>
          ))}
          <p className="legenda">Tudo é opcional. Toque de novo em um número para limpar.</p>
        </div>
        <Secao titulo="Últimos sete dias">
          {!temAlgo ? <Vazio>Nenhum registro nos últimos sete dias.</Vazio> : (
            <table className="quadro">
              <thead><tr><td />{sete.map(({ x }) => <th key={x} scope="col" className={x === hoje ? 'e-hoje' : ''} aria-label={dataLonga(x)}>{nomeDiaSemana(x).charAt(0)}<br />{Number(x.slice(8))}</th>)}</tr></thead>
              <tbody>
                {([['sono', 'Sono'], ['energia', 'Energia'], ['humor', 'Humor']] as const).map(([c, n]) => <tr key={c}><th scope="row">{n}</th>{sete.map((s) => <td key={s.x}>{numero(s.r[c]) || ''}</td>)}</tr>)}
                <tr><th scope="row">Movimento</th>{sete.map((s) => <td key={s.x}>{ligado(s.r.mov) ? 'sim' : ''}</td>)}</tr>
              </tbody>
            </table>
          )}
        </Secao>
        <Secao titulo="Consultas e exames" acao={<button type="button" className="icone" aria-label="Nova consulta ou exame" onClick={() => setEdita({ id: novoId('c'), texto: '', data: '', feito: false })}><Plus /></button>}>
          {!lista.length && <Vazio>Nenhuma consulta ou exame.</Vazio>}
          <ul className="lista">{lista.map((c) => (
            <li key={c.id} className={'linha' + (c.feito ? ' feita' : '')}>
              <Marcador redondo marcado={!!c.feito} rotulo={`Realizada: ${c.texto}`} onClick={() => alternarConsulta(c.id)} />
              <button type="button" className="linha-texto" onClick={() => setEdita(c)}><span>{c.texto}</span><small>{c.data ? dataCompleta(c.data) : 'Sem data marcada'}</small></button>
            </li>
          ))}</ul>
        </Secao>
      </div>
      {edita && <ConsultaFolha key={edita.id} c={edita} onFechar={() => setEdita(null)} />}
    </>
  );
}
function ConsultaFolha({ c, onFechar }: { c: Consulta; onFechar: () => void }) {
  const [x, setX] = useState(c);
  const [erro, setErro] = useState('');
  return (
    <Folha titulo={c.texto ? 'Editar consulta ou exame' : 'Nova consulta ou exame'} onFechar={onFechar} sujo={x !== c}
      onSalvar={() => { if (!x.texto.trim()) return setErro('Escreva qual é a consulta ou o exame.'); salvarConsulta({ ...x, texto: x.texto.trim() }); onFechar(); }}
      perigo={!!c.texto && <button type="button" className="botao claro" onClick={() => { excluirConsulta(c.id); onFechar(); }}>Excluir</button>}>
      <Entrada rotulo="Consulta ou exame" value={x.texto} erro={erro} onChange={(e) => { setX({ ...x, texto: e.target.value }); setErro(''); }} />
      <Entrada rotulo="Data" type="date" value={x.data} dica="Opcional." onChange={(e) => setX({ ...x, data: e.target.value })} />
    </Folha>
  );
}
