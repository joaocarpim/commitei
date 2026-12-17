import type { Humor } from '../core/humor';

// A estrela do commitei em seis expressões. Desenho próprio, em SVG, 200×200.

const PONTAS = '100,14 123,66 179,72 137,110 149,166 100,138 51,166 63,110 21,72 77,66';

function estrela(gradiente: string, extra = ''): string {
  return `<g class="m-corpo">
    <polygon points="${PONTAS}" fill="#15152B" stroke="#15152B" stroke-width="22" stroke-linejoin="round"/>
    <polygon points="${PONTAS}" fill="url(#${gradiente})" stroke="url(#${gradiente})" stroke-width="15" stroke-linejoin="round"/>
    <ellipse cx="74" cy="56" rx="12" ry="5.5" fill="#FFF6D0" opacity="0.8" transform="rotate(-28 74 56)"/>
    ${extra}
  </g>`;
}

const olhoAberto = (cx: number, cy: number) => `<g class="m-olho"><ellipse cx="${cx}" cy="${cy}" rx="8" ry="11" fill="#15152B"/><circle cx="${cx + 3}" cy="${cy - 4}" r="3" fill="#fff"/></g>`;
const bochechas = (op = 0.55) => `<circle cx="64" cy="118" r="8" fill="#FF3E8E" opacity="${op}"/><circle cx="136" cy="118" r="8" fill="#FF3E8E" opacity="${op}"/>`;

const ROSTOS: Record<Exclude<Humor, 'lendario'>, string> = {
  feliz: `${olhoAberto(80, 92)}${olhoAberto(120, 92)}${bochechas()}
    <path d="M82 116 Q100 134 118 116" stroke="#15152B" stroke-width="6" fill="none" stroke-linecap="round"/>`,
  'muito-feliz': `<path d="M70 94 Q80 82 90 94" stroke="#15152B" stroke-width="6" fill="none" stroke-linecap="round"/>
    <path d="M110 94 Q120 82 130 94" stroke="#15152B" stroke-width="6" fill="none" stroke-linecap="round"/>${bochechas(0.75)}
    <path d="M78 110 Q100 146 122 110 Z" fill="#15152B" stroke="#15152B" stroke-width="4" stroke-linejoin="round"/>
    <path d="M90 128 Q100 136 110 128 Q100 122 90 128 Z" fill="#FF3E8E"/>`,
  triste: `<path d="M70 82 L88 88" stroke="#15152B" stroke-width="5" stroke-linecap="round"/><path d="M130 82 L112 88" stroke="#15152B" stroke-width="5" stroke-linecap="round"/>
    <g class="m-olho"><ellipse cx="80" cy="98" rx="7" ry="8" fill="#15152B"/></g><g class="m-olho"><ellipse cx="120" cy="98" rx="7" ry="8" fill="#15152B"/></g>
    <path d="M84 128 Q100 114 116 128" stroke="#15152B" stroke-width="6" fill="none" stroke-linecap="round"/>`,
  chorando: `<path d="M70 94 Q80 102 90 94" stroke="#15152B" stroke-width="6" fill="none" stroke-linecap="round"/>
    <path d="M110 94 Q120 102 130 94" stroke="#15152B" stroke-width="6" fill="none" stroke-linecap="round"/>
    <path d="M84 132 Q100 108 116 132 Q100 124 84 132 Z" fill="#15152B" stroke="#15152B" stroke-width="4" stroke-linejoin="round"/>
    <g class="m-lagrimas" fill="#5AB8FF"><path class="m-lagrima" d="M76 102 q-6 12 0 18 q6 -6 0 -18z"/><path class="m-lagrima l2" d="M124 102 q-6 12 0 18 q6 -6 0 -18z"/></g>`,
  raiva: `<path d="M68 80 L92 92" stroke="#15152B" stroke-width="7" stroke-linecap="round"/><path d="M132 80 L108 92" stroke="#15152B" stroke-width="7" stroke-linecap="round"/>
    <g class="m-olho"><ellipse cx="82" cy="100" rx="6" ry="6" fill="#15152B"/></g><g class="m-olho"><ellipse cx="118" cy="100" rx="6" ry="6" fill="#15152B"/></g>
    <rect x="82" y="118" width="36" height="14" rx="4" fill="#fff" stroke="#15152B" stroke-width="4"/>
    <path d="M94 118 V132 M106 118 V132" stroke="#15152B" stroke-width="3"/>`,
};

