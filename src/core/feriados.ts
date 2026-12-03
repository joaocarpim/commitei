// Feriados nacionais do Brasil, mais Carnaval e Corpus Christi (pontos facultativos
// nacionais, mas folga para quase todo mundo).

function pascoa(ano: number): number {
  // Algoritmo de Meeus/Jones/Butcher (calendário gregoriano).
  const a = ano % 19;
  const b = Math.floor(ano / 100);
  const c = ano % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const mes = Math.floor((h + l - 7 * m + 114) / 31);
  const dia = ((h + l - 7 * m + 114) % 31) + 1;
  return Date.UTC(ano, mes - 1, dia);
}

export function feriados(ano: number): Map<string, string> {
  const p = pascoa(ano);
  const DIA = 86400000;
  const iso = (ms: number): string => new Date(ms).toISOString().slice(0, 10);
  const lista: [string, string][] = [
    [`${ano}-01-01`, 'Ano-Novo'],
    [iso(p - 48 * DIA), 'Carnaval'],
    [iso(p - 47 * DIA), 'Carnaval'],
    [iso(p - 2 * DIA), 'Sexta-feira Santa'],
    [`${ano}-04-21`, 'Tiradentes'],
    [`${ano}-05-01`, 'Dia do Trabalho'],
    [iso(p + 60 * DIA), 'Corpus Christi'],
    [`${ano}-09-07`, 'Independência'],
    [`${ano}-10-12`, 'Nossa Senhora Aparecida'],
    [`${ano}-11-02`, 'Finados'],
    [`${ano}-11-15`, 'Proclamação da República'],
    [`${ano}-12-25`, 'Natal'],
  ];
  if (ano >= 2024) lista.push([`${ano}-11-20`, 'Consciência Negra']);
  return new Map(lista);
}
