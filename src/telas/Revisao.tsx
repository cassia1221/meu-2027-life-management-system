import { mudarMeta, mudarSemana } from '../nucleo/acoes';
import { avisar } from '../nucleo/avisos';
import { metaDeCarreira } from '../nucleo/calculos';
import { SEMANAS, intervaloSemana, segundaDe, somarDias } from '../nucleo/datas';
import { useDados } from '../nucleo/loja';
import { semanaDe } from '../nucleo/tipos';
import { useHoje } from '../ui/hoje';
import { Navegar, Segmentos, Texto, Voltar } from '../ui/elementos';
import { ir } from '../ui/rota';

export function Revisao({ segunda }: { segunda?: string }) {
  const d = useDados(), hoje = useHoje(), atual = segundaDe(hoje);
  const s = segunda && SEMANAS.includes(segunda) ? segunda : SEMANAS.includes(atual) ? atual : SEMANAS[0];
  const i = SEMANAS.indexOf(s), x = semanaDe(d, s), anterior = SEMANAS[i - 1], m = metaDeCarreira(d);
  const campo = (c: 'fiz' | 'travou' | 'proxima', rotulo: string) => <Texto rotulo={rotulo} value={x[c] ?? ''} onChange={(e) => mudarSemana(s, { [c]: e.target.value })} />;
  return (
    <>
      <Voltar href="#/agenda/semana">Agenda</Voltar>
      <header><h1>Revisão semanal</h1></header>
      <Navegar titulo={intervaloSemana(s)} antes={i > 0 ? () => ir(`/revisao/${SEMANAS[i - 1]}`) : undefined} depois={s < atual && i < 52 ? () => ir(`/revisao/${SEMANAS[i + 1]}`) : undefined} />
      {campo('fiz', 'O que fiz')}
      {campo('travou', 'O que travou')}
      {campo('proxima', 'Qual é a próxima ação')}
      <p className="nota">Uma ação que caiba em até 60 minutos. Tudo é salvo enquanto você digita.</p>
      {m && x.proxima?.trim() && x.proxima.trim() !== m.proxima?.trim() && (
        <button type="button" className="botao claro" onClick={() => { const antes = m.proxima; mudarMeta(m.id, { proxima: x.proxima!.trim() }); avisar('Próxima ação da meta de carreira atualizada.', () => mudarMeta(m.id, { proxima: antes })); }}>Usar na meta de carreira</button>
      )}
      {anterior && somarDias(anterior, 6) < hoje && (
        <section aria-labelledby="extra"><h2 id="extra">E a semana anterior?</h2>
          <p>A semana de {intervaloSemana(anterior)} passou sem trabalho à noite ou no fim de semana?</p>
          <Segmentos rotulo="Semana sem trabalho à noite ou no fim de semana" valor={semanaDe(d, anterior).semExtra as 'sim' | 'nao' | undefined} opcoes={[['sim', 'Sim'], ['nao', 'Não']]} mudar={(semExtra) => mudarSemana(anterior, { semExtra })} />
        </section>
      )}
      <div className="acoes fim"><a className="botao" href="#/painel">Concluir</a></div>
    </>
  );
}
