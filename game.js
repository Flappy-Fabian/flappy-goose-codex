const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const overlay = document.getElementById("overlay");
const overlayKicker = document.getElementById("overlay-kicker");
const overlayTitle = document.getElementById("overlay-title");
const overlayText = document.getElementById("overlay-text");
const actionButton = document.getElementById("action-button");

const WIDTH = canvas.width;
const HEIGHT = canvas.height;
const GROUND_HEIGHT = 110;

const state = {
  mode: "ready",
  score: 0,
  best: 0,
  time: 0,
  flash: 0,
  shake: 0,
  lastTime: 0,
  spawnTimer: 0,
  goose: null,
  windmills: [],
  particles: [],
  tulips: [],
  clouds: [],
  audio: null,
  audioContext: null,
};

function createGoose() {
  return {
    x: WIDTH * 0.28,
    y: HEIGHT * 0.42,
    radius: 20,
    velocity: 0,
    rotation: -0.18,
    flapTime: 0,
  };
}

function createTulips() {
  return Array.from({ length: 28 }, (_, index) => ({
    x: index * 28 + Math.random() * 12,
    height: 18 + Math.random() * 26,
    sway: Math.random() * Math.PI * 2,
    color: ["#d62828", "#ef476f", "#ffb703"][index % 3],
  }));
}

function createClouds() {
  return Array.from({ length: 5 }, (_, index) => ({
    x: index * 120 + 60,
    y: 70 + Math.random() * 150,
    size: 26 + Math.random() * 18,
    speed: 12 + Math.random() * 10,
  }));
}

function resetGame() {
  state.mode = "ready";
  state.score = 0;
  state.time = 0;
  state.flash = 0;
  state.shake = 0;
  state.spawnTimer = 0;
  state.goose = createGoose();
  state.windmills = [];
  state.particles = [];
  state.tulips = createTulips();
  state.clouds = createClouds();
  updateOverlay({
    visible: true,
    kicker: "Amsterdam Airspace",
    title: "Tap to Launch",
    text: "Fly through the windmills, keep your beak up, and try not to turn into a fireworks display.",
    button: "Start Run",
  });
}

function updateOverlay({ visible, kicker, title, text, button }) {
  overlay.classList.toggle("hidden", !visible);
  overlayKicker.textContent = kicker;
  overlayTitle.textContent = title;
  overlayText.textContent = text;
  actionButton.textContent = button;
}

function ensureAudio() {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (state.audio || !AudioContextClass) {
    return;
  }

  const context = new AudioContextClass();
  state.audioContext = context;

  function tone(type, frequency, duration, volume, slide = 0) {
    const now = context.currentTime;
    const oscillator = context.createOscillator();
    const gain = context.createGain();

    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, now);
    oscillator.frequency.linearRampToValueAtTime(frequency + slide, now + duration);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    oscillator.connect(gain);
    gain.connect(context.destination);

    oscillator.start(now);
    oscillator.stop(now + duration);
  }

  state.audio = {
    flap() {
      tone("triangle", 380, 0.12, 0.045, -80);
    },
    score() {
      tone("sine", 660, 0.14, 0.04, 120);
      tone("triangle", 820, 0.16, 0.025, 150);
    },
    explode() {
      tone("sawtooth", 140, 0.36, 0.07, -90);
      tone("square", 60, 0.42, 0.03, -20);
    },
  };
}

function playSound(name) {
  if (!state.audio) {
    return;
  }

  state.audio[name]?.();
}

function startRun() {
  ensureAudio();
  state.audioContext?.resume?.();

  resetGame();
  state.mode = "running";
  state.goose.velocity = -320;
  state.goose.flapTime = 0.28;
  updateOverlay({ visible: false, kicker: "", title: "", text: "", button: "" });
  playSound("flap");
}

function flap() {
  if (state.mode === "ready") {
    startRun();
    return;
  }

  if (state.mode === "gameover") {
    startRun();
    return;
  }

  state.goose.velocity = -320;
  state.goose.flapTime = 0.28;
  playSound("flap");
}

function spawnWindmill() {
  const gapHeight = 182;
  const margin = 110;
  const centerY = margin + Math.random() * (HEIGHT - GROUND_HEIGHT - margin * 2);
  const topHeight = centerY - gapHeight * 0.5;
  const bottomY = centerY + gapHeight * 0.5;

  state.windmills.push({
    x: WIDTH + 90,
    width: 112,
    gapTop: topHeight,
    gapBottom: bottomY,
    passed: false,
    bladeAngle: Math.random() * Math.PI * 2,
    bladeSpeed: (Math.random() * 0.7 + 1.2) * (Math.random() > 0.5 ? 1 : -1),
  });
}

