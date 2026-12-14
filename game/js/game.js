"use strict";
/* ============================================================
   Reel Legends — game rules & state machine.
   Cast → read the bite → tension-reel → log the catch → upgrade.
   Species/spots/gear data: fish-data.js · art: fish-art.js ·
   scene: scene.js · sound: audio.js. No assets, no network.
   ============================================================ */
const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const W = 1280, H = 720;
const WATER_Y = 452;                 // waterline
const DOCK_X = 268, DOCK_Y = 470;    // end of the dock
const ROD_TIP = { x: 356, y: 318 };  // where the line leaves the rod
const RUN_SECONDS = 180;             // three minutes to sunset

const S = {
  mode: "menu",          // menu|idle|charging|casting|waiting|bite|reeling|caught|escaped|paused|over
  prevMode: null,
  time: 0, timeLeft: RUN_SECONDS,
  score: 0, caught: 0, combo: 1, bestCatch: null, collection: [],
  coins: 0, earnedTotal: 0,
  spot: 1,                                  // index into FISHING_SPOTS
  gear: { rod: 0, bait: 0, line: 0 },       // upgrade levels 0..3
  power: 0, powerDir: 1, castDepth: 0, castSpot: 1,
  bobber: { x: ROD_TIP.x, y: ROD_TIP.y, vx: 0, vy: 0, landed: false, dip: 0 },
  waitTimer: 0, biteTimer: 0, nibbleAt: 0,
  fish: null,
  tension: 0, progress: 0, stamina: 1, fishPull: 0, pullTimer: 0, danger: 0,
  holding: false,
  ripples: [], particles: [], clouds: [], birds: [], stars: [],
  shake: 0, flash: 0, tipNow: null,
};
for (let i=0;i<7;i++)  S.clouds.push({ x: Math.random()*W, y: 40 + Math.random()*170, s: .6 + Math.random()*1.1, v: 4 + Math.random()*7 });
for (let i=0;i<90;i++) S.stars.push({ x: Math.random()*W, y: Math.random()*300, r: Math.random()*1.6 + .4, tw: Math.random()*6.28 });
for (let i=0;i<5;i++)  S.birds.push({ x: Math.random()*W, y: 70 + Math.random()*130, v: 22 + Math.random()*20, ph: Math.random()*6.28 });

/* ---------- DOM ---------- */
const $ = id => document.getElementById(id);
const els = {
  score: $("score"), caught: $("caught"), combo: $("combo"), comboPill: $("comboPill"),
  timer: $("timer"), timerPill: $("timerPill"),
  prompt: $("promptText"), promptWrap: $("prompt"), banner: $("banner"),
  powerWrap: $("powerWrap"), powerFill: $("powerFill"),
  reelWrap: $("reelWrap"), tensionZone: $("tensionZone"), tensionNeedle: $("tensionNeedle"),
  progressFill: $("progressFill"), staminaFill: $("staminaFill"), fishNameHud: $("fishNameHud"),
  toast: $("toast"), logList: $("logList"), speciesCount: $("speciesCount"),
  earnedTotal: $("earnedTotal"), coinBalance: $("coinBalance"),
  gearButtons: { rod: $("gearRod"), bait: $("gearBait"), line: $("gearLine") },
  spotButtons: [...document.querySelectorAll(".spotBtn")],
};
let bannerTimer = null, toastTimer = null;
function banner(big, sub, color){
  els.banner.querySelector(".big").textContent = big;
  els.banner.querySelector(".big").style.color = color || "#fff";
  els.banner.querySelector(".sub").textContent = sub || "";
  els.banner.classList.add("show");
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => els.banner.classList.remove("show"), 2100);
}
function toast(msg){
  els.toast.textContent = msg; els.toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => els.toast.classList.remove("show"), 3200);
}
function setPrompt(t){
  els.prompt.textContent = t;
  els.promptWrap.style.display = t ? "block" : "none";
}
function fmtTime(s){
  s = Math.max(0, Math.ceil(s));
  return Math.floor(s/60) + ":" + String(s % 60).padStart(2, "0");
}
function refreshHud(){
  els.score.textContent = S.score;
  els.caught.textContent = S.caught;
  els.timer.textContent = fmtTime(S.timeLeft);
  els.timerPill.classList.toggle("warn", S.timeLeft <= 30 && S.mode !== "menu");
  els.comboPill.style.display = S.combo > 1 ? "block" : "none";
  els.combo.textContent = "×" + S.combo;
  els.earnedTotal.textContent = "$" + S.earnedTotal;
  els.coinBalance.textContent = "$" + S.coins;
  const species = new Set(S.collection.map(f => f.name)).size;
  els.speciesCount.textContent = species + "/" + FISH_SPECIES.length + " species";
  els.spotButtons.forEach((b, i) => b.classList.toggle("active", i === S.spot));
  refreshShop();
}

