// EMBERFALL — The Ashen Deck. A complete roguelike deckbuilder:
// climb a branching map of battles, elites, rests, shops and events,
// draft cards after every fight, and burn down the Ashen Sovereign.
import { CARDS, STARTER_DECK, RELICS, POTIONS, cardDef, rewardPool } from './cards.js';
import { ENEMIES, encounterFor, intentText } from './enemies.js';
import { heroArt, enemyArt, NODE_ICONS } from './art.js';
import { sfx, toggleMute, isMuted } from './audio.js';

const $ = (sel) => document.querySelector(sel);
const stage = $('#stage');
const params = new URLSearchParams(location.search);

// ---------- seeded randomness (same seed = same run, handy for screenshots) ----------
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
let rng = mulberry32(Number(params.get('seed')) || (Math.random() * 1e9) | 0);
const ri = (lo, hi) => lo + Math.floor(rng() * (hi - lo + 1));
const pick = (arr) => arr[Math.floor(rng() * arr.length)];
function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ---------- run state ----------
let run = null;      // the whole climb
let combat = null;   // current fight, or null between rooms
let screen = 'title';

function newRun() {
  run = {
    hp: 72, maxHp: 72, gold: 99,
    deck: STARTER_DECK.map((id) => ({ id, up: false })),
    relics: [], potions: [null, null, null],
    map: generateMap(), pos: null, floor: 0,
    kills: 0, cardsPlayed: 0, featherUsed: false, startedAt: Date.now(),
  };
  combat = null;
}

// ---------- the branching map ----------
function generateMap() {
  const widths = [3, 4, 3, 4, 3, 4, 3, 2];
  const floors = widths.map((w, f) => {
    const nodes = [];
    for (let i = 0; i < w; i++) {
      nodes.push({ type: 'battle', x: (i + 0.5) / w + (rng() - 0.5) * 0.07, next: [], done: false });
    }
    return nodes;
  });
  floors.push([{ type: 'boss', x: 0.5, next: [], done: false }]);
  // room types: gentle first floor, elites and shops deeper, a rest before the throne
  floors.forEach((nodes, f) => {
    if (f === floors.length - 1) return; // the throne room stays the boss
    nodes.forEach((node) => {
      if (f === 0) node.type = 'battle';
      else if (f === floors.length - 2) node.type = 'rest';
      else {
        const roll = rng();
        node.type = roll < 0.46 ? 'battle'
          : roll < 0.60 ? (f >= 3 ? 'elite' : 'battle')
          : roll < 0.72 ? 'event'
          : roll < 0.84 ? 'rest'
          : roll < 0.94 ? 'shop' : 'battle';
      }
    });
    if (f >= 2 && f < floors.length - 2 && !nodes.some((n) => n.type === 'shop') && rng() < 0.6) {
      pick(nodes).type = 'shop';
    }
  });
  // edges: each room leads to one or two nearest rooms above; every room is reachable
  for (let f = 0; f < floors.length - 1; f++) {
    const here = floors[f], above = floors[f + 1];
    here.forEach((node) => {
      const sorted = above.map((n, i) => [Math.abs(n.x - node.x), i]).sort((a, b) => a[0] - b[0]);
      node.next = [sorted[0][1]];
      if (sorted[1] && rng() < 0.55) node.next.push(sorted[1][1]);
    });
    above.forEach((node, i) => {
      if (!here.some((n) => n.next.includes(i))) {
        const nearest = here.reduce((best, n, j) =>
          Math.abs(n.x - node.x) < Math.abs(here[best].x - node.x) ? j : best, 0);
        here[nearest].next.push(i);
      }
    });
  }
  return floors;
}

function openNodes() {
  if (!run.pos) return run.map[0].map((_, i) => i);
  const { f, i } = run.pos;
  return run.map[f][i].next;
}

// ---------- HUD ----------
function renderHud() {
  if (!run) return;
  $('#hp-now').textContent = Math.max(0, run.hp);
  $('#hp-max').textContent = run.maxHp;
  $('#gold-now').textContent = run.gold;
  $('#floor-now').textContent = run.floor ? `${run.floor} / ${run.map.length}` : '—';
  $('#deck-count').textContent = run.deck.length;
  $('#hud-relics').innerHTML = run.relics.map((id) =>
    `<span class="relic-chip" title="${esc(RELICS[id].name)} — ${esc(RELICS[id].text)}">${RELICS[id].icon}</span>`).join('');
  $('#hud-potions').innerHTML = run.potions.map((id, i) => id
    ? `<button class="potion-chip" data-potion="${i}" title="${esc(POTIONS[id].name)} — ${esc(POTIONS[id].text)}">${POTIONS[id].icon}</button>`
    : '').join('');
  document.querySelectorAll('[data-potion]').forEach((el) =>
    el.addEventListener('click', () => drinkPotion(Number(el.dataset.potion))));
}

let toastTimer = 0;
function toast(msg) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
}

// ---------- title screen ----------
function showTitle() {
  screen = 'title'; combat = null;
  stage.innerHTML = `<div class="screen">
    <div style="height:190px">${heroArt()}</div>
    <h1 class="title">EMBERFALL</h1>
    <div class="subtitle">— the ashen deck —</div>
    <p class="lore">The Ashen Sovereign burned the old kingdom and deals its ashes back as cards.
    Climb nine floors of battles, elites, rests and strange bargains. Draft a deck that
    burns brighter than the throne — or become part of the ash.</p>
    <div class="btn-row">
      <button class="big-btn" id="btn-start">Begin the Climb</button>
      <button class="ghost-btn" id="btn-how">How to Play</button>
    </div>
    <div class="keys-hint">
      <kbd>Click</kbd> a card, then a target &nbsp;·&nbsp; <kbd>1</kbd>–<kbd>9</kbd> play from hand &nbsp;·&nbsp;
      <kbd>E</kbd> end turn &nbsp;·&nbsp; <kbd>D</kbd> deck &nbsp;·&nbsp; <kbd>M</kbd> sound
    </div>
  </div>`;
  $('#btn-start').addEventListener('click', () => { sfx.power(); newRun(); renderHud(); showMap(); });
  $('#btn-how').addEventListener('click', showHelp);
  renderHud();
}

function showHelp() {
  openOverlay(`<div class="panel" style="margin:auto">
    <h2>How to Play</h2>
    <p class="lede" style="text-align:left">
      🗺️ <b>Climb the map.</b> Pick a glowing room each floor: battles ⚔️, elites 💀, rests 🔥,
      shops 🪙 and events ❓ — the Sovereign 👑 waits at the top.<br><br>
      🃏 <b>Fight with cards.</b> You draw 5 cards and get 3 Energy ⚡ each turn. Click a card,
      then click an enemy to strike it. Cards that need no target play at once.<br><br>
      ⚔️ <b>Read the intents.</b> The badge above each enemy shows exactly what it will do next —
      attack, block, buff or curse. Block 🛡️ absorbs damage and fades at your next turn.<br><br>
      🔥 <b>Status effects.</b> <b>Vulnerable</b> takes +50% attack damage, <b>Weak</b> deals 25% less,
      <b>Burn</b> ticks down at the start of the victim's turn, <b>Strength</b> adds to every hit.<br><br>
      🏆 <b>Draft and grow.</b> After each victory choose 1 of 3 cards. Elites drop relics,
      shops sell cards, potions and card removal, rests heal or upgrade a card.
    </p>
    <div class="btn-row"><button class="big-btn" id="ov-close">To the Ashes</button></div>
  </div>`);
  $('#ov-close').addEventListener('click', closeOverlay);
}

