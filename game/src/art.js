// Original SVG art for EMBERFALL — layered silhouettes and ember gradients,
// drawn in code so the game ships with zero image assets.

let uid = 0;
function grad(stops) {
  const id = 'g' + (++uid);
  const body = stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('');
  return { id, def: `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${body}</linearGradient>` };
}
const eyes = (x1, x2, y, c = '#ffd27a', r = 4.5) =>
  `<circle cx="${x1}" cy="${y}" r="${r}" fill="${c}"/><circle cx="${x2}" cy="${y}" r="${r}" fill="${c}"/>
   <circle cx="${x1}" cy="${y}" r="${r * 2.4}" fill="${c}" opacity=".18"/><circle cx="${x2}" cy="${y}" r="${r * 2.4}" fill="${c}" opacity=".18"/>`;

export function heroArt() {
  const cloak = grad([[0, '#5b3a8a'], [0.55, '#33204f'], [1, '#1a1030']]);
  const flame = grad([[0, '#ffe9b8'], [0.5, '#ff9a3d'], [1, '#c94a10']]);
  return `<svg viewBox="0 0 200 240" role="img" aria-label="The Ember Keeper">
  <defs>${cloak.def}${flame.def}</defs>
  <path d="M100 18 C66 34 52 74 56 118 L44 226 Q100 208 156 226 L144 118 C148 74 134 34 100 18Z" fill="url(#${cloak.id})"/>
  <path d="M100 18 C78 30 68 58 70 92 Q100 78 130 92 C132 58 122 30 100 18Z" fill="#241740"/>
  <ellipse cx="100" cy="72" rx="27" ry="30" fill="#120a20"/>
  ${eyes(89, 111, 70, '#ffb84d', 4)}
  <path d="M64 128 Q100 112 136 128 L132 150 Q100 136 68 150Z" fill="#c98a4b"/>
  <path d="M100 150 L88 226 Q100 218 112 226Z" fill="#0f0a1c" opacity=".55"/>
  <path d="M148 96 q26 10 22 44 q-16-6-24-22Z" fill="url(#${cloak.id})"/>
  <path d="M170 62 q14 22 0 40 q-14-18 0-40Z" fill="url(#${flame.id})"/>
  <path d="M170 80 q7 11 0 20 q-7-9 0-20Z" fill="#fff3d6"/>
  <rect x="52" y="150" width="34" height="46" rx="5" transform="rotate(-14 69 173)" fill="#f3e9d2" stroke="#8a5a34" stroke-width="3"/>
  <path d="M69 160 q8 12 0 22 q-8-10 0-22Z" transform="rotate(-14 69 173)" fill="url(#${flame.id})"/>
  <circle cx="100" cy="132" r="7" fill="url(#${flame.id})"/>
</svg>`;
}

