const GAME_SECONDS = 45;
const SPAWN_EVERY = 0.55;
const KINDS = [
  { type: "normal", points: 1, weight: 0.68 },
  { type: "gold", points: 3, weight: 0.12 },
  { type: "burnt", points: -2, weight: 0.2 },
];

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
const overlay = document.getElementById("overlay");
const startBtn = document.getElementById("startBtn");
const restartBtn = document.getElementById("restartBtn");
const panel = overlay.querySelector(".panel");

const state = {
  running: false,
  w: 0,
  h: 0,
  timeLeft: GAME_SECONDS,
  spawnTimer: 0,
  items: [],
  popups: [],
  players: [
    { score: 0, x: 0, pointerId: null, color: "#4fc3f7" },
    { score: 0, x: 0, pointerId: null, color: "#ff8a65" },
  ],
};

const plateW = () => Math.min(state.w * 0.2, 130);
const plateY = () => state.h - 34;
const minX = (i) => (i * state.w) / 2 + plateW() / 2;
const maxX = (i) => ((i + 1) * state.w) / 2 - plateW() / 2;
const itemR = () => Math.max(16, Math.min(state.w / 2, state.h) * 0.07);

function resize() {
  const rect = canvas.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  canvas.width = Math.round(rect.width * dpr);
  canvas.height = Math.round(rect.height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  state.w = rect.width;
  state.h = rect.height;
  state.players.forEach((p, i) => {
    p.x = Math.min(Math.max(p.x || (state.w * (i + 0.5)) / 2, minX(i)), maxX(i));
  });
}

function pickKind() {
  let r = Math.random();
  for (const k of KINDS) {
    r -= k.weight;
    if (r <= 0) return k;
  }
  return KINDS[0];
}

function spawn() {
  const side = Math.random() < 0.5 ? 0 : 1;
  const r = itemR();
  const x = (side * state.w) / 2 + r + Math.random() * (state.w / 2 - 2 * r);
  const progress = 1 - state.timeLeft / GAME_SECONDS;
  state.items.push({
    side,
    x,
    y: -r,
    r,
    vy: state.h * (0.32 + Math.random() * 0.2 + progress * 0.35),
    rot: Math.random() * Math.PI * 2,
    spin: (Math.random() - 0.5) * 4,
    kind: pickKind(),
  });
}

function startGame() {
  state.running = true;
  state.timeLeft = GAME_SECONDS;
  state.spawnTimer = 0;
  state.items = [];
  state.popups = [];
  state.players.forEach((p, i) => {
    p.score = 0;
    p.x = (state.w * (i + 0.5)) / 2;
  });
  overlay.classList.remove("show");
}

function endGame() {
  state.running = false;
  const [a, b] = state.players;
  const result =
    a.score === b.score ? "Égalité !" : `Joueur ${a.score > b.score ? 1 : 2} gagne !`;
  panel.innerHTML = `<h2>${result}</h2><p>Joueur 1 : <strong>${a.score}</strong> — Joueur 2 : <strong>${b.score}</strong></p><button type="button">Rejouer</button>`;
  panel.querySelector("button").addEventListener("click", startGame);
  overlay.classList.add("show");
}

function update(dt) {
  state.timeLeft -= dt;
  if (state.timeLeft <= 0) {
    state.timeLeft = 0;
    endGame();
    return;
  }

  state.spawnTimer -= dt;
  while (state.spawnTimer <= 0) {
    spawn();
    state.spawnTimer += SPAWN_EVERY;
  }

  const py = plateY();
  state.items = state.items.filter((it) => {
    it.y += it.vy * dt;
    it.rot += it.spin * dt;
    const p = state.players[it.side];
    const onPlate = it.y + it.r >= py - 8 && it.y - it.r <= py + 8;
    if (onPlate && Math.abs(it.x - p.x) <= plateW() / 2 + it.r * 0.4) {
      p.score += it.kind.points;
      const sign = it.kind.points > 0 ? "+" : "";
      state.popups.push({
        x: it.x,
        y: py - 20,
        text: sign + it.kind.points,
        color: it.kind.points > 0 ? "#fff3a0" : "#ff6b6b",
        life: 0.8,
      });
      return false;
    }
    return it.y - it.r < state.h;
  });

  state.popups.forEach((s) => {
    s.life -= dt;
    s.y -= 50 * dt;
  });
  state.popups = state.popups.filter((s) => s.life > 0);
}

function drawCroissant(it) {
  const palette = {
    normal: ["#e8a64a", "#b9731f"],
    gold: ["#ffe066", "#e0a800"],
    burnt: ["#3a2a24", "#ff5b4a"],
  }[it.kind.type];
  const r = it.r;
  ctx.save();
  ctx.translate(it.x, it.y);
  ctx.rotate(it.rot);
  ctx.fillStyle = palette[0];
  ctx.strokeStyle = palette[1];
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, r, Math.PI * 1.1, Math.PI * 1.9);
  ctx.arc(0, r * 0.1, r * 0.55, Math.PI * 1.9, Math.PI * 1.1, true);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  for (let k = -2; k <= 2; k++) {
    const a = Math.PI * 1.5 + k * 0.28;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r * 0.58, r * 0.1 + Math.sin(a) * r * 0.58);
    ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    ctx.stroke();
  }
  ctx.restore();
}