export function mascoteSvg(humor: Humor, id: string): string {
  const grad = `m-ouro-${id}`;
  const defs = `<defs>
    <linearGradient id="${grad}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE27A"/><stop offset="0.55" stop-color="#FFC529"/><stop offset="1" stop-color="#F59E0B"/></linearGradient>
    <linearGradient id="m-brava-${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFB07A"/><stop offset="0.6" stop-color="#FF6A2B"/><stop offset="1" stop-color="#E0361B"/></linearGradient>
  </defs>`;
  if (humor === 'lendario') {
    // A expressão máxima: óculos escuros, sorriso de canto e um conversível.
    const rosto = `<path d="M60 84 L140 84" stroke="#15152B" stroke-width="5"/>
      <path d="M60 84 Q62 104 82 104 Q96 102 96 86 Z" fill="#15152B"/><path d="M104 86 Q104 102 118 104 Q138 104 140 84 Z" fill="#15152B"/>
      <path d="M68 88 L78 88" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity="0.8"/><path d="M112 88 L122 88" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity="0.8"/>
      <path d="M86 120 Q104 132 120 114" stroke="#15152B" stroke-width="6" fill="none" stroke-linecap="round"/>`;
    return `<svg viewBox="0 0 260 200" class="m-svg m-lendario" aria-hidden="true">${defs}
      <g class="m-vento" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round" opacity="0.55"><path d="M4 92 H40"/><path d="M14 116 H46"/><path d="M0 140 H34"/></g>
      <g class="m-carro">
        <g transform="translate(66 4) scale(0.66)">${estrela(grad, rosto)}</g>
        <path d="M54 128 Q70 106 112 108 L176 108 Q198 108 212 124 L242 130 Q254 134 254 150 L254 166 L48 166 L48 146 Q48 134 54 128 Z" fill="#FF3E8E" stroke="#15152B" stroke-width="6" stroke-linejoin="round"/>
        <path d="M120 108 L134 84 L148 84" stroke="#15152B" stroke-width="5" fill="none" stroke-linecap="round"/>
        <rect x="236" y="138" width="14" height="8" rx="3" fill="#FFE27A" stroke="#15152B" stroke-width="3"/>
        <path d="M60 150 H244" stroke="#15152B" stroke-width="3" opacity="0.35"/>
        <g class="m-roda"><circle cx="92" cy="168" r="20" fill="#15152B"/><circle cx="92" cy="168" r="8" fill="#9AA0B8"/></g>
        <g class="m-roda"><circle cx="212" cy="168" r="20" fill="#15152B"/><circle cx="212" cy="168" r="8" fill="#9AA0B8"/></g>
      </g>
    </svg>`;
  }
  const brava = humor === 'raiva';
  const vapor = brava ? `<g class="m-vapor" fill="#FFFFFF" opacity="0.8"><circle cx="40" cy="30" r="9"/><circle cx="160" cy="26" r="8"/></g>` : '';
  const brilhos = humor === 'muito-feliz' ? `<g class="m-brilhos" fill="#FFC529"><path d="M18 40 l4 10 10 4 -10 4 -4 10 -4 -10 -10 -4 10 -4z"/><path d="M178 34 l3 8 8 3 -8 3 -3 8 -3 -8 -8 -3 8 -3z" fill="#FF3E8E"/></g>` : '';
  return `<svg viewBox="0 0 200 200" class="m-svg m-${humor}" aria-hidden="true">${defs}${vapor}${brilhos}${estrela(brava ? `m-brava-${id}` : grad, ROSTOS[humor])}</svg>`;
}
