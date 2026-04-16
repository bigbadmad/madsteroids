const C = document.getElementById('c');
const X = C.getContext('2d');
const W = C.width = 800;
const H = C.height = 600;
const TAU = Math.PI * 2;

const wrap = (v, m) => ((v % m) + m) % m;
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const rnd = (n) => Math.random() * n;

// [radius, score, nextSize (-1 = destroy)]
const ROCKS = [[50, 20, 1], [25, 50, 2], [12, 100, -1]];

const keys = {};
addEventListener('keydown', e => {
  keys[e.code] = 1;
  if (/Arrow|Space/.test(e.code)) e.preventDefault();
});
addEventListener('keyup', e => { keys[e.code] = 0; });

let ship, bullets, rocks, score, lives, level, over, fired;

function mkShip() {
  return { x: W / 2, y: H / 2, a: -Math.PI / 2, vx: 0, vy: 0, inv: 180 };
}

function mkRock(sz, x, y) {
  const [r] = ROCKS[sz];
  const ang = rnd(TAU);
  const spd = (sz + 1) * (0.7 + rnd(0.8));
  const n = 8 + (Math.random() * 5 | 0);
  const pts = Array.from({ length: n }, (_, i) => {
    const a = i / n * TAU;
    const d = r * (0.7 + rnd(0.5));
    return [Math.cos(a) * d, Math.sin(a) * d];
  });
  return { x: x ?? rnd(W), y: y ?? rnd(H), vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, sz, r, pts };
}

function start() {
  ship = mkShip();
  bullets = [];
  rocks = [];
  score = 0; lives = 3; level = 1; over = false; fired = 0;
  spawnLevel();
}

function spawnLevel() {
  for (let i = 0; i < 3 + level; i++) {
    let x, y;
    do { x = rnd(W); y = rnd(H); } while (dist({ x, y }, ship) < 150);
    rocks.push(mkRock(0, x, y));
  }
}

function update() {
  if (over) return;
  const now = Date.now();

  // Ship controls
  if (keys.ArrowLeft || keys.KeyA) ship.a -= 0.06;
  if (keys.ArrowRight || keys.KeyD) ship.a += 0.06;
  if (keys.ArrowUp || keys.KeyW) {
    ship.vx += Math.cos(ship.a) * 0.15;
    ship.vy += Math.sin(ship.a) * 0.15;
  }
  ship.vx *= 0.99; ship.vy *= 0.99;
  ship.x = wrap(ship.x + ship.vx, W);
  ship.y = wrap(ship.y + ship.vy, H);
  if (ship.inv > 0) ship.inv--;

  // Fire
  if (keys.Space && now - fired > 250 && bullets.length < 8) {
    fired = now;
    bullets.push({
      x: ship.x + Math.cos(ship.a) * 16,
      y: ship.y + Math.sin(ship.a) * 16,
      vx: ship.vx + Math.cos(ship.a) * 8,
      vy: ship.vy + Math.sin(ship.a) * 8,
      life: 70
    });
  }

  // Move bullets
  bullets = bullets.filter(b => {
    b.x = wrap(b.x + b.vx, W);
    b.y = wrap(b.y + b.vy, H);
    return --b.life > 0;
  });

  // Move rocks
  for (const r of rocks) {
    r.x = wrap(r.x + r.vx, W);
    r.y = wrap(r.y + r.vy, H);
  }

  // Bullet-rock collisions
  const spawn = [];
  bullets = bullets.filter(b => {
    for (let i = rocks.length - 1; i >= 0; i--) {
      const r = rocks[i];
      if (dist(b, r) < r.r) {
        const [, pts, next] = ROCKS[r.sz];
        score += pts;
        if (next >= 0) {
          spawn.push(mkRock(next, r.x, r.y));
          spawn.push(mkRock(next, r.x, r.y));
        }
        rocks.splice(i, 1);
        return false;
      }
    }
    return true;
  });
  rocks.push(...spawn);

  // Ship-rock collision
  if (ship.inv === 0) {
    for (const r of rocks) {
      if (dist(ship, r) < r.r - 4) {
        if (--lives <= 0) { over = true; return; }
        ship = mkShip();
        break;
      }
    }
  }

  // Level clear
  if (!rocks.length) { level++; spawnLevel(); }
}

function draw() {
  X.fillStyle = '#000';
  X.fillRect(0, 0, W, H);

  // Rocks
  X.strokeStyle = '#999';
  X.lineWidth = 1.5;
  for (const r of rocks) {
    X.save();
    X.translate(r.x, r.y);
    X.beginPath();
    r.pts.forEach(([x, y], i) => i ? X.lineTo(x, y) : X.moveTo(x, y));
    X.closePath();
    X.stroke();
    X.restore();
  }

  // Bullets
  X.fillStyle = '#ff0';
  for (const b of bullets) {
    X.beginPath();
    X.arc(b.x, b.y, 2, 0, TAU);
    X.fill();
  }

  // Ship (blinks while invincible)
  if (ship.inv === 0 || ship.inv % 8 > 3) {
    X.save();
    X.translate(ship.x, ship.y);
    X.rotate(ship.a);
    X.strokeStyle = '#0f0';
    X.lineWidth = 1.5;
    X.beginPath();
    X.moveTo(15, 0);
    X.lineTo(-10, -8);
    X.lineTo(-5, 0);
    X.lineTo(-10, 8);
    X.closePath();
    X.stroke();
    // Thruster flame
    if (keys.ArrowUp || keys.KeyW) {
      X.beginPath();
      X.moveTo(-5, -4);
      X.lineTo(-14 - rnd(4), 0);
      X.lineTo(-5, 4);
      X.strokeStyle = `hsl(${20 + rnd(20)|0},100%,60%)`;
      X.stroke();
    }
    X.restore();
  }

  // HUD
  X.fillStyle = '#fff';
  X.font = '14px monospace';
  X.fillText('SCORE ' + score, 10, 20);
  X.fillText('LEVEL ' + level, 10, 38);
  // Lives as mini ships
  for (let i = 0; i < lives; i++) {
    X.save();
    X.translate(W - 20 - i * 22, 14);
    X.strokeStyle = '#0f0';
    X.lineWidth = 1.5;
    X.beginPath();
    X.moveTo(8, 0); X.lineTo(-5, -4); X.lineTo(-3, 0); X.lineTo(-5, 4);
    X.closePath();
    X.stroke();
    X.restore();
  }

  // Game over overlay
  if (over) {
    X.fillStyle = 'rgba(0,0,0,.6)';
    X.fillRect(0, 0, W, H);
    X.textAlign = 'center';
    X.fillStyle = '#f44';
    X.font = 'bold 56px monospace';
    X.fillText('GAME OVER', W / 2, H / 2 - 20);
    X.fillStyle = '#fff';
    X.font = '20px monospace';
    X.fillText('SCORE: ' + score, W / 2, H / 2 + 30);
    X.fillText('ENTER to restart', W / 2, H / 2 + 62);
    X.textAlign = 'left';
  }
}

addEventListener('keydown', e => { if (e.code === 'Enter' && over) start(); });

function loop() { update(); draw(); requestAnimationFrame(loop); }
start();
loop();
