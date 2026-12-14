// Tideledger — 6 Waters, 36 Fish, 14 Lures, 9 Quests, a Market That Remembers.
// Cast with a charged throw, hook on the bite flash, reel against surges, fill the
// cooler, then sell into a market whose prices remember what you flooded it with.
import { WATERS, FISH, LURES, QUESTS, UPGRADES, RARITY, DAY } from './data.js';

const W = 1280, H = 800, PANEL_X = 928, WATER_Y = 452;
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
let seed = (parseInt(params.get('seed') || '0', 10) || (Math.random() * 1e9)) >>> 0;
function rng() { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
const rand = (a, b) => a + rng() * (b - a);
const pick = (arr) => arr[Math.floor(rng() * arr.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const fmt = (n) => Math.round(n).toLocaleString('en-US');

// ---------- state ----------
const S = {
  mode: 'idle', // idle | charging | casting | waiting | bite | reeling | caught
  water: 0, unlocked: [true, true, false, false, false, false],
  coins: 40, day: 1, minutes: DAY.startHour * 60,
  lure: 0, ownedLures: new Set([0]),
  upgrades: { rod: 0, line: 0, cooler: 0, boots: 0 },
  cooler: [], log: [], caughtToday: 0,
  stats: { caught: 0, rarePlus: 0, earned: 0, waters: new Set(), totalKg: 0, bestKg: 0, sold: 0, days: 0, legendaries: 0 },
  questsDone: new Set(), toast: '', toastT: 0,
  shop: false, dayEnd: false, muted: false,
  power: 0, powerDir: 1, aimX: 620, bobber: null, castT: 0, castFrom: null, castTo: null,
  biteIn: 0, biteWindow: 0, fish: null, reel: null, caughtCard: null, caughtT: 0,
  market: {}, demand: null, shake: 0, t: 0,
};
for (const f of FISH) S.market[f.id] = 1;
const coolerCap = () => 8 + S.upgrades.cooler * 6;
const coolerWorth = () => S.cooler.reduce((s, c) => s + c.value, 0);
const priceOf = (fish, kg) => Math.max(1, Math.round(fish.price * (0.55 + kg / Math.max(0.4, fish.maxKg)) * S.market[fish.id]));
const clock = () => `${String(Math.floor(S.minutes / 60)).padStart(2, '0')}:${String(S.minutes % 60).padStart(2, '0')}`;
function toast(msg) { S.toast = msg; S.toastT = 3.2; statusEl.textContent = msg; }

// ---------- sound (tiny synth, no assets) ----------
let audio = null;
function beep(freq, dur = 0.09, type = 'sine', gain = 0.05) {
  if (S.muted) return;
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const o = audio.createOscillator(), g = audio.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(gain, audio.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + dur);
    o.connect(g).connect(audio.destination); o.start(); o.stop(audio.currentTime + dur);
  } catch { /* sound is decoration */ }
}

// ---------- quests ----------
function questValue(q) {
  const st = S.stats;
  return q.stat === 'watersFished' ? st.waters.size : st[q.stat];
}
function checkQuests() {
  for (const q of QUESTS) {
    if (!S.questsDone.has(q.id) && questValue(q) >= q.goal) {
      S.questsDone.add(q.id); S.coins += q.reward;
      toast(`Quest complete: ${q.name}  +${q.reward} coins`);
      beep(880, 0.16, 'triangle', 0.07); setTimeout(() => beep(1320, 0.2, 'triangle', 0.07), 120);
    }
  }
}

// ---------- fishing ----------
function rollFish() {
  const water = WATERS[S.water];
  const lure = LURES[S.lure];
  const farBonus = S.bobber ? clamp((S.bobber.x - 330) / 560, 0, 1) * 0.10 : 0;
  const pool = FISH.filter((f) => f.water === S.water);
  const weights = pool.map((f) => {
    const base = [100, 42, 15, 4.5, 1.1][f.rarity];
    return base * (1 + (lure.rarityBonus + farBonus) * f.rarity * 2.2);
  });
  let roll = rng() * weights.reduce((a, b) => a + b, 0), fish = pool[0];
  for (let i = 0; i < pool.length; i++) { roll -= weights[i]; if (roll <= 0) { fish = pool[i]; break; } }
  const kg = Math.round((fish.minKg + Math.pow(rng(), 1.6) * (fish.maxKg - fish.minKg)) * 10) / 10;
  return { fish, kg, value: priceOf(fish, kg) };
}
function startCharge() {
  if (S.mode !== 'idle' || S.shop || S.dayEnd) return;
  if (S.cooler.length >= coolerCap()) { toast('Cooler is full — press B and sell at the market.'); return; }
  S.mode = 'charging'; S.power = 0; S.powerDir = 1;
}
function releaseCast() {
  if (S.mode !== 'charging') return;
  const dist = 190 + S.power * 560;
  S.castFrom = rodTip(); S.castTo = { x: clamp(215 + dist, 300, 895), y: WATER_Y + rand(6, 46) };
  S.castT = 0; S.mode = 'casting';
  S.minutes += DAY.minutesPerCast;
  beep(520, 0.08, 'sine', 0.03);
}
function landBobber() {
  S.bobber = { x: S.castTo.x, y: S.castTo.y };
  S.mode = 'waiting';
  const lure = LURES[S.lure];
  S.biteIn = rand(1.4, 4.2) / (WATERS[S.water].bite * (1 + lure.biteBonus) * (1 + S.upgrades.boots * 0.08));
  splash(S.bobber.x, S.bobber.y, 10); beep(300, 0.07, 'sine', 0.025);
}
function hook() {
  if (S.mode === 'bite') {
    S.fish = rollFish();
    S.mode = 'reeling';
    S.reel = { dist: 100, tension: 18, surge: 0, surgeIn: rand(0.9, 1.8), stamina: 40 + S.fish.fish.strength * 14, splashT: 0 };
    toast('Hooked! Hold to reel — ease off when it surges red.');
    beep(740, 0.1, 'triangle', 0.06);
  } else if (S.mode === 'waiting') {
    toast('Too soon — the shadow slides away. Cast again.');
    S.mode = 'idle'; S.bobber = null; endOfDayCheck();
  }
}
function landFish() {
  const c = S.fish;
  S.mode = 'caught'; S.caughtCard = c; S.caughtT = 2.6; S.bobber = null;
  S.caughtToday++; S.stats.caught++; S.stats.totalKg += c.kg;
  S.stats.bestKg = Math.max(S.stats.bestKg, c.kg);
  S.stats.waters.add(S.water);
  if (c.fish.rarity >= 2) S.stats.rarePlus++;
  if (c.fish.rarity === 4) S.stats.legendaries++;
  if (S.cooler.length < coolerCap()) S.cooler.push(c);
  S.log.unshift({ name: c.fish.name, kg: c.kg, value: c.value, rarity: c.fish.rarity, water: WATERS[S.water].name });
  S.log = S.log.slice(0, 9);
  toast(`Caught ${c.fish.name} — ${c.kg.toFixed(1)} kg, worth ${c.value} coins. Catch #${S.stats.caught}`);
  beep(660, 0.12, 'triangle', 0.06); setTimeout(() => beep(990, 0.18, 'triangle', 0.06), 110);
  checkQuests();
}
function loseFish(why) {
  toast(why); S.mode = 'idle'; S.bobber = null; S.fish = null; S.shake = 0.35;
  beep(180, 0.2, 'sawtooth', 0.04); endOfDayCheck();
}
function endOfDayCheck() {
  if (S.minutes >= DAY.endHour * 60 && !S.dayEnd) { S.dayEnd = true; S.shop = false; }
}
function nextDay() {
  // The market remembers: gluts stay cheap, shortages recover, one species is wanted.
  for (const f of FISH) S.market[f.id] += (1 - S.market[f.id]) * 0.45 + rand(-0.06, 0.06);
  S.demand = pick(FISH); S.market[S.demand.id] = clamp(S.market[S.demand.id] * 1.55, 0.5, 2.2);
  for (const f of FISH) S.market[f.id] = clamp(S.market[f.id], 0.45, 2.2);
  S.day++; S.stats.days++; S.minutes = DAY.startHour * 60; S.caughtToday = 0;
  S.dayEnd = false; S.mode = 'idle'; S.bobber = null;
  toast(`Day ${S.day}. The market craves ${S.demand.name} today (+55%).`);
  checkQuests();
}
function sellAll() {
  if (!S.cooler.length) { toast('Cooler is empty — nothing to sell.'); return; }
  const total = coolerWorth();
  for (const c of S.cooler) { // flooding the market drops that species' price
    S.market[c.fish.id] = clamp(S.market[c.fish.id] * 0.93, 0.45, 2.2);
    S.stats.sold++;
  }
  S.coins += total; S.stats.earned += total; S.cooler = [];
  toast(`Sold the day's catch for ${fmt(total)} coins. Prices remember the glut.`);
  beep(1180, 0.14, 'triangle', 0.06); checkQuests();
}

// ---------- particles & ambient life ----------
const particles = [], ripples = [];
function splash(x, y, n) { for (let i = 0; i < n; i++) particles.push({ x, y, vx: rand(-70, 70), vy: rand(-160, -40), life: rand(0.3, 0.7) }); ripples.push({ x, y, r: 4, life: 1 }); }
const shadows = Array.from({ length: 7 }, () => ({ x: rand(300, 880), y: rand(WATER_Y + 60, 740), v: rand(14, 40) * (rng() < 0.5 ? -1 : 1), s: rand(0.6, 1.5), ph: rand(0, 6) }));
const birds = Array.from({ length: 5 }, (_, i) => ({ x: rand(0, 900), y: rand(60, 170), v: rand(18, 34), ph: i * 1.7 }));

// ---------- update ----------
let holding = false;
function update(dt) {
  S.t += dt;
  if (S.toastT > 0) S.toastT -= dt;
  if (S.shake > 0) S.shake -= dt;
  for (const p of particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 520 * dt; p.life -= dt; }
  for (let i = particles.length - 1; i >= 0; i--) if (particles[i].life <= 0) particles.splice(i, 1);
  for (const r of ripples) { r.r += 46 * dt; r.life -= dt * 0.8; }
  for (let i = ripples.length - 1; i >= 0; i--) if (ripples[i].life <= 0) ripples.splice(i, 1);
  for (const b of birds) { b.x += b.v * dt; if (b.x > 960) b.x = -30; }
  for (const sh of shadows) {
    if (S.mode === 'waiting' && S.bobber && shadows.indexOf(sh) === 0) { // one shadow investigates
      sh.x += clamp(S.bobber.x - sh.x, -1, 1) * 55 * dt; sh.y += clamp(S.bobber.y + 34 - sh.y, -1, 1) * 30 * dt;
    } else { sh.x += sh.v * dt; if (sh.x < 260 || sh.x > 905) sh.v *= -1; }
  }
  if (S.shop || S.dayEnd) return;
  if (S.mode === 'charging') { S.power += S.powerDir * dt * 1.15; if (S.power > 1 || S.power < 0) { S.power = clamp(S.power, 0, 1); S.powerDir *= -1; } }
  else if (S.mode === 'casting') { S.castT += dt * 1.7; if (S.castT >= 1) landBobber(); }
  else if (S.mode === 'waiting') { S.biteIn -= dt; if (S.biteIn <= 0) { S.mode = 'bite'; S.biteWindow = 0.85 + S.upgrades.boots * 0.12; splash(S.bobber.x, S.bobber.y, 7); beep(980, 0.09, 'square', 0.035); } }
  else if (S.mode === 'bite') { S.biteWindow -= dt; if (S.bobber) S.bobber.y += Math.sin(S.t * 40) * 0.7; if (S.biteWindow <= 0) loseFish('It spat the hook. The water forgets quickly.'); }
  else if (S.mode === 'reeling') {
    const r = S.reel, f = S.fish.fish;
    r.surgeIn -= dt;
    if (r.surgeIn <= 0) { r.surge = r.surge > 0 ? 0 : rand(0.7, 1.3); r.surgeIn = r.surge > 0 ? r.surge : rand(0.9, 2.0); if (r.surge > 0) splash(fishPos().x, WATER_Y + 8, 8); }
    const limit = 100 + S.upgrades.line * 22;
    if (holding) {
      r.dist -= (13 + S.upgrades.rod * 3.4) * dt * (r.surge > 0 ? 0.35 : 1);
      r.tension += (r.surge > 0 ? 34 + f.strength * 3.2 : 7) * dt;
      r.stamina -= dt * 9;
    } else {
      r.tension -= 30 * dt;
      if (r.surge > 0) r.dist += 5.5 * dt;
    }
    r.tension = clamp(r.tension, 0, limit + 30);
    r.dist = clamp(r.dist, 0, 118);
    r.splashT -= dt; if (r.splashT <= 0) { splash(fishPos().x, WATER_Y + 10, 4); r.splashT = 0.28; }
    if (r.tension >= limit) loseFish(`The line snapped — the ${f.name} keeps the lure and the story.`);
    else if (r.dist <= 0 || r.stamina <= 0) landFish();
    else if (r.dist >= 118) loseFish('It ran for deep water and won.');
  }
  else if (S.mode === 'caught') { S.caughtT -= dt; if (S.caughtT <= 0) { S.mode = 'idle'; S.caughtCard = null; endOfDayCheck(); } }
}

// ---------- drawing helpers ----------
function rr(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
function text(str, x, y, size = 16, color = '#fff', align = 'left', weight = 600) {
  ctx.fillStyle = color; ctx.font = `${weight} ${size}px system-ui, "Segoe UI", sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = 'alphabetic'; ctx.fillText(str, x, y);
}
function rodTip() {
  const bend = S.mode === 'reeling' ? S.reel.tension * 0.35 : S.mode === 'charging' ? -S.power * 26 : 0;
  return { x: 238 + bend * 0.4, y: 268 + bend };
}
function fishPos() {
  if (S.mode === 'caught' && S.caughtCard) return { x: 352, y: 330 + Math.sin(S.t * 3) * 6 };
  const d = S.reel ? S.reel.dist / 100 : 0.6;
  return { x: 300 + d * 520, y: WATER_Y + 16 - Math.abs(Math.sin(S.t * 5.2)) * (S.reel && S.reel.surge > 0 ? 64 : 30) };
}
function drawFish(x, y, s, fish, flip = 1, alpha = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(flip * s, s); ctx.globalAlpha = alpha;
  const wag = Math.sin(S.t * 9 + x * 0.05) * 0.35;
  ctx.fillStyle = fish.fin; // tail
  ctx.beginPath(); ctx.moveTo(-34, 0); ctx.lineTo(-56, -18 + wag * 22); ctx.lineTo(-52, 0); ctx.lineTo(-56, 18 + wag * 22); ctx.closePath(); ctx.fill();
  ctx.fillStyle = fish.body; // body
  ctx.beginPath(); ctx.ellipse(0, 0, 40, 17, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath(); ctx.ellipse(4, 6, 30, 9, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = fish.fin; // dorsal + pectoral fins, stripes
  ctx.beginPath(); ctx.moveTo(-8, -14); ctx.lineTo(8, -27); ctx.lineTo(18, -13); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(8, 8); ctx.lineTo(22, 22); ctx.lineTo(26, 6); ctx.closePath(); ctx.fill();
  ctx.globalAlpha = alpha * 0.5;
  for (const sx of [-18, -2, 14]) { ctx.beginPath(); ctx.ellipse(sx, 0, 4.5, 15, 0.2, 0, Math.PI * 2); ctx.fill(); }
  ctx.globalAlpha = alpha;
  ctx.fillStyle = '#12222e'; ctx.beginPath(); ctx.arc(27, -4, 4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(28.5, -5.5, 1.4, 0, Math.PI * 2); ctx.fill();
  if (fish.rarity >= 3) { ctx.fillStyle = RARITY[fish.rarity].color; for (let i = 0; i < 5; i++) { const a = S.t * 2 + i * 1.26; ctx.beginPath(); ctx.arc(Math.cos(a) * 46, Math.sin(a) * 22, 2.4, 0, Math.PI * 2); ctx.fill(); } }
  ctx.restore();
}
function drawScene() {
  const w = WATERS[S.water];
  const shakeX = S.shake > 0 ? rand(-4, 4) : 0;
  ctx.save(); ctx.translate(shakeX, 0);
  const sky = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  sky.addColorStop(0, w.sky[0]); sky.addColorStop(0.55, w.sky[1]); sky.addColorStop(1, w.sky[2]);
  ctx.fillStyle = sky; ctx.fillRect(0, 0, PANEL_X, WATER_Y);
  // sun / moon + glow
  const sunX = 730, sunY = 118;
  const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 150);
  glow.addColorStop(0, 'rgba(255,246,200,0.85)'); glow.addColorStop(1, 'rgba(255,246,200,0)');
  ctx.fillStyle = glow; ctx.fillRect(sunX - 160, sunY - 160, 320, 320);
  ctx.fillStyle = w.sun; ctx.beginPath(); ctx.arc(sunX, sunY, 40, 0, Math.PI * 2); ctx.fill();
  if (S.water === 5) { ctx.fillStyle = '#fff'; for (let i = 0; i < 70; i++) { const sx = (i * 137) % PANEL_X, sy = (i * 89) % 380; ctx.globalAlpha = 0.35 + ((i * 7) % 10) / 16; ctx.fillRect(sx, sy, 2, 2); } ctx.globalAlpha = 1; }
  // clouds + birds + far hills
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  for (let i = 0; i < 5; i++) { const cx = ((i * 230 + S.t * 7) % 1080) - 80, cy = 66 + i * 34; for (const [dx, dy, r] of [[0, 0, 34], [34, 6, 26], [-34, 8, 24]]) { ctx.beginPath(); ctx.ellipse(cx + dx, cy + dy, r, r * 0.42, 0, 0, Math.PI * 2); ctx.fill(); } }
  ctx.strokeStyle = 'rgba(30,45,60,0.7)'; ctx.lineWidth = 2.4;
  for (const b of birds) { const f = Math.sin(S.t * 7 + b.ph) * 6; ctx.beginPath(); ctx.moveTo(b.x - 13, b.y + f); ctx.quadraticCurveTo(b.x, b.y - 5, b.x + 13, b.y + f); ctx.stroke(); }
  ctx.fillStyle = 'rgba(40,70,80,0.35)';
  ctx.beginPath(); ctx.moveTo(0, WATER_Y);
  for (let x = 0; x <= PANEL_X; x += 46) ctx.lineTo(x, WATER_Y - 46 - Math.abs(Math.sin(x * 0.011 + S.water)) * 88);
  ctx.lineTo(PANEL_X, WATER_Y); ctx.closePath(); ctx.fill();
  // water body
  const wat = ctx.createLinearGradient(0, WATER_Y, 0, H);
  wat.addColorStop(0, w.water[0]); wat.addColorStop(1, w.water[1]);
  ctx.fillStyle = wat; ctx.fillRect(0, WATER_Y, PANEL_X, H - WATER_Y);
  ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.fillRect(0, WATER_Y, PANEL_X, 3);
  // sun glitter + wave strokes
  ctx.strokeStyle = 'rgba(255,255,255,0.28)'; ctx.lineWidth = 2;
  for (let i = 0; i < 46; i++) {
    const wx = (i * 173 + Math.sin(S.t * 1.4 + i) * 14) % PANEL_X, wy = WATER_Y + 18 + (i * 61) % 310;
    ctx.beginPath(); ctx.moveTo(wx, wy); ctx.lineTo(wx + 22 + (i % 4) * 9, wy); ctx.stroke();
  }
  // underwater decor per water
  drawDecor(w);
  // ambient fish shadows
  for (const sh of shadows) drawFish(sh.x, sh.y + Math.sin(S.t * 2 + sh.ph) * 5, sh.s * 0.8, FISH[S.water * 6 + 1], sh.v > 0 ? 1 : -1, 0.30);
  // pier + angler
  drawPier(w);
  // line, bobber, hooked fish
  const tip = rodTip();
  ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 1.6;
  if (S.mode === 'casting') {
    const t = S.castT, x = S.castFrom.x + (S.castTo.x - S.castFrom.x) * t;
    const y = S.castFrom.y + (S.castTo.y - S.castFrom.y) * t - Math.sin(t * Math.PI) * 150;
    ctx.beginPath(); ctx.moveTo(tip.x, tip.y); ctx.quadraticCurveTo((tip.x + x) / 2, Math.min(tip.y, y) - 40, x, y); ctx.stroke();
    drawBobber(x, y);
  } else if (S.bobber && (S.mode === 'waiting' || S.mode === 'bite')) {
    const by = S.bobber.y + Math.sin(S.t * 2.6) * 3;
    ctx.beginPath(); ctx.moveTo(tip.x, tip.y); ctx.quadraticCurveTo((tip.x + S.bobber.x) / 2, tip.y + 90, S.bobber.x, by); ctx.stroke();
    drawBobber(S.bobber.x, by);
    if (S.mode === 'bite') { text('!', S.bobber.x, by - 34, 44, '#ffd54f', 'center', 900); }
  } else if ((S.mode === 'reeling' || S.mode === 'caught') && (S.fish || S.caughtCard)) {
    const c = S.mode === 'caught' ? S.caughtCard : S.fish, p = fishPos();
    ctx.beginPath(); ctx.moveTo(tip.x, tip.y); ctx.lineTo(p.x + 30, p.y - 8); ctx.stroke();
    drawFish(p.x, p.y, 0.9 + Math.min(1.1, c.kg / 9), c.fish, -1);
    text(`${c.fish.name} · ${c.kg.toFixed(1)} kg`, p.x, p.y - 52, 19, '#ffffff', 'center', 800);
  } else {
    ctx.beginPath(); ctx.moveTo(tip.x, tip.y); ctx.quadraticCurveTo(tip.x + 60, tip.y + 70, tip.x + 44, tip.y + 118 + Math.sin(S.t * 2) * 4); ctx.stroke();
    drawBobber(tip.x + 44, tip.y + 122 + Math.sin(S.t * 2) * 4);
  }
  for (const r of ripples) { ctx.strokeStyle = `rgba(255,255,255,${r.life * 0.5})`; ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r, r.r * 0.32, 0, 0, Math.PI * 2); ctx.stroke(); }
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  for (const p of particles) { ctx.globalAlpha = clamp(p.life * 1.8, 0, 1); ctx.beginPath(); ctx.arc(p.x, p.y, 2.6, 0, Math.PI * 2); ctx.fill(); }
  ctx.globalAlpha = 1;
  ctx.restore();
}
function drawBobber(x, y) {
  ctx.fillStyle = '#e5534b'; ctx.beginPath(); ctx.arc(x, y, 8, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(x, y, 8, 0, Math.PI); ctx.fill();
  ctx.strokeStyle = 'rgba(20,40,55,0.6)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(x, y, 8, 0, Math.PI * 2); ctx.stroke();
}
function drawDecor(w) {
  ctx.save();
  if (S.water === 1) { // reeds
    ctx.strokeStyle = '#3e7a4e'; ctx.lineWidth = 4;
    for (let i = 0; i < 26; i++) { const x = 280 + i * 26, sway = Math.sin(S.t * 1.6 + i) * 6; ctx.beginPath(); ctx.moveTo(x, 800); ctx.quadraticCurveTo(x + sway, 640, x + sway * 1.6, 520 + (i % 5) * 22); ctx.stroke(); }
  } else if (S.water === 2) { // coral
    for (let i = 0; i < 16; i++) { const x = 290 + i * 42, hgt = 40 + (i % 4) * 26; ctx.fillStyle = ['#ff7d9c', '#ffb347', '#c792ff', '#3ec9a7'][i % 4]; ctx.beginPath(); ctx.ellipse(x, 800 - hgt / 2, 17, hgt / 2, 0, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.arc(x - 14, 800 - hgt * 0.7, 9, 0, Math.PI * 2); ctx.fill(); }
  } else if (S.water === 4) { // ember vents + bubbles
    ctx.fillStyle = '#2b1d26'; for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.ellipse(320 + i * 72, 796, 46, 26, 0, Math.PI, 0); ctx.fill(); }
    ctx.fillStyle = 'rgba(255,170,90,0.75)'; for (let i = 0; i < 26; i++) { const bx = 300 + (i * 97) % 600, by = 790 - ((S.t * 34 + i * 53) % 300); ctx.beginPath(); ctx.arc(bx, by, 2.6, 0, Math.PI * 2); ctx.fill(); }
  } else if (S.water === 5) { // glow motes
    for (let i = 0; i < 34; i++) { const gx = 280 + (i * 83) % 630, gy = WATER_Y + 40 + ((i * 67 + S.t * 12) % 300); ctx.fillStyle = i % 3 ? 'rgba(107,242,216,0.7)' : 'rgba(255,233,122,0.8)'; ctx.beginPath(); ctx.arc(gx, gy, 2.4, 0, Math.PI * 2); ctx.fill(); }
  } else { // kelp / pines silhouettes underwater
    ctx.strokeStyle = 'rgba(20,70,60,0.55)'; ctx.lineWidth = 6;
    for (let i = 0; i < 12; i++) { const x = 330 + i * 52, sway = Math.sin(S.t * 1.3 + i * 2) * 12; ctx.beginPath(); ctx.moveTo(x, 800); ctx.quadraticCurveTo(x + sway, 690, x - sway, 600 + (i % 3) * 30); ctx.stroke(); }
  }
  ctx.restore();
}
function drawPier(w) {
  ctx.fillStyle = w.shore; ctx.fillRect(0, WATER_Y + 96, 252, 20);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  for (let x = 8; x < 252; x += 34) ctx.fillRect(x, WATER_Y + 96, 3, 20);
  for (const px of [36, 150, 232]) { ctx.fillStyle = w.shore; ctx.fillRect(px, WATER_Y + 110, 16, 150); }
  ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fillRect(0, WATER_Y + 96, 252, 4);
  // lantern + cooler box + bucket
  ctx.fillStyle = '#33475e'; ctx.fillRect(58, WATER_Y + 52, 8, 46);
  ctx.fillStyle = '#ffd54f'; ctx.beginPath(); ctx.arc(62, WATER_Y + 44, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,213,79,0.28)'; ctx.beginPath(); ctx.arc(62, WATER_Y + 44, 26, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2e8fb8'; rr(88, WATER_Y + 62, 52, 34, 5); ctx.fill();
  ctx.fillStyle = '#e8f4fa'; rr(88, WATER_Y + 62, 52, 10, 5); ctx.fill();
  text(`${S.cooler.length}/${coolerCap()}`, 114, WATER_Y + 90, 15, '#fff', 'center', 800);
  // angler
  const ax = 196, ay = WATER_Y + 96;
  ctx.strokeStyle = '#26313d'; ctx.lineWidth = 11; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(ax, ay - 52); ctx.lineTo(ax - 14, ay); ctx.moveTo(ax, ay - 52); ctx.lineTo(ax + 18, ay); ctx.stroke(); // legs
  ctx.strokeStyle = '#e86a5e'; ctx.lineWidth = 17;
  ctx.beginPath(); ctx.moveTo(ax, ay - 104); ctx.lineTo(ax + 4, ay - 50); ctx.stroke(); // torso
  ctx.fillStyle = '#f2c49b'; ctx.beginPath(); ctx.arc(ax + 6, ay - 122, 16, 0, Math.PI * 2); ctx.fill(); // head
  ctx.fillStyle = '#f2c14e'; ctx.beginPath(); ctx.ellipse(ax + 6, ay - 134, 26, 7, -0.08, 0, Math.PI * 2); ctx.fill(); // hat brim
  ctx.beginPath(); ctx.ellipse(ax + 6, ay - 140, 15, 10, 0, Math.PI, 0); ctx.fill();
  const tip = rodTip();
  ctx.strokeStyle = '#f2c49b'; ctx.lineWidth = 9;
  ctx.beginPath(); ctx.moveTo(ax + 4, ay - 96); ctx.lineTo(ax + 42, ay - 78); ctx.stroke(); // arm
  ctx.strokeStyle = '#5e4232'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(ax + 26, ay - 64);
  ctx.quadraticCurveTo((ax + 26 + tip.x) / 2 + 26, (ay - 64 + tip.y) / 2 - 14, tip.x, tip.y); ctx.stroke(); // rod
  ctx.fillStyle = '#33475e'; ctx.beginPath(); ctx.arc(ax + 40, ay - 70, 8, 0, Math.PI * 2); ctx.fill(); // reel
}

// ---------- HUD / panel ----------
const clickables = [];
function button(x, y, w, h, label, fn, fill = '#2e8fb8', size = 16) {
  ctx.fillStyle = fill; rr(x, y, w, h, 9); ctx.fill();
  text(label, x + w / 2, y + h / 2 + size * 0.36, size, '#fff', 'center', 800);
  clickables.push({ x, y, w, h, fn });
}
function drawPanel() {
  ctx.fillStyle = '#101c28'; ctx.fillRect(PANEL_X, 0, W - PANEL_X, H);
  ctx.fillStyle = '#1b2c3e'; ctx.fillRect(PANEL_X, 0, 3, H);
  const x = PANEL_X + 22;
  text('TIDELEDGER', x, 42, 30, '#ffd54f', 'left', 900);
  text('6 waters · 36 fish · 14 lures · 9 quests', x, 66, 14.5, '#9fc3d8');
  text(`Day ${S.day}   ${clock()}`, x, 98, 20, '#fff', 'left', 800);
  text(`🪙 ${fmt(S.coins)}`, W - 22, 98, 20, '#ffd54f', 'right', 800);
  // catch counter — the day's worth, always visible
  ctx.fillStyle = '#17324a'; rr(x, 112, W - PANEL_X - 44, 86, 12); ctx.fill();
  text('CATCH TODAY', x + 16, 140, 13, '#9fc3d8', 'left', 800);
  text(`${S.caughtToday}`, x + 16, 182, 42, '#fff', 'left', 900);
  text(`in cooler ${S.cooler.length}/${coolerCap()}`, x + 86, 158, 16, '#cfe6f2');
  text(`worth ${fmt(coolerWorth())} coins`, x + 86, 182, 17, '#7ee08a', 'left', 800);
  text(`all-time ${S.stats.caught} fish · ${S.stats.totalKg.toFixed(1)} kg`, x + 16, 194 - 0, 0.1, 'rgba(0,0,0,0)');
  // water tabs
  text('WATERS  (keys 1–6)', x, 228, 13, '#9fc3d8', 'left', 800);
  WATERS.forEach((w, i) => {
    const tx = x + (i % 3) * 104, ty = 238 + Math.floor(i / 3) * 46;
    ctx.fillStyle = i === S.water ? '#2e8fb8' : S.unlocked[i] ? '#22394f' : '#182635';
    rr(tx, ty, 98, 40, 9); ctx.fill();
    text(S.unlocked[i] ? w.name.split(' ')[0] + ' ' + (w.name.split(' ')[1] || '') : `🔒 ${w.unlock}`, tx + 49, ty + 25, 13.5, S.unlocked[i] ? '#fff' : '#7d97a8', 'center', 700);
    clickables.push({ x: tx, y: ty, w: 98, h: 40, fn: () => chooseWater(i) });
  });
  text(`${WATERS[S.water].name} — ${WATERS[S.water].desc}`, x, 344, 14, '#cfe6f2');
  text(`Lure: ${LURES[S.lure].name}  (L to swap owned)`, x, 368, 15, '#ffd9a0', 'left', 700);
  // log
  text('DAY LOG — what the day was worth', x, 398, 13, '#9fc3d8', 'left', 800);
  if (!S.log.length) text('No catch yet. Hold SPACE, release to cast.', x, 424, 15, '#7d97a8');
  S.log.slice(0, 6).forEach((e, i) => {
    const y = 424 + i * 27;
    ctx.fillStyle = RARITY[e.rarity].color; ctx.beginPath(); ctx.arc(x + 6, y - 5, 5, 0, Math.PI * 2); ctx.fill();
    text(e.name, x + 20, y, 15.5, '#eef6fb');
    text(`${e.kg.toFixed(1)}kg · ${e.value}c`, W - 22, y, 15, '#7ee08a', 'right', 700);
  });
  // next quest
  const q = QUESTS.find((qq) => !S.questsDone.has(qq.id));
  const qy = 424 + 6 * 27 + 14;
  ctx.fillStyle = '#17324a'; rr(x, qy, W - PANEL_X - 44, 64, 12); ctx.fill();
  if (q) {
    text(`QUEST ${S.questsDone.size + 1}/9 · ${q.name}  (+${q.reward}c)`, x + 14, qy + 25, 14.5, '#ffd54f', 'left', 800);
    text(`${q.desc}: ${Math.min(questValue(q), q.goal).toFixed(q.goal % 1 ? 1 : 0)}/${q.goal}`, x + 14, qy + 48, 15, '#eef6fb');
  } else text('All 9 quests complete. Legend of the ledger.', x + 14, qy + 38, 15, '#ffd54f', 'left', 800);
  button(x, qy + 76, 150, 44, '🏪 Market (B)', () => { S.shop = true; }, '#c2541e', 16);
  button(x + 162, qy + 76, 146, 44, S.muted ? '🔇 Sound (M)' : '🔊 Sound (M)', () => { S.muted = !S.muted; }, '#22394f', 16);
  text('Hold SPACE / mouse: charge · release: cast', x, H - 52, 14, '#9fc3d8');
  text('Press on ! to hook · hold to reel, ease on red', x, H - 30, 14, '#9fc3d8');
}
function chooseWater(i) {
  if (S.mode !== 'idle') { toast('Finish this cast first.'); return; }
  if (!S.unlocked[i]) {
    if (S.coins >= WATERS[i].unlock) { S.coins -= WATERS[i].unlock; S.unlocked[i] = true; toast(`Unlocked ${WATERS[i].name}!`); beep(990, 0.15, 'triangle', 0.06); }
    else { toast(`${WATERS[i].name} needs ${WATERS[i].unlock} coins to reach.`); return; }
  }
  S.water = i; toast(`${WATERS[i].name} — ${WATERS[i].tag}.`);
}
function drawOverlays() {
  // top-left title strip over scene
  ctx.fillStyle = 'rgba(10,24,36,0.55)'; rr(18, 16, 560, 58, 12); ctx.fill();
  text('Tideledger — a market that remembers', 36, 42, 21, '#fff', 'left', 900);
  text(`${WATERS[S.water].name} · Day ${S.day} · ${clock()} · catch today: ${S.caughtToday}`, 36, 64, 15, '#cfe6f2');
  if (S.mode === 'charging') {
    ctx.fillStyle = 'rgba(10,24,36,0.7)'; rr(300, 120, 360, 54, 12); ctx.fill();
    text('CAST POWER — release to throw', 480, 142, 15, '#fff', 'center', 800);
    ctx.fillStyle = '#22394f'; rr(322, 150, 316, 14, 7); ctx.fill();
    ctx.fillStyle = S.power > 0.82 ? '#ffd54f' : '#3ec9a7'; rr(322, 150, 316 * S.power, 14, 7); ctx.fill();
  }
  if (S.mode === 'waiting') text('…watch the shadow…', 480, 140, 19, 'rgba(255,255,255,0.92)', 'center', 700);
  if (S.mode === 'bite') text('BITE! Press SPACE / click!', 480, 140, 30, '#ffd54f', 'center', 900);
  if (S.mode === 'reeling' && S.reel) {
    const r = S.reel, limit = 100 + S.upgrades.line * 22;
    ctx.fillStyle = 'rgba(10,24,36,0.72)'; rr(280, 104, 420, 86, 12); ctx.fill();
    text(r.surge > 0 ? '⚠ IT SURGES — LET GO!' : 'Hold to reel it in…', 490, 130, 18, r.surge > 0 ? '#ff8a7a' : '#fff', 'center', 900);
    text('distance', 300, 154, 13, '#9fc3d8'); ctx.fillStyle = '#22394f'; rr(372, 142, 300, 12, 6); ctx.fill();
    ctx.fillStyle = '#3ec9a7'; rr(372, 142, 300 * clamp(1 - r.dist / 100, 0, 1), 12, 6); ctx.fill();
    text('tension', 300, 178, 13, '#9fc3d8'); ctx.fillStyle = '#22394f'; rr(372, 166, 300, 12, 6); ctx.fill();
    ctx.fillStyle = r.tension / limit > 0.75 ? '#e5534b' : '#ffb347'; rr(372, 166, 300 * clamp(r.tension / limit, 0, 1), 12, 6); ctx.fill();
  }
  if (S.mode === 'caught' && S.caughtCard) {
    const c = S.caughtCard;
    ctx.fillStyle = 'rgba(10,24,36,0.82)'; rr(300, 96, 380, 104, 14); ctx.fill();
    ctx.strokeStyle = RARITY[c.fish.rarity].color; ctx.lineWidth = 3; rr(300, 96, 380, 104, 14); ctx.stroke();
    text(`CAUGHT!  #${S.stats.caught}`, 490, 126, 17, RARITY[c.fish.rarity].color, 'center', 900);
    text(`${c.fish.name}`, 490, 156, 27, '#fff', 'center', 900);
    text(`${RARITY[c.fish.rarity].name} · ${c.kg.toFixed(1)} kg · worth ${c.value} coins`, 490, 184, 16, '#cfe6f2', 'center');
  }
  if (S.toastT > 0 && S.toast) {
    ctx.font = '700 17px system-ui, sans-serif';
    const tw = Math.min(880, ctx.measureText(S.toast).width + 44);
    ctx.fillStyle = 'rgba(10,24,36,0.85)'; rr((PANEL_X - tw) / 2, H - 66, tw, 44, 11); ctx.fill();
    text(S.toast, PANEL_X / 2, H - 38, 17, '#fff', 'center', 700);
  }
  if (S.shop) drawShop();
  if (S.dayEnd) drawDayEnd();
}
function drawShop() {
  ctx.fillStyle = 'rgba(6,16,26,0.88)'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#122636'; rr(70, 44, W - 140, H - 88, 18); ctx.fill();
  text('🏪 Tideledger Market — prices remember your gluts', 104, 92, 27, '#ffd54f', 'left', 900);
  text(`Coins ${fmt(S.coins)} · Cooler ${S.cooler.length}/${coolerCap()} worth ${fmt(coolerWorth())} coins`, 104, 122, 17, '#cfe6f2');
  if (S.demand) text(`Today the market craves: ${S.demand.name} (×${S.market[S.demand.id].toFixed(2)})`, 104, 148, 16, '#7ee08a', 'left', 700);
  button(880, 74, 240, 50, `Sell all catch · ${fmt(coolerWorth())}c`, sellAll, '#2e9e5b', 17);
  // cooler list
  text('IN THE COOLER', 104, 188, 14, '#9fc3d8', 'left', 800);
  if (!S.cooler.length) text('(empty — go catch something)', 104, 216, 15, '#7d97a8');
  S.cooler.slice(0, 8).forEach((c, i) => {
    text(`${c.fish.name} ${c.kg.toFixed(1)}kg`, 104, 216 + i * 26, 15.5, RARITY[c.fish.rarity].color);
    text(`${c.value}c  ×${S.market[c.fish.id].toFixed(2)}`, 420, 216 + i * 26, 15, '#eef6fb', 'right');
  });
  // market movers
  const movers = [...FISH].sort((a, b) => S.market[b.id] - S.market[a.id]);
  text('MARKET MEMORY', 104, 452, 14, '#9fc3d8', 'left', 800);
  text(`▲ ${movers[0].name} ×${S.market[movers[0].id].toFixed(2)}   ▲ ${movers[1].name} ×${S.market[movers[1].id].toFixed(2)}`, 104, 480, 15, '#7ee08a');
  const low = movers[movers.length - 1];
  text(`▼ ${low.name} ×${S.market[low.id].toFixed(2)} (flooded — rest it a day)`, 104, 506, 15, '#ff9a8a');
  // lures grid 14
  text('LURES — 14 to collect (click: buy / equip)', 500, 188, 14, '#9fc3d8', 'left', 800);
  LURES.forEach((l, i) => {
    const lx = 500 + (i % 2) * 330, ly = 200 + Math.floor(i / 2) * 52;
    const owned = S.ownedLures.has(i);
    ctx.fillStyle = i === S.lure ? '#7a4a12' : owned ? '#1d3a2a' : '#1b2c3e';
    rr(lx, ly, 316, 44, 9); ctx.fill();
    text(`${i === S.lure ? '★ ' : ''}${l.name}`, lx + 12, ly + 20, 15, '#fff', 'left', 700);
    text(owned ? (i === S.lure ? 'equipped' : 'equip') : `${l.price}c`, lx + 304, ly + 20, 14, owned ? '#7ee08a' : '#ffd54f', 'right', 800);
    text(l.blurb, lx + 12, ly + 37, 12.5, '#9fc3d8');
    clickables.push({ x: lx, y: ly, w: 316, h: 44, fn: () => buyLure(i) });
  });
  // upgrades
  text('UPGRADES', 104, 556, 14, '#9fc3d8', 'left', 800);
  UPGRADES.forEach((u, i) => {
    const ux = 104 + i * 272, lvl = S.upgrades[u.id], cost = Math.round(u.base * Math.pow(1.7, lvl));
    ctx.fillStyle = '#1b2c3e'; rr(ux, 568, 256, 74, 11); ctx.fill();
    text(`${u.name}  ${'●'.repeat(lvl)}${'○'.repeat(u.max - lvl)}`, ux + 14, 594, 16, '#fff', 'left', 800);
    text(u.desc, ux + 14, 616, 13, '#9fc3d8');
    text(lvl >= u.max ? 'MAX' : `${cost}c`, ux + 242, 594, 15, '#ffd54f', 'right', 800);
    clickables.push({ x: ux, y: 568, w: 256, h: 74, fn: () => buyUpgrade(u) });
  });
  button(104, 668, 300, 48, '← Back to the water (B)', () => { S.shop = false; endOfDayCheck(); }, '#2e8fb8', 17);
  text('Selling many of one species drops its price. Rest it, or chase tomorrow\'s craving.', 440, 698, 15, '#9fc3d8');
}
function buyLure(i) {
  const l = LURES[i];
  if (!S.ownedLures.has(i)) {
    if (S.coins < l.price) { toast(`${l.name} costs ${l.price} coins.`); return; }
    S.coins -= l.price; S.ownedLures.add(i); toast(`Bought ${l.name}. ${l.blurb}`);
  }
  S.lure = i; beep(880, 0.1, 'triangle', 0.05);
}
function buyUpgrade(u) {
  const lvl = S.upgrades[u.id], cost = Math.round(u.base * Math.pow(1.7, lvl));
  if (lvl >= u.max) { toast(`${u.name} is maxed.`); return; }
  if (S.coins < cost) { toast(`${u.name} level ${lvl + 1} costs ${cost} coins.`); return; }
  S.coins -= cost; S.upgrades[u.id]++; toast(`${u.name} upgraded to level ${lvl + 1}.`);
  beep(990, 0.12, 'triangle', 0.06);
}
function drawDayEnd() {
  ctx.fillStyle = 'rgba(6,16,26,0.86)'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#122636'; rr(290, 110, 700, 560, 18); ctx.fill();
  text(`🌅 Day ${S.day} — the ledger closes`, 640, 176, 32, '#ffd54f', 'center', 900);
  text(`Caught today: ${S.caughtToday} fish · cooler worth ${fmt(coolerWorth())} coins · purse ${fmt(S.coins)}`, 640, 218, 18, '#eef6fb', 'center');
  text(`All-time: ${S.stats.caught} fish · ${S.stats.totalKg.toFixed(1)} kg · best ${S.stats.bestKg.toFixed(1)} kg · quests ${S.questsDone.size}/9`, 640, 250, 16, '#9fc3d8', 'center');
  S.log.slice(0, 7).forEach((e, i) => {
    text(`${e.name} — ${e.water}`, 400, 300 + i * 32, 17, RARITY[e.rarity].color);
    text(`${e.kg.toFixed(1)} kg · ${e.value}c`, 880, 300 + i * 32, 17, '#7ee08a', 'right', 700);
  });
  if (!S.log.length) text('An empty page. The fish send their regards.', 640, 320, 17, '#9fc3d8', 'center');
  button(380, 556, 240, 54, `Sell all · ${fmt(coolerWorth())}c`, sellAll, '#2e9e5b', 18);
  button(660, 556, 240, 54, 'Next dawn →', nextDay, '#c2541e', 18);
  text('Tomorrow the market remembers today\'s gluts — and craves something new.', 640, 646, 15, '#9fc3d8', 'center');
}

// ---------- input ----------
function press() {
  if (S.shop || S.dayEnd) return;
  if (S.mode === 'idle') startCharge();
  else if (S.mode === 'bite' || S.mode === 'waiting') hook();
  holding = true;
}
function release() {
  holding = false;
  if (S.mode === 'charging') releaseCast();
}
canvas.addEventListener('pointerdown', (e) => {
  const r = canvas.getBoundingClientRect();
  const x = (e.clientX - r.left) * W / r.width, y = (e.clientY - r.top) * H / r.height;
  for (let i = clickables.length - 1; i >= 0; i--) {
    const c = clickables[i];
    if (x >= c.x && x <= c.x + c.w && y >= c.y && y <= c.y + c.h) { c.fn(); return; }
  }
  if (x < PANEL_X) press();
});
window.addEventListener('pointerup', release);
canvas.addEventListener('pointermove', (e) => {
  const r = canvas.getBoundingClientRect();
  S.aimX = (e.clientX - r.left) * W / r.width;
});
window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  const k = e.key.toLowerCase();
  if (k === ' ' || k === 'enter') {
    e.preventDefault();
    if (S.dayEnd && k === 'enter') nextDay();
    else press();
  } else if (k >= '1' && k <= '6') chooseWater(Number(k) - 1);
  else if (k === 'b') { S.shop = !S.shop && !S.dayEnd; if (!S.shop) endOfDayCheck(); }
  else if (k === 's' && S.shop) sellAll();
  else if (k === 'm') S.muted = !S.muted;
  else if (k === 'l') {
    const owned = [...S.ownedLures].sort((a, b) => a - b);
    S.lure = owned[(owned.indexOf(S.lure) + 1) % owned.length];
    toast(`Lure: ${LURES[S.lure].name} — ${LURES[S.lure].blurb}`);
  }
});
window.addEventListener('keyup', (e) => { if (e.key === ' ') release(); });

