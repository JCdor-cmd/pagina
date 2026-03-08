// ─── Cube Logic ──────────────────────────────────────────────────────────────
const cube        = document.getElementById('cube');
const faceCounter = document.getElementById('faceCounter');
const dots        = document.querySelectorAll('.dot');
const ambientGlow = document.getElementById('ambientGlow');

const faces = [
  [0,    0],   // front
  [-90,  0],   // right
  [-180, 0],   // back
  [-270, 0],   // left
  [0,   -90],  // top
  [0,    90],  // bottom
];

let current = 0;

function goTo(index) {
  current = ((index % 6) + 6) % 6;

  // Update counter
  faceCounter.textContent = `${current + 1} / 6`;

  // Update dots
  dots.forEach((d, i) => d.classList.toggle('active', i === current));

  // Rotate cube
  cube.style.transition = 'transform 0.9s cubic-bezier(0.23, 1, 0.32, 1)';
  cube.style.transform  = `rotateY(${faces[current][0]}deg) rotateX(${faces[current][1]}deg)`;

  // Burst particles at center
  burstAt(window.innerWidth / 2, window.innerHeight / 2, 10);
}

document.getElementById('nextBtn').addEventListener('click', () => goTo(current + 1));
document.getElementById('prevBtn').addEventListener('click', () => goTo(current - 1));

// ─── Keyboard navigation ──────────────────────────────────────────────────────
document.addEventListener('keydown', e => {
  if (e.key === 'ArrowRight' || e.key === 'ArrowDown')  goTo(current + 1);
  if (e.key === 'ArrowLeft'  || e.key === 'ArrowUp')    goTo(current - 1);
});

// ─── Touch / Swipe support ───────────────────────────────────────────────────
let touchStartX = 0;
let touchStartY = 0;

document.addEventListener('touchstart', e => {
  touchStartX = e.touches[0].clientX;
  touchStartY = e.touches[0].clientY;
}, { passive: true });

document.addEventListener('touchend', e => {
  const dx = e.changedTouches[0].clientX - touchStartX;
  const dy = e.changedTouches[0].clientY - touchStartY;
  const threshold = 40;
  if (Math.abs(dx) > Math.abs(dy)) {
    if (dx < -threshold) goTo(current + 1);
    else if (dx > threshold) goTo(current - 1);
  }
}, { passive: true });

// ─── Ambient Glow follows mouse ──────────────────────────────────────────────
document.addEventListener('mousemove', e => {
  if (ambientGlow) {
    ambientGlow.style.left = e.clientX + 'px';
    ambientGlow.style.top  = e.clientY + 'px';
  }
  mouse.x = e.clientX;
  mouse.y = e.clientY;
});

// ─── Particles ───────────────────────────────────────────────────────────────
const canvas = document.getElementById('particles');
const ctx    = canvas.getContext('2d');
let W, H;
let particles = [];
const mouse = { x: -1000, y: -1000 };

function resize() {
  W = canvas.width  = window.innerWidth;
  H = canvas.height = window.innerHeight;
}
resize();
window.addEventListener('resize', resize);

// Heart path
function drawHeart(ctx, size) {
  const s = size;
  ctx.beginPath();
  ctx.moveTo(0, -s * 0.3);
  ctx.bezierCurveTo( s * 0.5, -s,  s, -s * 0.3,  s * 0.5,  s * 0.2);
  ctx.bezierCurveTo( s * 0.2,  s * 0.6,  0,  s * 0.8,  0,  s);
  ctx.bezierCurveTo( 0,  s * 0.8, -s * 0.2,  s * 0.6, -s * 0.5,  s * 0.2);
  ctx.bezierCurveTo(-s, -s * 0.3, -s * 0.5, -s,  0, -s * 0.3);
  ctx.closePath();
}

const PALETTE = ['#6b4fd8', '#7c63e0', '#a48ff5', '#5038c0', '#8b70f0', '#c4a8ff'];

class Particle {
  constructor(x, y, burst = false) {
    this.x    = x ?? Math.random() * W;
    this.y    = y ?? Math.random() * H;
    this.size = burst ? Math.random() * 14 + 7 : Math.random() * 9 + 3;
    this.vx   = burst ? (Math.random() - 0.5) * 9  : (Math.random() - 0.5) * 0.3;
    this.vy   = burst ? (Math.random() - 0.5) * 9 - 2 : -Math.random() * 0.55 - 0.1;
    this.alpha = burst ? 0.95 : Math.random() * 0.45 + 0.07;
    this.life = burst ? 1 : null;
    this.burst = burst;
    this.rotation = Math.random() * Math.PI * 2;
    this.rotSpeed = (Math.random() - 0.5) * 0.04;
    this.color = PALETTE[Math.floor(Math.random() * PALETTE.length)];
    this.wobble = Math.random() * Math.PI * 2;
    this.wobbleSpeed = Math.random() * 0.02 + 0.005;
  }

  update() {
    if (this.burst) {
      this.x  += this.vx;
      this.y  += this.vy;
      this.vy += 0.12;
      this.vx *= 0.97;
      this.life  -= 0.018;
      this.alpha  = this.life * 0.95;
      this.size  *= 0.985;
      this.rotation += this.rotSpeed;
      return this.life > 0;
    }

    // Ambient float with gentle wobble
    this.wobble += this.wobbleSpeed;
    this.x += this.vx + Math.sin(this.wobble) * 0.25;
    this.y += this.vy;
    this.rotation += this.rotSpeed;

    // Mouse repulsion
    const dx   = this.x - mouse.x;
    const dy   = this.y - mouse.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 100) {
      const f = (100 - dist) / 100;
      this.x += (dx / dist) * f * 2.5;
      this.y += (dy / dist) * f * 2.5;
    }

    // Wrap around
    if (this.y < -20) this.y = H + 20;
    if (this.x < -20) this.x = W + 20;
    if (this.x > W + 20) this.x = -20;

    return true;
  }

  draw() {
    ctx.save();
    ctx.globalAlpha = this.alpha;
    ctx.translate(this.x, this.y);
    ctx.rotate(this.rotation);
    ctx.fillStyle   = this.color;
    ctx.shadowBlur  = this.burst ? 14 : 7;
    ctx.shadowColor = this.color;
    drawHeart(ctx, this.size);
    ctx.fill();
    ctx.restore();
  }
}

// Spawn ambient particles
for (let i = 0; i < 90; i++) {
  particles.push(new Particle());
}

// ─── Burst helper ────────────────────────────────────────────────────────────
function burstAt(x, y, count = 14) {
  for (let i = 0; i < count; i++) {
    particles.push(new Particle(x, y, true));
  }
}

// Click burst
window.addEventListener('click', e => burstAt(e.clientX, e.clientY, 14));

// ─── Animation loop ───────────────────────────────────────────────────────────
function animate() {
  ctx.clearRect(0, 0, W, H);

  // Update & remove dead particles
  particles = particles.filter(p => p.update());

  // Draw all
  particles.forEach(p => p.draw());

  // Replenish ambient
  const ambientCount = particles.filter(p => !p.burst).length;
  const needed = 90 - ambientCount;
  for (let i = 0; i < needed; i++) {
    particles.push(new Particle(Math.random() * W, H + Math.random() * 20));
  }

  requestAnimationFrame(animate);
}
animate();