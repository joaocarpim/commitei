// Dados inventados para mostrar como fica, sem precisar de um repositório.
// Mesma semente, mesmo resultado.
import type { Commit } from './tipos';

function aleatorio(semente: number): () => number {
  let a = semente >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const MENSAGENS: [string, number][] = [
  ['feat: tela de cadastro', 6], ['fix: erro no login', 6], ['ajuste no layout', 7], ['ajustes', 5], ['wip', 4],
  ['corrige validação de cpf', 4], ['refactor: separa serviço de pagamento', 3], ['fix', 5], ['atualiza dependências', 3],
  ['feat: filtro por data', 4], ['fix: fuso horário no relatório', 3], ['teste do webhook', 3], ['remove código morto', 2],
  ['ajuste de margem', 4], ['ajusta consulta lenta', 3], ['feat: exportar planilha', 3], ['docs: atualiza readme', 2],
  ['chore: lint', 2], ['fix: erro ao abrir a câmera', 3], ['corrigindo de novo', 1], ['agora vai!!!', 1], ['de novo', 1],
  ['por favor funciona', 1], ['.', 1],
];

const LINGUAGENS: [Record<string, number>, number][] = [
  [{ TypeScript: 1 }, 9], [{ PHP: 1 }, 4], [{ JavaScript: 1 }, 4], [{ CSS: 1 }, 3], [{ SQL: 1 }, 2], [{ TypeScript: 0.6, CSS: 0.4 }, 4], [{ Shell: 1 }, 1],
];

function sortear<T>(rand: () => number, lista: [T, number][]): T {
  const total = lista.reduce((a, [, p]) => a + p, 0);
  let x = rand() * total;
  for (const [valor, p] of lista) {
    x -= p;
    if (x <= 0) return valor;
  }
  return lista[0][0];
}

export function commitsDeDemonstracao(ano = 2026): Commit[] {
  const rand = aleatorio(ano * 7 + 3);
  const repos = ['api-core', 'painel-web', 'app-mobile', 'infra'];
  const horasPeso = Array.from({ length: 24 }, (_, h) => {
    if (h >= 22 || h <= 2) return 7;
    if (h >= 14 && h <= 18) return 8;
    if (h >= 9 && h <= 12) return 5;
    if (h >= 3 && h <= 7) return 0.4;
    return 2;
  });
  const commits: Commit[] = [];
  let n = 0;
  const ate = Date.UTC(ano, 10, 30);
  for (let t = Date.UTC(ano, 0, 1); t <= ate; t += 86400000) {
    const d = new Date(t);
    const data = d.toISOString().slice(0, 10);
    const dow = d.getUTCDay();
    const mes = d.getUTCMonth();
    const dia = d.getUTCDate();
    if (mes === 6 && dia >= 8 && dia <= 19) continue; // férias
    const aquecido = mes === 7 && dia >= 3 && dia <= 27; // maratona de agosto
    const chance = aquecido ? 1 : dow === 0 || dow === 6 ? 0.2 : 0.8;
    if (rand() > chance) continue;
    let quantos = 1 + Math.floor(-Math.log(1 - rand()) * 2.4);
    if (mes === 9 && dia === 14) quantos = 31;
    for (let i = 0; i < quantos; i++) {
      const hora = sortear(rand, horasPeso.map((p, h): [number, number] => [h, p]));
      const minuto = Math.floor(rand() * 60);
      const msg = sortear(rand, MENSAGENS);
      const mix = sortear(rand, LINGUAGENS);
      const linhas = 4 + Math.floor(-Math.log(1 - rand()) * 55);
      const idiomas: Record<string, number> = {};
      for (const [lang, parte] of Object.entries(mix)) idiomas[lang] = Math.round(linhas * parte);
      const add = Math.round(linhas * 0.68);
      const relogio = `${data}T${String(hora).padStart(2, '0')}:${String(minuto).padStart(2, '0')}:00`;
      commits.push({
        hash: `demo${n++}`, relogio, data, hora, minuto, msg, add, del: linhas - add, idiomas,
        repo: sortear(rand, repos.map((r, i): [string, number] => [r, [6, 5, 3, 1][i]])),
      });
    }
  }
  return commits.sort((a, b) => (a.relogio < b.relogio ? -1 : 1));
}

// Leitura de projetos inventada para o exemplo (os commits do exemplo não têm projeto abandonado).
export function projetosDeDemonstracao(): import('./tipos').Projetos {
  return {
    obraPrima: { nome: 'api-core', fato: '612 commits em 148 dias', detalhe: 'De janeiro a dezembro. E ainda levou 31 estrelas.', estrelas: 31, commits: 612, linguagem: 'TypeScript' },
    obraParada: { nome: 'app-mobile', fato: 'Último commit em 14 de junho', detalhe: '87 commits e depois 186 dias sem ninguém passar lá. Placa na porta: obra embargada.' },
    abandonado: { nome: 'meu-saas-milionario', fato: 'Criado em 2 de março', detalhe: '4 commits em 2 dias e depois silêncio total. Alguém começou e abandonou.' },
    fenix: { nome: 'infra', fato: '97 dias parado', detalhe: 'Voltou das cinzas em 9 de setembro. Ninguém esperava, nem o próprio repositório.' },
    bombeiro: { nome: 'painel-web', fato: '41% dos commits são correção', detalhe: 'Ali não se desenvolve, se apaga incêndio. Traga o extintor.' },
    coruja: null,
    cemiterio: { quantos: 9, maisAntigo: 'todo-list-react', anos: 4 },
    stackAmor: { nome: 'TypeScript', fato: '64% dos commits', detalhe: 'O porto seguro de todo dia.' },
    stackDor: { nome: 'CSS', fato: '38% dos commits consertando algo', detalhe: 'Relação complicada. Toda vez que mexe, quebra alguma coisa.' },
    stackEsquecida: { nome: 'Python', fato: 'Último commit em 3 de abril', detalhe: 'Foi bom enquanto durou. Ela ainda manda lembranças.' },
  };
}