/* ---------- catch log & gear shop ---------- */
function refreshLog(){
  if (S.collection.length === 0){
    els.logList.innerHTML = '<div class="logEmpty">No fish yet — land one and it goes in the log.</div>';
    return;
  }
  els.logList.innerHTML = [...S.collection].slice(-4).reverse().map(f =>
    '<div class="logRow"><span style="color:' + RARITY_COLOR[f.rarity] + '">' + f.name +
    ' <span class="kg">' + f.kg.toFixed(1) + ' kg</span></span>' +
    '<span class="pts">+$' + f.gained + '</span></div>').join("");
}
function refreshShop(){
  for (const key of Object.keys(GEAR)){
    const def = GEAR[key], lvl = S.gear[key], btn = els.gearButtons[key];
    const maxed = lvl >= def.costs.length;
    const cost = maxed ? null : def.costs[lvl];
    btn.innerHTML =
      '<span><span class="gearName">' + def.icon + " " + def.name +
      ' <span class="pips">' + "●".repeat(lvl) + "○".repeat(def.costs.length - lvl) + "</span></span>" +
      '<span class="gearDesc">' + def.desc + "</span></span>" +
      '<span class="gearCost">' + (maxed ? "MAX" : "$" + cost) + "</span>";
    btn.disabled = maxed || S.coins < cost || S.mode === "menu" || S.mode === "over";
  }
}
function buyGear(key){
  const def = GEAR[key], lvl = S.gear[key];
  if (lvl >= def.costs.length) return;
  const cost = def.costs[lvl];
  if (S.coins < cost){ sfx.denied(); toast("Not enough earnings yet — land more fish!"); return; }
  S.coins -= cost; S.gear[key]++;
  sfx.buy();
  toast(def.icon + " " + def.name + " upgraded to Lv" + S.gear[key] + "!");
  refreshHud();
}
function chooseSpot(i){
  if (i === S.spot) return;
  if (!["idle","menu"].includes(S.mode)){
    toast("Finish this cast before moving spots."); return;
  }
  S.spot = i;
  toast(FISHING_SPOTS[i].name + " — " + FISHING_SPOTS[i].blurb);
  sfx.plip();
  refreshHud();
}

