const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const altitudeLabel = document.getElementById("altitude");
const headingLabel = document.getElementById("heading");

const tileSize = 48;
const mapSize = 30;
const heightScale = 12;
const halfTile = tileSize / 2;

const keys = new Set();

const palette = {
  water: "#1e4f8f",
  low: "#2e8bc9",
  mid: "#8e9f58",
  high: "#9bbf7d",
  rock: "#c7cfd8",
  shadow: "rgba(8, 10, 20, 0.35)",
};

const map = Array.from({ length: mapSize }, (_, y) =>
  Array.from({ length: mapSize }, (_, x) => {
    const ridge = Math.sin(x * 0.35) * 0.7 + Math.cos(y * 0.32) * 0.6;
    const basin = Math.sin((x + y) * 0.15) * 0.4;
    const noise = (Math.sin(x * 0.9 + y * 0.3) + Math.cos(y * 0.8)) * 0.2;
    const height = ridge + basin + noise;
    return Math.max(0, Math.round((height + 1.2) * 2));
  })
);

const player = {
  x: mapSize / 2 + 0.5,
  y: mapSize / 2 + 0.5,
  speed: 3.2,
  direction: 0,
};

const camera = { x: 0, y: 0 };

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function tileColor(height) {
  if (height <= 1) return palette.water;
  if (height <= 2) return palette.low;
  if (height <= 4) return palette.mid;
  if (height <= 6) return palette.high;
  return palette.rock;
}

function drawTile(x, y, height) {
  const screenX = x * tileSize - camera.x;
  const screenY = y * tileSize - camera.y;
  const elevation = height * heightScale;

  // Shadow
  ctx.fillStyle = palette.shadow;
  ctx.fillRect(screenX + 4, screenY + 4, tileSize, tileSize);

  // Sides for elevation
  if (height > 0) {
    ctx.fillStyle = "rgba(6, 12, 30, 0.45)";
    ctx.fillRect(screenX, screenY + tileSize - elevation, tileSize, elevation);

    ctx.fillStyle = "rgba(255, 255, 255, 0.05)";
    ctx.fillRect(screenX, screenY + tileSize - elevation, tileSize, 6);
  }

  // Top face
  ctx.fillStyle = tileColor(height);
  ctx.fillRect(screenX, screenY - elevation, tileSize, tileSize);

  ctx.strokeStyle = "rgba(255, 255, 255, 0.06)";
  ctx.strokeRect(screenX, screenY - elevation, tileSize, tileSize);
}

function drawPlayer() {
  const px = player.x * tileSize - camera.x;
  const py = player.y * tileSize - camera.y;
  const height = getHeight(player.x, player.y) * heightScale;

  ctx.fillStyle = "rgba(0,0,0,0.35)";
  ctx.beginPath();
  ctx.ellipse(px, py + halfTile - height + 10, 14, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#5ee7ff";
  ctx.beginPath();
  ctx.ellipse(px, py - height, 10, 14, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "rgba(255,255,255,0.6)";
  ctx.beginPath();
  ctx.moveTo(px, py - height);
  ctx.lineTo(
    px + Math.sin(player.direction) * 18,
    py - height - Math.cos(player.direction) * 18
  );
  ctx.stroke();
}

function getHeight(x, y) {
  const gridX = clamp(Math.floor(x), 0, mapSize - 1);
  const gridY = clamp(Math.floor(y), 0, mapSize - 1);
  return map[gridY][gridX];
}

function update(dt) {
  let velocityX = 0;
  let velocityY = 0;

  if (keys.has("ArrowUp") || keys.has("w")) velocityY -= 1;
  if (keys.has("ArrowDown") || keys.has("s")) velocityY += 1;
  if (keys.has("ArrowLeft") || keys.has("a")) velocityX -= 1;
  if (keys.has("ArrowRight") || keys.has("d")) velocityX += 1;

  const magnitude = Math.hypot(velocityX, velocityY) || 1;
  velocityX /= magnitude;
  velocityY /= magnitude;

  const terrainHeight = getHeight(player.x, player.y);
  const speedFactor = terrainHeight <= 1 ? 0.7 : 1;
  const sprint = keys.has("Shift") ? 1.5 : 1;
  const speed = player.speed * speedFactor * sprint;

  player.x = clamp(player.x + velocityX * speed * dt, 0.5, mapSize - 0.5);
  player.y = clamp(player.y + velocityY * speed * dt, 0.5, mapSize - 0.5);

  if (velocityX || velocityY) {
    player.direction = Math.atan2(velocityX, -velocityY);
  }

  camera.x = clamp(
    player.x * tileSize - canvas.width / 2,
    0,
    mapSize * tileSize - canvas.width
  );
  camera.y = clamp(
    player.y * tileSize - canvas.height / 2,
    0,
    mapSize * tileSize - canvas.height
  );

  altitudeLabel.textContent = `${terrainHeight * 12}m`;
  headingLabel.textContent = headingFromAngle(player.direction);
}

function headingFromAngle(angle) {
  const directions = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  const index = Math.round(((angle + Math.PI) / (Math.PI * 2)) * directions.length) % directions.length;
  return directions[index];
}

function render() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#0b1120";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const startX = Math.floor(camera.x / tileSize);
  const startY = Math.floor(camera.y / tileSize);
  const endX = Math.ceil((camera.x + canvas.width) / tileSize);
  const endY = Math.ceil((camera.y + canvas.height) / tileSize);

  for (let y = startY; y < endY; y += 1) {
    for (let x = startX; x < endX; x += 1) {
      if (x < 0 || y < 0 || x >= mapSize || y >= mapSize) continue;
      drawTile(x, y, map[y][x]);
    }
  }

  drawPlayer();

  ctx.strokeStyle = "rgba(94, 231, 255, 0.4)";
  ctx.lineWidth = 2;
  ctx.strokeRect(8, 8, canvas.width - 16, canvas.height - 16);
}

let lastTime = performance.now();
function loop(time) {
  const dt = Math.min(0.05, (time - lastTime) / 1000);
  lastTime = time;
  update(dt);
  render();
  requestAnimationFrame(loop);
}

window.addEventListener("keydown", (event) => {
  keys.add(event.key.toLowerCase());
  keys.add(event.key);
});

window.addEventListener("keyup", (event) => {
  keys.delete(event.key.toLowerCase());
  keys.delete(event.key);
});

requestAnimationFrame(loop);