// ---------- map screen ----------
const NODE_LABEL = { battle: 'Battle', elite: 'Elite', rest: 'Rest', shop: 'Shop', event: 'Event', boss: 'Boss' };

function showMap() {
  screen = 'map'; combat = null; renderHud();
  const floors = run.map;
  const open = openNodes();
  const curFloor = run.pos ? run.pos.f + 1 : 0;
  const posOf = (f, node) => ({ x: node.x * 100, y: 93 - (f / (floors.length - 1)) * 84 });
  let edges = '';
  floors.forEach((nodes, f) => nodes.forEach((node) => {
    const a = posOf(f, node);
    node.next.forEach((j) => {
      const b = posOf(f + 1, floors[f + 1][j]);
      const live = run.pos && run.pos.f === f && floors[f][run.pos.i] === node;
      edges += `<line x1="${a.x}%" y1="${a.y}%" x2="${b.x}%" y2="${b.y}%"
        stroke="${live ? '#ff9a3d' : '#55407c'}" stroke-width="${live ? 3.5 : 2}"
        stroke-dasharray="${node.done ? '2 7' : '7 6'}" opacity="${node.done && !live ? 0.4 : 0.9}"/>`;
    });
  }));
  let nodesHtml = '';
  floors.forEach((nodes, f) => nodes.forEach((node, i) => {
    const p = posOf(f, node);
    const isOpen = f === curFloor && open.includes(i);
    const isHere = run.pos && run.pos.f === f && run.pos.i === i;
    nodesHtml += `<button class="map-node ${node.type === 'boss' ? 'boss' : ''} ${node.done ? 'done' : ''}
      ${isOpen ? 'open' : ''} ${isHere ? 'here' : ''}"
      style="left:${p.x}%;top:${p.y}%" data-f="${f}" data-i="${i}" ${isOpen ? '' : 'disabled'}
      title="${NODE_LABEL[node.type]} — floor ${f + 1}">
      ${NODE_ICONS[node.type]}<small>${NODE_LABEL[node.type]}</small></button>`;
  }));
  stage.innerHTML = `<div id="map-wrap">
    <div id="map-title">THE ASHEN SPIRE</div>
    <div id="map-sub">Choose your next room — every road ends at the throne</div>
    <div id="map-board"><svg id="map-edges">${edges}</svg>${nodesHtml}</div>
    <div id="map-legend">
      <span>⚔️ Battle — draft a card</span><span>💀 Elite — win a relic</span>
      <span>🔥 Rest — heal or upgrade</span><span>🪙 Shop</span><span>❓ Event</span><span>👑 The Ashen Sovereign</span>
    </div>
  </div>`;
  stage.querySelectorAll('.map-node.open').forEach((el) =>
    el.addEventListener('click', () => enterRoom(Number(el.dataset.f), Number(el.dataset.i))));
}

function enterRoom(f, i) {
  const node = run.map[f][i];
  node.done = true;
  run.pos = { f, i };
  run.floor = f + 1;
  sfx.click(); renderHud();
  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') startCombat(node.type);
  else if (node.type === 'rest') showRest();
  else if (node.type === 'shop') showShop();
  else showEvent();
}

// ---------- combat ----------
function makeEnemy(id, floor) {
  const def = ENEMIES[id];
  const hp = ri(def.hp[0], def.hp[1]) + (def.boss ? 0 : Math.max(0, floor - 4) * 3);
  return {
    id, name: def.name, art: def.art, hp, maxHp: hp, block: 0,
    strength: 0, vulnerable: 0, weak: 0, burn: 0,
    pattern: def.pattern, pi: ri(0, def.pattern.length - 1),
    intent: null, elite: !!def.elite, boss: !!def.boss,
  };
}
const nextIntent = (e) => { e.intent = e.pattern[e.pi % e.pattern.length]; e.pi++; };

function startCombat(kind) {
  screen = 'battle';
  const ids = encounterFor(run.floor, kind, rng);
  combat = {
    kind, enemies: ids.map((id) => makeEnemy(id, run.floor)),
    drawPile: shuffle(run.deck.map((c) => ({ ...c }))),
    hand: [], discard: [], exhausted: [],
    energy: 3, maxEnergy: 3, block: 0, strength: 0, vulnerable: 0, weak: 0,
    powers: {}, turn: 0, selected: -1, busy: false, over: false,
    firstAttackDone: false, log: [],
  };
  combat.enemies.forEach(nextIntent);
  if (run.relics.includes('coal_heart')) combat.block += 8;
  if (run.relics.includes('ember_crown')) combat.strength += 1;
  log(kind === 'boss' ? '👑 <b>The Ashen Sovereign</b> rises from the throne.'
    : kind === 'elite' ? '💀 An <b>elite</b> blocks the stair. A relic glints behind it.'
    : '⚔️ Enemies approach through the ash.');
  renderBattle();
  beginPlayerTurn(true);
}

function log(msg) {
  if (!combat) return;
  combat.log.unshift(msg);
  combat.log = combat.log.slice(0, 4);
  const el = $('#battle-log');
  if (el) el.innerHTML = combat.log.join('<br>');
}

function drawCards(n) {
  for (let k = 0; k < n; k++) {
    if (combat.hand.length >= 10) return;
    if (!combat.drawPile.length) {
      if (!combat.discard.length) return;
      combat.drawPile = shuffle(combat.discard.splice(0));
      log('♻️ Discard pile shuffled into the draw pile.');
    }
    combat.hand.push(combat.drawPile.pop());
  }
  sfx.draw();
}

function beginPlayerTurn(first = false) {
  combat.turn++;
  combat.block = first ? combat.block : 0;
  combat.energy = combat.maxEnergy + (combat.powers.furnace ? 1 : 0);
  combat.selected = -1;
  drawCards(5 + (first && run.relics.includes('brass_lung') ? 1 : 0));
  banner(combat.turn === 1 ? 'YOUR TURN' : `TURN ${combat.turn}`);
  sfx.turn();
  renderBattle(true);
}

function banner(text) {
  const el = $('#turn-banner');
  if (!el) return;
  el.textContent = text;
  el.classList.remove('show');
  void el.offsetWidth;
  el.classList.add('show');
}

function statusChips(u) {
  const chips = [];
  if (u.strength) chips.push(`<span class="status st-strength">💪 Strength ${u.strength}</span>`);
  if (u.vulnerable) chips.push(`<span class="status st-vulnerable">💔 Vulnerable ${u.vulnerable}</span>`);
  if (u.weak) chips.push(`<span class="status st-weak">🌀 Weak ${u.weak}</span>`);
  if (u.burn) chips.push(`<span class="status st-burn">🔥 Burn ${u.burn}</span>`);
  return chips.join('');
}

