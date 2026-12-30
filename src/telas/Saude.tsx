import { useState } from 'react';
import { excluirConsulta, mudarSaude, novoId, salvarConsulta } from '../nucleo/acoes';
import { dataCompleta, dataLonga, mesDe, somarDias } from '../nucleo/datas';
import { useDados } from '../nucleo/loja';
import { consultas, valor, type Consulta } from '../nucleo/tipos';
import { Folha } from '../ui/Folha';
import { useHoje } from '../ui/hoje';
import { Entrada, Marcar, Navegar, Secao, Segmentos, Vazio } from '../ui/elementos';

const NOTAS = [1, 2, 3, 4, 5].map((n) => [String(n), String(n)] as const);
const PERGUNTAS = [
  ['mov', 'Movimento', [['sim', 'Houve'], ['nao', 'Não houve']]], ['sono', 'Sono', [['ruim', 'Ruim'], ['regular', 'Regular'], ['bom', 'Bom']]],
  ['energia', 'Energia, de 1 a 5', NOTAS], ['humor', 'Humor, de 1 a 5', NOTAS],
] as const;

export function Saude() {
  const d = useDados(), hoje = useHoje();
  const [escolhido, setDia] = useState(hoje);
  const dia = escolhido > hoje ? hoje : escolhido;
  const r = valor<Record<string, Record<string, unknown>>>(d, `sau-${mesDe(dia)}`, {})[dia.slice(8)] ?? {};
  const [aberta, setAberta] = useState<Consulta | null>(null);
  const l = [...consultas(d)].sort((a, b) => Number(a.feito) - Number(b.feito) || (a.data || '9').localeCompare(b.data || '9'));
  return (
    <>
      <header><h1>Saúde</h1></header>
      <Navegar titulo={dia === hoje ? 'Hoje' : dataLonga(dia)} antes={() => setDia(somarDias(dia, -1))} depois={dia < hoje ? () => setDia(somarDias(dia, 1)) : undefined} />
      <p className="nota">O registro é opcional. Toque de novo para limpar uma resposta.</p>
      {PERGUNTAS.map(([k, nome, op]) => {
        const atual = r[k] === '1' || r[k] === true ? 'sim' : r[k] == null ? undefined : String(r[k]);
        return <div key={k} className="pergunta"><p>{nome}</p><Segmentos<string> rotulo={nome} valor={atual} opcoes={op} mudar={(v) => mudarSaude(dia, k, v === atual ? null : op === NOTAS ? Number(v) : v)} /></div>;
      })}
      <Secao titulo="Consultas e exames" lado={<button type="button" className="texto" onClick={() => setAberta({ id: novoId('c'), texto: '', data: '', feito: false })}>Incluir</button>}>
        {l.length ? <ul className="lista">{l.map((c) => <Marcar key={c.id} marcado={!!c.feito} titulo={c.texto} detalhe={c.data ? dataCompleta(c.data) : 'Sem data marcada'} aoMarcar={() => salvarConsulta({ ...c, feito: !c.feito })} aoAbrir={() => setAberta(c)} />)}</ul> : <Vazio>Nenhuma consulta ou exame na lista.</Vazio>}
      </Secao>
      {aberta && <ConsultaFolha key={aberta.id} c={aberta} existe={l.some((x) => x.id === aberta.id)} fechar={() => setAberta(null)} />}
    </>
  );
}
function ConsultaFolha({ c, existe, fechar }: { c: Consulta; existe: boolean; fechar: () => void }) {
  const [x, setX] = useState(c), [erro, setErro] = useState('');
  return (
    <Folha titulo={existe ? 'Editar' : 'Consulta ou exame'} onFechar={fechar} sujo={x !== c} onSalvar={() => { if (!x.texto.trim()) return setErro('Informe a consulta ou o exame.'); salvarConsulta({ ...x, texto: x.texto.trim() }); fechar(); }}
      perigo={existe && <button type="button" className="botao claro" onClick={() => { excluirConsulta(c.id); fechar(); }}>Excluir</button>}>
      <Entrada rotulo="Consulta ou exame" value={x.texto} erro={erro} onChange={(e) => { setX({ ...x, texto: e.target.value }); setErro(''); }} />
      <Entrada rotulo="Data" type="date" value={x.data} onChange={(e) => setX({ ...x, data: e.target.value })} />
    </Folha>
  );
}
