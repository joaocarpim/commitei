import { describe, expect, it } from 'vitest';
import { analisarProjetos, type RepoInfo } from '../src/core/projetos';
import { cartoesDoPerfil } from '../src/core/extras';
import { calcular } from '../src/core/stats';
import type { Commit } from '../src/core/tipos';

let n = 0;
function c(repo: string, data: string, hora = 14, msg = 'feat: coisa', idioma = 'TypeScript'): Commit {
  n++;
  return { hash: `h${n}`, relogio: `${data}T${String(hora).padStart(2, '0')}:00:00`, data, hora, minuto: 0, msg, add: 0, del: 0, idiomas: { [idioma]: 1 }, repo };
}
const dias = (repo: string, de: string, quantos: number, passo = 1, extra: Partial<{ hora: number; msg: string; idioma: string }> = {}) =>
  Array.from({ length: quantos }, (_, i) => {
    const d = new Date(`${de}T12:00:00Z`);
    d.setUTCDate(d.getUTCDate() + i * passo);
    return c(repo, d.toISOString().slice(0, 10), extra.hora, extra.msg, extra.idioma);
  });

const repos: RepoInfo[] = [
  { nome: 'eu/principal', linguagem: 'TypeScript', estrelas: 40, fork: false, criado: '2024-01-01', ultimoPush: '2026-12-10', arquivado: false },
  { nome: 'eu/parado', linguagem: 'Go', estrelas: 0, fork: false, criado: '2025-05-01', ultimoPush: '2026-04-02', arquivado: false },
  { nome: 'eu/saas-milionario', linguagem: 'Python', estrelas: 0, fork: false, criado: '2026-03-02', ultimoPush: '2026-03-03', arquivado: false },
  { nome: 'eu/fenix', linguagem: 'Rust', estrelas: 2, fork: false, criado: '2025-01-01', ultimoPush: '2026-11-01', arquivado: false },
  { nome: 'eu/incendio', linguagem: 'CSS', estrelas: 0, fork: false, criado: '2025-01-01', ultimoPush: '2026-12-01', arquivado: false },
  { nome: 'eu/velho-1', linguagem: 'PHP', estrelas: 0, fork: false, criado: '2019-01-01', ultimoPush: '2021-02-01', arquivado: false },
  { nome: 'eu/velho-2', linguagem: 'PHP', estrelas: 0, fork: false, criado: '2019-01-01', ultimoPush: '2023-06-01', arquivado: false },
  { nome: 'eu/fork', linguagem: 'C', estrelas: 0, fork: true, criado: '2026-01-01', ultimoPush: '2026-12-01', arquivado: false },
];

const commits = [
  ...dias('eu/principal', '2026-01-05', 120, 2),
  ...dias('eu/parado', '2026-02-01', 30, 2, { idioma: 'Go' }),
  ...dias('eu/saas-milionario', '2026-03-02', 4, 0.5, { idioma: 'Python' }),
  ...dias('eu/fenix', '2026-01-10', 4, 3, { idioma: 'Rust' }),
  ...dias('eu/fenix', '2026-09-01', 4, 3, { idioma: 'Rust' }),
  ...dias('eu/incendio', '2026-06-01', 10, 3, { msg: 'fix: quebrou de novo', idioma: 'CSS' }),
  ...dias('eu/fork', '2026-06-01', 50, 1),
];

describe('leitura de projetos', () => {
  const p = analisarProjetos(commits, repos, 2026, '2026-12-17');

  it('acha a obra-prima, a obra parada, o abandonado, a fênix e o bombeiro', () => {
    expect(p.obraPrima?.nome).toBe('principal');
    expect(p.obraParada).toMatchObject({ nome: 'parado' });
    expect(p.obraParada!.detalhe).toContain('obra embargada');
    expect(p.abandonado).toMatchObject({ nome: 'saas-milionario', fato: 'Criado em 2 de março' });
    expect(p.fenix?.nome).toBe('fenix');
    expect(p.bombeiro).toMatchObject({ nome: 'incendio', fato: '100% dos commits são correção' });
  });

  it('ignora forks e não repete o mesmo projeto em dois títulos', () => {
    const nomes = [p.obraPrima, p.obraParada, p.abandonado, p.fenix, p.bombeiro, p.coruja].filter(Boolean).map((x) => x!.nome);
    expect(nomes).not.toContain('fork');
    expect(new Set(nomes).size).toBe(nomes.length);
  });

  it('conta o cemitério e lê a stack', () => {
    expect(p.cemiterio).toMatchObject({ quantos: 2, maisAntigo: 'velho-1', anos: 5 });
    expect(p.stackAmor?.nome).toBe('TypeScript');
    expect(p.stackDor?.nome).toBe('CSS');
    expect(p.stackEsquecida?.nome).toBe('Go');
  });

  it('num ano passado, conta a partir de 31 de dezembro', () => {
    const antigo = analisarProjetos(commits.map((x) => ({ ...x, data: x.data.replace('2026', '2025'), relogio: x.relogio.replace('2026', '2025') })), repos, 2025, '2026-12-17');
    expect(antigo.obraPrima).not.toBeNull();
  });

  it('vira três cartões novos no perfil, com SVG válido', () => {
    const s = calcular(commits, { ano: 2026, nome: 'Eu', usuario: 'eu', fonte: 'github' });
    s.projetos = p;
    const ids = cartoesDoPerfil(s).map((x) => x.id);
    expect(ids).toEqual(expect.arrayContaining(['obra-prima', 'canteiro', 'stack']));
    const sem = cartoesDoPerfil({ ...s, projetos: undefined }).map((x) => x.id);
    expect(sem).not.toContain('obra-prima');
  });
});

describe('projetos no duelo', () => {
  it('entram três cartões quando os dois lados têm a leitura de projetos', async () => {
    const { renderVersus } = await import('../src/core/versus');
    const s = calcular(commits, { ano: 2026, nome: 'Eu', usuario: 'eu', fonte: 'github' });
    const a = { stats: { ...s, projetos: analisarProjetos(commits, repos, 2026, '2026-12-17') }, avatar: null };
    const b = { stats: { ...s, usuario: 'outro', projetos: analisarProjetos(commits.slice(0, 60), repos, 2026, '2026-12-17') }, avatar: null };
    const ids = renderVersus(a, b).map((c) => c.id);
    expect(ids).toEqual(expect.arrayContaining(['vs-obra-prima', 'vs-canteiro', 'vs-stack']));
    expect(ids.at(-1)).toBe('vs-resultado');
    const semProjetos = renderVersus({ stats: s, avatar: null }, b).map((c) => c.id);
    expect(semProjetos).not.toContain('vs-obra-prima');
  });
});