/* ---------- game flow ---------- */
function resetRun(){
  S.timeLeft = RUN_SECONDS; S.score = 0; S.caught = 0; S.combo = 1;
  S.bestCatch = null; S.collection = [];
  S.coins = 0; S.earnedTotal = 0;
  S.gear = { rod: 0, bait: 0, line: 0 };
  S.ripples.length = 0; S.particles.length = 0;
  refreshLog(); toIdle(); refreshHud();
}
function toIdle(){
  S.mode = "idle"; S.fish = null; S.holding = false; S.power = 0;
  S.bobber = { x: ROD_TIP.x, y: ROD_TIP.y, vx: 0, vy: 0, landed: false, dip: 0 };
  els.powerWrap.style.display = "none";
  els.reelWrap.style.display = "none";
  setPrompt("Hold SPACE or press & hold to charge your cast");
  refreshShop();
}
function startCharging(){
  if (S.mode !== "idle") return;
  S.mode = "charging"; S.power = 0; S.powerDir = 1;
  els.powerWrap.style.display = "block";
  setPrompt("Release to cast — farther = rarer fish!");
}
function releaseCast(){
  if (S.mode !== "charging") return;
  const p = Math.max(0.08, S.power);
  S.mode = "casting"; S.castSpot = S.spot;
  els.powerWrap.style.display = "none"; setPrompt("");
  /* spot + rod decide how deep the cast effectively fishes */
  S.castDepth = Math.max(0, Math.min(1,
    p + FISHING_SPOTS[S.spot].depthOffset + S.gear.rod * 0.05));
  const targetX = 470 + p * (W - 560);
  const flight = 0.85 + p * 0.55;
  S.bobber.x = ROD_TIP.x; S.bobber.y = ROD_TIP.y; S.bobber.landed = false;
  S.bobber.vx = (targetX - ROD_TIP.x) / flight;
  S.bobber.vy = (WATER_Y + 6 - ROD_TIP.y) / flight - 0.5 * 900 * flight;
  sfx.cast();
}
function landBobber(){
  S.bobber.landed = true; S.bobber.y = WATER_Y + 6;
  S.mode = "waiting";
  ripple(S.bobber.x, WATER_Y + 8, 1); splash(S.bobber.x, WATER_Y + 4, 14);
  sfx.splash(false);
  S.fish = rollFishSpecies(S.castDepth);
  const patience = (5.5 - S.castDepth * 1.6)
    * FISHING_SPOTS[S.castSpot].biteSpeed
    * (1 - S.gear.bait * 0.13);               // glow bait hurries the bite
  S.waitTimer = 1.4 + Math.random() * patience;
  S.nibbleAt = S.waitTimer * (0.35 + Math.random() * 0.4);
  setPrompt("Waiting for a bite at " + FISHING_SPOTS[S.castSpot].name + "…");
}
function startBite(){
  S.mode = "bite"; S.biteTimer = 0.85; S.bobber.dip = 1;
  ripple(S.bobber.x, WATER_Y + 8, 1.6); splash(S.bobber.x, WATER_Y + 4, 20);
  sfx.bite(); S.shake = Math.max(S.shake, 3);
  setPrompt("!  TAP NOW to set the hook  !");
}
function hookFish(){
  S.mode = "reeling";
  S.tension = 0.45; S.progress = 0.06; S.stamina = 1; S.danger = 0;
  S.fishPull = 0; S.pullTimer = 0.6;
  els.reelWrap.style.display = "block";
  els.fishNameHud.textContent = "??? hooked!";
  setPrompt("Hold to reel · release to ease the tension");
  sfx.hook(); splash(S.bobber.x, WATER_Y + 4, 26);
}
function missBite(){
  banner("It got away…", "Too slow on the hook", "#ffd9d9");
  S.combo = 1; refreshHud(); toIdle();
}
function snapLine(){
  S.mode = "escaped"; S.shake = 7; sfx.snap();
  banner("Line snapped!", "The tension was too much", "#ffb3b3");
  els.reelWrap.style.display = "none"; setPrompt("");
  S.combo = 1; refreshHud();
  setTimeout(() => { if (S.mode === "escaped") toIdle(); }, 1500);
}
function landFish(){
  const f = S.fish;
  S.mode = "caught";
  els.reelWrap.style.display = "none"; setPrompt("");
  const sizeBonus = 0.8 + (f.kg - f.w[0]) / Math.max(0.01, f.w[1] - f.w[0]) * 0.6;
  const gained = Math.round(f.pts * S.combo * sizeBonus);
  f.gained = gained;
  S.score += gained; S.caught++;
  S.coins += gained; S.earnedTotal += gained;   // catch-log earnings fund the shop
  S.collection.push(f);
  if (!S.bestCatch || gained > S.bestCatch.gained)
    S.bestCatch = { name: f.name, kg: f.kg, gained, rarity: f.rarity };
  banner(f.name + "!",
    f.rarity + " · " + f.kg.toFixed(1) + " kg · +$" + gained +
    (S.combo > 1 ? " (combo ×" + S.combo + ")" : ""),
    RARITY_COLOR[f.rarity]);
  if (f.rarity === "Legendary") toast("★ You caught The Starwhale. The lake will sing of this.");
  else if (f.rarity === "Epic") toast("An epic catch! Combo grows — keep the streak alive.");
  else if (S.coins >= GEAR.bait.costs[S.gear.bait] && S.gear.bait < 3)
    toast("Earnings in the log — the gear shop (Q/W/E) is open.");
  S.combo = Math.min(5, S.combo + 1);
  S.flash = f.rarity === "Legendary" ? 0.5 : 0.22;
  splash(DOCK_X + 90, WATER_Y + 2, 34); ripple(DOCK_X + 90, WATER_Y + 8, 2);
  confetti(DOCK_X + 90, WATER_Y - 120, f.rarity === "Legendary" ? 90 : 40);
  sfx.catchJingle(f.rarity);
  refreshLog(); refreshHud();
  setTimeout(() => { if (S.mode === "caught") (S.timeLeft > 0 ? toIdle() : endRun()); }, 1900);
}
function endRun(){
  S.mode = "over";
  els.reelWrap.style.display = "none"; els.powerWrap.style.display = "none";
  setPrompt("");
  $("endScore").textContent = S.score;
  $("endCaught").textContent = S.caught;
  $("endEarned").textContent = "$" + S.earnedTotal;
  $("endBest").textContent = S.bestCatch ? S.bestCatch.kg.toFixed(1) + " kg" : "—";
  $("endTitle").textContent =
    S.collection.some(f => f.rarity === "Legendary") ? "Legend of the lake!" :
    S.score >= 900 ? "Master angler!" :
    S.score >= 450 ? "A fine haul!" :
    S.caught > 0 ? "Nice evening out" : "The fish win tonight";
  const col = $("collection"); col.innerHTML = "";
  if (S.collection.length === 0)
    col.innerHTML = '<span class="chip">No fish this time — try the Shallows for quick bites.</span>';
  [...S.collection].sort((a,b) => b.pts - a.pts).forEach(f => {
    const c = document.createElement("span");
    c.className = "chip" + (f.rarity === "Legendary" ? " legend"
      : (f.rarity === "Rare" || f.rarity === "Epic") ? " rare" : "");
    c.textContent = f.name + " · " + f.kg.toFixed(1) + " kg · $" + f.gained;
    col.appendChild(c);
  });
  let best = 0;
  try{ best = +localStorage.getItem("reelLegendsBest") || 0; }catch(e){}
  if (S.score > best){
    best = S.score;
    try{ localStorage.setItem("reelLegendsBest", best); }catch(e){}
    $("endFine").textContent = "New personal best! 🏆";
  } else $("endFine").textContent = "Personal best: " + best + " pts";
  $("endScreen").classList.remove("hidden");
  refreshShop();
}

