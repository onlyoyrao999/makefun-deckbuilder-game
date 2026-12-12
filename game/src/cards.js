// Card pool, relics and potions for EMBERFALL.
// A card definition is data; combat.js interprets `fx` (a list of effects).
// fx verbs: dmg, dmgAll, block, draw, energy, strength, vulnerable, weak,
//           burn (damage over time), heal, gold, exhaustSelf is implied by `exhaust`.

export const CARDS = {
  // ---- starting deck ----
  ember_strike: { name: 'Ember Strike', type: 'attack', cost: 1, icon: '🗡️', rarity: 'starter',
    text: 'Deal <b>6</b> damage.', fx: [{ dmg: 6 }], up: { text: 'Deal <b>9</b> damage.', fx: [{ dmg: 9 }] } },
  ash_guard: { name: 'Ash Guard', type: 'skill', cost: 1, icon: '🛡️', rarity: 'starter',
    text: 'Gain <b>5</b> Block.', fx: [{ block: 5 }], up: { text: 'Gain <b>8</b> Block.', fx: [{ block: 8 }] } },
  kindle: { name: 'Kindle', type: 'skill', cost: 0, icon: '🔥', rarity: 'starter',
    text: 'Apply <b>3</b> Burn. Exhaust.', fx: [{ burn: 3 }], exhaust: true,
    up: { text: 'Apply <b>5</b> Burn. Exhaust.', fx: [{ burn: 5 }] } },

  // ---- common ----
  twin_fangs: { name: 'Twin Fangs', type: 'attack', cost: 1, icon: '🐺', rarity: 'common',
    text: 'Deal <b>4</b> damage twice.', fx: [{ dmg: 4 }, { dmg: 4 }],
    up: { text: 'Deal <b>5</b> damage twice.', fx: [{ dmg: 5 }, { dmg: 5 }] } },
  cinder_wall: { name: 'Cinder Wall', type: 'skill', cost: 2, icon: '🧱', rarity: 'common',
    text: 'Gain <b>12</b> Block.', fx: [{ block: 12 }], up: { text: 'Gain <b>16</b> Block.', fx: [{ block: 16 }] } },
  spark_dart: { name: 'Spark Dart', type: 'attack', cost: 0, icon: '✨', rarity: 'common',
    text: 'Deal <b>3</b> damage. Draw <b>1</b> card.', fx: [{ dmg: 3 }, { draw: 1 }],
    up: { text: 'Deal <b>5</b> damage. Draw <b>1</b> card.', fx: [{ dmg: 5 }, { draw: 1 }] } },
  soot_veil: { name: 'Soot Veil', type: 'skill', cost: 1, icon: '🌫️', rarity: 'common',
    text: 'Apply <b>2</b> Weak to ALL enemies.', fx: [{ weakAll: 2 }], target: 'all',
    up: { text: 'Apply <b>3</b> Weak to ALL enemies.', fx: [{ weakAll: 3 }] } },
  heavy_swing: { name: 'Heavy Swing', type: 'attack', cost: 2, icon: '🪓', rarity: 'common',
    text: 'Deal <b>14</b> damage.', fx: [{ dmg: 14 }], up: { text: 'Deal <b>19</b> damage.', fx: [{ dmg: 19 }] } },
  stoke: { name: 'Stoke the Coals', type: 'skill', cost: 1, icon: '♨️', rarity: 'common',
    text: 'Gain <b>2</b> Strength.', fx: [{ strength: 2 }], target: 'self',
    up: { text: 'Gain <b>3</b> Strength.', fx: [{ strength: 3 }] } },
  smoke_step: { name: 'Smoke Step', type: 'skill', cost: 1, icon: '💨', rarity: 'common',
    text: 'Gain <b>6</b> Block. Draw <b>1</b> card.', fx: [{ block: 6 }, { draw: 1 }], target: 'self',
    up: { text: 'Gain <b>9</b> Block. Draw <b>1</b> card.', fx: [{ block: 9 }, { draw: 1 }] } },
  brand: { name: 'Brand', type: 'attack', cost: 1, icon: '🔱', rarity: 'common',
    text: 'Deal <b>5</b> damage. Apply <b>2</b> Vulnerable.', fx: [{ dmg: 5 }, { vulnerable: 2 }],
    up: { text: 'Deal <b>7</b> damage. Apply <b>3</b> Vulnerable.', fx: [{ dmg: 7 }, { vulnerable: 3 }] } },
  pyre_wave: { name: 'Pyre Wave', type: 'attack', cost: 2, icon: '🌊', rarity: 'common',
    text: 'Deal <b>8</b> damage to ALL enemies.', fx: [{ dmgAll: 8 }], target: 'all',
    up: { text: 'Deal <b>11</b> damage to ALL enemies.', fx: [{ dmgAll: 11 }] } },
  coal_snack: { name: 'Coal Snack', type: 'skill', cost: 1, icon: '🍖', rarity: 'common',
    text: 'Heal <b>6</b> HP. Exhaust.', fx: [{ heal: 6 }], exhaust: true, target: 'self',
    up: { text: 'Heal <b>10</b> HP. Exhaust.', fx: [{ heal: 10 }] } },

  // ---- uncommon ----
  immolate: { name: 'Immolate', type: 'attack', cost: 2, icon: '☄️', rarity: 'uncommon',
    text: 'Deal <b>10</b> damage. Apply <b>4</b> Burn.', fx: [{ dmg: 10 }, { burn: 4 }],
    up: { text: 'Deal <b>14</b> damage. Apply <b>6</b> Burn.', fx: [{ dmg: 14 }, { burn: 6 }] } },
  furnace_heart: { name: 'Furnace Heart', type: 'power', cost: 2, icon: '❤️‍🔥', rarity: 'uncommon',
    text: 'At the start of your turn, gain <b>1</b> Energy.', fx: [{ power: 'furnace' }], target: 'self',
    up: { cost: 1, text: 'At the start of your turn, gain <b>1</b> Energy.' } },
  ash_phalanx: { name: 'Ash Phalanx', type: 'power', cost: 1, icon: '🏰', rarity: 'uncommon',
    text: 'At the end of your turn, gain <b>4</b> Block.', fx: [{ power: 'phalanx' }], target: 'self',
    up: { text: 'At the end of your turn, gain <b>7</b> Block.', fx: [{ power: 'phalanx+' }] } },
  second_wind: { name: 'Second Wind', type: 'skill', cost: 1, icon: '🌬️', rarity: 'uncommon',
    text: 'Gain <b>2</b> Energy. Draw <b>2</b> cards. Exhaust.', fx: [{ energy: 2 }, { draw: 2 }],
    exhaust: true, target: 'self',
    up: { text: 'Gain <b>2</b> Energy. Draw <b>3</b> cards. Exhaust.', fx: [{ energy: 2 }, { draw: 3 }] } },
  shatter: { name: 'Shatter', type: 'attack', cost: 1, icon: '💥', rarity: 'uncommon',
    text: 'Deal damage equal to your Block.', fx: [{ dmgBlock: 1 }],
    up: { text: 'Deal damage equal to <b>twice</b> your Block.', fx: [{ dmgBlock: 2 }] } },
  grave_chill: { name: 'Grave Chill', type: 'skill', cost: 1, icon: '❄️', rarity: 'uncommon',
    text: 'Apply <b>3</b> Weak and <b>2</b> Vulnerable.', fx: [{ weak: 3 }, { vulnerable: 2 }],
    up: { text: 'Apply <b>4</b> Weak and <b>3</b> Vulnerable.', fx: [{ weak: 4 }, { vulnerable: 3 }] } },
  raking_claws: { name: 'Raking Claws', type: 'attack', cost: 1, icon: '🦅', rarity: 'uncommon',
    text: 'Deal <b>3</b> damage <b>3</b> times.', fx: [{ dmg: 3 }, { dmg: 3 }, { dmg: 3 }],
    up: { text: 'Deal <b>4</b> damage <b>3</b> times.', fx: [{ dmg: 4 }, { dmg: 4 }, { dmg: 4 }] } },
  ember_tithe: { name: 'Ember Tithe', type: 'skill', cost: 0, icon: '🪙', rarity: 'uncommon',
    text: 'Gain <b>14</b> gold. Lose <b>3</b> HP. Exhaust.', fx: [{ gold: 14 }, { selfDmg: 3 }],
    exhaust: true, target: 'self',
    up: { text: 'Gain <b>22</b> gold. Lose <b>3</b> HP. Exhaust.', fx: [{ gold: 22 }, { selfDmg: 3 }] } },

  // ---- rare ----
  supernova: { name: 'Supernova', type: 'attack', cost: 3, icon: '🌟', rarity: 'rare',
    text: 'Deal <b>22</b> damage to ALL enemies. Apply <b>3</b> Burn to ALL.',
    fx: [{ dmgAll: 22 }, { burnAll: 3 }], target: 'all',
    up: { text: 'Deal <b>30</b> damage to ALL enemies. Apply <b>5</b> Burn to ALL.',
      fx: [{ dmgAll: 30 }, { burnAll: 5 }] } },
  phoenix_pact: { name: 'Phoenix Pact', type: 'power', cost: 2, icon: '🦚', rarity: 'rare',
    text: 'Whenever you play an Attack, heal <b>2</b> HP.', fx: [{ power: 'phoenix' }], target: 'self',
    up: { text: 'Whenever you play an Attack, heal <b>3</b> HP.', fx: [{ power: 'phoenix+' }] } },
  executioner: { name: 'Executioner', type: 'attack', cost: 2, icon: '⚔️', rarity: 'rare',
    text: 'Deal <b>16</b> damage. Double it if the enemy is Vulnerable.', fx: [{ dmgExec: 16 }],
    up: { text: 'Deal <b>22</b> damage. Double it if the enemy is Vulnerable.', fx: [{ dmgExec: 22 }] } },
  time_ember: { name: 'Time Ember', type: 'skill', cost: 0, icon: '⏳', rarity: 'rare',
    text: 'Gain <b>2</b> Energy. Draw <b>2</b> cards.', fx: [{ energy: 2 }, { draw: 2 }], target: 'self',
    up: { text: 'Gain <b>3</b> Energy. Draw <b>2</b> cards.', fx: [{ energy: 3 }, { draw: 2 }] } },
};