function cardHtml(card, extra = '') {
  const d = cardDef(card.id, card.up);
  return `<button class="card ${d.type} ${d.rarity === 'rare' ? 'rare' : ''} ${extra}" data-card="${card.id}">
    <span class="cost">${d.cost}</span>
    <span class="cname">${esc(d.name)}</span>
    <span class="cart">${d.icon}</span>
    <span class="ctype">${d.type} · ${d.rarity}</span>
    <span class="ctext">${d.text}</span>
  </button>`;
}

function renderBattle(dealing = false) {
  if (!combat) return;
  const c = combat;
  const enemiesHtml = c.enemies.map((e, i) => {
    const it = intentText(e.intent, e.strength);
    const targetable = c.selected >= 0 && e.hp > 0;
    return `<div class="fighter enemy ${e.hp <= 0 ? 'dead' : ''} ${targetable ? 'targetable' : ''}"
        data-enemy="${i}" style="right:${6 + i * 24}%">
      ${e.hp > 0 ? `<div class="intent ${e.intent.kind}">${it.icon} ${it.main}<small>${esc(it.label)}</small></div>` : ''}
      <div class="art">${enemyArt(e.art)}</div><div class="shadow"></div>
      <div class="name">${esc(e.name)}${e.elite ? ' 💀' : ''}${e.boss ? ' 👑' : ''}</div>
      <div class="hpwrap">${e.block ? `<span class="block-badge">🛡️ ${e.block}</span>` : ''}<div class="hpbar">
        <div class="ghost" style="transform:scaleX(${Math.max(0, e.hp) / e.maxHp})"></div>
        <div class="fill" style="transform:scaleX(${Math.max(0, e.hp) / e.maxHp})"></div>
        <span>${Math.max(0, e.hp)} / ${e.maxHp}</span></div></div>
      <div class="status-row">${statusChips(e)}</div>
    </div>`;
  }).join('');
  const handHtml = c.hand.map((card, i) => {
    const d = cardDef(card.id, card.up);
    const mid = (c.hand.length - 1) / 2;
    const rot = (i - mid) * 4.5, lift = Math.abs(i - mid) * 7;
    // combo glow: Executioner lights up when a Vulnerable enemy is on the field,
    // Shatter when you are sitting on a wall of Block — plans should be visible.
    const comboReady =
      (card.id === 'executioner' && c.enemies.some((e) => e.hp > 0 && e.vulnerable > 0)) ||
      (card.id === 'shatter' && c.block >= 10) ||
      (card.id === 'immolate' && c.enemies.some((e) => e.hp > 0 && e.burn >= 4));
    const cls = [dealing ? 'dealing' : '', i === c.selected ? 'selected' : '',
      comboReady ? 'rare' : '', d.cost > c.energy ? 'unplayable' : ''].join(' ');
    return cardHtml(card, cls).replace('<button',
      `<button data-hand="${i}" style="transform:rotate(${rot}deg) translateY(${lift}px);animation-delay:${i * 70}ms;z-index:${i + 1}"`);
  }).join('');
  stage.innerHTML = `<div id="battle">
    <div id="arena">
      <div id="battle-log">${c.log.join('<br>')}</div>
      <div id="turn-banner"></div>
      <div id="arena-floor"></div>
      <div class="fighter" id="hero">
        <div class="art">${heroArt()}</div><div class="shadow"></div>
        <div class="name">THE EMBER KEEPER</div>
        <div class="hpwrap">${c.block ? `<span class="block-badge">🛡️ ${c.block}</span>` : ''}<div class="hpbar">
          <div class="ghost" style="transform:scaleX(${Math.max(0, run.hp) / run.maxHp})"></div>
          <div class="fill" style="transform:scaleX(${Math.max(0, run.hp) / run.maxHp})"></div>
          <span>${Math.max(0, run.hp)} / ${run.maxHp}</span></div></div>
        <div class="status-row">${statusChips(c)}${Object.keys(c.powers).map((p) =>
          `<span class="status st-strength">✦ ${p}</span>`).join('')}</div>
      </div>
      ${enemiesHtml}
    </div>
    <div id="hand-zone">
      <button class="pile" id="pile-draw" title="Draw pile — click to view">
        <span class="pile-n">${c.drawPile.length}</span><span class="pile-t">Draw</span></button>
      <div id="energy-orb" class="${c.energy === 0 ? 'spent' : ''}" title="Energy">
        <span class="e-n">${c.energy}/${c.maxEnergy}</span><span class="e-t">ENERGY</span></div>
      <div id="hand">${handHtml}</div>
      <button id="end-turn" ${c.busy || c.over ? 'disabled' : ''}>End Turn ⏎</button>
      <button class="pile" id="pile-discard" title="Discard pile — click to view">
        <span class="pile-n">${c.discard.length}</span><span class="pile-t">Discard</span></button>
    </div>
  </div>`;
  stage.querySelectorAll('[data-hand]').forEach((el) =>
    el.addEventListener('click', () => clickCard(Number(el.dataset.hand), el)));
  stage.querySelectorAll('[data-enemy]').forEach((el) =>
    el.addEventListener('click', () => clickEnemy(Number(el.dataset.enemy))));
  $('#end-turn').addEventListener('click', endTurn);
  $('#pile-draw').addEventListener('click', () => showPile('Draw Pile', c.drawPile));
  $('#pile-discard').addEventListener('click', () => showPile('Discard Pile', c.discard));
  renderHud();
}

function needsTarget(d) { return !d.target && d.fx.some((f) =>
  f.dmg !== undefined || f.dmgExec !== undefined || f.dmgBlock !== undefined ||
  f.burn !== undefined || f.vulnerable !== undefined || f.weak !== undefined); }

function clickCard(i, el) {
  const c = combat;
  if (!c || c.busy || c.over) return;
  const d = cardDef(c.hand[i].id, c.hand[i].up);
  if (d.cost > c.energy) { toast(`Not enough Energy for ${d.name} (needs ${d.cost}).`); return; }
  if (needsTarget(d) && c.enemies.filter((e) => e.hp > 0).length > 1) {
    c.selected = c.selected === i ? -1 : i;
    sfx.click();
    renderBattle();
    if (c.selected >= 0) toast(`Choose a target for ${d.name}.`);
    return;
  }
  const target = c.enemies.findIndex((e) => e.hp > 0);
  playCard(i, target, el);
}

function clickEnemy(i) {
  const c = combat;
  if (!c || c.busy || c.over || c.selected < 0 || c.enemies[i].hp <= 0) return;
  const handIdx = c.selected;
  const el = stage.querySelector(`[data-hand="${handIdx}"]`);
  c.selected = -1;
  playCard(handIdx, i, el);
}

