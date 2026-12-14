"use strict";
/* Reel Legends — the living sunset scene: sky, hills, water, dock, angler,
   line & bobber. Pure drawing; game rules live in game.js.
   Expects globals: ctx, W, H, WATER_Y, DOCK_X, DOCK_Y, ROD_TIP, S. */

function lerp(a, b, t){ return a + (b - a) * t; }
function mixColor(c1, c2, t){
  return "rgb(" + c1.map((v,i) => Math.round(lerp(v, c2[i], t))).join(",") + ")";
}

function drawScene(dusk){
  drawSky(dusk);
  drawHills(dusk);
  drawWater(dusk);
  drawDock(dusk);
  drawAngler();
  drawLineAndBobber();
  drawFishShadow();
  if (S.mode === "reeling" && S.fish){
    /* the hooked fish thrashes at the surface on the end of the line */
    const thrash = Math.sin(S.time * 13 + S.fish.seed);
    drawFish(S.fish, S.bobber.x + 26, WATER_Y - 8 + thrash * 7,
             0.82, -0.5 + thrash * 0.38, 0.97);
    if (Math.random() < 0.5) splash(S.bobber.x + 20, WATER_Y + 2, 2);
  }
  if (S.mode === "caught" && S.fish){
    /* the landed fish arcs over the dock, dripping and indignant */
    drawFish(S.fish, DOCK_X + 96, WATER_Y - 96 - Math.abs(Math.sin(S.time*5)) * 26,
             1.15, Math.sin(S.time*9) * 0.35, 1);
  }
  drawEffects();
}

function drawSky(dusk){
  const g = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  g.addColorStop(0,   mixColor([86,164,205],  [43,52,110],   dusk));
  g.addColorStop(0.55,mixColor([168,216,224], [232,130,110], dusk));
  g.addColorStop(1,   mixColor([253,231,176], [255,170,90],  dusk));
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, WATER_Y + 2);

  if (dusk > 0.45){                       /* stars fade in as light dies */
    ctx.fillStyle = "#fff";
    S.stars.forEach(s => {
      ctx.globalAlpha = (dusk - 0.45) * 1.6 * (0.55 + 0.45 * Math.sin(S.time*2 + s.tw));
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 6.29); ctx.fill();
    });
    ctx.globalAlpha = 1;
  }

  const sunX = W * 0.72, sunY = lerp(120, WATER_Y - 26, dusk);
  const glow = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 240);
  glow.addColorStop(0, "rgba(255,214,120,.85)");
  glow.addColorStop(1, "rgba(255,180,90,0)");
  ctx.fillStyle = glow; ctx.fillRect(sunX - 260, sunY - 260, 520, 520);
  ctx.fillStyle = mixColor([255,236,170], [255,150,80], dusk);
  ctx.beginPath(); ctx.arc(sunX, sunY, 44, 0, 6.29); ctx.fill();

  ctx.fillStyle = "rgba(255,255,255," + (0.85 - dusk * 0.35) + ")";
  S.clouds.forEach(c => {
    ctx.save(); ctx.translate(c.x, c.y); ctx.scale(c.s, c.s * 0.62);
    [[0,0,46],[42,6,34],[-44,8,32],[8,-16,34]].forEach(p => {
      ctx.beginPath(); ctx.arc(p[0], p[1], p[2], 0, 6.29); ctx.fill(); });
    ctx.restore();
  });

  ctx.strokeStyle = "rgba(30,50,70,.75)"; ctx.lineWidth = 2.4; ctx.lineCap = "round";
  S.birds.forEach(b => {
    const flap = Math.sin(S.time*7 + b.ph) * 5;
    ctx.beginPath();
    ctx.moveTo(b.x - 11, b.y + flap);
    ctx.quadraticCurveTo(b.x - 4, b.y - 4, b.x, b.y);
    ctx.quadraticCurveTo(b.x + 4, b.y - 4, b.x + 11, b.y + flap);
    ctx.stroke();
  });
}