function draw() {
  ctx.clearRect(0, 0, state.w, state.h);
  state.players.forEach((p, i) => {
    ctx.fillStyle = i === 0 ? "#1c2f4533" : "#4a231c33";
    ctx.fillRect((i * state.w) / 2, 0, state.w / 2, state.h);
  });
  ctx.strokeStyle = "#ffffff33";
  ctx.setLineDash([8, 8]);
  ctx.beginPath();
  ctx.moveTo(state.w / 2, 0);
  ctx.lineTo(state.w / 2, state.h);
  ctx.stroke();
  ctx.setLineDash([]);

  state.items.forEach(drawCroissant);

  const py = plateY();
  state.players.forEach((p) => {
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.roundRect(p.x - plateW() / 2, py, plateW(), 14, 7);
    ctx.fill();
  });

  ctx.textAlign = "center";
  ctx.font = "bold 20px 'Trebuchet MS', sans-serif";
  state.popups.forEach((s) => {
    ctx.globalAlpha = Math.min(1, s.life * 2);
    ctx.fillStyle = s.color;
    ctx.fillText(s.text, s.x, s.y);
  });
  ctx.globalAlpha = 1;

  ctx.font = "bold 28px 'Trebuchet MS', sans-serif";
  state.players.forEach((p, i) => {
    ctx.fillStyle = p.color;
    ctx.fillText(`J${i + 1} : ${p.score}`, (state.w * (i + 0.5)) / 2, 40);
  });
  ctx.fillStyle = "#fff";
  ctx.font = "bold 22px 'Trebuchet MS', sans-serif";
  ctx.fillText(`${Math.ceil(state.timeLeft)} s`, state.w / 2, 68);
}

function movePlayer(i, clientX) {
  const rect = canvas.getBoundingClientRect();
  state.players[i].x = Math.min(Math.max(clientX - rect.left, minX(i)), maxX(i));
}

canvas.addEventListener("pointerdown", (e) => {
  const rect = canvas.getBoundingClientRect();
  const i = e.clientX - rect.left < state.w / 2 ? 0 : 1;
  const p = state.players[i];
  if (p.pointerId !== null) return;
  p.pointerId = e.pointerId;
  canvas.setPointerCapture(e.pointerId);
  movePlayer(i, e.clientX);
});

canvas.addEventListener("pointermove", (e) => {
  state.players.forEach((p, i) => {
    if (p.pointerId === e.pointerId) movePlayer(i, e.clientX);
  });
});

function releasePointer(e) {
  state.players.forEach((p) => {
    if (p.pointerId === e.pointerId) p.pointerId = null;
  });
}
canvas.addEventListener("pointerup", releasePointer);
canvas.addEventListener("pointercancel", releasePointer);

startBtn.addEventListener("click", startGame);
restartBtn.addEventListener("click", startGame);
window.addEventListener("resize", resize);

let last = performance.now();
function frame(now) {
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;
  if (state.running) update(dt);
  draw();
  requestAnimationFrame(frame);
}

resize();
requestAnimationFrame(frame);
