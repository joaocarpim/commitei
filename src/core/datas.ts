// Datas sem fuso: o relógio que ficou gravado no commit é o que vale.
export const SEMANA = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
export const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

export function numeroDoDia(data: string): number {
  const [a, m, d] = data.split('-').map(Number);
  return Math.round(Date.UTC(a, m - 1, d) / 86400000);
}

export function dataDoNumero(n: number): string {
  return new Date(n * 86400000).toISOString().slice(0, 10);
}

export function diaDaSemana(data: string): number {
  const [a, m, d] = data.split('-').map(Number);
  return new Date(Date.UTC(a, m - 1, d)).getUTCDay();
}

export function formatarData(data: string): { dia: number; mes: string; semana: string; texto: string } {
  const [, m, d] = data.split('-').map(Number);
  return { dia: d, mes: MESES[m - 1], semana: SEMANA[diaDaSemana(data)], texto: `${d} de ${MESES[m - 1]}` };
}

export function diasNoAno(ano: number): number {
  return (ano % 4 === 0 && ano % 100 !== 0) || ano % 400 === 0 ? 366 : 365;
}
