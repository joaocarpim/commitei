import { SEMANA, MESES, formatarData } from './datas.js';

const BLOCOS = '▁▂▃▄▅▆▇█';

function pintar(ativo) {
  const c = (codigo) => (texto) => (ativo ? `\x1b[${codigo}m${texto}\x1b[0m` : String(texto));
  return { negrito: c('1'), fraco: c('2'), ouro: c('33'), azul: c('34'), rosa: c('35'), verde: c('32'), vermelho: c('31') };
}

function plural(n, um, varios) {
  return `${fmt(n)} ${n === 1 ? um : varios}`;
}

function fmt(n) {
  return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

export function histograma(horas) {
  const max = Math.max(...horas, 1);
  return horas.map((n) => BLOCOS[Math.min(7, Math.floor((n / max) * 7.999))]).join('');
}

export function resumoTerminal(s, { cor = false, mostrarProjetos = true } = {}) {
  const p = pintar(cor);
  const l = [];
  const curta = (d) => { const f = formatarData(d); return `${f.dia} ${f.mes.slice(0, 3)}`; };
  l.push('');
  l.push(`  ${p.negrito('commitei')} ${p.ouro(String(s.ano))}${s.nome ? p.fraco(`  de ${s.nome}`) : ''}`);
  l.push('');
  l.push(`  ${p.negrito(plural(s.total, 'commit', 'commits'))} em ${plural(s.dias, 'dia', 'dias')}, ${plural(s.nRepos, 'projeto', 'projetos')}`);
  l.push(`  ${p.negrito(String(s.horaCampea).padStart(2, '0') + 'h')} é a sua hora favorita  ${p.azul(histograma(s.horas))}`);
  l.push(`  Dia da semana: ${SEMANA[s.semanaCampea]}. Mês mais cheio: ${MESES[s.mesCampeao]}.`);
  if (s.sequencia.dias > 1) l.push(`  Maior sequência: ${p.negrito(s.sequencia.dias + ' dias')} (${curta(s.sequencia.inicio)} a ${curta(s.sequencia.fim)})`);
  else if (s.sequencia.dias === 1) l.push(`  Maior sequência: ${p.negrito('1 dia')} (${curta(s.sequencia.inicio)})`);
  if (s.pausa.dias > 0) l.push(`  Maior pausa: ${s.pausa.dias} dias (${curta(s.pausa.de)} a ${curta(s.pausa.ate)})`);
  if (s.diaInsano) l.push(`  Dia mais insano: ${curta(s.diaInsano.data)}, ${p.negrito(plural(s.diaInsano.commits, 'commit', 'commits'))}`);
  l.push(`  Depois da meia-noite: ${plural(s.madrugada, 'commit', 'commits')} (${Math.round(s.madrugadaPct * 100)}%)`);
  if (s.idiomas.length) l.push(`  Linguagens: ${s.idiomas.slice(0, 4).map((i) => `${i.nome} ${Math.round(i.pct * 100)}%`).join(', ')}`);
  if (s.palavras.length) l.push(`  Palavras: ${s.palavras.slice(0, 5).map((w) => `${w.palavra} ${w.n}×`).join(', ')}`);
  l.push(`  "fix" em ${plural(s.contagens.fix, 'commit', 'commits')}, "ajuste" em ${s.contagens.ajuste}`);
  l.push(`  Você é ${p.rosa(s.persona.titulo)}. ${p.fraco(s.persona.texto)}`);
  if (mostrarProjetos && s.repos.length) {
    l.push('');
    l.push(`  ${p.fraco('Projetos (só aqui no terminal): ' + s.repos.slice(0, 5).map((r) => `${r.nome} ${r.commits}`).join(', '))}`);
  }
  l.push('');
  return l.join('\n');
}