/* ---------- effects ---------- */
function ripple(x, y, s){ S.ripples.push({ x, y, r: 6*s, max: 70*s, a: 0.55 }); }
function splash(x, y, n){
  for (let i=0;i<n;i++) S.particles.push({
    x: x + (Math.random() - 0.5) * 16, y,
    vx: (Math.random() - 0.5) * 130, vy: -(60 + Math.random() * 190), g: 620,
    r: 1.6 + Math.random() * 2.8, life: 0.55 + Math.random() * 0.4,
    c: "rgba(220,245,255," });
}
function confetti(x, y, n){
  const cols = ["#ffd93d","#ff8fab","#2ec4b6","#8ff0b3","#e0aaff"];
  for (let i=0;i<n;i++) S.particles.push({
    x, y, vx: (Math.random() - 0.5) * 340, vy: -(120 + Math.random() * 260),
    g: 520, r: 2.4 + Math.random() * 3, life: 0.9 + Math.random() * 0.7,
    c: cols[i % cols.length], confetti: true });
}

/* ---------- input ---------- */
function press(){
  SoundEngine.ensure();
  if (S.mode === "idle") startCharging();
  else if (S.mode === "bite") hookFish();
  S.holding = true;
}
function release(){
  if (S.mode === "charging") releaseCast();
  S.holding = false;
}
canvas.addEventListener("pointerdown", e => {
  e.preventDefault();
  if (canvas.setPointerCapture) canvas.setPointerCapture(e.pointerId);
  press();
});
canvas.addEventListener("pointerup", e => { e.preventDefault(); release(); });
canvas.addEventListener("pointercancel", release);
window.addEventListener("keydown", e => {
  if (e.code === "Space"){ e.preventDefault(); if (!e.repeat) press(); }
  if (e.code === "KeyP" || e.code === "Escape") togglePause();
  if (e.code === "Digit1") chooseSpot(0);
  if (e.code === "Digit2") chooseSpot(1);
  if (e.code === "Digit3") chooseSpot(2);
  if (e.code === "KeyQ") buyGear("rod");
  if (e.code === "KeyW") buyGear("bait");
  if (e.code === "KeyE") buyGear("line");
  if (e.code === "Enter"){
    if (!$("startScreen").classList.contains("hidden")) startGame();
    else if (!$("endScreen").classList.contains("hidden")) startGame();
  }
});
window.addEventListener("keyup", e => {
  if (e.code === "Space"){ e.preventDefault(); release(); }
});
els.spotButtons.forEach((b, i) => b.addEventListener("click", e => {
  e.stopPropagation(); SoundEngine.ensure(); chooseSpot(i);
}));
for (const key of Object.keys(GEAR))
  els.gearButtons[key].addEventListener("click", e => {
    e.stopPropagation(); SoundEngine.ensure(); buyGear(key);
  });
