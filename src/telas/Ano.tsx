import { execucao } from '../nucleo/calculos';
import { SEMANAS, segundaDe } from '../nucleo/datas';
import type { Dados } from '../nucleo/tipos';

/** As 53 semanas do ano em uma linha. A intensidade do ponto acompanha a execução. */
export function Ano({ d, hoje }: { d: Dados; hoje: string }) {
  const atual = segundaDe(hoje), n = SEMANAS.indexOf(atual) + 1;
  const x = SEMANAS.map((s) => (s > atual ? null : execucao(d, s)));
  const registros = x.filter((v) => v !== null).length;
  return (
    <div className="ano" role="img" aria-label={`${n ? `Semana ${n} de 53` : 'As 53 semanas do ano'}. ${registros} com registro.`}>
      {x.map((v, i) => <i key={i} className={SEMANAS[i] === atual ? 'agora' : v === null ? '' : 'cheia'} style={v === null || SEMANAS[i] === atual ? undefined : { opacity: 0.35 + 0.65 * v }} />)}
    </div>
  );
}
