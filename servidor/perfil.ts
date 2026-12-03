import { comunidade, erroGithub, json, lerAno, lerUsuario, obterPerfil } from './comum';

// GET /api/perfil?u=usuario&ano=2026 → estatísticas, foto e posição na comunidade.
export async function GET(req: Request): Promise<Response> {
  const url = new URL(req.url);
  const usuario = lerUsuario(url);
  if (!usuario) return json({ erro: 'Usuário inválido.' }, 400);
  try {
    const dados = await obterPerfil(usuario, lerAno(url));
    return json({ ...dados, comunidade: await comunidade(dados.stats) });
  } catch (e) {
    return erroGithub(e);
  }
}