function flyCard(el) {
  if (!el) return;
  const r = el.getBoundingClientRect();
  const clone = el.cloneNode(true);
  clone.classList.add('flying');
  clone.style.left = r.left + 'px'; clone.style.top = r.top + 'px';
  clone.style.margin = '0';
  document.body.appendChild(clone);
  requestAnimationFrame(() => {
    clone.style.left = (innerWidth / 2 - 66) + 'px';
    clone.style.top = (innerHeight * 0.34) + 'px';
    clone.style.transform = 'scale(1.12) rotate(-3deg)';
    clone.style.opacity = '0';
  });
  setTimeout(() => clone.remove(), 460);
}

function floatNum(anchorSel, text, cls = '') {
  const anchor = stage.querySelector(anchorSel);
  if (!anchor) return;
  const arena = $('#arena').getBoundingClientRect();
  const r = anchor.getBoundingClientRect();
  const el = document.createElement('div');
  el.className = 'dmg-num ' + cls;
  el.textContent = text;
  el.style.left = (r.left - arena.left + r.width / 2 - 26 + ri(-16, 16)) + 'px';
  el.style.top = (r.top - arena.top + 44) + 'px';
  $('#arena').appendChild(el);
  setTimeout(() => el.remove(), 1100);
}
const enemySel = (i) => `[data-enemy="${i}"]`;

function hitEnemy(i, raw, { isAttack = true } = {}) {
  const e = combat.enemies[i];
  if (!e || e.hp <= 0) return 0;
  let dmg = raw;
  if (isAttack) {
    dmg += combat.strength;
    if (combat.weak) dmg = Math.floor(dmg * 0.75);
    if (e.vulnerable) dmg = Math.floor(dmg * 1.5);
  }
  dmg = Math.max(0, dmg);
  const blocked = Math.min(e.block, dmg);
  e.block -= blocked;
  const dealt = dmg - blocked;
  e.hp -= dealt;
  const el = stage.querySelector(enemySel(i));
  if (el) { el.classList.remove('hit'); void el.offsetWidth; el.classList.add('hit'); }
  floatNum(enemySel(i), blocked && !dealt ? `🛡️ ${blocked}` : `-${dealt}`, blocked && !dealt ? 'blocked' : '');
  if (dealt >= 16) sfx.bigHit(); else if (dealt > 0) sfx.hit(); else sfx.block();
  if (e.hp <= 0) { run.kills++; sfx.die(); log(`💀 <b>${esc(e.name)}</b> crumbles to ash.`); }
  return dealt;
}

function hurtHero(raw, attacker) {
  let dmg = raw + (attacker ? attacker.strength : 0);
  if (attacker && attacker.weak) dmg = Math.floor(dmg * 0.75);
  if (combat.vulnerable) dmg = Math.floor(dmg * 1.5);
  dmg = Math.max(0, dmg);
  const blocked = Math.min(combat.block, dmg);
  combat.block -= blocked;
  const dealt = dmg - blocked;
  run.hp -= dealt;
  const el = $('#hero');
  if (el) { el.classList.remove('hit'); void el.offsetWidth; el.classList.add('hit'); }
  floatNum('#hero', blocked && !dealt ? `🛡️ ${blocked}` : `-${dealt}`, blocked && !dealt ? 'blocked' : '');
  if (dealt > 0) sfx.hurt(); else sfx.block();
  renderHud();
  return dealt;
}

function playCard(handIdx, targetIdx, el) {
  const c = combat;
  const card = c.hand[handIdx];
  const d = cardDef(card.id, card.up);
  if (d.cost > c.energy) return;
  flyCard(el);
  sfx.playCard();
  c.energy -= d.cost;
  c.hand.splice(handIdx, 1);
  run.cardsPlayed++;
  const alive = () => c.enemies.map((e, i) => i).filter((i) => c.enemies[i].hp > 0);
  if (targetIdx < 0 || c.enemies[targetIdx].hp <= 0) targetIdx = alive()[0] ?? -1;
  let bonus = 0;
  if (d.type === 'attack' && !c.firstAttackDone && run.relics.includes('war_drum')) bonus = 6;
  if (d.type === 'attack') {
    c.firstAttackDone = true;
    if (c.powers.phoenix) healHero(c.powers.phoenix === 2 ? 3 : 2);
  }
  for (const fx of d.fx) {
    if (fx.dmg !== undefined) hitEnemy(targetIdx, fx.dmg + bonus), bonus = 0;
    else if (fx.dmgExec !== undefined) {
      const e = c.enemies[targetIdx];
      hitEnemy(targetIdx, (e && e.vulnerable ? fx.dmgExec * 2 : fx.dmgExec) + bonus); bonus = 0;
    }
    else if (fx.dmgBlock !== undefined) hitEnemy(targetIdx, c.block * fx.dmgBlock + bonus), bonus = 0;
    else if (fx.dmgAll !== undefined) alive().forEach((i) => hitEnemy(i, fx.dmgAll + bonus)), bonus = 0;
    else if (fx.block !== undefined) { c.block += fx.block; sfx.block(); floatNum('#hero', `🛡️ +${fx.block}`, 'blocked'); }
    else if (fx.draw !== undefined) drawCards(fx.draw);
    else if (fx.energy !== undefined) c.energy += fx.energy;
    else if (fx.strength !== undefined) { c.strength += fx.strength; sfx.power(); }
    else if (fx.heal !== undefined) healHero(fx.heal);
    else if (fx.gold !== undefined) { run.gold += fx.gold; sfx.gold(); }
    else if (fx.selfDmg !== undefined) { run.hp -= fx.selfDmg; floatNum('#hero', `-${fx.selfDmg}`); }
    else if (fx.power !== undefined) {
      const key = fx.power.replace('+', '');
      c.powers[key] = fx.power.endsWith('+') ? 2 : 1;
      sfx.power(); log(`✦ <b>${esc(d.name)}</b> takes hold.`);
    }
    else if (fx.burn !== undefined && c.enemies[targetIdx]) { c.enemies[targetIdx].burn += fx.burn; sfx.burn(); }
    else if (fx.burnAll !== undefined) alive().forEach((i) => { c.enemies[i].burn += fx.burnAll; });
    else if (fx.vulnerable !== undefined && c.enemies[targetIdx]) c.enemies[targetIdx].vulnerable += fx.vulnerable;
    else if (fx.weak !== undefined && c.enemies[targetIdx]) c.enemies[targetIdx].weak += fx.weak;
    else if (fx.weakAll !== undefined) alive().forEach((i) => { c.enemies[i].weak += fx.weakAll; });
  }
  if (d.exhaust) c.exhausted.push(card); else c.discard.push(card);
  log(`🃏 Played <b>${esc(d.name)}</b>.`);
  renderBattle();
  checkCombatEnd();
}

function healHero(n) {
  const before = run.hp;
  run.hp = Math.min(run.maxHp, run.hp + n);
  if (run.hp > before) { floatNum('#hero', `+${run.hp - before}`, 'heal'); sfx.heal(); }
  renderHud();
}