function hillPath(baseY, amp, seed){
  ctx.beginPath(); ctx.moveTo(-20, WATER_Y + 2);
  for (let x = -20; x <= W + 20; x += 26){
    const y = baseY - Math.abs(Math.sin(x*0.004 + seed)) * amp
                    - Math.sin(x*0.011 + seed*2) * amp * 0.28;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(W + 20, WATER_Y + 2); ctx.closePath();
}

function drawHills(dusk){
  ctx.fillStyle = mixColor([110,168,150], [64,72,116], dusk);
  hillPath(WATER_Y - 38, 120, 1.7); ctx.fill();
  ctx.fillStyle = mixColor([74,140,116], [44,58,96], dusk);
  hillPath(WATER_Y - 6, 74, 4.2); ctx.fill();

  ctx.fillStyle = mixColor([46,104,86], [30,42,78], dusk);
  for (let i = 0; i < 26; i++){           /* pine silhouettes on the ridge */
    const x = 30 + i*50 + Math.sin(i*7.3) * 16;
    const ridge = WATER_Y - 6 - Math.abs(Math.sin(x*0.004 + 4.2)) * 74
                              - Math.sin(x*0.011 + 8.4) * 20;
    const h = 26 + ((i * 37) % 22);
    ctx.beginPath();
    ctx.moveTo(x, ridge - h); ctx.lineTo(x - 9, ridge); ctx.lineTo(x + 9, ridge);
    ctx.closePath(); ctx.fill();
    ctx.fillRect(x - 2, ridge - 4, 4, 7);
  }
}

function drawWater(dusk){
  const spotTint = FISHING_SPOTS[S.spot].tint;
  const g = ctx.createLinearGradient(0, WATER_Y, 0, H);
  g.addColorStop(0,    mixColor([94,184,196], [196,110,110], dusk * 0.8));
  g.addColorStop(0.25, mixColor(spotTint,     [110,84,140],  dusk * 0.7));
  g.addColorStop(1,    mixColor([18,82,116],  [24,42,88],    dusk));
  ctx.fillStyle = g; ctx.fillRect(0, WATER_Y, W, H - WATER_Y);

  /* reeds mark the Reed Bay spot; rocks guard the Deep Trench */
  if (S.spot === 1){
    ctx.strokeStyle = "rgba(46,120,86,.85)"; ctx.lineWidth = 4; ctx.lineCap = "round";
    for (let i = 0; i < 22; i++){
      const x = 420 + i*38 + Math.sin(i*5.1) * 12;
      const sway = Math.sin(S.time*1.4 + i) * 5;
      ctx.beginPath(); ctx.moveTo(x, WATER_Y + 26);
      ctx.quadraticCurveTo(x + sway*0.4, WATER_Y - 18, x + sway, WATER_Y - 44 - (i % 4) * 9);
      ctx.stroke();
    }
  } else if (S.spot === 2){
    ctx.fillStyle = "rgba(38,52,74,.9)";
    [[470,14,64],[1120,20,88],[980,10,48]].forEach(r => {
      ctx.beginPath();
      ctx.moveTo(r[0] - r[2], WATER_Y + 16);
      ctx.quadraticCurveTo(r[0], WATER_Y - r[1]*2.2, r[0] + r[2], WATER_Y + 16);
      ctx.closePath(); ctx.fill();
    });
  }

  const sunX = W * 0.72;                  /* sun-glitter path */
  for (let i = 0; i < 46; i++){
    const y = WATER_Y + 8 + i * 5.4, spread = 26 + i * 2.6;
    const x = sunX + Math.sin(S.time*2.2 + i*1.7) * spread * 0.55;
    const len = 14 + ((i * 53) % 40) * (0.6 + 0.4 * Math.sin(S.time*3 + i));
    ctx.fillStyle = "rgba(255,205,110," + (0.30 - i * 0.005) + ")";
    ctx.beginPath(); ctx.ellipse(x, y, len, 2.1, 0, 0, 6.29); ctx.fill();
  }

  ctx.strokeStyle = "rgba(255,255,255,.20)"; ctx.lineWidth = 2; ctx.lineCap = "round";
  for (let i = 0; i < 34; i++){           /* drifting wave strokes */
    const y = WATER_Y + 16 + ((i * 67) % (H - WATER_Y - 30));
    const x = ((i * 173 + S.time * (9 + (i % 5) * 3)) % (W + 120)) - 60;
    const len = 22 + ((i * 31) % 36);
    ctx.beginPath(); ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + len/2, y - 3.5, x + len, y); ctx.stroke();
  }

  ctx.fillStyle = "rgba(255,215,130,.10)"; /* far water glitters gold */
  ctx.fillRect(W * 0.66, WATER_Y, W * 0.34, H - WATER_Y);
}

