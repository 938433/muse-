"use strict";
/* Reel Legends — hand-drawn fish & bobber art. Every species is vector
   shapes on canvas; no image assets anywhere in the game.
   Expects globals: ctx, S (game state, for the swim-cycle clock). */

function drawBobber(x, y, s){
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = "#e4572e"; ctx.beginPath(); ctx.arc(0, 0, 9, Math.PI, 0); ctx.fill();
  ctx.fillStyle = "#fff8ec"; ctx.beginPath(); ctx.arc(0, 0, 9, 0, Math.PI); ctx.fill();
  ctx.strokeStyle = "rgba(40,60,80,.5)"; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.arc(0, 0, 9, 0, 6.29); ctx.stroke();
  ctx.strokeStyle = "#8a6238"; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(0, -17); ctx.stroke();
  ctx.fillStyle = "#ffd93d"; ctx.beginPath(); ctx.arc(0, -19, 3.4, 0, 6.29); ctx.fill();
  ctx.restore();
}

/* The shadow that circles your bobber while you wait — its size hints
   at what is down there before it ever bites. */
function drawFishShadow(){
  if (!S.fish || !["waiting","bite","reeling"].includes(S.mode)) return;
  const b = S.bobber, f = S.fish;
  const approach = S.mode === "waiting" ? 0.55 : 1;
  const sx = b.x + Math.sin(S.time*1.3 + f.seed) * 54 * approach + (1-approach) * 120;
  const sy = WATER_Y + 42 + Math.sin(S.time*2.1 + f.seed) * 9;
  ctx.save(); ctx.translate(sx, sy); ctx.scale(f.size, f.size * 0.62);
  ctx.fillStyle = "rgba(8,38,58,.4)";
  ctx.beginPath(); ctx.ellipse(0, 0, 44, 15, 0, 0, 6.29); ctx.fill();
  const wag = Math.sin(S.time*7 + f.seed) * 9;
  ctx.beginPath(); ctx.moveTo(-40, 0); ctx.lineTo(-64, -14 + wag); ctx.lineTo(-64, 14 + wag);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

function drawFish(f, x, y, scale, rot, alpha){
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0);
  ctx.scale(scale * f.size, scale * f.size);
  ctx.globalAlpha = alpha == null ? 1 : alpha;
  const L = f.long ? 62 : 46, Hh = f.jelly ? 40 : 24;
  const wag = Math.sin(S.time*11 + f.seed) * 0.16;

  if (f.jelly){
    ctx.fillStyle = f.body;
    ctx.beginPath(); ctx.arc(0, 0, 34, Math.PI, 0);
    ctx.quadraticCurveTo(34, 20, 18, 16); ctx.quadraticCurveTo(8, 26, 0, 16);
    ctx.quadraticCurveTo(-8, 26, -18, 16); ctx.quadraticCurveTo(-34, 20, -34, 0);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = f.fin; ctx.lineWidth = 4; ctx.lineCap = "round";
    for (let i=-2;i<=2;i++){
      ctx.beginPath(); ctx.moveTo(i*12, 16);
      ctx.quadraticCurveTo(i*12 + Math.sin(S.time*6 + i)*8, 36, i*12, 52); ctx.stroke();
    }
    ctx.fillStyle = "rgba(255,255,255,.75)";
    [[-14,-16],[10,-22],[16,-6]].forEach(p => {
      ctx.beginPath(); ctx.arc(p[0], p[1], 4.5, 0, 6.29); ctx.fill(); });
    ctx.restore(); return;
  }

  /* tail, wagging on the swim cycle */
  ctx.save(); ctx.translate(-L + 6, 0); ctx.rotate(wag);
  ctx.fillStyle = f.fin;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-30, -22);
  ctx.quadraticCurveTo(-20, 0, -30, 22); ctx.closePath(); ctx.fill();
  ctx.restore();

  /* body with a belly gradient */
  const g = ctx.createLinearGradient(0, -Hh, 0, Hh);
  g.addColorStop(0, f.body); g.addColorStop(0.62, f.body); g.addColorStop(1, f.belly);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(-L, 0);
  ctx.quadraticCurveTo(-L*0.3, -Hh, L*0.55, -Hh*0.72);
  ctx.quadraticCurveTo(L + 8, -Hh*0.2, L + 8, 0);
  ctx.quadraticCurveTo(L + 8, Hh*0.2, L*0.55, Hh*0.72);
  ctx.quadraticCurveTo(-L*0.3, Hh, -L, 0);
  ctx.closePath(); ctx.fill();

  if (f.stripe){
    ctx.fillStyle = f.stripe; ctx.globalAlpha *= 0.75;
    ctx.beginPath(); ctx.ellipse(2, 0, L*0.82, Hh*0.34, 0, 0, 6.29); ctx.fill();
    ctx.globalAlpha = alpha == null ? 1 : alpha;
  }
  if (f.spots){
    ctx.fillStyle = f.spots;
    [[-22,-8,10],[4,6,12],[24,-10,8],[-4,-13,7]].forEach(p => {
      ctx.beginPath(); ctx.ellipse(p[0], p[1], p[2], p[2]*0.66, 0.4, 0, 6.29); ctx.fill(); });
  }
  if (f.stars){
    ctx.fillStyle = "#ffe98a";
    [[-30,-6],[-8,4],[14,-9],[30,3],[2,-14]].forEach(p => {
      ctx.save(); ctx.translate(p[0], p[1]); ctx.rotate(S.time*2 + p[0]);
      ctx.beginPath();
      for (let i=0;i<8;i++){
        const r = i % 2 ? 2.2 : 5.4, a = i * Math.PI / 4;
        ctx[i ? "lineTo" : "moveTo"](Math.cos(a)*r, Math.sin(a)*r);
      }
      ctx.closePath(); ctx.fill(); ctx.restore();
    });
  }

  /* dorsal + side fin */
  ctx.fillStyle = f.fin;
  ctx.beginPath(); ctx.moveTo(-14, -Hh*0.78);
  ctx.quadraticCurveTo(4, -Hh*1.45, 20, -Hh*0.7);
  ctx.quadraticCurveTo(2, -Hh*0.55, -14, -Hh*0.78); ctx.fill();
  ctx.save(); ctx.translate(12, Hh*0.28); ctx.rotate(0.6 + wag);
  ctx.beginPath(); ctx.ellipse(0, 0, 15, 7, 0.5, 0, 6.29); ctx.fill(); ctx.restore();

  /* gill, eye, smile, whiskers */
  ctx.strokeStyle = "rgba(30,50,70,.35)"; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(L*0.42, 0, Hh*0.62, -1.1, 1.1); ctx.stroke();
  ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(L*0.66, -Hh*0.22, 6.4, 0, 6.29); ctx.fill();
  ctx.fillStyle = "#1d2b38"; ctx.beginPath(); ctx.arc(L*0.66 + 1.6, -Hh*0.22, 3.4, 0, 6.29); ctx.fill();
  ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(L*0.66 + 2.8, -Hh*0.22 - 1.4, 1.3, 0, 6.29); ctx.fill();
  ctx.strokeStyle = "rgba(30,50,70,.55)"; ctx.lineWidth = 2.2; ctx.lineCap = "round";
  ctx.beginPath(); ctx.arc(L*0.86, Hh*0.12, 5, 0.2, 1.7); ctx.stroke();
  if (f.whiskers){
    ctx.strokeStyle = f.fin; ctx.lineWidth = 2.6;
    [-1, 1].forEach(s => {
      ctx.beginPath(); ctx.moveTo(L*0.9, Hh*0.18*s);
      ctx.quadraticCurveTo(L*1.25, Hh*0.3*s, L*1.3, Hh*0.05*s); ctx.stroke();
    });
  }
  ctx.restore();
}