function checkCombatEnd() {
  const c = combat;
  if (!c || c.over) return true;
  if (run.hp <= 0) {
    if (run.relics.includes('phoenix_feather') && !run.featherUsed) {
      run.featherUsed = true;
      run.hp = Math.ceil(run.maxHp * 0.3);
      toast('🪶 The Phoenix Feather flares — you rise from the ash!');
      log('🪶 <b>Phoenix Feather</b> revives you!');
      sfx.victory(); renderBattle();
      return false;
    }
    c.over = true;
    setTimeout(() => showEnd(false), 900);
    return true;
  }
  if (c.enemies.every((e) => e.hp <= 0)) {
    c.over = true;
    sfx.victory();
    banner('VICTORY');
    setTimeout(() => showReward(c.kind), 1100);
    return true;
  }
  return false;
}

const wait = (ms) => new Promise((res) => setTimeout(res, ms));

async function endTurn() {
  const c = combat;
  if (!c || c.busy || c.over) return;
  c.busy = true; c.selected = -1;
  if (c.powers.phalanx) c.block += c.powers.phalanx === 2 ? 7 : 4;
  c.discard.push(...c.hand.splice(0));
  renderBattle();
  banner('ENEMY TURN');
  await wait(650);
  for (let i = 0; i < c.enemies.length; i++) {
    const e = c.enemies[i];
    if (e.hp <= 0) continue;
    e.block = 0;
    if (e.burn > 0) {
      e.hp -= e.burn;
      floatNum(enemySel(i), `🔥 -${e.burn}`, 'burn-num');
      sfx.burn();
      log(`🔥 <b>${esc(e.name)}</b> burns for ${e.burn}.`);
      e.burn = Math.max(0, e.burn - 1);
      renderBattle();
      if (e.hp <= 0) { run.kills++; sfx.die(); renderBattle(); if (checkCombatEnd()) return; continue; }
      await wait(420);
    }
    const it = e.intent;
    const el = stage.querySelector(enemySel(i));
    if (it.kind === 'atk') {
      const hits = it.hits || 1;
      for (let h = 0; h < hits; h++) {
        if (el) { el.classList.remove('lunge-l'); void el.offsetWidth; el.classList.add('lunge-l'); }
        await wait(240);
        hurtHero(it.value, e);
        renderBattle();
        await wait(330);
        if (checkCombatEnd()) return;
      }
      log(`⚔️ <b>${esc(e.name)}</b> uses ${esc(it.label)}.`);
    } else if (it.kind === 'def') {
      e.block += it.value; sfx.block();
      floatNum(enemySel(i), `🛡️ +${it.value}`, 'blocked');
      log(`🛡️ <b>${esc(e.name)}</b> gains ${it.value} Block.`);
    } else if (it.kind === 'buff') {
      e.strength += it.value; sfx.power();
      floatNum(enemySel(i), `💪 +${it.value}`, 'heal');
      log(`⬆️ <b>${esc(e.name)}</b> grows stronger (+${it.value} Strength).`);
    } else {
      c.weak += it.value;
      toast(`🌀 ${e.name} weakens you (Weak ${it.value}).`);
      log(`🌀 <b>${esc(e.name)}</b> curses you with Weak ${it.value}.`);
    }
    if (e.vulnerable) e.vulnerable--;
    if (e.weak) e.weak--;
    nextIntent(e);
    renderBattle();
    await wait(430);
    if (checkCombatEnd()) return;
  }
  if (c.vulnerable) c.vulnerable--;
  if (c.weak) c.weak--;
  c.busy = false;
  beginPlayerTurn();
}

function drinkPotion(i) {
  const id = run.potions[i];
  if (!id) return;
  if (!combat || combat.over) { toast('Potions are for battle — save it for the next fight.'); return; }
  run.potions[i] = null;
  sfx.heal();
  if (id === 'fire_flask') {
    const alive = combat.enemies.map((e, j) => j).filter((j) => combat.enemies[j].hp > 0);
    if (alive.length) hitEnemy(pick(alive), 14, { isAttack: false });
  } else if (id === 'stone_brew') { combat.block += 14; floatNum('#hero', '🛡️ +14', 'blocked'); }
  else if (id === 'swift_tonic') { combat.energy += 2; drawCards(2); }
  else if (id === 'mending_draught') healHero(18);
  toast(`${POTIONS[id].icon} ${POTIONS[id].name} used.`);
  renderBattle();
  checkCombatEnd();
}

// ---------- rewards & rooms between fights ----------
function draftChoices(n = 3) {
  const pool = rewardPool();
  const chosen = [];
  while (chosen.length < n) {
    const roll = rng();
    const rarity = roll < 0.08 ? 'rare' : roll < 0.38 ? 'uncommon' : 'common';
    const ofRarity = pool.filter((id) => CARDS[id].rarity === rarity && !chosen.includes(id));
    chosen.push(pick(ofRarity.length ? ofRarity : pool));
  }
  return chosen;
}

function gainRelic() {
  const owned = new Set(run.relics);
  const avail = Object.keys(RELICS).filter((id) => !owned.has(id));
  if (!avail.length) { run.gold += 60; return null; }
  const id = pick(avail);
  run.relics.push(id);
  if (id === 'iron_skin') { run.maxHp += 12; run.hp += 12; }
  return id;
}

function gainPotion() {
  const slot = run.potions.indexOf(null);
  if (slot === -1) return null;
  const id = pick(Object.keys(POTIONS));
  run.potions[slot] = id;
  return id;
}

function showReward(kind) {
  screen = 'reward';
  if (kind === 'boss') { showEnd(true); return; }
  let gold = kind === 'elite' ? ri(38, 55) : ri(14, 26);
  if (run.relics.includes('gamblers_die')) gold = Math.round(gold * 1.25);
  run.gold += gold;
  const relic = kind === 'elite' ? gainRelic() : null;
  const potion = rng() < 0.4 ? gainPotion() : null;
  const choices = draftChoices(3);
  sfx.gold(); renderHud();
  stage.innerHTML = `<div class="screen">
    <div class="panel" style="width:min(920px,96vw)">
      <h2>${kind === 'elite' ? '💀 Elite Slain' : '⚔️ Victory'}</h2>
      <div class="reward-line">◉ +${gold} gold${potion ? ` &nbsp;·&nbsp; ${POTIONS[potion].icon} ${POTIONS[potion].name}` : ''}
        ${relic ? ` &nbsp;·&nbsp; ${RELICS[relic].icon} <b>${RELICS[relic].name}</b> — ${RELICS[relic].text}` : ''}</div>
      <p class="lede">Choose a card for your deck (${run.deck.length} cards), or skip to keep it lean.</p>
      <div class="pick-row" style="padding:26px 0 34px">
        ${choices.map((id) => cardHtml({ id, up: false })).join('')}
      </div>
      <div class="btn-row"><button class="ghost-btn" id="skip-card">Skip — take 8 gold instead</button></div>
    </div>
  </div>`;
  stage.querySelectorAll('.pick-row .card').forEach((el) => el.addEventListener('click', () => {
    run.deck.push({ id: el.dataset.card, up: false });
    toast(`🃏 ${CARDS[el.dataset.card].name} added to your deck.`);
    sfx.playCard(); showMap();
  }));
  $('#skip-card').addEventListener('click', () => { run.gold += 8; sfx.gold(); showMap(); });
}

