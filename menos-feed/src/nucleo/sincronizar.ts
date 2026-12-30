import type { SupabaseClient, User } from '@supabase/supabase-js';
import { useSyncExternalStore } from 'react';
import { aoMudar, incorporar, ler } from './loja';
import type { Estado, Registro } from './tipos';

/* Conta e sincronização são opcionais. Sem as variáveis de ambiente, o aplicativo é inteiramente local. */
const URL_ = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const CHAVE = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
export const contaDisponivel = !!(URL_ && CHAVE);

/** Regra única de conflito: vale o registro de carimbo mais recente. */
export function mesclar<R extends { k: string; t: number }>(local: Estado, remoto: R[]): { baixar: R[]; enviar: Registro[] } {
  const r = new Map(remoto.map((x) => [x.k, x]));
  return {
    baixar: remoto.filter((x) => !local[x.k] || x.t > local[x.k].t),
    enviar: Object.values(local).filter((x) => { const y = r.get(x.k); return !y || x.t > y.t; }),
  };
}
type Linha = { chave: string; valor: unknown; carimbo: number; excluido: boolean };
const deLinha = (l: Linha): Registro => ({ k: l.chave, v: l.valor, t: Number(l.carimbo), ...(l.excluido ? { x: 1 as const } : {}) });

export type EstadoConta = { user: User | null; fase: 'parada' | 'sincronizando' | 'em dia' | 'erro'; mensagem: string };
let conta: EstadoConta = { user: null, fase: 'parada', mensagem: '' };
const ouvintes = new Set<() => void>();
const definir = (p: Partial<EstadoConta>) => { conta = { ...conta, ...p }; ouvintes.forEach((f) => f()); };
export const useConta = () => useSyncExternalStore((f) => { ouvintes.add(f); return () => ouvintes.delete(f); }, () => conta);

let cliente: SupabaseClient | null = null;
async function obter() {
  if (!cliente) {
    const { createClient } = await import('@supabase/supabase-js');
    // Fluxo implícito com detecção na URL desativada: as rotas do aplicativo já usam o fragmento.
    cliente = createClient(URL_!, CHAVE!, { auth: { storageKey: 'menos-feed-conta', detectSessionInUrl: false } });
  }
  return cliente;
}
/** Traduz os erros mais comuns, sem revelar se um e-mail está cadastrado. */
function traduzir(m: string) {
  if (/invalid login/i.test(m)) return 'E-mail ou senha incorretos.';
  if (/not confirmed/i.test(m)) return 'Confirme o cadastro pelo link enviado ao seu e-mail.';
  if (/password/i.test(m)) return 'A senha não atende aos requisitos. Use ao menos 8 caracteres.';
  if (/rate|too many/i.test(m)) return 'Muitas tentativas. Aguarde alguns minutos.';
  if (/fetch|network/i.test(m)) return 'Sem conexão com o serviço de contas.';
  return 'Não foi possível concluir. Tente de novo.';
}
const PAGINA = 500;
let ocupado = false, denovo = false;
export async function sincronizar() {
  if (!conta.user) return;
  if (ocupado) { denovo = true; return; }
  ocupado = true;
  definir({ fase: 'sincronizando', mensagem: '' });
  try {
    const s = await obter(), uid = conta.user.id;
    // Primeiro só chaves e carimbos; o conteúdo, que inclui imagens, vem apenas para o que mudou.
    const remoto: { k: string; t: number }[] = [];
    for (let i = 0; ; i += PAGINA) {
      const { data, error } = await s.from('menos_feed_registros').select('chave,carimbo').order('chave').range(i, i + PAGINA - 1);
      if (error) throw error;
      remoto.push(...data.map((l) => ({ k: l.chave as string, t: Number(l.carimbo) })));
      if (data.length < PAGINA) break;
    }
    const { baixar, enviar } = mesclar(ler(), remoto);
    const novos: Registro[] = [];
    for (let i = 0; i < baixar.length; i += 50) {
      const { data, error } = await s.from('menos_feed_registros').select('chave,valor,carimbo,excluido').in('chave', baixar.slice(i, i + 50).map((r) => r.k));
      if (error) throw error;
      novos.push(...(data as Linha[]).map(deLinha));
    }
    if (conta.user?.id !== uid) return;
    // Nova comparação: algo pode ter sido editado neste aparelho enquanto os dados chegavam.
    await incorporar(mesclar(ler(), novos).baixar);
    for (let i = 0; i < enviar.length; i += 50) {
      const { error } = await s.from('menos_feed_registros').upsert(enviar.slice(i, i + 50).map((r) => ({ usuario: uid, chave: r.k, valor: r.v, carimbo: r.t, excluido: !!r.x })), { onConflict: 'usuario,chave' });
      if (error) throw error;
    }
    definir({ fase: 'em dia' });
  } catch {
    definir({ fase: 'erro', mensagem: 'A sincronização falhou. Seus dados continuam no aparelho e haverá nova tentativa.' });
  } finally {
    ocupado = false;
    if (denovo) { denovo = false; void sincronizar(); }
  }
}
let relogio: ReturnType<typeof setTimeout>;
export async function iniciarConta() {
  if (!contaDisponivel) return;
  const s = await obter();
  s.auth.onAuthStateChange((_ev, sessao) => {
    const antes = conta.user?.id;
    definir({ user: sessao?.user ?? null });
    if (sessao?.user && sessao.user.id !== antes) setTimeout(() => void sincronizar(), 0);
  });
  aoMudar(() => { clearTimeout(relogio); relogio = setTimeout(() => void sincronizar(), 3000); });
  addEventListener('online', () => void sincronizar());
  document.addEventListener('visibilitychange', () => { if (!document.hidden) void sincronizar(); });
}
type Resposta = { ok: boolean; mensagem: string };
export async function cadastrar(email: string, password: string): Promise<Resposta> {
  const { data, error } = await (await obter()).auth.signUp({ email, password, options: { emailRedirectTo: location.origin + location.pathname } });
  if (error) return { ok: false, mensagem: traduzir(error.message) };
  return { ok: true, mensagem: data.session ? 'Conta criada.' : 'Enviamos um link de confirmação ao seu e-mail. Depois de confirmar, volte e entre.' };
}
export async function entrar(email: string, password: string): Promise<Resposta> {
  const { error } = await (await obter()).auth.signInWithPassword({ email, password });
  return error ? { ok: false, mensagem: traduzir(error.message) } : { ok: true, mensagem: 'Você entrou. Seus dados estão sendo sincronizados.' };
}
export async function sair() {
  await (await obter()).auth.signOut({ scope: 'local' });
  definir({ user: null, fase: 'parada', mensagem: '' });
}