function drawDock(dusk){
  const wood = mixColor([146,102,64], [92,64,62], dusk);
  const dark = mixColor([110,74,44],  [66,46,48], dusk);
  ctx.fillStyle = dark;
  [40, 150, DOCK_X - 14].forEach(x => ctx.fillRect(x, DOCK_Y - 6, 15, H - DOCK_Y + 6));
  ctx.fillStyle = wood;
  ctx.fillRect(-10, DOCK_Y - 16, DOCK_X + 26, 15);
  ctx.fillStyle = dark;
  for (let x = 6; x < DOCK_X + 8; x += 46) ctx.fillRect(x, DOCK_Y - 16, 3, 15);
  ctx.fillStyle = "rgba(255,255,255,.14)";
  ctx.fillRect(-10, DOCK_Y - 16, DOCK_X + 26, 3);

  ctx.fillStyle = "#c75146";              /* the all-important bucket */
  ctx.beginPath();
  ctx.moveTo(56, DOCK_Y - 16); ctx.lineTo(92, DOCK_Y - 16);
  ctx.lineTo(86, DOCK_Y - 46); ctx.lineTo(62, DOCK_Y - 46);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(60,40,30,.7)"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(74, DOCK_Y - 46, 14, Math.PI, 0); ctx.stroke();

  const lx = 238, ly = DOCK_Y - 16;       /* dock lantern, brighter at dusk */
  ctx.fillStyle = "#3a3f4a"; ctx.fillRect(lx - 3, ly - 44, 6, 44);
  const lampGlow = ctx.createRadialGradient(lx, ly - 56, 2, lx, ly - 56, 64);
  lampGlow.addColorStop(0, "rgba(255,200,100," + (0.35 + dusk * 0.5) + ")");
  lampGlow.addColorStop(1, "rgba(255,200,100,0)");
  ctx.fillStyle = lampGlow; ctx.fillRect(lx - 66, ly - 122, 132, 132);
  ctx.fillStyle = "#ffd98a";
  ctx.beginPath(); ctx.arc(lx, ly - 56, 9, 0, 6.29); ctx.fill();
  ctx.strokeStyle = "#3a3f4a"; ctx.lineWidth = 3;
  ctx.strokeRect(lx - 11, ly - 70, 22, 28);
  ctx.beginPath();
  ctx.moveTo(lx - 14, ly - 70); ctx.lineTo(lx, ly - 82); ctx.lineTo(lx + 14, ly - 70);
  ctx.stroke();
}