function showRest() {
  screen = 'rest'; renderHud();
  const heal = Math.round(run.maxHp * 0.3);
  stage.innerHTML = `<div class="screen"><div class="panel">
    <h2>🔥 Ember Rest</h2>
    <p class="lede">A brazier still burns in the ruins. The ash settles; so can you.</p>
    <div class="choice-list">
      <button class="choice" id="rest-heal"><span class="big-ico">🛌</span><b>Rest</b>
        <small>Heal ${heal} HP (30% of max). You are at ${run.hp}/${run.maxHp}.</small></button>
      <button class="choice" id="rest-upgrade"><span class="big-ico">🔨</span><b>Forge</b>
        <small>Upgrade a card in your deck — stronger numbers, same cost.</small></button>
    </div>
  </div></div>`;
  $('#rest-heal').addEventListener('click', () => {
    run.hp = Math.min(run.maxHp, run.hp + heal);
    sfx.heal(); toast(`🔥 Rested. HP ${run.hp}/${run.maxHp}.`); showMap();
  });
  $('#rest-upgrade').addEventListener('click', () => {
    const upgradable = run.deck.map((c, i) => [c, i]).filter(([c]) => !c.up);
    if (!upgradable.length) { toast('Every card is already upgraded.'); return; }
    openOverlay(`<div class="panel" style="margin:auto;width:min(980px,96vw)">
      <h2>🔨 Choose a card to upgrade</h2>
      <div class="deck-grid">${upgradable.map(([c, i]) =>
        cardHtml(c).replace('<button', `<button data-upgrade="${i}" style="cursor:pointer"`)).join('')}</div>
      <div class="btn-row"><button class="ghost-btn" id="ov-close">Back</button></div></div>`);
    document.querySelectorAll('[data-upgrade]').forEach((el) => el.addEventListener('click', () => {
      const c = run.deck[Number(el.dataset.upgrade)];
      c.up = true;
      closeOverlay(); sfx.power();
      toast(`🔨 ${CARDS[c.id].name}+ forged.`); showMap();
    }));
    $('#ov-close').addEventListener('click', closeOverlay);
  });
}

function showShop() {
  screen = 'shop'; renderHud();
  const discount = run.relics.includes('merchant_seal') ? 0.75 : 1;
  const price = (base) => Math.max(1, Math.round(base * discount));
  const cards = draftChoices(3).map((id) => ({
    id, cost: price(CARDS[id].rarity === 'rare' ? 150 : CARDS[id].rarity === 'uncommon' ? 95 : 55),
  }));
  const relicAvail = Object.keys(RELICS).filter((id) => !run.relics.includes(id));
  const relic = relicAvail.length ? { id: pick(relicAvail), cost: price(160) } : null;
  const potion = { id: pick(Object.keys(POTIONS)), cost: price(48) };
  let removalCost = price(75);
  const render = () => {
    stage.innerHTML = `<div class="screen"><div class="panel" style="width:min(1020px,97vw)">
      <h2>🪙 The Ash Merchant</h2>
      <p class="lede">“Cards for coin, keeper. No refunds in the afterlife.” &nbsp;·&nbsp; You hold <b style="color:var(--gold)">◉ ${run.gold}</b></p>
      <div class="shop-grid" style="padding-top:22px">
        ${cards.map((c, i) => `<div class="shop-item ${c.sold ? 'sold' : ''}">
          ${cardHtml({ id: c.id, up: false }).replace('<button', `<button data-buy-card="${i}" style="cursor:pointer"`)}
          <div class="price">◉ ${c.cost}</div></div>`).join('')}
        ${relic ? `<div class="shop-item ${relic.sold ? 'sold' : ''}">
          <button class="choice" data-buy-relic style="text-align:center;min-width:170px">
            <span style="font-size:44px">${RELICS[relic.id].icon}</span><br><b>${RELICS[relic.id].name}</b>
            <small>${RELICS[relic.id].text}</small></button>
          <div class="price">◉ ${relic.cost}</div></div>` : ''}
        <div class="shop-item ${potion.sold ? 'sold' : ''}">
          <button class="choice" data-buy-potion style="text-align:center;min-width:170px">
            <span style="font-size:44px">${POTIONS[potion.id].icon}</span><br><b>${POTIONS[potion.id].name}</b>
            <small>${POTIONS[potion.id].text}</small></button>
          <div class="price">◉ ${potion.cost}</div></div>
      </div>
      <div class="btn-row" style="margin-top:26px">
        <button class="ghost-btn" id="shop-remove">✂️ Remove a card — ◉ ${removalCost}</button>
        <button class="big-btn" id="shop-leave" style="font-size:17px;padding:12px 34px">Leave Shop</button>
      </div>
    </div></div>`;
    stage.querySelectorAll('[data-buy-card]').forEach((el) => el.addEventListener('click', () => {
      const c = cards[Number(el.dataset.buyCard)];
      if (run.gold < c.cost) { toast('Not enough gold.'); return; }
      run.gold -= c.cost; c.sold = true;
      run.deck.push({ id: c.id, up: false });
      sfx.gold(); renderHud(); render();
    }));
    const rb = stage.querySelector('[data-buy-relic]');
    if (rb) rb.addEventListener('click', () => {
      if (run.gold < relic.cost) { toast('Not enough gold.'); return; }
      run.gold -= relic.cost; relic.sold = true;
      run.relics.push(relic.id);
      if (relic.id === 'iron_skin') { run.maxHp += 12; run.hp += 12; }
      sfx.power(); renderHud(); render();
    });
    stage.querySelector('[data-buy-potion]').addEventListener('click', () => {
      if (run.gold < potion.cost) { toast('Not enough gold.'); return; }
      const slot = run.potions.indexOf(null);
      if (slot === -1) { toast('Your potion belt is full.'); return; }
      run.gold -= potion.cost; potion.sold = true;
      run.potions[slot] = potion.id;
      sfx.gold(); renderHud(); render();
    });
    $('#shop-remove').addEventListener('click', () => {
      if (run.gold < removalCost) { toast('Not enough gold.'); return; }
      openOverlay(`<div class="panel" style="margin:auto;width:min(980px,96vw)">
        <h2>✂️ Remove which card?</h2>
        <div class="deck-grid">${run.deck.map((c, i) =>
          cardHtml(c).replace('<button', `<button data-remove="${i}" style="cursor:pointer"`)).join('')}</div>
        <div class="btn-row"><button class="ghost-btn" id="ov-close">Back</button></div></div>`);
      document.querySelectorAll('[data-remove]').forEach((el) => el.addEventListener('click', () => {
        const [gone] = run.deck.splice(Number(el.dataset.remove), 1);
        run.gold -= removalCost; removalCost = Math.round(removalCost * 1.5);
        closeOverlay(); sfx.click();
        toast(`✂️ ${CARDS[gone.id].name} burned from the deck.`);
        renderHud(); render();
      }));
      $('#ov-close').addEventListener('click', closeOverlay);
    });
    $('#shop-leave').addEventListener('click', () => { sfx.click(); showMap(); });
  };
  render();
}

