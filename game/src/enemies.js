// Enemy roster for EMBERFALL. Each enemy cycles a pattern of intents so the
// player can always read what happens next and plan around it.
// Intent kinds: atk (hits), def (gains block), buff (strength), debuff (weakens you),
//                summon handled by boss patterns in main.js.

export const ENEMIES = {
  soot_imp: { name: 'Soot Imp', hp: [24, 30], art: 'imp', tier: 1, pattern: [
    { kind: 'atk', value: 6, label: 'Scratch' },
    { kind: 'atk', value: 4, hits: 2, label: 'Double Scratch' },
    { kind: 'def', value: 7, label: 'Cower' },
  ] },
  cinder_hound: { name: 'Cinder Hound', hp: [30, 38], art: 'hound', tier: 1, pattern: [
    { kind: 'atk', value: 8, label: 'Maul' },
    { kind: 'buff', value: 2, label: 'Howl' },
    { kind: 'atk', value: 5, hits: 2, label: 'Savage Bites' },
  ] },
  ash_wraith: { name: 'Ash Wraith', hp: [34, 42], art: 'wraith', tier: 1, pattern: [
    { kind: 'debuff', value: 2, label: 'Chilling Gaze' },
    { kind: 'atk', value: 10, label: 'Soul Rend' },
    { kind: 'atk', value: 7, label: 'Wail' },
  ] },
  slag_golem: { name: 'Slag Golem', hp: [52, 64], art: 'golem', tier: 2, pattern: [
    { kind: 'def', value: 12, label: 'Harden' },
    { kind: 'atk', value: 13, label: 'Slam' },
    { kind: 'atk', value: 16, label: 'Overhead Crush' },
  ] },
  ember_cultist: { name: 'Ember Cultist', hp: [38, 46], art: 'cultist', tier: 2, pattern: [
    { kind: 'buff', value: 3, label: 'Dark Litany' },
    { kind: 'atk', value: 7, label: 'Ritual Dagger' },
    { kind: 'atk', value: 9, label: 'Fanatic Strike' },
  ] },
  mirror_knight: { name: 'Mirror Knight', hp: [58, 70], art: 'knight', tier: 2, pattern: [
    { kind: 'atk', value: 11, label: 'Mirror Slash' },
    { kind: 'def', value: 14, label: 'Raise Aegis' },
    { kind: 'atk', value: 7, hits: 3, label: 'Prism Flurry' },
  ] },
  thorn_witch: { name: 'Thorn Witch', hp: [44, 54], art: 'witch', tier: 2, pattern: [
    { kind: 'debuff', value: 2, label: 'Withering Curse' },
    { kind: 'atk', value: 12, label: 'Thorn Lance' },
    { kind: 'def', value: 10, label: 'Briar Shroud' },
  ] },
  // ---- elites ----
  obsidian_brute: { name: 'Obsidian Brute', hp: [96, 110], art: 'brute', tier: 3, elite: true, pattern: [
    { kind: 'atk', value: 15, label: 'Quake Fist' },
    { kind: 'buff', value: 3, label: 'Rage' },
    { kind: 'atk', value: 9, hits: 2, label: 'Twin Hammers' },
    { kind: 'def', value: 16, label: 'Stonehide' },
  ] },
  storm_serpent: { name: 'Storm Serpent', hp: [84, 96], art: 'serpent', tier: 3, elite: true, pattern: [
    { kind: 'atk', value: 6, hits: 3, label: 'Lightning Coils' },
    { kind: 'debuff', value: 2, label: 'Static Shroud' },
    { kind: 'atk', value: 18, label: 'Skyfall Fang' },
  ] },
  // ---- boss ----
  ashen_sovereign: { name: 'The Ashen Sovereign', hp: [168, 168], art: 'sovereign', tier: 4, boss: true, pattern: [
    { kind: 'atk', value: 14, label: 'Scepter of Cinders' },
    { kind: 'buff', value: 2, label: 'Coronation of Ash' },
    { kind: 'atk', value: 8, hits: 3, label: 'Rain of Embers' },
    { kind: 'def', value: 20, label: 'Throne of Slag' },
    { kind: 'debuff', value: 2, label: 'Decree of Weakness' },
    { kind: 'atk', value: 24, label: 'Final Pyre' },
  ] },
};

export function encounterFor(floor, kind, rng) {
  const pick = (arr) => arr[Math.floor(rng() * arr.length)];
  if (kind === 'boss') return ['ashen_sovereign'];
  if (kind === 'elite') return [pick(['obsidian_brute', 'storm_serpent'])];
  const tier1 = ['soot_imp', 'cinder_hound', 'ash_wraith'];
  const tier2 = ['slag_golem', 'ember_cultist', 'mirror_knight', 'thorn_witch'];
  if (floor <= 2) return [pick(tier1)];
  if (floor <= 4) return rng() < 0.5 ? [pick(tier1), pick(tier1)] : [pick(tier2)];
  return rng() < 0.55 ? [pick(tier2), pick(tier1)] : [pick(tier2)];
}

export function intentText(intent, strength) {
  const v = intent.value + (intent.kind === 'atk' ? strength : 0);
  if (intent.kind === 'atk') return { icon: '⚔️', main: intent.hits ? `${v}×${intent.hits}` : `${v}`, label: intent.label };
  if (intent.kind === 'def') return { icon: '🛡️', main: `${intent.value}`, label: intent.label };
  if (intent.kind === 'buff') return { icon: '⬆️', main: `+${intent.value} Str`, label: intent.label };
  return { icon: '🌀', main: `Weak ${intent.value}`, label: intent.label };
}