function drawAngler(){
  const x = 196, feetY = DOCK_Y - 16;
  const bob = Math.sin(S.time * 1.8) * 1.6;
  const lean = S.mode === "charging" ? -S.power * 10
             : S.mode === "reeling"  ? (S.holding ? 7 : -2)
             : S.mode === "bite"     ? 6 : 2;
  ctx.save(); ctx.translate(x, feetY + bob * 0.3);
  ctx.lineCap = "round";

  ctx.strokeStyle = "#33526b"; ctx.lineWidth = 13;      /* legs & boots */
  ctx.beginPath(); ctx.moveTo(0, -52); ctx.lineTo(-13, -4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, -52); ctx.lineTo(17, -4); ctx.stroke();
  ctx.fillStyle = "#5b3a24";
  ctx.fillRect(-24, -8, 24, 8); ctx.fillRect(8, -8, 26, 8);

  ctx.strokeStyle = "#e4572e"; ctx.lineWidth = 25;      /* cosy sweater */
  ctx.beginPath(); ctx.moveTo(0, -50); ctx.lineTo(lean, -104); ctx.stroke();
  ctx.strokeStyle = "#f2a03d";
  ctx.beginPath(); ctx.moveTo(lean*0.35, -72); ctx.lineTo(lean*0.55, -84); ctx.stroke();

  const hx = lean + 4, hy = -122 + bob;                 /* head & beanie */
  ctx.fillStyle = "#f2c094"; ctx.beginPath(); ctx.arc(hx, hy, 17, 0, 6.29); ctx.fill();
  ctx.fillStyle = "#2a9d8f"; ctx.beginPath(); ctx.arc(hx, hy - 3, 17.5, Math.PI, 0); ctx.fill();
  ctx.fillRect(hx - 18, hy - 6, 37, 7);
  ctx.fillStyle = "#ffd93d"; ctx.beginPath(); ctx.arc(hx, hy - 22, 6, 0, 6.29); ctx.fill();
  ctx.fillStyle = "#26323c"; ctx.beginPath(); ctx.arc(hx + 8, hy + 2, 2.4, 0, 6.29); ctx.fill();
  ctx.strokeStyle = "#b06a3b"; ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.arc(hx + 7, hy + 7, 5, 0.3, 1.9); ctx.stroke();

  const grip = { x: 74 + lean * 0.6, y: -96 + bob };    /* arms to the grip */
  ctx.strokeStyle = "#e4572e"; ctx.lineWidth = 11;
  ctx.beginPath(); ctx.moveTo(lean + 2, -100); ctx.lineTo(grip.x - 16, grip.y + 8); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(lean + 2, -94);  ctx.lineTo(grip.x + 8, grip.y - 2); ctx.stroke();
  ctx.fillStyle = "#f2c094";
  ctx.beginPath(); ctx.arc(grip.x - 14, grip.y + 8, 6, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.arc(grip.x + 9, grip.y - 2, 6, 0, 6.29); ctx.fill();

  /* rod bends with charge / line tension — the fight is visible */
  const bend = S.mode === "reeling"  ? S.tension * 46
             : S.mode === "charging" ? -S.power * 30
             : Math.sin(S.time * 1.8) * 3;
  const tipX = ROD_TIP.x - x, tipY = ROD_TIP.y - feetY + bend * 0.55;
  ctx.strokeStyle = "#6b4a2f"; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(grip.x - 24, grip.y + 16);
  ctx.quadraticCurveTo((grip.x + tipX)/2 + 10, (grip.y + tipY)/2 - bend*0.4, tipX, tipY);
  ctx.stroke();
  ctx.strokeStyle = "#8a6238"; ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.moveTo(grip.x + 30, grip.y - 16);
  ctx.quadraticCurveTo((grip.x + tipX)/2 + 14, (grip.y + tipY)/2 - bend*0.45, tipX, tipY);
  ctx.stroke();
  ctx.fillStyle = "#c9d6df"; ctx.beginPath(); ctx.arc(grip.x + 2, grip.y + 12, 8, 0, 6.29); ctx.fill();
  ctx.fillStyle = "#5a6b78"; ctx.beginPath(); ctx.arc(grip.x + 2, grip.y + 12, 3.4, 0, 6.29); ctx.fill();
  ctx.restore();

  S.tipNow = { x: ROD_TIP.x, y: ROD_TIP.y + bend * 0.55 };
}

function drawLineAndBobber(){
  const tip = S.tipNow || ROD_TIP, b = S.bobber;
  const active = ["casting","waiting","bite","reeling"].includes(S.mode);
  ctx.strokeStyle = "rgba(255,255,255,.75)"; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
  if (active){
    const sag = S.mode === "reeling" ? 6 : Math.hypot(b.x - tip.x, b.y - tip.y) * 0.16;
    ctx.quadraticCurveTo((tip.x + b.x)/2, (tip.y + b.y)/2 + sag, b.x, b.y);
  } else {
    const sway = Math.sin(S.time * 1.8) * 7;
    ctx.quadraticCurveTo(tip.x + 16 + sway, tip.y + 44, tip.x + 6 + sway, tip.y + 78);
  }
  ctx.stroke();

  if (!active){
    drawBobber(tip.x + 6 + Math.sin(S.time * 1.8) * 7, tip.y + 82, 0.85);
    return;
  }
  const bobY = b.landed
    ? WATER_Y + 6 + Math.sin(S.time*2.6 + b.x*0.01) * 2.4 + b.dip * 13
    : b.y;
  if (b.landed){
    ctx.fillStyle = "rgba(0,40,60,.22)";
    ctx.beginPath(); ctx.ellipse(b.x, WATER_Y + 12, 15, 4, 0, 0, 6.29); ctx.fill();
  }
  drawBobber(b.x, bobY, 1);

  if (S.mode === "bite"){                 /* the readable bite signal */
    const pop = 1 + Math.sin(S.time * 22) * 0.14;
    ctx.save(); ctx.translate(b.x, bobY - 52); ctx.scale(pop, pop);
    ctx.font = "900 54px 'Avenir Next',sans-serif"; ctx.textAlign = "center";
    ctx.lineWidth = 9; ctx.strokeStyle = "rgba(120,30,20,.85)";
    ctx.strokeText("!", 0, 0);
    ctx.fillStyle = "#ffd93d"; ctx.fillText("!", 0, 0);
    ctx.restore();
  }
}

function drawEffects(){
  S.ripples.forEach(r => {
    ctx.strokeStyle = "rgba(235,250,255," + Math.max(0, r.a) + ")"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r, r.r * 0.26, 0, 0, 6.29); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r * 0.62, r.r * 0.16, 0, 0, 6.29); ctx.stroke();
  });
  S.particles.forEach(p => {
    if (p.confetti){
      ctx.fillStyle = p.c; ctx.save(); ctx.translate(p.x, p.y);
      ctx.rotate(p.x * 0.05 + p.y * 0.03);
      ctx.fillRect(-p.r, -p.r * 0.55, p.r * 2, p.r * 1.1); ctx.restore();
    } else {
      ctx.fillStyle = p.c + Math.min(0.9, p.life) + ")";
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.29); ctx.fill();
    }
  });
}