const ART = {
  imp: () => {
    const b = grad([[0, '#8a4a6e'], [1, '#3d1e33']]);
    return `<defs>${b.def}</defs>
    <path d="M58 66 L30 18 L76 44Z" fill="#2c1626"/><path d="M142 66 L170 18 L124 44Z" fill="#2c1626"/>
    <ellipse cx="100" cy="128" rx="56" ry="72" fill="url(#${b.id})"/>
    <ellipse cx="100" cy="152" rx="34" ry="44" fill="#c98a9a" opacity=".5"/>
    ${eyes(80, 120, 104, '#ffe27a', 6)}
    <path d="M76 138 Q100 156 124 138 L116 152 L104 140 L94 154 L84 141Z" fill="#fff3d6"/>
    <path d="M48 140 q-30 26-14 58 l18-8 q-8-24 6-40Z" fill="url(#${b.id})"/>
    <path d="M152 140 q30 26 14 58 l-18-8 q8-24-6-40Z" fill="url(#${b.id})"/>
    <path d="M100 40 q10 18 0 30 q-10-12 0-30Z" fill="#ff9a3d"/>`;
  },
  hound: () => {
    const b = grad([[0, '#6e3a2a'], [1, '#2c150e']]);
    return `<defs>${b.def}</defs>
    <path d="M40 210 L52 120 Q46 76 84 58 L150 44 Q186 52 188 86 L176 108 L128 104 L118 210 L92 210 L84 140 L66 210Z" fill="url(#${b.id})"/>
    <path d="M84 58 L66 16 L104 40Z" fill="#1d0d08"/><path d="M128 48 L124 8 L152 38Z" fill="#1d0d08"/>
    ${eyes(158, 178, 74, '#ff8a3d', 4.5)}
    <path d="M150 96 l8 16 l8-14 l8 14 l6-18Z" fill="#fff3d6"/>
    <path d="M52 118 q-34 6-40 40 q22 4 38-16Z" fill="url(#${b.id})"/>
    <path d="M70 96 q14-22 34-24 q-4 18-18 28Z" fill="#ff9a3d" opacity=".85"/>
    <path d="M96 84 q12-18 28-20 q-3 15-15 24Z" fill="#ffc46b" opacity=".8"/>`;
  },
  wraith: () => {
    const b = grad([[0, '#7a8fd0'], [0.6, '#3d4a7a'], [1, '#1a2140']]);
    return `<defs>${b.def}</defs>
    <path d="M100 14 C64 30 52 78 58 130 L46 224 L72 196 L90 228 L106 198 L126 228 L140 196 L154 224 L142 130 C148 78 136 30 100 14Z" fill="url(#${b.id})" opacity=".94"/>
    <ellipse cx="100" cy="76" rx="30" ry="36" fill="#0c1126"/>
    ${eyes(88, 112, 72, '#aee6ff', 5)}
    <ellipse cx="100" cy="98" rx="8" ry="13" fill="#0c1126"/>
    <path d="M58 140 q-34 4-44 34 q26 8 46-12Z" fill="url(#${b.id})"/>
    <path d="M142 140 q34 4 44 34 q-26 8-46-12Z" fill="url(#${b.id})"/>
    <circle cx="100" cy="150" r="13" fill="#aee6ff" opacity=".28"/><circle cx="100" cy="150" r="6" fill="#dff6ff"/>`;
  },
  golem: () => {
    const b = grad([[0, '#7a6a58'], [1, '#38302a']]);
    return `<defs>${b.def}</defs>
    <path d="M62 70 L138 70 L150 150 L138 222 L108 222 L100 160 L92 222 L62 222 L50 150Z" fill="url(#${b.id})"/>
    <path d="M50 84 L14 110 L26 196 L56 186 L60 120Z" fill="url(#${b.id})"/>
    <path d="M150 84 L186 110 L174 196 L144 186 L140 120Z" fill="url(#${b.id})"/>
    <path d="M74 30 L126 30 L134 74 L66 74Z" fill="#574a3d"/>
    ${eyes(88, 112, 52, '#ff8a3d', 4.5)}
    <path d="M78 96 l16 22 l-10 26 M122 92 l-12 30 l14 20" stroke="#ff9a3d" stroke-width="4" fill="none" stroke-linecap="round"/>
    <circle cx="100" cy="126" r="11" fill="#ff9a3d"/><circle cx="100" cy="126" r="5" fill="#ffe9b8"/>
    <path d="M62 70 l20-16 l14 12 M138 70 l-16-18 l-16 10" stroke="#574a3d" stroke-width="9" fill="none"/>`;
  },
  cultist: () => {
    const b = grad([[0, '#7a2a3a'], [1, '#33101c']]);
    return `<defs>${b.def}</defs>
    <path d="M100 22 C70 36 60 76 64 118 L54 226 Q100 210 146 226 L136 118 C140 76 130 36 100 22Z" fill="url(#${b.id})"/>
    <ellipse cx="100" cy="74" rx="25" ry="29" fill="#160812"/>
    ${eyes(90, 110, 72, '#ff6b5e', 4)}
    <path d="M100 118 q16 24 0 44 q-16-20 0-44Z" fill="#ff9a3d"/>
    <path d="M136 120 l40-34 l8 10 l-36 38Z" fill="#c9ccd6"/>
    <rect x="128" y="126" width="22" height="8" rx="3" transform="rotate(-42 139 130)" fill="#8a5a34"/>
    <path d="M64 150 q-22 30-10 58 l16-6 q-4-26 6-42Z" fill="url(#${b.id})"/>`;
  },
  knight: () => {
    const b = grad([[0, '#c9d4e6'], [0.55, '#7a8aa8'], [1, '#3d4a63']]);
    return `<defs>${b.def}</defs>
    <path d="M100 8 q30 26 6 52 q-6-26-6-52Z" fill="#e5484d"/>
    <path d="M70 44 h60 l6 52 h-72Z" fill="url(#${b.id})"/>
    <rect x="78" y="66" width="44" height="8" rx="4" fill="#10182a"/>
    ${eyes(90, 110, 70, '#aee6ff', 3.5)}
    <path d="M58 104 h84 l10 122 h-104Z" fill="url(#${b.id})"/>
    <path d="M100 104 v122 M58 150 h92" stroke="#3d4a63" stroke-width="4"/>
    <path d="M24 116 q30-16 44 0 l-4 84 q-20 14-36 0Z" fill="url(#${b.id})" stroke="#2c3850" stroke-width="3"/>
    <path d="M46 132 q10 16 0 30 q-10-14 0-30Z" fill="#5ec8e6"/>
    <path d="M150 100 l34-52 l10 8 l-30 56Z" fill="#e8eef8"/><rect x="140" y="104" width="26" height="8" rx="3" transform="rotate(52 153 108)" fill="#8a5a34"/>`;
  },
  witch: () => {
    const b = grad([[0, '#3a6e4a'], [1, '#14291c']]);
    return `<defs>${b.def}</defs>
    <path d="M100 6 L138 84 Q100 66 62 84Z" fill="#1d3325"/>
    <ellipse cx="100" cy="86" rx="58" ry="13" fill="#24402e"/>
    <ellipse cx="100" cy="104" rx="24" ry="26" fill="#c9b896"/>
    ${eyes(91, 109, 100, '#43d9a3', 4)}
    <path d="M88 120 q12 8 24 0" stroke="#5c4a33" stroke-width="3.5" fill="none" stroke-linecap="round"/>
    <path d="M72 132 Q100 120 128 132 L142 226 Q100 210 58 226Z" fill="url(#${b.id})"/>
    <path d="M132 140 l44-66 l9 7 l-38 70Z" fill="#5c4230"/>
    <circle cx="182" cy="70" r="11" fill="#43d9a3"/><circle cx="182" cy="70" r="5" fill="#d8ffef"/>
    <path d="M64 160 q-26 22-20 52 l16-4 q0-26 12-40Z" fill="url(#${b.id})"/>
    <path d="M84 176 q6 14-2 26 M116 172 q8 16 0 30" stroke="#43d9a3" stroke-width="3" fill="none" opacity=".7"/>`;
  },
  brute: () => {
    const b = grad([[0, '#4a3a5e'], [1, '#1a1226']]);
    return `<defs>${b.def}</defs>
    <path d="M52 62 Q100 30 148 62 L160 160 L146 226 L112 226 L100 168 L88 226 L54 226 L40 160Z" fill="url(#${b.id})"/>
    <path d="M44 84 L6 130 L20 212 L52 196 L54 128Z" fill="url(#${b.id})"/>
    <path d="M156 84 L194 130 L180 212 L148 196 L146 128Z" fill="url(#${b.id})"/>
    <path d="M70 44 L52 8 L86 30Z" fill="#c9ccd6"/><path d="M130 44 L148 8 L114 30Z" fill="#c9ccd6"/>
    <ellipse cx="100" cy="76" rx="32" ry="30" fill="#241838"/>
    ${eyes(87, 113, 72, '#ff6b5e', 5)}
    <path d="M80 96 h40 l-6 12 h-28Z" fill="#fff3d6"/>
    <path d="M66 130 l20 18 M134 130 l-20 18 M100 122 v34" stroke="#9d7bff" stroke-width="4" stroke-linecap="round" opacity=".8"/>`;
  },
  serpent: () => {
    const b = grad([[0, '#2a7a8a'], [1, '#10333d']]);
    return `<defs>${b.def}</defs>
    <path d="M36 226 Q30 160 78 148 Q128 136 118 92 Q110 52 148 34 L172 58 Q140 74 146 108 Q152 152 104 168 Q62 182 68 226Z" fill="url(#${b.id})"/>
    <path d="M148 34 L196 44 L178 76 L140 66Z" fill="url(#${b.id})"/>
    ${eyes(166, 184, 52, '#ffe27a', 4)}
    <path d="M176 70 l4 16 l8-14" fill="#fff3d6"/>
    <path d="M196 58 q18 4 22 16 M196 66 q16 10 16 22" stroke="#e5484d" stroke-width="4" fill="none" stroke-linecap="round"/>
    <path d="M92 60 l-14-30 l26 12 M72 104 l-26-20 l30 2" fill="#5ec8e6" opacity=".85"/>
    <path d="M60 196 q30-14 58-4 M84 160 q34-8 52-26" stroke="#aee6ff" stroke-width="3.5" fill="none" opacity=".55"/>`;
  },
  sovereign: () => {
    const b = grad([[0, '#5e2a3a'], [0.55, '#33182a'], [1, '#180c18']]);
    const f = grad([[0, '#ffe9b8'], [0.5, '#ff9a3d'], [1, '#c94a10']]);
    return `<defs>${b.def}${f.def}</defs>
    <path d="M100 44 C62 58 48 104 54 152 L38 232 Q100 214 162 232 L146 152 C152 104 138 58 100 44Z" fill="url(#${b.id})"/>
    <path d="M64 44 L74 10 L92 36 L100 4 L108 36 L126 10 L136 44 Q100 32 64 44Z" fill="url(#${f.id})"/>
    <ellipse cx="100" cy="84" rx="29" ry="34" fill="#140810"/>
    ${eyes(88, 112, 80, '#ffc46b', 5)}
    <path d="M84 106 q16 10 32 0" stroke="#ff9a3d" stroke-width="3.5" fill="none" stroke-linecap="round"/>
    <path d="M56 130 q-36 26-28 66 l20-6 q-4-32 16-50Z" fill="url(#${b.id})"/>
    <path d="M146 128 l30-58" stroke="#8a5a34" stroke-width="8" stroke-linecap="round"/>
    <circle cx="180" cy="58" r="17" fill="url(#${f.id})"/><circle cx="180" cy="58" r="8" fill="#fff3d6"/>
    <path d="M100 140 q18 26 0 50 q-18-24 0-50Z" fill="url(#${f.id})"/>
    <path d="M70 196 h60" stroke="#f2c14e" stroke-width="5" stroke-linecap="round"/>`;
  },
};

export function enemyArt(kind) {
  const draw = ART[kind] || ART.imp;
  return `<svg viewBox="0 0 200 240" role="img" aria-label="${kind}">${draw()}</svg>`;
}

export const NODE_ICONS = {
  battle: '⚔️', elite: '💀', rest: '🔥', shop: '🪙', event: '❓', boss: '👑', start: '◆',
};