const EVENTS = [
  { title: '🗿 The Weeping Statue', text: 'A stone keeper weeps molten gold. Its outstretched hand could hold a gift — or take one.',
    choices: [
      { label: 'Offer 8 HP', sub: 'The statue sighs and presses a relic into your palm.', run: () => { run.hp -= 8; const r = gainRelic(); return r ? `${RELICS[r].icon} Gained ${RELICS[r].name}.` : 'Gained 60 gold.'; } },
      { label: 'Pry out a golden tear', sub: 'Gain 70 gold. The statue remembers thieves.', run: () => { run.gold += 70; run.maxHp -= 4; run.hp = Math.min(run.hp, run.maxHp); return '◉ +70 gold, −4 max HP.'; } },
      { label: 'Walk away', sub: 'Some grief is not yours to carry.', run: () => 'You climb on.' },
    ] },
  { title: '📚 The Sunken Library', text: 'Drowned shelves, dry books. One volume is warm to the touch, humming with a spell.',
    choices: [
      { label: 'Read the warm book', sub: 'Add a random rare card to your deck.', run: () => { const id = pick(rewardPool().filter((c) => CARDS[c].rarity === 'rare')); run.deck.push({ id, up: false }); return `🃏 ${CARDS[id].name} joins your deck.`; } },
      { label: 'Burn books for warmth', sub: 'Heal 20 HP by the firelight.', run: () => { run.hp = Math.min(run.maxHp, run.hp + 20); return '🔥 Healed 20 HP.'; } },
      { label: 'Study the margins', sub: 'Upgrade a random card.', run: () => { const c = pick(run.deck.filter((x) => !x.up)) || run.deck[0]; c.up = true; return `🔨 ${CARDS[c.id].name}+.`; } },
    ] },
  { title: '🎭 The Masked Gambler', text: '“One throw, keeper. Your gold dances, or it dies.” A bone die rattles in a cup.',
    choices: [
      { label: 'Bet 50 gold', sub: '50% to win 130 gold, else lose the stake.', run: () => { if (run.gold < 50) return 'You cannot cover the bet.'; run.gold -= 50; if (rng() < 0.5) { run.gold += 130; return '🎲 The die loves you: +80 gold net.'; } return '🎲 Snake ash. −50 gold.'; } },
      { label: 'Trade a card for a potion', sub: 'Lose a random card, gain a potion.', run: () => { const i = ri(0, run.deck.length - 1); const [gone] = run.deck.splice(i, 1); const p = gainPotion(); return p ? `Traded ${CARDS[gone.id].name} for ${POTIONS[p].name}.` : 'Your belt is full; the gambler shrugs.'; } },
      { label: 'Decline politely', sub: 'The mask smiles anyway.', run: () => 'You climb on.' },
    ] },
  { title: '🌋 The Ember Spring', text: 'A spring of liquid fire. Keepers of old bathed here and rose either stronger — or not at all.',
    choices: [
      { label: 'Bathe in embers', sub: 'Gain 10 max HP and heal 10.', run: () => { run.maxHp += 10; run.hp += 10; return '🌋 +10 max HP.'; } },
      { label: 'Bottle the spring', sub: 'Gain two potions.', run: () => { const a = gainPotion(), b = gainPotion(); return `🧪 Bottled ${[a, b].filter(Boolean).length} potion(s).`; } },
      { label: 'Meditate by the heat', sub: 'Remove a card from your deck.', run: () => 'Choose wisely below.' , removeCard: true },
    ] },
];

function showEvent() {
  screen = 'event'; renderHud();
  const ev = pick(EVENTS);
  stage.innerHTML = `<div class="screen"><div class="panel">
    <h2>${ev.title}</h2><p class="lede">${ev.text}</p>
    <div class="choice-list">
      ${ev.choices.map((c, i) => `<button class="choice" data-ev="${i}"><b>${c.label}</b><small>${c.sub}</small></button>`).join('')}
    </div>
  </div></div>`;
  stage.querySelectorAll('[data-ev]').forEach((el) => el.addEventListener('click', () => {
    const choice = ev.choices[Number(el.dataset.ev)];
    if (choice.removeCard) {
      openOverlay(`<div class="panel" style="margin:auto;width:min(980px,96vw)">
        <h2>🌋 Let one card go</h2>
        <div class="deck-grid">${run.deck.map((c, i) =>
          cardHtml(c).replace('<button', `<button data-remove="${i}" style="cursor:pointer"`)).join('')}</div></div>`);
      document.querySelectorAll('[data-remove]').forEach((b) => b.addEventListener('click', () => {
        const [gone] = run.deck.splice(Number(b.dataset.remove), 1);
        closeOverlay(); toast(`🌋 ${CARDS[gone.id].name} returns to ash.`); showMap();
      }));
      return;
    }
    const result = choice.run();
    sfx.power(); renderHud();
    if (run.hp <= 0) { showEnd(false); return; }
    toast(result);
    showMap();
  }));
}

// ---------- end screens ----------
function showEnd(won) {
  screen = 'end'; combat = null; renderHud();
  if (won) sfx.victory(); else sfx.defeat();
  const mins = Math.max(1, Math.round((Date.now() - run.startedAt) / 60000));
  stage.innerHTML = `<div class="screen">
    <div style="height:170px">${won ? heroArt() : enemyArt('sovereign')}</div>
    <h1 class="title" style="font-size:64px">${won ? 'THE THRONE FALLS' : 'ASHES TO ASHES'}</h1>
    <div class="subtitle">${won
      ? 'The Ashen Sovereign crumbles. Dawn, for the first time in a century, is warm.'
      : `The spire keeps another keeper. You fell on floor ${run.floor} of ${run.map.length}.`}</div>
    <div class="end-stats">
      <div><div class="n">${run.floor}</div><div class="t">Floors Climbed</div></div>
      <div><div class="n">${run.kills}</div><div class="t">Foes Burned</div></div>
      <div><div class="n">${run.deck.length}</div><div class="t">Cards in Deck</div></div>
      <div><div class="n">${run.relics.length}</div><div class="t">Relics Held</div></div>
      <div><div class="n">${run.cardsPlayed}</div><div class="t">Cards Played</div></div>
      <div><div class="n">${mins}m</div><div class="t">Run Time</div></div>
    </div>
    <div class="btn-row">
      <button class="big-btn" id="btn-again">${won ? 'Climb Again' : 'Rise and Retry'}</button>
      <button class="ghost-btn" id="btn-title">Title Screen</button>
    </div>
  </div>`;
  $('#btn-again').addEventListener('click', () => { rng = mulberry32((Math.random() * 1e9) | 0); newRun(); renderHud(); showMap(); });
  $('#btn-title').addEventListener('click', showTitle);
}

// ---------- overlays: deck & piles ----------
function openOverlay(html) {
  $('#overlay-card').innerHTML = html;
  $('#overlay').hidden = false;
}
function closeOverlay() { $('#overlay').hidden = true; }
$('#overlay').addEventListener('click', (e) => { if (e.target.id === 'overlay') closeOverlay(); });

