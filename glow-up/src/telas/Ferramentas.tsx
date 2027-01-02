import { useState, type ReactNode } from 'react';
import { avisar } from '../../../src/nucleo/avisos';
import { dataCompleta, dataCurta, dataLonga, diasDaSemana, hojeLocal, nomeMes, segundaDe, somarDias, somarMeses } from '../../../src/nucleo/datas';
import { useHoje } from '../../../src/ui/hoje';
import { ir } from '../../../src/ui/rota';
import { gerarIcs } from '../../../menos-feed/src/nucleo/ics';
import { grupos } from '../conteudo';
import { ler as lerCores, PALETAS, PARES } from '../conteudo/cores';
import { excluir, salvar, useEstado } from '../nucleo/loja';
import { analisar, sugerir } from '../nucleo/looks';
import { alertas, ATIVOS, FUNCOES_PELE, ordenar, vence } from '../nucleo/pele';
import { formato } from '../nucleo/rosto';
import { passosDe } from '../nucleo/texto';
import { DIAS, DIMENSOES, ITENS_PADRAO, MOMENTOS, novoId, OCASIOES, PECAS, porDia, TEMAS_FOTO, todos, um, type Estado, type Mapa } from '../nucleo/tipos';
import { Cadastro, EscolherFoto, entregar, Foto, numero, reais, TextoAuto, type Campo } from '../ui/comum';
import { ROSTO } from '../ui/Ilustra';

const opc = <T extends string>(atual: T, l: readonly (readonly [T, string])[], por: (v: T) => void, rotulo: string) => (
  <div className="fichas" role="group" aria-label={rotulo}>{l.map(([v, n]) => <button key={v} type="button" className="ficha botaozinho" aria-pressed={atual === v} onClick={() => por(v)}>{n}</button>)}</div>
);

