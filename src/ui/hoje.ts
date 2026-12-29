import { useSyncExternalStore } from 'react';
import { hojeLocal } from '../nucleo/datas';
/** Mantém a data certa se o aplicativo ficar aberto na virada do dia. */
const ouvir = (f: () => void) => {
  const i = setInterval(f, 30000);
  document.addEventListener('visibilitychange', f);
  return () => { clearInterval(i); document.removeEventListener('visibilitychange', f); };
};
export const useHoje = () => useSyncExternalStore(ouvir, hojeLocal);