function spawnImpactParticles(x, y) {
  const colors = ["#ef7d00", "#ffd166", "#ffffff", "#d62828", "#1256a0"];

  for (let index = 0; index < 50; index += 1) {
    const angle = (Math.PI * 2 * index) / 50 + Math.random() * 0.35;
    const speed = 70 + Math.random() * 280;
    state.particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 0.45 + Math.random() * 0.55,
      maxLife: 0.45 + Math.random() * 0.55,
      size: 4 + Math.random() * 10,
      color: colors[index % colors.length],
      spin: (Math.random() - 0.5) * 8,
      angle: Math.random() * Math.PI * 2,
      gravity: 180 + Math.random() * 120,
    });
  }

  for (let index = 0; index < 8; index += 1) {
    state.particles.push({
      x,
      y,
      vx: (Math.random() - 0.5) * 220,
      vy: -140 + Math.random() * 140,
      life: 0.8,
      maxLife: 0.8,
      size: 18 + Math.random() * 12,
      color: "#faf2dc",
      spin: (Math.random() - 0.5) * 6,
      angle: Math.random() * Math.PI * 2,
      gravity: 140,
      shard: true,
    });
  }
}

function pointToSegmentDistance(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const lengthSquared = dx * dx + dy * dy;

  if (lengthSquared === 0) {
    return Math.hypot(px - ax, py - ay);
  }

  let t = ((px - ax) * dx + (py - ay) * dy) / lengthSquared;
  t = Math.max(0, Math.min(1, t));

  const closestX = ax + dx * t;
  const closestY = ay + dy * t;
  return Math.hypot(px - closestX, py - closestY);
}

function checkWindmillCollision(goose, windmill) {
  const rects = [
    { x: windmill.x + 24, y: 0, width: windmill.width - 48, height: windmill.gapTop },
    {
      x: windmill.x + 24,
      y: windmill.gapBottom,
      width: windmill.width - 48,
      height: HEIGHT - windmill.gapBottom - GROUND_HEIGHT,
    },
  ];

  for (const rect of rects) {
    const nearestX = Math.max(rect.x, Math.min(goose.x, rect.x + rect.width));
    const nearestY = Math.max(rect.y, Math.min(goose.y, rect.y + rect.height));
    if (Math.hypot(goose.x - nearestX, goose.y - nearestY) < goose.radius) {
      return true;
    }
  }

  const rotorCenters = [
    { x: windmill.x + windmill.width * 0.5, y: windmill.gapTop - 16, radius: 18 },
    { x: windmill.x + windmill.width * 0.5, y: windmill.gapBottom + 16, radius: 18 },
  ];

  for (const rotor of rotorCenters) {
    if (Math.hypot(goose.x - rotor.x, goose.y - rotor.y) < goose.radius + rotor.radius) {
      return true;
    }

    for (let blade = 0; blade < 4; blade += 1) {
      const angle = windmill.bladeAngle + blade * (Math.PI / 2);
      const innerX = rotor.x + Math.cos(angle) * 8;
      const innerY = rotor.y + Math.sin(angle) * 8;
      const outerX = rotor.x + Math.cos(angle) * 52;
      const outerY = rotor.y + Math.sin(angle) * 52;
      const distance = pointToSegmentDistance(goose.x, goose.y, innerX, innerY, outerX, outerY);
      if (distance < goose.radius + 7) {
        return true;
      }
    }
  }

  return false;
}

function triggerCrash(x, y) {
  if (state.mode === "gameover") {
    return;
  }

  state.mode = "gameover";
  state.best = Math.max(state.best, state.score);
  state.flash = 0.55;
  state.shake = 18;
  spawnImpactParticles(x, y);
  playSound("explode");
  updateOverlay({
    visible: true,
    kicker: "Polder Catastrophe",
    title: "Goose Down",
    text: `You made it through ${state.score} windmills. Click, tap, or press space to fly again.`,
    button: "Restart",
  });
}