function showPile(title, cards) {
  const sorted = [...cards].sort((a, b) => CARDS[a.id].name.localeCompare(CARDS[b.id].name));
  openOverlay(`<div class="panel" style="margin:auto;width:min(980px,96vw)">
    <h2>${title} (${cards.length})</h2>
    <div class="deck-grid">${sorted.map((c) => cardHtml(c)).join('') || '<p class="lede">Empty.</p>'}</div>
    <div class="btn-row"><button class="ghost-btn" id="ov-close">Close (Esc)</button></div></div>`);
  $('#ov-close').addEventListener('click', closeOverlay);
}
function showDeck() {
  if (!run) return;
  showPile('Your Deck', run.deck);
}

// ---------- keyboard ----------
document.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (k === 'escape') { closeOverlay(); if (combat && combat.selected >= 0) { combat.selected = -1; renderBattle(); } return; }
  if (k === 'm') { $('#btn-sound').textContent = toggleMute() ? '✕' : '♪'; return; }
  if (k === 'd') { showDeck(); return; }
  if (k === 'h') { showHelp(); return; }
  if (screen === 'title' && (k === 'enter' || k === ' ')) { newRun(); renderHud(); showMap(); return; }
  if (screen !== 'battle' || !combat) return;
  if (k === 'e' || k === 'enter') { endTurn(); return; }
  const n = Number(k);
  if (n >= 1 && n <= combat.hand.length) {
    clickCard(n - 1, stage.querySelector(`[data-hand="${n - 1}"]`));
  }
});
$('#btn-deck').addEventListener('click', showDeck);
$('#btn-help').addEventListener('click', showHelp);
$('#btn-sound').addEventListener('click', () => { $('#btn-sound').textContent = toggleMute() ? '✕' : '♪'; });

// ---------- drifting embers backdrop ----------
(function embers() {
  const cv = $('#embers');
  const g = cv.getContext('2d');
  let w, h;
  const resize = () => { w = cv.width = innerWidth; h = cv.height = innerHeight; };
  resize(); addEventListener('resize', resize);
  const motes = Array.from({ length: 90 }, () => ({
    x: Math.random(), y: Math.random(), r: 0.8 + Math.random() * 2.4,
    v: 0.00035 + Math.random() * 0.0011, sway: Math.random() * Math.PI * 2,
  }));
  const still = params.has('still') ||
    matchMedia('(prefers-reduced-motion: reduce)').matches;
  (function tick(t) {
    g.clearRect(0, 0, w, h);
    for (const m of motes) {
      m.y -= m.v; m.sway += 0.008;
      if (m.y < -0.02) { m.y = 1.02; m.x = Math.random(); }
      const x = (m.x + Math.sin(m.sway) * 0.012) * w, y = m.y * h;
      const tw = 0.45 + 0.55 * Math.abs(Math.sin(t / 700 + m.sway * 3));
      g.beginPath(); g.arc(x, y, m.r, 0, Math.PI * 2);
      g.fillStyle = `rgba(255,${150 + (m.r * 22) | 0},70,${0.5 * tw})`;
      g.shadowColor = 'rgba(255,140,60,.9)'; g.shadowBlur = 9;
      g.fill(); g.shadowBlur = 0;
    }
    if (!still) requestAnimationFrame(tick);
  })(0);
})();

// ---------- staged screenshots (?shot=map|battle|reward|boss) ----------
// Real game states, arranged mid-run so a screenshot shows the game at its best.
function stageShot(kind) {
  newRun();
  run.hp = 54; run.maxHp = 84; run.gold = 213;
  run.deck = [
    { id: 'ember_strike', up: true }, { id: 'ember_strike', up: false },
    { id: 'ash_guard', up: true }, { id: 'ash_guard', up: false },
    { id: 'twin_fangs', up: false }, { id: 'immolate', up: false },
    { id: 'supernova', up: false }, { id: 'second_wind', up: false },
    { id: 'brand', up: true }, { id: 'pyre_wave', up: false },
    { id: 'furnace_heart', up: false }, { id: 'shatter', up: false },
    { id: 'smoke_step', up: false }, { id: 'kindle', up: true },
  ];
  run.relics = ['coal_heart', 'ember_crown', 'war_drum'];
  run.potions = ['fire_flask', 'swift_tonic', null];
  run.kills = 11; run.cardsPlayed = 47;
  // walk a believable path up the spire
  let idx = 1;
  const floorsToWalk = kind === 'map' ? 4 : 5;
  for (let f = 0; f < floorsToWalk; f++) {
    run.map[f][idx].done = true;
    run.pos = { f, i: idx };
    idx = run.map[f][idx].next[0];
  }
  run.floor = floorsToWalk + 1;
  renderHud();
  if (kind === 'map') { showMap(); return; }
  if (kind === 'reward') {
    run.floor = 6;
    showReward('elite');
    return;
  }
  const boss = kind === 'boss';
  startCombat(boss ? 'boss' : 'battle');
  // arrange a readable mid-fight: damage dealt, statuses up, a strong hand
  combat.turn = 3;
  combat.block = 11; combat.strength = 2;
  combat.powers = { furnace: 1 };
  combat.energy = 3;
  if (boss) {
    const sov = combat.enemies[0];
    sov.hp = 121; sov.block = 20; sov.strength = 2; sov.burn = 3;
    sov.intent = sov.pattern[2];
    combat.hand = [
      { id: 'supernova', up: false }, { id: 'immolate', up: false },
      { id: 'ash_guard', up: true }, { id: 'second_wind', up: false },
      { id: 'ember_strike', up: true },
    ];
  } else {
    combat.enemies = [makeEnemy('mirror_knight', 6), makeEnemy('ember_cultist', 6)];
    const [knight, cultist] = combat.enemies;
    knight.hp = 41; knight.block = 14; knight.vulnerable = 2; knight.intent = knight.pattern[0];
    cultist.hp = 27; cultist.strength = 3; cultist.burn = 4; cultist.intent = cultist.pattern[2];
    combat.hand = [
      { id: 'immolate', up: false }, { id: 'twin_fangs', up: false },
      { id: 'ash_guard', up: true }, { id: 'brand', up: true },
      { id: 'pyre_wave', up: false },
    ];
  }
  combat.drawPile = run.deck.slice(0, 6).map((c) => ({ ...c }));
  combat.discard = run.deck.slice(6, 9).map((c) => ({ ...c }));
  combat.log = boss
    ? ['👑 <b>The Ashen Sovereign</b> calls down a Rain of Embers.',
       '🔥 The Sovereign burns for 3.', '🃏 Played <b>Furnace Heart</b> — +1 Energy each turn.']
    : ['🃏 Played <b>Brand+</b> — the Knight is Vulnerable.',
       '🔥 <b>Ember Cultist</b> burns for 4.', '⚔️ <b>Mirror Knight</b> raises its aegis.'];
  renderBattle();
  banner(boss ? 'THE ASHEN SOVEREIGN' : 'TURN 3');
}

const shot = params.get('shot');
if (shot) stageShot(shot);
else { newRun(); showTitle(); }
