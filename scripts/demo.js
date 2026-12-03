// Gera uma página de exemplo com dados inventados: node scripts/demo.js [saida.html]
import { writeFileSync } from 'node:fs';
import { calcular } from '../src/stats.js';
import { commitsDeDemonstracao } from '../src/demo.js';
import { montarPagina } from '../src/pagina.js';

const saida = process.argv[2] || 'commitei-demo.html';
const stats = calcular(commitsDeDemonstracao(2026), { ano: 2026, nome: 'Ana' });
writeFileSync(saida, montarPagina(stats));
console.log(`Exemplo gravado em ${saida} (${stats.total} commits inventados)`);