function update(delta) {
  const goose = state.goose;
  state.time += delta;

  for (const cloud of state.clouds) {
    cloud.x -= cloud.speed * delta;
    if (cloud.x < -90) {
      cloud.x = WIDTH + 100;
      cloud.y = 50 + Math.random() * 150;
      cloud.size = 24 + Math.random() * 20;
    }
  }

  for (const tulip of state.tulips) {
    tulip.x -= 80 * delta;
    if (tulip.x < -20) {
      tulip.x = WIDTH + Math.random() * 40;
      tulip.height = 18 + Math.random() * 26;
    }
    tulip.sway += delta * 4;
  }

  if (state.flash > 0) {
    state.flash = Math.max(0, state.flash - delta);
  }

  if (state.shake > 0) {
    state.shake = Math.max(0, state.shake - delta * 30);
  }

  for (let index = state.particles.length - 1; index >= 0; index -= 1) {
    const particle = state.particles[index];
    particle.life -= delta;
    if (particle.life <= 0) {
      state.particles.splice(index, 1);
      continue;
    }

    particle.vy += particle.gravity * delta;
    particle.x += particle.vx * delta;
    particle.y += particle.vy * delta;
    particle.angle += particle.spin * delta;
  }

  if (state.mode !== "running") {
    goose.y += Math.sin(state.time * 4) * 16 * delta;
    goose.rotation = -0.18 + Math.sin(state.time * 4) * 0.08;
    return;
  }

  goose.velocity += 920 * delta;
  goose.y += goose.velocity * delta;
  goose.flapTime = Math.max(0, goose.flapTime - delta);
  goose.rotation = Math.max(-0.6, Math.min(1.2, goose.velocity / 460));

  state.spawnTimer += delta;
  if (state.spawnTimer >= 1.55) {
    state.spawnTimer = 0;
    spawnWindmill();
  }

  for (let index = state.windmills.length - 1; index >= 0; index -= 1) {
    const windmill = state.windmills[index];
    windmill.x -= 170 * delta;
    windmill.bladeAngle += windmill.bladeSpeed * delta;

    if (!windmill.passed && windmill.x + windmill.width < goose.x) {
      windmill.passed = true;
      state.score += 1;
      playSound("score");
    }

    if (checkWindmillCollision(goose, windmill)) {
      triggerCrash(goose.x + goose.radius * 0.6, goose.y);
    }

    if (windmill.x + windmill.width < -40) {
      state.windmills.splice(index, 1);
    }
  }

  if (goose.y + goose.radius > HEIGHT - GROUND_HEIGHT || goose.y - goose.radius < 0) {
    triggerCrash(goose.x, Math.max(goose.radius, Math.min(goose.y, HEIGHT - GROUND_HEIGHT)));
  }
}

function drawBackground() {
  const sky = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  sky.addColorStop(0, "#84d2f6");
  sky.addColorStop(0.6, "#bde7ff");
  sky.addColorStop(1, "#fde9b3");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  drawSun();
  drawClouds();
  drawBunting();
  drawCanalHouses();
  drawWater();
  drawGround();
}