/* Rosto */
function Medidas() {
  const m = um(useEstado(), 'rosto', 'eu') ?? { id: 'eu', testa: 0, macas: 0, mandibula: 0, comprimento: 0 };
  const [v, setV] = useState<Record<string, string>>({});
  const val = (k: keyof typeof m) => (v[k] !== undefined ? numero(v[k]) : Number(m[k]));
  const atual = { testa: val('testa'), macas: val('macas'), mandibula: val('mandibula'), comprimento: val('comprimento') }, f = formato(atual);
  const C: [keyof typeof atual, string, string][] = [['testa', 'Testa', 'No ponto mais largo, entre as têmporas'], ['macas', 'Maçãs', 'Da lateral de uma maçã à outra, abaixo do canto dos olhos'], ['mandibula', 'Mandíbula', 'Do ângulo de um lado ao ângulo do outro'], ['comprimento', 'Comprimento', 'Da linha do cabelo à ponta do queixo']];
  return (
    <>
      <p>Use fita métrica reta diante do espelho, ou meça na foto de frente com régua. A unidade não importa, desde que seja a mesma nas quatro.</p>
      <div className="duas">
        <svg viewBox="40 20 160 240" className="medidor" role="img" aria-label="Rosto com as quatro medidas"><path d={ROSTO} className="pe" />{([['testa', 78, 72, 168], ['macas', 150, 62, 178], ['mandibula', 204, 78, 162]] as const).map(([k, y, a, b]) => <path key={k} d={`M${a} ${y}H${b}`} className={`guia forte${atual[k] ? ' ok' : ''}`} />)}<path d="M120 36V244" className={`guia forte${atual.comprimento ? ' ok' : ''}`} /></svg>
        <div>{C.map(([k, n, d]) => <label key={k} className="campo"><span className="rotulo">{n}</span><small>{d}</small><input inputMode="decimal" value={v[k] ?? (m[k] ? String(m[k]).replace('.', ',') : '')} onChange={(e) => setV({ ...v, [k]: e.target.value })} onBlur={() => void salvar('rosto', { id: 'eu', ...atual })} /></label>)}</div>
      </div>
      {f ? <section className="resultado" aria-live="polite"><p className="selo">Tendência, não diagnóstico</p><h2>{f.nome}</h2><p>{f.porque}</p><p>{f.ideia}</p></section> : <p className="vazio">Preencha as quatro medidas para ver a tendência.</p>}
    </>
  );
}
/* Cores */
function Tecidos() {
  const e = useEstado(), resp = Object.fromEntries(todos(e, 'tecido').map((t) => [t.id, t.r])), n = PARES.filter((p) => resp[p.id]).length, r = lerCores(resp);
  return (
    <>
      <p>Faça com tecidos de verdade, junto à janela. As cores abaixo só mostram o que procurar. Marque o lado em que <strong>o rosto</strong> ficou mais descansado. O preparo está em <a href="#/guia/teste-luz-natural">Como fazer o teste</a>.</p>
      <ol className="pares">{PARES.map((p) => <li key={p.id}><div className="par" role="group" aria-label={`${p.a[0]} ou ${p.b[0]}`}>{([['a', p.a], ['b', p.b]] as const).map(([l, [nome, h]]) => <button key={l} type="button" aria-pressed={resp[p.id] === l} onClick={() => void salvar('tecido', { id: p.id, r: l })}><i style={{ background: h }} /><span>{nome}</span></button>)}</div><button type="button" className="ficha botaozinho" aria-pressed={resp[p.id] === 'igual'} onClick={() => void salvar('tecido', { id: p.id, r: 'igual' })}>Sem diferença</button></li>)}</ol>
      <section className="resultado"><p className="selo">{n} de {PARES.length} pares</p>{r.eixos.map((x) => <div key={x.eixo} className="eixo"><strong>{x.eixo[0].toUpperCase() + x.eixo.slice(1)}</strong><span>{x.texto}</span></div>)}
        {n === PARES.length && <p>{r.familias.length ? <>Famílias compatíveis com o que você viu: <strong>{r.familias.join(', ')}</strong>. Repita em outro dia antes de considerar firme.</> : 'O resultado ficou equilibrado e não aponta uma família. Isso é comum em peles neutras. Uma análise presencial ajuda.'}</p>}
        {n > 0 && <button type="button" className="botao claro" onClick={() => { const d = todos(e, 'tecido').map((t) => excluir('tecido', t.id)); avisar('Teste reiniciado.', () => d.forEach((f) => f())); }}>Recomeçar o teste</button>}
      </section>
    </>
  );
}
function Espelho() {
  const e = useEstado(), rostos = porDia(todos(e, 'foto').filter((f) => f.tema === 'Rosto')), [i, setI] = useState(0), [ladoALado, setL] = useState(true), par = PARES[i];
  const foto = rostos[0];
  return (
    <>
      <p>A tela não mede temperatura de pele, e a câmera altera as cores. Use para enxergar contraste e para ensaiar o olhar antes do teste com tecidos.</p>
      {!foto ? <p className="vazio">Escolha uma foto do rosto com luz de janela e sem filtro. Ela fica só neste aparelho.</p> : (
        <><div className={`espelho${ladoALado ? ' dois' : ''}`}>{(ladoALado ? [par.a, par.b] : [par.a]).map(([nome, h]) => <figure key={nome} style={{ background: h }}><img src={foto.url} alt="" /><figcaption>{nome}</figcaption></figure>)}</div>
          <div className="amostras" role="group" aria-label="Par de cores">{PARES.map((p, j) => <button key={p.id} type="button" aria-label={`${p.a[0]} e ${p.b[0]}`} aria-pressed={i === j} onClick={() => setI(j)}><i style={{ background: p.a[1] }} /><i style={{ background: p.b[1] }} /></button>)}</div>
          <label className="marcar"><input type="checkbox" checked={ladoALado} onChange={(x) => setL(x.target.checked)} /><span>Comparar lado a lado</span></label></>
      )}
      <div className="acoes"><EscolherFoto rotulo={foto ? 'Usar outra foto' : 'Escolher foto do rosto'} onFoto={(url) => void salvar('foto', { id: novoId(), url, tema: 'Rosto', dia: hojeLocal(), nota: '' })} /></div>
    </>
  );
}
const VEREDITOS: [string, string][] = [['favorece', 'Favorece'], ['neutra', 'Neutra'], ['apaga', 'Apaga']];
function Paletas() {
  const e = useEstado(), [id, setId] = useState(PALETAS[0].id), [cor, setCor] = useState<[string, string] | null>(null), p = PALETAS.find((x) => x.id === id)!;
  const v = Object.fromEntries(todos(e, 'cor').map((c) => [c.id, c.v])), boas = PALETAS.flatMap((x) => x.grupos.flatMap((g) => g[1])).filter(([, h], i, l) => v[h] === 'favorece' && l.findIndex((y) => y[1] === h) === i);
  return (
    <>
      <p>Nenhuma cartela está confirmada. Compare as vizinhas e toque em uma cor para registrar o que viu no tecido.</p>
      {opc(id, PALETAS.map((x) => [x.id, x.nome] as const), (x) => { setId(x); setCor(null); }, 'Cartela')}
      <p>{p.nota}</p>
      {cor && <section className="cor-aberta" aria-live="polite"><i style={{ background: cor[1] }} /><div><h2>{cor[0]}</h2>{opc(v[cor[1]] ?? '', VEREDITOS, (x) => { if (v[cor[1]] === x) excluir('cor', cor[1]); else void salvar('cor', { id: cor[1], v: x }); }, `Resultado de ${cor[0]}`)}</div></section>}
      {p.grupos.map(([g, cs]) => <section key={g}><h2>{g}</h2><div className="paleta">{cs.map(([n, h]) => <button key={n} type="button" aria-pressed={cor?.[1] === h} onClick={() => setCor([n, h])}><i style={{ background: h }} /><span>{n}</span>{v[h] && <small>{VEREDITOS.find((x) => x[0] === v[h])?.[1]}</small>}</button>)}</div></section>)}
      {boas.length > 0 && <section><h2>Confirmadas por você</h2><div className="paleta">{boas.map(([n, h]) => <button key={h} type="button" onClick={() => setCor([n, h])}><i style={{ background: h }} /><span>{n}</span></button>)}</div></section>}
    </>
  );
}
/* Cabelo */
const PERG: [string, string, string[]][] = [['couro', 'O couro cabeludo está com queda aumentada, dor ou descamação?', ['Não', 'Sim']], ['elastico', 'Molhado, um fio estica muito e não volta, ou arrebenta fácil?', ['Não', 'Sim']], ['toque', 'Como está o comprimento ao toque?', ['Macio', 'Áspero', 'Opaco e sem maciez']], ['peso', 'O cabelo está pesado ou oleoso?', ['Não', 'Sim']], ['ultima', 'Fez reconstrução nos últimos trinta dias?', ['Não', 'Sim']]];
function Tratamento() {
  const [r, setR] = useState<Record<string, string>>({}), pronto = PERG.every(([k]) => r[k]);
  const res: [string, string] | null = !pronto ? null
    : r.couro === 'Sim' ? ['Dermatologista antes da máscara', 'O problema está na raiz, e tratamento de fio não alcança. Use xampu suave e marque consulta. Fotografe a risca para mostrar.']
    : r.elastico === 'Sim' ? (r.ultima === 'Sim' ? ['Pausa na proteína', 'Já houve reconstrução neste mês. Insistir deixa o fio rígido. Condicione bem, suspenda calor e química e avalie um corte.'] : ['Reconstrução, uma vez', 'O fio perdeu resistência. Siga o tempo do rótulo, termine com condicionador e não repita antes de trinta dias.'])
    : r.peso === 'Sim' ? ['Limpeza, sem máscara', 'Há acúmulo. Lave com xampu de limpeza mais profunda, condicione só as pontas e deixe a máscara para a próxima semana.']
    : r.toque === 'Áspero' ? ['Nutrição', 'Aspereza e frizz pedem óleos e manteigas do meio às pontas, por cinco a dez minutos.']
    : r.toque === 'Macio' ? ['Nada além do condicionador', 'O fio está bem. Máscara agora só pesaria.'] : ['Hidratação', 'Falta maciez, não resistência. Use máscara com glicerina ou pantenol, por três a cinco minutos.'];
  return <>{PERG.map(([k, p, o]) => <fieldset key={k} className="campo"><legend className="rotulo">{p}</legend>{opc(r[k] ?? '', o.map((x) => [x, x] as const), (x) => setR({ ...r, [k]: x }), p)}</fieldset>)}{res && <section className="resultado" aria-live="polite"><h2>{res[0]}</h2><p>{res[1]}</p><a className="botao claro" href="#/guia/tratamento-capilar">Entender os tratamentos</a></section>}</>;
}
function Coloracoes() {
  const l = porDia(todos(useEstado(), 'coloracao')), hoje = useHoje();
  const prox = l[0]?.semanas ? somarDias(l[0].dia, l[0].semanas * 7) : null;
  return (
    <Cadastro tipo="coloracao" itens={l} rotuloNovo="Registrar coloração" tituloForm="Coloração" vazio="Depois do próximo salão, peça ao colorista a marca, a numeração e o oxidante, e guarde aqui."
      novo={() => ({ id: novoId(), dia: hoje, marca: '', numeracao: '', oxidante: '', profissional: '', semanas: 6, resultado: '', foto: '' })}
      linha={(c) => ({ titulo: [c.marca, c.numeracao].filter(Boolean).join(' ') || 'Coloração', sub: [dataCompleta(c.dia), c.oxidante && `oxidante ${c.oxidante}`, c.profissional].filter(Boolean).join(', '), foto: c.foto })}
      campos={[{ k: 'dia', r: 'Data', t: 'data', obrig: true }, { k: 'marca', r: 'Marca e linha', op: ['Schwarzkopf Igora', 'Wella Professionals', "L'Oréal Professionnel"], obrig: true }, { k: 'numeracao', r: 'Numeração aprovada pelo colorista', dica: 'Copie como está no tubo, inclusive proporção entre tons' }, { k: 'oxidante', r: 'Oxidante', dica: 'Volumes ou percentual' }, { k: 'profissional', r: 'Profissional' }, { k: 'semanas', r: 'Retoque em quantas semanas', t: 'numero' }, { k: 'resultado', r: 'Resultado', t: 'area', dica: 'Cor na raiz, nas pontas e como desbotou' }, { k: 'foto', r: 'Foto', t: 'foto', tema: 'Cabelo' }]}>
      {prox && <p className="resultado">{prox < hoje ? 'O retoque estava previsto para' : 'Próximo retoque previsto:'} <strong>{dataLonga(prox)}</strong></p>}
    </Cadastro>
  );
}
/* Produtos: pele, maquiagem e cabelo usam o mesmo cadastro */
const FUNCOES: Record<string, string[]> = { pele: FUNCOES_PELE, maquiagem: ['Primer', 'Base', 'Corretivo', 'Pó', 'Blush', 'Contorno ou bronzer', 'Iluminador', 'Sombra', 'Delineador ou lápis', 'Máscara', 'Sobrancelha', 'Batom', 'Pincel ou esponja'], cabelo: ['Xampu', 'Condicionador', 'Máscara', 'Protetor térmico', 'Creme sem enxágue', 'Mousse', 'Spray', 'Óleo ou sérum', 'Ferramenta'] };
function Produtos({ linha }: { linha: 'pele' | 'maquiagem' | 'cabelo' }) {
  const e = useEstado(), hoje = useHoje(), l = todos(e, 'produto').filter((p) => p.linha === linha).sort((a, b) => FUNCOES[linha].indexOf(a.funcao) - FUNCOES[linha].indexOf(b.funcao)), pele = linha === 'pele';
  const total = l.reduce((s, p) => s + p.preco, 0);
  const campos: Campo<Mapa['produto']>[] = [{ k: 'nome', r: 'Nome', obrig: true }, { k: 'marca', r: 'Marca' }, { k: 'funcao', r: 'Função', t: 'escolha', op: FUNCOES[linha], obrig: true }, ...(pele ? [{ k: 'periodo', r: 'Quando usa', t: 'escolha', op: ['Manhã', 'Noite', 'Manhã e noite'], obrig: true }, { k: 'ativos', r: 'Ativos que constam no rótulo', t: 'varios', op: ATIVOS }] as Campo<Mapa['produto']>[] : []),
    { k: 'composicao', r: linha === 'maquiagem' ? 'Cor ou tom, e composição se quiser' : 'Composição', t: 'area', dica: 'Copie do rótulo. O aplicativo não preenche composição por você' }, { k: 'frequencia', r: 'Frequência', dica: 'Por exemplo, duas noites por semana' }, { k: 'aberto', r: 'Data de abertura', t: 'data' }, { k: 'meses', r: 'Meses de validade após aberto', t: 'numero', dica: 'O número dentro do desenho do pote aberto' }, { k: 'preco', r: 'Preço', t: 'numero' }, { k: 'avaliacao', r: 'Avaliação', t: 'escolha', op: ['Recompraria', 'Serve', 'Não recompraria'] }, { k: 'obs', r: 'Observações', t: 'area' }];
  return (
    <Cadastro tipo="produto" itens={l} rotuloNovo="Cadastrar produto" tituloForm="Produto" campos={campos} vazio="Nenhum produto ainda. Comece pelos que você usa todos os dias."
      novo={() => ({ id: novoId(), linha, nome: '', marca: '', funcao: '', ativos: [], composicao: '', periodo: '', frequencia: '', preco: 0, aberto: '', meses: 0, avaliacao: '', obs: '' })}
      linha={(p) => { const v = vence(p); return { titulo: p.nome, sub: [p.funcao, p.marca, p.periodo, p.avaliacao].filter(Boolean).join(', '), alerta: v ? (v < hoje ? `Venceu em ${dataCompleta(v)}` : v <= somarDias(hoje, 30) ? `Vence em ${dataCompleta(v)}` : undefined) : undefined }; }}>
      {pele && l.length > 0 && <a className="botao claro" href="#/a/pele/ordem">Ver na ordem de uso</a>}{total > 0 && <p className="nota">{l.length} itens, {reais(total)} no total.</p>}
    </Cadastro>
  );
}
function Ordem() {
  const e = useEstado(), ps = todos(e, 'produto').filter((p) => p.linha === 'pele'), av = alertas(ps, um(e, 'perfil', 'eu')?.cuidado ?? '');
  if (!ps.length) return <><p className="vazio">Cadastre os produtos que você já tem, e a ordem aparece aqui.</p><a className="botao" href="#/a/pele/produtos">Cadastrar produtos</a></>;
  return <>{av.length > 0 && <section className="atencao"><strong>Ajustes sugeridos</strong><ul className="pontos">{av.map((a) => <li key={a}>{a}</li>)}</ul></section>}{(['Manhã', 'Noite'] as const).map((t) => { const l = ordenar(ps, t); return <section key={t}><h2>{t}</h2>{l.length ? <ol className="passos">{l.map((p) => <li key={p.id}><span><strong>{p.nome}</strong><small>{[p.funcao, p.frequencia, p.ativos.join(', ')].filter(Boolean).join('. ')}</small></span></li>)}</ol> : <p className="vazio">Nenhum produto marcado para este turno.</p>}</section>; })}<p className="nota">A ordem segue a função informada. Se o rótulo ou o dermatologista indicar outra, siga a deles.</p></>;
}
/* Guarda-roupa */
export function Composicao({ pecas }: { pecas: Mapa['peca'][] }) {
  return <ul className="composicao">{pecas.map((p) => <li key={p.id}>{p.foto ? <Foto id={p.foto} alt="" /> : <i style={{ background: p.cor }} />}<span>{p.nome}</span></li>)}</ul>;
}
function GuardaRoupa() {
  const e = useEstado(), [cat, setCat] = useState('Tudo'), todas = todos(e, 'peca'), cats = PECAS.filter((c) => todas.some((p) => p.categoria === c));
  const l = todas.filter((p) => cat === 'Tudo' || p.categoria === cat).sort((a, b) => PECAS.indexOf(a.categoria as never) - PECAS.indexOf(b.categoria as never)), usos = (id: string) => todos(e, 'look').filter((k) => k.pecas.includes(id)).length;
  return (
    <Cadastro tipo="peca" itens={l} rotuloNovo="Cadastrar peça" tituloForm="Peça" vazio="Cadastre dez peças que você usa sempre: três de cima, três de baixo, um vestido, um blazer, um sapato e uma bolsa. Já é o bastante para receber sugestões."
      novo={() => ({ id: novoId(), nome: '', categoria: cat === 'Tudo' ? '' : cat, cor: '#4b2e20', tecido: '', marca: '', tamanho: '', preco: 0, ocasioes: [], foto: '', obs: '' })}
      linha={(p) => ({ titulo: p.nome, sub: [p.categoria, p.tecido, p.ocasioes.join(', '), usos(p.id) ? `em ${usos(p.id)} look${usos(p.id) > 1 ? 's' : ''}` : ''].filter(Boolean).join('. '), foto: p.foto, cor: p.cor, alerta: p.ocasioes.length ? undefined : 'Sem ocasião marcada: não entra nas sugestões' })}
      campos={[{ k: 'foto', r: 'Foto', t: 'foto', tema: 'Look' }, { k: 'nome', r: 'Nome', obrig: true, dica: 'Por exemplo, calça reta marrom' }, { k: 'categoria', r: 'Categoria', t: 'escolha', op: PECAS, obrig: true }, { k: 'cor', r: 'Cor predominante', t: 'cor' }, { k: 'ocasioes', r: 'Ocasiões', t: 'varios', op: OCASIOES }, { k: 'tecido', r: 'Tecido' }, { k: 'marca', r: 'Marca' }, { k: 'tamanho', r: 'Tamanho' }, { k: 'preco', r: 'Preço', t: 'numero' }, { k: 'obs', r: 'Observações', t: 'area', dica: 'Ajustes a fazer, peças com que combina' }]}>
      {cats.length > 1 && opc(cat, ['Tudo', ...cats].map((c) => [c, c] as const), setCat, 'Categoria')}
      {todas.length > 0 && <p className="nota">{todas.length} peças. {reais(todas.reduce((s, p) => s + p.preco, 0))} registrados.</p>}
    </Cadastro>
  );
}
const guardarLook = (pecas: string[], ocasiao: string, nome: string) => salvar('look', { id: novoId(), nome: nome || `Look para ${ocasiao.toLowerCase()}`, pecas, ocasiao, obs: '', dias: [] });
function Vestir({ arg }: { arg: string }) {
  const e = useEstado(), oc = (OCASIOES as readonly string[]).includes(arg) ? arg : 'Gabinete', pecas = todos(e, 'peca'), s = sugerir(pecas, oc);
  const falta = ([['Blusa', 'Camisa', 'Vestido'], ['Calça', 'Saia', 'Vestido'], ['Sapato']] as string[][]).filter((g) => !pecas.some((p) => g.includes(p.categoria) && p.ocasioes.includes(oc)));
  return (
    <>
      {opc(oc, OCASIOES.map((o) => [o, o] as const), (o) => ir(`/a/estilo/vestir/${encodeURIComponent(o)}`), 'Ocasião')}
      {!s.length ? <><p className="vazio">Ainda não há combinação possível para esta ocasião. Só uso peças que você cadastrou{falta.length ? `. Falta: ${falta.map((g) => g.slice(0, 2).join(' ou ').toLowerCase()).join('; ')}` : ''}.</p><a className="botao" href="#/a/estilo/guarda-roupa">Cadastrar peças</a></>
        : s.map((x) => <article key={x.pecas.map((p) => p.id).join()} className="look"><Composicao pecas={x.pecas} /><details><summary>Por que funciona</summary><ul className="pontos">{x.porque.map((p) => <li key={p}>{p}</li>)}</ul></details><button type="button" className="botao claro" onClick={() => { void guardarLook(x.pecas.map((p) => p.id), oc, ''); avisar('Look guardado no montador.'); }}>Guardar este look</button></article>)}
      <p className="nota">Fórmulas e motivos por ambiente em <a href="#/guia/vestir-ocasiao">O que vestir em cada ambiente</a>.</p>
    </>
  );
}
function Looks() {
  const e = useEstado(), hoje = useHoje(), pecas = todos(e, 'peca'), looks = todos(e, 'look'), [sel, setSel] = useState<string[]>([]), [oc, setOc] = useState<string>('Gabinete'), [nome, setNome] = useState('');
  const esc = sel.map((id) => pecas.find((p) => p.id === id)).filter((p): p is Mapa['peca'] => !!p), a = esc.length > 1 ? analisar(esc, oc) : null;
  const alternar = (p: Mapa['peca']) => setSel((l) => {
    if (l.includes(p.id)) return l.filter((x) => x !== p.id);
    const troca = (c: string) => (['Blusa', 'Camisa'].includes(c) ? 'cima' : ['Calça', 'Saia'].includes(c) ? 'baixo' : c), g = troca(p.categoria);
    return [...l.filter((id) => { const q = pecas.find((x) => x.id === id); if (!q) return false; const t = troca(q.categoria); return (t !== g || g === 'Acessório') && !(g === 'Vestido' && (t === 'cima' || t === 'baixo')) && !(t === 'Vestido' && (g === 'cima' || g === 'baixo')); }), p.id];
  });
  const semana = diasDaSemana(segundaDe(hoje)).concat(diasDaSemana(somarDias(segundaDe(hoje), 7))).filter((d) => d >= hoje).slice(0, 7);
  if (!pecas.length) return <><p className="vazio">O montador usa as peças do seu guarda-roupa. Cadastre as primeiras para começar.</p><a className="botao" href="#/a/estilo/guarda-roupa">Cadastrar peças</a></>;
  return (
    <>
      <section className="mesa-look" aria-live="polite">{esc.length ? <Composicao pecas={esc} /> : <p className="vazio">Toque nas peças abaixo. Uma nova parte de cima substitui a anterior.</p>}{a && <ul className="pontos">{a.porque.map((p) => <li key={p}>{p}</li>)}</ul>}
        {esc.length > 1 && <><label className="campo"><span className="rotulo">Nome do look</span><input value={nome} onChange={(x) => setNome(x.target.value)} placeholder="Opcional" /></label><label className="campo"><span className="rotulo">Ocasião</span><select value={oc} onChange={(x) => setOc(x.target.value)}>{OCASIOES.map((o) => <option key={o}>{o}</option>)}</select></label><button type="button" className="botao" onClick={() => { void guardarLook(sel, oc, nome.trim()); setSel([]); setNome(''); avisar('Look guardado.'); }}>Guardar look</button></>}</section>
      {PECAS.filter((c) => pecas.some((p) => p.categoria === c)).map((c) => <section key={c}><h2>{c}</h2><div className="prateleira">{pecas.filter((p) => p.categoria === c).map((p) => <button key={p.id} type="button" aria-pressed={sel.includes(p.id)} onClick={() => alternar(p)}>{p.foto ? <Foto id={p.foto} alt="" /> : <i style={{ background: p.cor }} />}<span>{p.nome}</span></button>)}</div></section>)}
      {looks.length > 0 && <section><h2>Looks guardados</h2><p className="nota">Toque em um dia para planejar. O look do dia aparece na tela inicial.</p>{looks.map((k) => <article key={k.id} className="look"><h3>{k.nome}</h3><p className="nota">{k.ocasiao}</p><Composicao pecas={k.pecas.map((id) => pecas.find((p) => p.id === id)).filter((p): p is Mapa['peca'] => !!p)} />
        <div className="fichas" role="group" aria-label={`Dias de ${k.nome}`}>{semana.map((d) => <button key={d} type="button" className="ficha botaozinho" aria-pressed={k.dias.includes(d)} onClick={() => void salvar('look', { ...k, dias: k.dias.includes(d) ? k.dias.filter((x) => x !== d) : [...k.dias, d] })}>{dataLonga(d).slice(0, 3)} {dataCurta(d)}</button>)}</div>
        <button type="button" className="botao claro" onClick={() => avisar('Look excluído.', excluir('look', k.id))}>Excluir look</button></article>)}</section>}
    </>
  );
}
/* Corpo */
function Treinos() {
  const e = useEstado(), hoje = useHoje(), l = porDia(todos(e, 'treino')), seg = segundaDe(hoje), sem = Array.from({ length: 8 }, (_, i) => somarDias(seg, (i - 7) * 7));
  const de = (s: string) => l.filter((t) => t.dia >= s && t.dia <= somarDias(s, 6)), atual = de(seg), cor = atual.filter((t) => t.tipo === 'Corrida'), max = Math.max(4, ...sem.map((s) => de(s).length)), maior = Math.max(0, ...l.filter((t) => t.tipo === 'Corrida').map((t) => t.km));
  const dec = (n: number) => n.toLocaleString('pt-BR', { maximumFractionDigits: 1 });
  return (
    <Cadastro tipo="treino" itens={l} rotuloNovo="Registrar treino" tituloForm="Treino" vazio="Nenhum treino registrado. Vinte minutos contam."
      novo={() => ({ id: novoId(), dia: hoje, tipo: 'Musculação', min: 45, km: 0, obs: '' })} linha={(t) => ({ titulo: `${t.tipo}${t.km ? `, ${dec(t.km)} km` : ''}`, sub: `${dataLonga(t.dia)}. ${t.min} min${t.km && t.min ? `, ${Math.floor(t.min / t.km)}:${String(Math.floor(((t.min / t.km) % 1) * 60)).padStart(2, '0')} por km` : ''}${t.obs ? `. ${t.obs}` : ''}` })}
      campos={[{ k: 'dia', r: 'Dia', t: 'data', obrig: true }, { k: 'tipo', r: 'Tipo', t: 'escolha', op: ['Musculação', 'Corrida', 'Mobilidade', 'Caminhada', 'Outro'], obrig: true }, { k: 'min', r: 'Minutos', t: 'numero' }, { k: 'km', r: 'Distância em km', t: 'numero', se: (v) => ['Corrida', 'Caminhada'].includes(v.tipo) }, { k: 'obs', r: 'Cargas e observações', t: 'area', dica: 'Por exemplo, agachamento 3 de 10 com 30 kg' }]}>
      <div className="numeros"><div><b>{atual.filter((t) => t.tipo === 'Musculação').length}</b><span>musculação nesta semana</span></div><div><b>{cor.length}</b><span>corridas nesta semana</span></div><div><b>{dec(maior)} km</b><span>maior corrida</span></div></div>
      {l.length > 0 && <figure className="grafico"><svg viewBox="0 0 320 110" role="img" aria-label={`Treinos por semana, das oito últimas: ${sem.map((s) => de(s).length).join(', ')}`}>{sem.map((s, i) => { const n = de(s).length, h = (n / max) * 74; return <g key={s}><rect x={i * 40 + 8} y={84 - h} width="24" height={Math.max(h, 1)} className={i === 7 ? 'barra agora' : 'barra'} />{n > 0 && <text x={i * 40 + 20} y={79 - h} className="tx mini">{n}</text>}<text x={i * 40 + 20} y="102" className="tx mini">{dataCurta(s)}</text></g>; })}</svg><figcaption>Treinos por semana</figcaption></figure>}
    </Cadastro>
  );
}
function MedidasCorpo() {
  const l = porDia(todos(useEstado(), 'medida')), hoje = useHoje();
  return <><p>Medidas servem para ajustar roupa e perceber músculo. Se números fazem mal a você, pule esta página sem remorso.</p><Cadastro tipo="medida" itens={l} rotuloNovo="Registrar medidas" tituloForm="Medidas" vazio="Nada registrado, e tudo bem." novo={() => ({ id: novoId(), dia: hoje, cintura: 0, quadril: 0, braco: 0, coxa: 0, obs: '' })} linha={(m) => ({ titulo: dataCompleta(m.dia), sub: ([['cintura', m.cintura], ['quadril', m.quadril], ['braço', m.braco], ['coxa', m.coxa]] as [string, number][]).filter((x) => x[1]).map(([n, v]) => `${n} ${String(v).replace('.', ',')} cm`).join(', ') })} campos={[{ k: 'dia', r: 'Dia', t: 'data', obrig: true }, { k: 'cintura', r: 'Cintura, em cm', t: 'numero' }, { k: 'quadril', r: 'Quadril, em cm', t: 'numero' }, { k: 'braco', r: 'Braço, em cm', t: 'numero' }, { k: 'coxa', r: 'Coxa, em cm', t: 'numero' }, { k: 'obs', r: 'Observações', t: 'area' }]} /></>;
}
/* Presença */
const EXERCICIOS = ['Responder em uma linha e parar', 'Esperar três segundos antes de responder', 'Recusar sem justificar', 'Terminar a frase em tom descendente', 'Receber uma crítica sem me explicar', 'Perguntar antes de opinar', 'Não comentar quem está ausente', 'Andar e gesticular mais devagar', 'Concluir mesmo sendo interrompida'];
export const exercicioDaSemana = (hoje: string) => EXERCICIOS[Math.floor(Date.parse(segundaDe(hoje)) / 6048e5) % EXERCICIOS.length];
function Pratica() {
  const hoje = useHoje(), l = porDia(todos(useEstado(), 'pratica')), ex = exercicioDaSemana(hoje);
  return <Cadastro tipo="pratica" itens={l} rotuloNovo="Registrar situação" tituloForm="Situação" vazio="Registre uma situação desta semana. Conta a tentativa." novo={() => ({ id: novoId(), dia: hoje, exercicio: ex, situacao: '', fiz: '', proxima: '' })} linha={(p) => ({ titulo: p.exercicio, sub: `${dataLonga(p.dia)}. ${p.situacao}` })} campos={[{ k: 'dia', r: 'Dia', t: 'data', obrig: true }, { k: 'exercicio', r: 'Exercício', t: 'escolha', op: EXERCICIOS }, { k: 'situacao', r: 'O que aconteceu, só fatos', t: 'area', obrig: true }, { k: 'fiz', r: 'O que fiz', t: 'area' }, { k: 'proxima', r: 'O que farei na próxima', t: 'area', dica: 'Uma frase que você possa dizer em voz alta' }]}><p className="resultado"><span className="selo">Nesta semana</span><strong>{ex}</strong></p></Cadastro>;
}
/* Repertório */
function Trilhas() {
  const e = useEstado();
  return <ul className="linhas">{grupos('intelecto').flatMap(([, l]) => l).filter((g) => g.grupo === 'Trilhas').map((g) => { const ps = passosDe(g), n = um(e, 'passos', g.id)?.feitos.length ?? 0; return <li key={g.id}><a className="linha" href={`#/guia/${g.id}`}><span><strong>{g.titulo}</strong><small>{g.resumo}</small>{ps.length > 0 && <progress max={ps.length} value={n} aria-label={`${n} de ${ps.length} passos`} />}</span></a></li>; })}</ul>;
}
function Repertorio() {
  const l = porDia(todos(useEstado(), 'repertorio')), hoje = useHoje();
  return <Cadastro tipo="repertorio" itens={l} rotuloNovo="Novo registro" tituloForm="Registro" vazio="Terminou um livro, um filme ou uma visita? Quatro perguntas curtas fixam o que ficou." novo={() => ({ id: novoId(), dia: hoje, titulo: '', tema: '', aprendi: '', surpreendeu: '', aprofundar: '', aplicar: '' })} linha={(r) => ({ titulo: r.titulo, sub: [r.tema, dataCompleta(r.dia), r.aprendi].filter(Boolean).join('. ') })} campos={[{ k: 'titulo', r: 'Obra ou experiência', obrig: true }, { k: 'dia', r: 'Dia', t: 'data', obrig: true }, { k: 'tema', r: 'Tema', t: 'escolha', op: ['História', 'Filosofia', 'Arte', 'Arquitetura', 'Literatura', 'Economia', 'Investimentos', 'Gastronomia', 'Vinhos', 'Cultura geral', 'História da moda', 'História da beleza'] }, { k: 'aprendi', r: 'O que aprendi?', t: 'area' }, { k: 'surpreendeu', r: 'O que me surpreendeu?', t: 'area' }, { k: 'aprofundar', r: 'Qual ideia quero aprofundar?', t: 'area' }, { k: 'aplicar', r: 'Como posso aplicar?', t: 'area' }]} />;
}
/* Rotina */
export const itensDe = (e: Estado) => { const l = todos(e, 'item'); return [...l].sort((a, b) => a.ordem - b.ordem); };
function Itens() {
  const e = useEstado(), l = itensDe(e), hoje = useHoje();
  const exportar = () => {
    const ts = l.filter((i) => i.hora).flatMap((i) => (i.dias.length ? i.dias : ['']).map((d) => { let dia = hoje; if (d) while (new Date(`${dia}T12:00`).getDay() !== DIAS.indexOf(d)) dia = somarDias(dia, 1); return { id: `${i.id}${d}`, titulo: i.titulo, data: dia, hora: i.hora, min: 15, area: 'livre' as const, nota: '', rep: d ? 'semanal' as const : 'diaria' as const, feitas: [], puladas: [] }; }));
    if (!ts.length) { avisar('Informe o horário de pelo menos um item.'); return; }
    void entregar('glow-up-rotina.ics', gerarIcs(ts).replace('Menos Feed Mais Vida', 'Glow Up').replace('Menos Feed\\, Mais Vida', 'Glow Up').replaceAll('@menosfeed', '@glowup'), 'text/calendar');
  };
  return (
    <>
      <p>A rotina mínima é o que vale para o dia ruim. Mantenha nela no máximo três itens.</p>
      <Cadastro tipo="item" itens={l} rotuloNovo="Novo item" tituloForm="Item da rotina" vazio="Sem itens. Recoloque os itens iniciais ou crie os seus."
        novo={() => ({ id: novoId(), titulo: '', momento: 'Manhã', minimo: false, hora: '', dias: [], ordem: Math.max(0, ...l.map((i) => i.ordem)) + 1 })} linha={(i) => ({ titulo: i.titulo, sub: [i.momento, i.minimo ? 'mínima' : 'completa', i.dias.length ? i.dias.join(', ') : 'todos os dias', i.hora].filter(Boolean).join(', ') })} campos={[{ k: 'titulo', r: 'Item', obrig: true }, { k: 'momento', r: 'Momento', t: 'escolha', op: MOMENTOS, obrig: true }, { k: 'minimo', r: 'Faz parte da rotina mínima', t: 'sim' }, { k: 'dias', r: 'Dias', t: 'varios', op: DIAS, dica: 'Sem marcação, vale para todos os dias' }, { k: 'hora', r: 'Horário do lembrete', t: 'hora', dica: 'Opcional' }, { k: 'ordem', r: 'Posição na lista', t: 'numero' }]}>
        <div className="acoes"><button type="button" className="botao claro" onClick={exportar}>Levar lembretes ao calendário</button>{!l.length && <button type="button" className="botao claro" onClick={() => ITENS_PADRAO.forEach((i) => void salvar('item', i))}>Recolocar itens iniciais</button>}</div>
      </Cadastro>
      <p className="nota">Os lembretes só incluem itens com horário. O arquivo vai para o Calendário do iPhone com alarme, e mudanças posteriores pedem nova exportação.</p>
    </>
  );
}
/* Diário */
const PERGS: [keyof Mapa['mes'], string][] = [['sentir', 'Como quero me sentir?'], ['construindo', 'O que estou construindo?'], ['abandonando', 'Qual comportamento estou abandonando?'], ['bem', 'O que fiz bem neste mês?'], ['ajustar', 'O que preciso ajustar?']];
function Mes({ arg }: { arg: string }) {
  const hoje = useHoje(), id = /^\d{4}-(0[1-9]|1[0-2])$/.test(arg) ? arg : hoje.slice(0, 7), e = useEstado(), m = um(e, 'mes', id) ?? { id, sentir: '', construindo: '', abandonando: '', bem: '', ajustar: '' };
  const fatos = ([[todos(e, 'treino'), 'treinos'], [todos(e, 'pratica'), 'práticas de presença'], [todos(e, 'repertorio'), 'registros de repertório'], [todos(e, 'lido'), 'guias estudados'], [todos(e, 'evolucao'), 'registros de evolução']] as [{ dia: string }[], string][]).map(([l, n]) => [l.filter((x) => x.dia.startsWith(id)).length, n] as const).filter((x) => x[0]);
  return <><div className="passar"><a href={`#/a/diario/mes/${somarMeses(id, -1)}`}>Anterior</a><strong>{nomeMes(id)}</strong><a href={`#/a/diario/mes/${somarMeses(id, 1)}`}>Seguinte</a></div>{fatos.length > 0 && <p className="nota">Neste mês: {fatos.map(([n, t]) => `${n} ${t}`).join(', ')}.</p>}<div className="carta" key={id}>{PERGS.map(([k, p]) => <TextoAuto key={k} rotulo={p} valor={m[k]} onSalvar={(t) => void salvar('mes', { ...m, [k]: t })} />)}</div></>;
}
function Evolucao() {
  const e = useEstado(), [d, setD] = useState('Todas'), hoje = useHoje(), l = porDia(todos(e, 'evolucao')).filter((x) => d === 'Todas' || x.dimensao === d);
  return <Cadastro tipo="evolucao" itens={l} rotuloNovo="Novo registro" tituloForm="Registro de evolução" vazio="Anote um fato, não uma nota. Por exemplo: consegui esfumar sem marcar a dobra." novo={() => ({ id: novoId(), dia: hoje, dimensao: d === 'Todas' ? '' : d, texto: '', foto: '' })} linha={(x) => ({ titulo: x.texto, sub: `${x.dimensao}, ${dataCompleta(x.dia)}`, foto: x.foto })} campos={[{ k: 'dimensao', r: 'Dimensão', t: 'escolha', op: DIMENSOES, obrig: true }, { k: 'dia', r: 'Dia', t: 'data', obrig: true }, { k: 'texto', r: 'O que mudou, em fatos', t: 'area', obrig: true }, { k: 'foto', r: 'Foto', t: 'foto', tema: 'Rosto' }]}>{opc(d, ['Todas', ...DIMENSOES].map((x) => [x, x] as const), setD, 'Dimensão')}</Cadastro>;
}
function Fotos() {
  const e = useEstado(), [tema, setTema] = useState<string>('Rosto'), [ver, setVer] = useState(false), [corte, setCorte] = useState(50), l = porDia(todos(e, 'foto').filter((f) => f.tema === tema)), [a, setA] = useState(''), [b, setB] = useState('');
  const antes = l.find((f) => f.id === a) ?? l.at(-1), depois = l.find((f) => f.id === b) ?? l[0], oculta = tema === 'Corpo' && !ver;
  return (
    <>
      <p>As fotos ficam apenas neste aparelho. Ao entrar, perdem a localização e outros dados do arquivo.</p>
      {opc(tema, TEMAS_FOTO.map((t) => [t, t] as const), (t) => { setTema(t); setVer(false); setA(''); setB(''); }, 'Tema')}
      <div className="acoes"><EscolherFoto classe="botao" rotulo="Adicionar foto" onFoto={(url) => void salvar('foto', { id: novoId(), url, tema, dia: hojeLocal(), nota: '' })} />{tema === 'Corpo' && l.length > 0 && <button type="button" className="botao claro" onClick={() => setVer(!ver)}>{ver ? 'Desfocar' : 'Mostrar fotos'}</button>}</div>
      {l.length > 1 && antes && depois && <section><h2>Comparar</h2><div className={`compara${oculta ? ' oculta' : ''}`}><img src={depois.url} alt={`Foto de ${dataCompleta(depois.dia)}`} /><img src={antes.url} alt={`Foto de ${dataCompleta(antes.dia)}`} style={{ clipPath: `inset(0 ${100 - corte}% 0 0)` }} /><i style={{ left: `${corte}%` }} /></div><label className="campo"><span className="rotulo">{dataCompleta(antes.dia)} à esquerda, {dataCompleta(depois.dia)} à direita</span><input type="range" min="0" max="100" value={corte} onChange={(x) => setCorte(Number(x.target.value))} /></label><div className="duas">{([['Antes', antes, setA], ['Depois', depois, setB]] as const).map(([n, f, s]) => <label key={n} className="campo"><span className="rotulo">{n}</span><select value={f.id} onChange={(x) => s(x.target.value)}>{l.map((y, i) => <option key={y.id} value={y.id}>{dataCompleta(y.dia)}, foto {l.length - i}</option>)}</select></label>)}</div></section>}
      {l.length ? <ul className={`album${oculta ? ' oculta' : ''}`}>{l.map((f) => <li key={f.id}><img src={f.url} alt={`${f.tema}, ${dataCompleta(f.dia)}`} loading="lazy" /><label><span className="so-leitor">Data da foto</span><input type="date" value={f.dia} onChange={(x) => x.target.value && void salvar('foto', { ...f, dia: x.target.value })} /></label><button type="button" onClick={() => avisar('Foto excluída.', excluir('foto', f.id))}>Excluir</button></li>)}</ul> : <p className="vazio">Nenhuma foto neste tema. Veja como fotografar em <a href="#/guia/fotos-evolucao">Fotos que dizem a verdade</a>.</p>}
    </>
  );
}
function Metas() {
  const e = useEstado(), l = [...todos(e, 'meta')].sort((a, b) => Number(a.concluida) - Number(b.concluida) || (a.prazo || '9').localeCompare(b.prazo || '9')), abertas = l.filter((m) => !m.concluida).length;
  return (
    <Cadastro tipo="meta" itens={l} rotuloNovo="Nova meta" tituloForm="Meta" vazio="Comece por uma meta que dependa só de você." novo={() => ({ id: novoId(), titulo: '', dimensao: '', prazo: '', porque: '', passos: '', feitos: [], concluida: false })} linha={(m) => ({ titulo: m.titulo, sub: [m.dimensao, m.prazo && `até ${dataCompleta(m.prazo)}`, m.concluida && 'concluída'].filter(Boolean).join(', ') })}
      campos={[{ k: 'titulo', r: 'Resultado observável', obrig: true, dica: 'Por exemplo, correr 5 km duas vezes por semana em junho' }, { k: 'dimensao', r: 'Dimensão', t: 'escolha', op: DIMENSOES }, { k: 'prazo', r: 'Revisar em', t: 'data' }, { k: 'porque', r: 'Por que importa para mim', t: 'area' }, { k: 'passos', r: 'Passos, um por linha', t: 'area' }, { k: 'concluida', r: 'Concluída', t: 'sim' }]}>
      {abertas > 3 && <p className="atencao">Há {abertas} metas abertas. Três por vez costuma ser o limite do que se consegue acompanhar.</p>}
      {l.filter((m) => !m.concluida).map((m) => { const ps = m.passos.split('\n').map((p) => p.trim()).filter(Boolean); return <article key={m.id} className="look"><h3>{m.titulo}</h3>{m.porque && <p className="nota">{m.porque}</p>}{ps.map((p) => <label key={p} className="marcar"><input type="checkbox" checked={m.feitos.includes(p)} onChange={() => void salvar('meta', { ...m, feitos: m.feitos.includes(p) ? m.feitos.filter((x) => x !== p) : [...m.feitos, p] })} /><span>{p}</span></label>)}<button type="button" className="botao claro" onClick={() => void salvar('meta', { ...m, concluida: true })}>Concluir meta</button></article>; })}
    </Cadastro>
  );
}
export function Ferramenta({ area, id, arg }: { area: string; id: string; arg: string }): ReactNode {
  switch (`${area}/${id}`) {
    case 'visagismo/medidas': return <Medidas />; case 'cores/tecidos': return <Tecidos />; case 'cores/espelho': return <Espelho />; case 'cores/paletas': return <Paletas />;
    case 'cabelo/tratamento': return <Tratamento />; case 'cabelo/coloracoes': return <Coloracoes />; case 'cabelo/produtos': return <Produtos linha="cabelo" />;
    case 'beleza/necessaire': return <Produtos linha="maquiagem" />; case 'pele/ordem': return <Ordem />; case 'pele/produtos': return <Produtos linha="pele" />;
    case 'estilo/vestir': return <Vestir arg={arg} />; case 'estilo/looks': return <Looks />; case 'estilo/guarda-roupa': return <GuardaRoupa />;
    case 'corpo/treinos': return <Treinos />; case 'corpo/medidas': return <MedidasCorpo />; case 'presenca/pratica': return <Pratica />;
    case 'intelecto/trilhas': return <Trilhas />; case 'intelecto/repertorio': return <Repertorio />; case 'rotina/itens': return <Itens />;
    case 'diario/mes': return <Mes arg={arg} />; case 'diario/evolucao': return <Evolucao />; case 'diario/fotos': return <Fotos />; case 'diario/metas': return <Metas />;
  }
  return null;
}
