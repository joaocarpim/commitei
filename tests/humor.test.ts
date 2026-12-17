import { describe, expect, it } from 'vitest';
import { reacaoDoFinal, reacoes } from '../src/core/humor';
import { mascoteSvg } from '../src/ui/mascote';
import { cartoesDoPerfil } from '../src/core/extras';
import { renderVersus } from '../src/core/versus';
import { calcular } from '../src/core/stats';
import { commitsDeDemonstracao, projetosDeDemonstracao } from '../src/core/demo';

const s = calcular(commitsDeDemonstracao(2026), { ano: 2026, nome: 'Ana', usuario: 'ana', fonte: 'demo', estrelas: 48 });
s.projetos = projetosDeDemonstracao();

describe('estrela que reage', () => {
  it('tem uma reação para cada cartão do perfil e do duelo', () => {
    const perfil = cartoesDoPerfil(s);
    const rp = reacoes(perfil, { tipo: 'perfil', stats: s });
    expect(rp).toHaveLength(perfil.length);
    expect(rp.every((x) => x.fala.length > 0 && x.fala.length <= 32)).toBe(true);
    expect(rp[perfil.findIndex((c) => c.id === 'canteiro')].humor).toBe('chorando');
    const vs = renderVersus({ stats: s, avatar: null }, { stats: { ...s, total: s.total * 4, usuario: 'bia' }, avatar: null });
    const rv = reacoes(vs, { tipo: 'versus', a: s, b: { ...s, total: s.total * 4 } });
    expect(rv[vs.findIndex((c) => c.id === 'vs-commits')].humor).toBe('lendario');
    expect(reacaoDoFinal({ tipo: 'time', membros: [s, s] }).humor).toBe('lendario');
  });

  it('desenha as seis expressões em SVG válido', () => {
    for (const h of ['chorando', 'triste', 'raiva', 'feliz', 'muito-feliz', 'lendario'] as const) {
      const svg = mascoteSvg(h, 't');
      expect(svg.startsWith('<svg')).toBe(true);
      expect(svg).toContain(`m-${h}`);
    }
    expect(mascoteSvg('lendario', 't')).toContain('m-carro');
  });
});