function togglePause(){
  if (S.mode === "menu" || S.mode === "over") return;
  if (S.mode === "paused"){
    S.mode = S.prevMode || "idle";
    $("pauseScreen").classList.add("hidden");
  } else {
    S.prevMode = S.mode; S.mode = "paused";
    $("pauseScreen").classList.remove("hidden");
  }
}
function startGame(){
  SoundEngine.ensure();
  $("startScreen").classList.add("hidden");
  $("endScreen").classList.add("hidden");
  $("pauseScreen").classList.add("hidden");
  resetRun();
  banner("Go fish!", "Sunset in 3:00 — Deep Trench hides legends", "#ffe9b0");
}
$("startBtn").addEventListener("click", startGame);
$("againBtn").addEventListener("click", startGame);
$("resumeBtn").addEventListener("click", togglePause);
$("pauseBtn").addEventListener("click", togglePause);
$("soundBtn").addEventListener("click", e => {
  SoundEngine.enabled = !SoundEngine.enabled;
  e.currentTarget.textContent = SoundEngine.enabled ? "♪" : "∅";
  e.currentTarget.style.opacity = SoundEngine.enabled ? 1 : 0.5;
  if (SoundEngine.enabled) sfx.plip();
});
try{
  const b = +localStorage.getItem("reelLegendsBest") || 0;
  if (b > 0) $("bestLine").textContent =
    "Personal best: " + b + " pts · Keyboard, mouse & touch supported";
}catch(e){}