function drawSun() {
  ctx.save();
  ctx.translate(WIDTH - 84, 88);
  ctx.fillStyle = "#ffcc4d";
  ctx.beginPath();
  ctx.arc(0, 0, 38, 0, Math.PI * 2);
  ctx.fill();

  for (let index = 0; index < 14; index += 1) {
    const angle = (Math.PI * 2 * index) / 14 + state.time * 0.2;
    ctx.strokeStyle = "rgba(255, 210, 84, 0.9)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(Math.cos(angle) * 48, Math.sin(angle) * 48);
    ctx.lineTo(Math.cos(angle) * 62, Math.sin(angle) * 62);
    ctx.stroke();
  }

  ctx.fillStyle = "#b9781f";
  for (let row = -1; row <= 1; row += 1) {
    for (let column = -1; column <= 1; column += 1) {
      ctx.beginPath();
      ctx.arc(column * 10, row * 10, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawClouds() {
  for (const cloud of state.clouds) {
    ctx.save();
    ctx.globalAlpha = 0.75;
    ctx.fillStyle = "#fff8ef";
    drawCloud(cloud.x, cloud.y, cloud.size);
    ctx.restore();
  }
}

function drawCloud(x, y, size) {
  ctx.beginPath();
  ctx.arc(x - size * 0.6, y, size * 0.55, Math.PI * 0.5, Math.PI * 1.5);
  ctx.arc(x, y - size * 0.18, size * 0.7, Math.PI, 0);
  ctx.arc(x + size * 0.62, y, size * 0.5, Math.PI * 1.5, Math.PI * 0.5);
  ctx.closePath();
  ctx.fill();
}

function drawBunting() {
  const y = 48;
  ctx.save();
  ctx.lineWidth = 3;
  ctx.strokeStyle = "rgba(16, 37, 66, 0.25)";
  ctx.beginPath();
  ctx.moveTo(-30, y);
  ctx.bezierCurveTo(120, y + 18, 260, y - 14, WIDTH + 30, y + 18);
  ctx.stroke();

  const colors = ["#d62828", "#ffffff", "#1256a0", "#ef7d00"];
  for (let index = 0; index < 14; index += 1) {
    const x = index * 40 - 12;
    const wave = Math.sin(index * 0.7 + state.time * 1.5) * 6;
    ctx.fillStyle = colors[index % colors.length];
    ctx.beginPath();
    ctx.moveTo(x, y + wave);
    ctx.lineTo(x + 14, y + 34 + wave);
    ctx.lineTo(x + 28, y + wave);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawCanalHouses() {
  const baseY = HEIGHT - GROUND_HEIGHT - 70;
  const palette = ["#c86b3c", "#204b7a", "#f4f1de", "#d1495b", "#3d5a80", "#b56576"];

  ctx.save();
  ctx.fillStyle = "rgba(255, 255, 255, 0.26)";
  ctx.fillRect(0, baseY + 48, WIDTH, 22);

  let x = -20;
  let index = 0;
  while (x < WIDTH + 40) {
    const width = 44 + (index % 3) * 8;
    const height = 90 + (index % 4) * 18;
    const color = palette[index % palette.length];
    const roofHeight = 16 + (index % 3) * 6;

    ctx.fillStyle = color;
    ctx.fillRect(x, baseY - height, width, height);

    ctx.beginPath();
    ctx.moveTo(x - 2, baseY - height);
    ctx.lineTo(x + width * 0.5, baseY - height - roofHeight);
    ctx.lineTo(x + width + 2, baseY - height);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "rgba(255, 248, 235, 0.9)";
    for (let row = 0; row < 4; row += 1) {
      for (let column = 0; column < 2; column += 1) {
        ctx.fillRect(x + 9 + column * 16, baseY - height + 12 + row * 18, 8, 12);
      }
    }

    x += width + 10;
    index += 1;
  }
  ctx.restore();
}

function drawWater() {
  const top = HEIGHT - GROUND_HEIGHT - 24;
  ctx.save();
  ctx.fillStyle = "rgba(68, 140, 181, 0.26)";
  ctx.fillRect(0, top, WIDTH, 34);
  ctx.strokeStyle = "rgba(255, 255, 255, 0.35)";
  ctx.lineWidth = 2;

  for (let y = top + 8; y < top + 32; y += 8) {
    ctx.beginPath();
    for (let x = -20; x <= WIDTH + 20; x += 24) {
      const wave = Math.sin((x + state.time * 130 + y) * 0.05) * 2.5;
      if (x === -20) {
        ctx.moveTo(x, y + wave);
      } else {
        ctx.lineTo(x, y + wave);
      }
    }
    ctx.stroke();
  }
  ctx.restore();
}

function drawGround() {
  const groundY = HEIGHT - GROUND_HEIGHT;
  const gradient = ctx.createLinearGradient(0, groundY, 0, HEIGHT);
  gradient.addColorStop(0, "#84c26d");
  gradient.addColorStop(1, "#498f43");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, groundY, WIDTH, GROUND_HEIGHT);

  ctx.fillStyle = "#6cb556";
  ctx.fillRect(0, groundY, WIDTH, 16);

  ctx.save();
  for (const tulip of state.tulips) {
    const y = groundY + 12;
    const bend = Math.sin(tulip.sway) * 3;
    ctx.strokeStyle = "#2d6a4f";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(tulip.x, y + 46);
    ctx.lineTo(tulip.x + bend, y + 46 - tulip.height);
    ctx.stroke();

    ctx.fillStyle = tulip.color;
    ctx.beginPath();
    ctx.moveTo(tulip.x + bend, y + 44 - tulip.height);
    ctx.quadraticCurveTo(tulip.x + bend - 7, y + 34 - tulip.height, tulip.x + bend, y + 24 - tulip.height);
    ctx.quadraticCurveTo(tulip.x + bend + 7, y + 34 - tulip.height, tulip.x + bend, y + 44 - tulip.height);
    ctx.fill();
  }
  ctx.restore();
}

function drawWindmills() {
  for (const windmill of state.windmills) {
    drawWindmillTower(windmill.x, windmill.gapTop, true, windmill.bladeAngle);
    drawWindmillTower(windmill.x, HEIGHT - GROUND_HEIGHT - windmill.gapBottom, false, windmill.bladeAngle);
  }
}

function drawWindmillTower(x, towerHeight, topSide, bladeAngle) {
  const towerX = x + 24;
  const towerWidth = 64;
  const taper = 14;
  const towerTop = topSide ? 0 : HEIGHT - GROUND_HEIGHT - towerHeight;
  const towerBottom = topSide ? towerHeight : HEIGHT - GROUND_HEIGHT;
  const hubY = topSide ? towerHeight - 16 : towerTop + 16;

  ctx.save();
  const towerGradient = ctx.createLinearGradient(towerX, towerTop, towerX + towerWidth, towerBottom);
  towerGradient.addColorStop(0, "#dbc7a3");
  towerGradient.addColorStop(0.5, "#b9935c");
  towerGradient.addColorStop(1, "#e9d6b4");

  ctx.fillStyle = towerGradient;
  ctx.beginPath();
  if (topSide) {
    ctx.moveTo(towerX + taper, towerTop);
    ctx.lineTo(towerX + towerWidth - taper, towerTop);
    ctx.lineTo(towerX + towerWidth, towerBottom);
    ctx.lineTo(towerX, towerBottom);
  } else {
    ctx.moveTo(towerX, towerTop);
    ctx.lineTo(towerX + towerWidth, towerTop);
    ctx.lineTo(towerX + towerWidth - taper, towerBottom);
    ctx.lineTo(towerX + taper, towerBottom);
  }
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = "rgba(82, 50, 25, 0.24)";
  ctx.lineWidth = 2;
  for (let offset = 12; offset < towerHeight; offset += 18) {
    const y = topSide ? towerBottom - offset : towerTop + offset;
    ctx.beginPath();
    ctx.moveTo(towerX + 8, y);
    ctx.lineTo(towerX + towerWidth - 8, y);
    ctx.stroke();
  }

  const roofDirection = topSide ? -1 : 1;
  ctx.fillStyle = "#6b3e26";
  ctx.beginPath();
  ctx.moveTo(towerX + 8, hubY - roofDirection * 8);
  ctx.lineTo(towerX + towerWidth * 0.5, hubY + roofDirection * 16);
  ctx.lineTo(towerX + towerWidth - 8, hubY - roofDirection * 8);
  ctx.closePath();
  ctx.fill();

  const hubX = x + 56;
  ctx.translate(hubX, hubY);
  ctx.rotate(bladeAngle);

  for (let blade = 0; blade < 4; blade += 1) {
    ctx.rotate(Math.PI / 2);
    ctx.fillStyle = "#f3e8d2";
    ctx.beginPath();
    ctx.moveTo(-6, -8);
    ctx.lineTo(40, -4);
    ctx.lineTo(52, 0);
    ctx.lineTo(40, 4);
    ctx.lineTo(-6, 8);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = "rgba(104, 72, 42, 0.28)";
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(44, 0);
    ctx.stroke();
  }

  ctx.fillStyle = "#7a4f2d";
  ctx.beginPath();
  ctx.arc(0, 0, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#d4b483";
  ctx.beginPath();
  ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawGoose() {
  const goose = state.goose;
  ctx.save();
  ctx.translate(goose.x, goose.y);
  ctx.rotate(goose.rotation);

  const bob = Math.sin(state.time * 12) * 1.2;
  const wingLift = goose.flapTime > 0 ? Math.sin((goose.flapTime / 0.28) * Math.PI) * 18 : Math.sin(state.time * 8) * 5;

  ctx.fillStyle = "#f8f7f2";
  ctx.beginPath();
  ctx.ellipse(0, bob, 26, 18, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.ellipse(-8, -2 - wingLift * 0.2, 14, 10 + wingLift * 0.1, -0.6, 0, Math.PI * 2);
  ctx.fillStyle = "#e9ecef";
  ctx.fill();

  ctx.beginPath();
  ctx.ellipse(14, -18, 10, 18, -0.15, 0, Math.PI * 2);
  ctx.fillStyle = "#f8f7f2";
  ctx.fill();

  ctx.strokeStyle = "#f8f7f2";
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(10, -6);
  ctx.quadraticCurveTo(24, -10, 26, -22);
  ctx.stroke();

  ctx.fillStyle = "#111827";
  ctx.beginPath();
  ctx.arc(16, -22, 2.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#ef7d00";
  ctx.beginPath();
  ctx.moveTo(22, -20);
  ctx.lineTo(38, -16);
  ctx.lineTo(24, -10);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#1256a0";
  ctx.fillRect(-3, 1, 12, 4);
  ctx.fillStyle = "#d62828";
  ctx.fillRect(9, 1, 12, 4);

  ctx.strokeStyle = "#ef7d00";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-8, 15);
  ctx.lineTo(-12, 24);
  ctx.moveTo(1, 15);
  ctx.lineTo(-1, 25);
  ctx.stroke();

  ctx.restore();
}

function drawParticles() {
  for (const particle of state.particles) {
    const alpha = particle.life / particle.maxLife;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(particle.x, particle.y);
    ctx.rotate(particle.angle);
    ctx.fillStyle = particle.color;

    if (particle.shard) {
      ctx.fillRect(-particle.size * 0.45, -particle.size * 0.14, particle.size * 0.9, particle.size * 0.28);
    } else {
      ctx.fillRect(-particle.size * 0.5, -particle.size * 0.5, particle.size, particle.size);
    }

    ctx.restore();
  }
}

function drawHud() {
  ctx.save();
  ctx.fillStyle = "rgba(255, 248, 235, 0.8)";
  ctx.strokeStyle = "rgba(16, 37, 66, 0.08)";
  ctx.lineWidth = 2;
  roundRect(ctx, 16, 16, 144, 66, 18);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#102542";
  ctx.font = "700 16px 'Avenir Next', 'Trebuchet MS', sans-serif";
  ctx.fillText("Score", 28, 40);
  ctx.font = "900 28px 'Avenir Next', 'Trebuchet MS', sans-serif";
  ctx.fillText(String(state.score), 28, 69);

  roundRect(ctx, WIDTH - 130, 16, 114, 66, 18);
  ctx.fillStyle = "rgba(255, 248, 235, 0.8)";
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#102542";
  ctx.font = "700 16px 'Avenir Next', 'Trebuchet MS', sans-serif";
  ctx.fillText("Best", WIDTH - 118, 40);
  ctx.font = "900 28px 'Avenir Next', 'Trebuchet MS', sans-serif";
  ctx.fillText(String(state.best), WIDTH - 118, 69);

  ctx.font = "800 14px 'Avenir Next', 'Trebuchet MS', sans-serif";
  ctx.fillStyle = "rgba(16, 37, 66, 0.74)";
  ctx.fillText("Space / Click / Tap", WIDTH * 0.5 - 72, HEIGHT - 20);
  ctx.restore();
}

function roundRect(context, x, y, width, height, radius) {
  context.beginPath();
  context.moveTo(x + radius, y);
  context.arcTo(x + width, y, x + width, y + height, radius);
  context.arcTo(x + width, y + height, x, y + height, radius);
  context.arcTo(x, y + height, x, y, radius);
  context.arcTo(x, y, x + width, y, radius);
  context.closePath();
}

function render() {
  ctx.save();
  const shakeX = state.shake > 0 ? (Math.random() - 0.5) * state.shake : 0;
  const shakeY = state.shake > 0 ? (Math.random() - 0.5) * state.shake : 0;
  ctx.translate(shakeX, shakeY);

  drawBackground();
  drawWindmills();
  drawGoose();
  drawParticles();
  drawHud();
  ctx.restore();

  if (state.flash > 0) {
    ctx.save();
    ctx.fillStyle = `rgba(255, 245, 220, ${state.flash * 0.5})`;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.restore();
  }
}

function tick(timestamp) {
  if (!state.lastTime) {
    state.lastTime = timestamp;
  }

  const delta = Math.min(0.033, (timestamp - state.lastTime) / 1000);
  state.lastTime = timestamp;

  update(delta);
  render();
  requestAnimationFrame(tick);
}

function bindEvents() {
  window.addEventListener("keydown", (event) => {
    if (event.code !== "Space") {
      return;
    }
    event.preventDefault();
    flap();
  });

  canvas.addEventListener("pointerdown", flap);
  overlay.addEventListener("pointerdown", (event) => {
    if (event.target === actionButton || overlay.classList.contains("hidden")) {
      return;
    }
    startRun();
  });
  actionButton.addEventListener("click", startRun);
}

bindEvents();
resetGame();
requestAnimationFrame(tick);
