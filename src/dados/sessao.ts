// Sessão do login com o GitHub. O token fica só na aba (sessionStorage) e só viaja para api.github.com.

const CHAVE = 'commitei:sessao';

export interface Sessao { token: string; usuario: string }

export function lerSessao(): Sessao | null {
  try {
    const bruto = sessionStorage.getItem(CHAVE);
    const s = bruto ? (JSON.parse(bruto) as Sessao) : null;
    return s?.token && s.usuario ? s : null;
  } catch { return null; }
}

export function gravarSessao(s: Sessao): void {
  try { sessionStorage.setItem(CHAVE, JSON.stringify(s)); } catch { /* sem armazenamento: vale só nesta página */ }
}

export function sair(): void {
  try { sessionStorage.removeItem(CHAVE); } catch { /* nada a limpar */ }
}

// Lê o que o servidor deixou depois do login (#login_token=... ou #login_erro=...) e limpa o endereço.
export function lerRetornoDoLogin(): { token?: string; erro?: string } | null {
  const hash = window.location.hash.replace(/^#/, '');
  if (!hash.includes('login_')) return null;
  const p = new URLSearchParams(hash);
  history.replaceState(null, '', window.location.pathname + window.location.search);
  return { token: p.get('login_token') || undefined, erro: p.get('login_erro') || undefined };
}

export async function descobrirUsuario(token: string): Promise<string | null> {
  try {
    const r = await fetch('https://api.github.com/user', { headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${token}` } });
    if (!r.ok) return null;
    return ((await r.json()) as { login?: string }).login || null;
  } catch { return null; }
}

// Pede ao servidor para invalidar o token no GitHub. Devolve true se o GitHub confirmou.
export async function invalidar(api: string, token: string): Promise<boolean> {
  if (!api) return false;
  try {
    const r = await fetch(`${api}/api/sair`, { method: 'POST', body: token, headers: { 'content-type': 'text/plain' }, keepalive: true });
    return r.ok;
  } catch { return false; }
}
