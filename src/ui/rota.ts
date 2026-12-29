import { useSyncExternalStore } from 'react';
const ouvir = (f: () => void) => { addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); };
export const useRota = () => useSyncExternalStore(ouvir, () => location.hash).replace(/^#\/?/, '').split('/').map(decodeURIComponent);
export const ir = (caminho: string) => { location.hash = '#' + caminho; };
