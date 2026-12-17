// Sessão do login com o GitHub. O token vive só na memória desta página: não vai para
// localStorage, sessionStorage, cookie ou endereço. F5, fechar a aba ou terminar a análise apagam tudo,
// e o token é invalidado no GitHub.

export interface Sessao { token: string; usuario: string; modo: 'app' | 'amplo' }

let atual: Sessao | null = null;

// Restos de versões antigas, que guardavam a sessão na aba.
try { sessionStorage.removeItem('commitei:sessao'); } catch { /* sem armazenamento */ }

export function lerSessao(): Sessao | null { return atual; }
export function gravarSessao(s: Sessao): void { atual = s; }
export function sair(): void { atual = null; }

// Lê o que o servidor deixou depois do login (#login_token=... ou #login_erro=...) e limpa o endereço na hora.
export function lerRetornoDoLogin(): { token?: string; erro?: string; convite?: string; modo: 'app' | 'amplo' } | null {
  const hash = window.location.hash.replace(/^#/, '');
  if (!hash.includes('login_')) return null;
  const p = new URLSearchParams(hash);
  history.replaceState(null, '', window.location.pathname + window.location.search);
  const convite = p.get('convite') || '';
  return { token: p.get('login_token') || undefined, erro: p.get('login_erro') || undefined, convite: /^[a-z0-9]{10}$/.test(convite) ? convite : undefined, modo: p.get('login_modo') === 'amplo' ? 'amplo' : 'app' };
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

// Ao recarregar, fechar ou sair da página com uma sessão aberta: invalida o token sem esperar resposta.
export function invalidarAoSair(api: string): void {
  window.addEventListener('pagehide', () => {
    if (!atual || !api) return;
    const token = atual.token;
    atual = null;
    try { navigator.sendBeacon(`${api}/api/sair`, new Blob([token], { type: 'text/plain' })); } catch { /* sem beacon */ }
  });
}