// ---------- deterministic screenshot scenes ----------
function seedCatch(fishId, kg) {
  const fish = FISH[fishId];
  const c = { fish, kg, value: priceOf(fish, kg) };
  S.cooler.push(c);
  S.log.unshift({ name: fish.name, kg, value: c.value, rarity: fish.rarity, water: WATERS[fish.water].name });
  return c;
}
function setupShot(name) {
  S.coins = 486; S.day = 3; S.minutes = 16 * 60 + 40;
  S.unlocked = [true, true, true, true, false, false];
  S.ownedLures = new Set([0, 1, 2, 3, 4, 5, 6]); S.lure = 6;
  S.upgrades = { rod: 2, line: 2, cooler: 1, boots: 1 };
  S.stats.caught = 41; S.stats.totalKg = 63.4; S.stats.bestKg = 7.2; S.stats.rarePlus = 6;
  S.stats.earned = 920; S.stats.sold = 28; S.stats.days = 2;
  S.stats.waters = new Set([0, 1, 2]);
  S.questsDone = new Set(['first-five', 'shiny', 'market-day', 'regular']);
  S.caughtToday = 7;
  seedCatch(5, 2.4); seedCatch(3, 1.1); seedCatch(15, 2.9); seedCatch(16, 4.6);
  seedCatch(13, 0.7); seedCatch(14, 1.3); seedCatch(11, 1.8);
  S.market[16] = 1.42; S.market[3] = 0.71; S.demand = FISH[16];
  if (name === 'cover') {
    // Fish on the end of the line, mid-leap; counter + log/shop values in panel.
    S.water = 2;
    S.fish = { fish: FISH[17], kg: 1.6, value: priceOf(FISH[17], 1.6) };
    S.mode = 'reeling';
    S.reel = { dist: 34, tension: 46, surge: 0, surgeIn: 9, stamina: 60, splashT: 9 };
    S.toast = 'Epic Prism Angelfish on the line! Hold to reel — ease off when it surges.';
    S.toastT = 99;
  } else if (name === 'cast') {
    S.water = 1; S.mode = 'waiting';
    S.bobber = { x: 660, y: WATER_Y + 26 };
    shadows[0].x = 612; shadows[0].y = WATER_Y + 58;
    S.toast = 'A shadow circles the Glow Grub… wait for the bite flash.';
    S.toastT = 99;
  } else if (name === 'shop') {
    S.water = 2; S.shop = true;
  } else if (name === 'dayend') {
    S.water = 0; S.dayEnd = true; S.minutes = DAY.endHour * 60;
  }
}
if (shot) setupShot(shot);
else toast('Hold SPACE to charge your cast, release to throw. Farther casts find rarer fish.');

// ---------- main loop ----------
function frame(now) {
  const dt = Math.min(0.05, (now - (frame.last || now)) / 1000);
  frame.last = now;
  if (!shot || shot === 'cast') update(dt); else S.t += dt; // cover/shop/dayend hold their pose
  clickables.length = 0;
  ctx.clearRect(0, 0, W, H);
  drawScene();
  drawPanel();
  drawOverlays();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