export const STARTER_DECK = [
  'ember_strike', 'ember_strike', 'ember_strike', 'ember_strike',
  'ash_guard', 'ash_guard', 'ash_guard', 'ash_guard',
  'kindle', 'twin_fangs',
];

export const RELICS = {
  coal_heart: { name: 'Coal Heart', icon: '🖤', text: 'Start each combat with 8 Block.' },
  brass_lung: { name: 'Brass Lung', icon: '🫁', text: 'Draw 1 extra card on your first turn.' },
  gamblers_die: { name: "Gambler's Die", icon: '🎲', text: 'Gain 25% more gold from battles.' },
  iron_skin: { name: 'Iron Skin', icon: '🦾', text: 'Raise max HP by 12 and heal 12.' },
  ember_crown: { name: 'Ember Crown', icon: '👑', text: 'Start each combat with 1 Strength.' },
  phoenix_feather: { name: 'Phoenix Feather', icon: '🪶', text: 'The first time you would die, revive at 30% HP.' },
  merchant_seal: { name: 'Merchant Seal', icon: '🧾', text: 'Shop prices are 25% lower.' },
  war_drum: { name: 'War Drum', icon: '🥁', text: 'Your first Attack each combat deals +6 damage.' },
};

export const POTIONS = {
  fire_flask: { name: 'Fire Flask', icon: '🧪', text: 'Deal 14 damage to a random enemy.' },
  stone_brew: { name: 'Stone Brew', icon: '🍺', text: 'Gain 14 Block.' },
  swift_tonic: { name: 'Swift Tonic', icon: '⚗️', text: 'Gain 2 Energy and draw 2 cards.' },
  mending_draught: { name: 'Mending Draught', icon: '🍵', text: 'Heal 18 HP.' },
};

export function cardDef(id, upgraded) {
  const base = CARDS[id];
  if (!upgraded || !base.up) return { id, upgraded: false, ...base };
  return { id, upgraded: true, ...base, ...base.up, name: base.name + '+' };
}

export function rewardPool() {
  return Object.keys(CARDS).filter((id) => CARDS[id].rarity !== 'starter');
}
