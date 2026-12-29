import { useMemo, useState } from 'react';
import { execucaoSemana } from '../nucleo/calculos';
import { SEMANAS, intervaloSemana, segundaDe, type Dia } from '../nucleo/datas';
import { emPct, modoDa, type Dados } from '../nucleo/tipos';
import { Folha } from '../ui/Folha';
import { ir } from '../ui/rota';

export function FaixaAno({ d, hoje }: { d: Dados; hoje: Dia }) {
  const [aberta, setAberta] = useState(false);
  const atual = segundaDe(hoje);
  const semanas = useMemo(() => SEMANAS.map((s, i) => ({ s, n: i + 1, exec: s <= atual ? execucaoSemana(d, s) : null })), [d, atual]);
  const passadas = semanas.filter((x) => x.s <= atual);
  const comRegistro = passadas.filter((x) => x.exec !== null).length;
  return (
    <>
      <button type="button" className="faixa" onClick={() => setAberta(true)}
        aria-label={`Semanas do ano: ${comRegistro} com registro até agora. Abrir a lista.`}>
        <span className="faixa-barras" aria-hidden="true">
          {semanas.map(({ s, exec }) => (
            <i key={s} className={s === atual ? 'atual' : s > atual ? 'futura' : ''}>
              {exec !== null && <b style={{ height: `${Math.max(8, exec * 100)}%` }} />}
            </i>
          ))}
        </span>
        <span className="faixa-meses" aria-hidden="true"><span>jan</span><span>abr</span><span>jul</span><span>out</span><span>dez</span></span>
      </button>
      {aberta && (
        <Folha titulo="Semanas do ano" onFechar={() => setAberta(false)}>
          {passadas.length ? (
            <ul className="lista">
              {[...passadas].reverse().map(({ s, n, exec }) => (
                <li key={s}>
                  <button type="button" className="linha-botao" onClick={() => { setAberta(false); ir(`/agenda/semana/${s}`); }}>
                    <span>Semana {n}<small>{intervaloSemana(s)}{modoDa(d, s) === 'minima' ? ' · mínima' : ''}</small></span>
                    <span className="num">{exec === null ? <small>Sem registro</small> : emPct(exec)}</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : <p>O período começa em 28/12/2026.</p>}
        </Folha>
      )}
    </>
  );
}