/* ---------- update ---------- */
let lastTickSecond = -1;
function update(dt){
  S.time += dt;
  S.clouds.forEach(c => { c.x += c.v * dt; if (c.x > W + 220) c.x = -220; });
  S.birds.forEach(b => { b.x += b.v * dt; if (b.x > W + 40){ b.x = -40; b.y = 60 + Math.random()*140; } });
  S.ripples = S.ripples.filter(r => { r.r += 46*dt; r.a *= (1 - 1.5*dt); return r.r < r.max && r.a > 0.02; });
  S.particles = S.particles.filter(p => {
    p.x += p.vx*dt; p.y += p.vy*dt; p.vy += p.g*dt; p.life -= dt; return p.life > 0; });
  if (Math.random() < dt * 1.4)
    ripple(430 + Math.random() * (W - 470), WATER_Y + 14 + Math.random() * 160, 0.5 + Math.random() * 0.7);
  S.shake = Math.max(0, S.shake - 26*dt);
  S.flash = Math.max(0, S.flash - 1.4*dt);
  if (S.mode === "menu" || S.mode === "over" || S.mode === "paused") return;

  if (S.mode !== "caught"){                    /* the sunset clock */
    S.timeLeft -= dt;
    const sec = Math.ceil(S.timeLeft);
    if (sec !== lastTickSecond){
      lastTickSecond = sec;
      if (sec <= 5 && sec > 0) sfx.tick();
      refreshHud();
    }
    if (S.timeLeft <= 0){
      S.timeLeft = 0; refreshHud();
      if (S.mode === "reeling") toast("Sunset! Land this one — it still counts.");
      else { endRun(); return; }
    }
  }

  switch (S.mode){
    case "charging":
      S.power += S.powerDir * dt * 1.15;
      if (S.power >= 1){ S.power = 1; S.powerDir = -1; }
      if (S.power <= 0){ S.power = 0; S.powerDir = 1; }
      els.powerFill.style.width = (S.power * 100) + "%";
      break;
    case "casting": {
      const b = S.bobber;
      b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 900 * dt;
      if (b.y >= WATER_Y + 6 && b.vy > 0) landBobber();
      break;
    }
    case "waiting": {
      S.waitTimer -= dt;
      S.bobber.dip = Math.max(0, S.bobber.dip - dt * 3);
      if (S.nibbleAt > 0 && S.waitTimer <= S.nibbleAt){
        S.nibbleAt = -1; S.bobber.dip = 0.55;
        ripple(S.bobber.x, WATER_Y + 8, 0.8); sfx.plip();
        setPrompt("Something's nibbling… wait for the plunge!");
      }
      if (S.waitTimer <= 0) startBite();
      break;
    }
    case "bite":
      S.biteTimer -= dt;
      if (S.biteTimer <= 0) missBite();
      break;
    case "reeling": {
      const f = S.fish;
      S.pullTimer -= dt;                       /* the fish surges in bursts */
      if (S.pullTimer <= 0){
        const surge = Math.random() < 0.45 + f.fight * 0.3;
        S.fishPull = surge ? (0.35 + f.fight * 0.75) * (0.7 + Math.random() * 0.6)
                           : 0.08 + Math.random() * 0.15;
        S.pullTimer = surge ? 0.55 + Math.random() * 0.8 : 0.7 + Math.random() * 1.1;
        if (surge && Math.random() < 0.6) splash(S.bobber.x, WATER_Y + 4, 8);
      }
      /* braided line widens the safe zone */
      const zoneLo = 0.34 - S.gear.line * 0.03;
      const zoneHi = 0.74 + S.gear.line * 0.04;
      if (S.holding){
        S.tension += dt * (0.55 + S.fishPull * 0.85);
        const inZone = S.tension >= zoneLo && S.tension <= zoneHi;
        S.progress += dt * (inZone ? 0.25 : 0.11) * (1.3 - f.fight * 0.5);
        S.stamina -= dt * (inZone ? 0.14 : 0.06);
      } else {
        S.tension -= dt * (0.62 - S.fishPull * 0.34);
        S.progress -= dt * 0.028 * (0.5 + f.fight);
        S.stamina += dt * 0.012;
      }
      S.tension = Math.max(0, Math.min(1.15, S.tension));
      S.progress = Math.max(0, Math.min(1, S.progress));
      S.stamina = Math.max(0, Math.min(1, S.stamina));
      if (S.tension >= 1){                     /* pinned: the line frays */
        S.danger += dt; S.shake = Math.max(S.shake, 2.5);
        if (S.danger > 0.45 + S.gear.line * 0.2){ snapLine(); break; }
      } else S.danger = Math.max(0, S.danger - dt * 2);
      if (S.stamina <= 0) S.progress += dt * 0.22;   /* a tired fish comes in */
      const startX = 470 + Math.max(0, Math.min(1,
        S.castDepth - FISHING_SPOTS[S.castSpot].depthOffset)) * (W - 560);
      S.bobber.x = startX + (DOCK_X + 96 - startX) * S.progress;
      S.bobber.dip = 0.4 + Math.sin(S.time * 14) * 0.25;
      if (Math.random() < dt * 7) ripple(S.bobber.x, WATER_Y + 8, 0.7);
      els.tensionZone.style.left = (zoneLo * 100) + "%";
      els.tensionZone.style.width = ((zoneHi - zoneLo) * 100) + "%";
      els.tensionNeedle.style.left = (Math.min(1, S.tension) * 100) + "%";
      els.tensionNeedle.style.background = S.tension >= 1 ? "#ff5d5d" : "#fff";
      els.progressFill.style.width = (S.progress * 100) + "%";
      els.staminaFill.style.width = (S.stamina * 100) + "%";
      if (S.progress >= 1) landFish();
      break;
    }
  }
}

/* ---------- draw & main loop ---------- */
function draw(){
  ctx.save();
  if (S.shake > 0) ctx.translate((Math.random() - 0.5) * S.shake, (Math.random() - 0.5) * S.shake);
  const dusk = S.mode === "menu" ? 0.25 : 1 - Math.max(0, S.timeLeft) / RUN_SECONDS;
  drawScene(dusk);
  ctx.restore();
  if (S.flash > 0){
    ctx.fillStyle = "rgba(255,240,200," + S.flash + ")";
    ctx.fillRect(0, 0, W, H);
  }
  const vg = ctx.createRadialGradient(W/2, H/2, H*0.55, W/2, H/2, H*1.05);
  vg.addColorStop(0, "rgba(0,0,0,0)");
  vg.addColorStop(1, "rgba(4,18,28,.34)");
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
}
let lastFrame = performance.now();
function frame(now){
  const dt = Math.min(0.05, (now - lastFrame) / 1000);
  lastFrame = now;
  update(dt); draw();
  requestAnimationFrame(frame);
}
refreshLog(); refreshHud(); setPrompt("");
requestAnimationFrame(frame);
