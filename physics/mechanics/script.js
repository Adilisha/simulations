const canvas = document.getElementById("simulation");
const ctx = canvas.getContext("2d");
const angleInput = document.getElementById("angle");
const massInput = document.getElementById("mass");
const frictionInput = document.getElementById("friction");
const toggleButton = document.getElementById("toggle");
const themeButton = document.getElementById("theme-toggle");
const gravity = 9.81;
let running = false;
let elapsed = 0;
let lastFrame = 0;
let distanceDown = 0;
let speed = 0;
let geometry = null;

function model() {
  const theta = Number(angleInput.value) * Math.PI / 180;
  const mass = Number(massInput.value);
  const mu = Number(frictionInput.value);
  const downhill = gravity * Math.sin(theta);
  const frictionLimit = mu * gravity * Math.cos(theta);
  const moving = downhill > frictionLimit + 1e-8;
  const acceleration = moving ? downhill - frictionLimit : 0;
  return { theta, mass, mu, downhill, frictionLimit, moving, acceleration };
}

function updateReadings() {
  const data = model();
  document.getElementById("angle-value").value = `${angleInput.value}°`;
  document.getElementById("mass-value").value = `${Number(massInput.value).toFixed(1)} kg`;
  document.getElementById("friction-value").value = Number(frictionInput.value).toFixed(2);
  document.getElementById("acceleration-readout").textContent = `${data.acceleration.toFixed(2)} m/s²`;
  document.getElementById("speed-readout").textContent = `${speed.toFixed(2)} m/s`;
  document.getElementById("force-readout").textContent = `${(data.mass * data.acceleration).toFixed(2)} N`;
  document.getElementById("state-readout").textContent = data.moving ? (speed > 0.02 ? "Sliding" : "Ready") : "At rest";
}

function resizeCanvas() {
  const rect = canvas.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(rect.width * dpr);
  canvas.height = Math.round(rect.height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  draw();
}

function arrow(x1, y1, x2, y2, color, label) {
  ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  const a = Math.atan2(y2 - y1, x2 - x1);
  ctx.beginPath(); ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - 9 * Math.cos(a - .45), y2 - 9 * Math.sin(a - .45));
  ctx.lineTo(x2 - 9 * Math.cos(a + .45), y2 - 9 * Math.sin(a + .45)); ctx.closePath(); ctx.fill();
  ctx.font = "600 12px Segoe UI, sans-serif"; ctx.fillText(label, x2 + 7, y2 - 5);
}

function draw() {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (!w || !h) return;
  const data = model();
  const styles = getComputedStyle(document.documentElement);
  const rampColor = styles.getPropertyValue("--ramp").trim();
  const rampLength = Math.min(w * .72, h * .62 / Math.tan(data.theta));
  const baseX = (w - rampLength) / 2;
  const baseY = h * .82;
  const rise = rampLength * Math.tan(data.theta);
  const topX = baseX + rampLength, topY = baseY - rise;
  geometry = { baseX, baseY, topX, topY, length: Math.hypot(rampLength, rise) };
  ctx.clearRect(0, 0, w, h);
  ctx.strokeStyle = styles.getPropertyValue("--divider").trim(); ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(0, baseY + 2); ctx.lineTo(w, baseY + 2); ctx.stroke();
  ctx.fillStyle = styles.getPropertyValue("--canvas").trim();
  ctx.beginPath(); ctx.moveTo(baseX, baseY); ctx.lineTo(topX, topY); ctx.lineTo(topX, baseY); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = rampColor; ctx.lineWidth = 8; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(baseX - 10, baseY); ctx.lineTo(topX + 9, topY); ctx.stroke();
  ctx.strokeStyle = styles.getPropertyValue("--divider").trim(); ctx.lineWidth = 3;
  for (let x = baseX + 25; x < topX - 12; x += 38) {
    const y = baseY - (x - baseX) * Math.tan(data.theta);
    ctx.beginPath(); ctx.moveTo(x, y + 7); ctx.lineTo(x + 15, baseY); ctx.stroke();
  }
  const unitX = Math.cos(data.theta), unitY = -Math.sin(data.theta);
  const progress = Math.min(distanceDown / Math.max(geometry.length * .72, 1), .82);
  const centerX = topX - progress * geometry.length * unitX;
  const centerY = topY + progress * geometry.length * Math.sin(data.theta) - 25;
  ctx.save();
  ctx.translate(centerX, centerY);
  ctx.rotate(-data.theta);
  ctx.fillStyle = styles.getPropertyValue("--block").trim();
  ctx.strokeStyle = styles.getPropertyValue("--accent").trim();
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(-29, -23, 58, 46, 8); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#fff"; ctx.font = "700 13px Segoe UI, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(`${data.mass.toFixed(1)} kg`, 0, 0);
  ctx.restore();
  const forceX = centerX - 38 * unitX, forceY = centerY - 38 * unitY;
  const forceScale = 4;
  arrow(forceX, forceY, forceX - Math.min(data.downhill * forceScale, 74) * unitX, forceY - Math.min(data.downhill * forceScale, 74) * unitY, styles.getPropertyValue("--gravity").trim(), "mg sin θ");
  const friction = data.moving ? data.frictionLimit : data.downhill;
  if (friction > 0) arrow(forceX + 10, forceY - 18, forceX + 10 + Math.min(friction * forceScale, 60) * unitX, forceY - 18 + Math.min(friction * forceScale, 60) * unitY, styles.getPropertyValue("--friction").trim(), "friction");
  const normalX = centerX + 30 * Math.sin(data.theta), normalY = centerY - 30 * Math.cos(data.theta);
  const normalLength = Math.min(gravity * Math.cos(data.theta) * forceScale, 68);
  arrow(normalX, normalY, normalX + normalLength * Math.sin(data.theta), normalY - normalLength * Math.cos(data.theta), styles.getPropertyValue("--normal").trim(), "mg cos θ");
  ctx.fillStyle = styles.getPropertyValue("--muted").trim();
  ctx.font = "600 13px Segoe UI, sans-serif"; ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
  ctx.fillText(`${angleInput.value}°`, Math.max(12, baseX - 2), baseY - 10);
  if (data.moving && speed < .01) {
    ctx.fillText("Press Start to release", 18, 28);
  }
}

function frame(timestamp) {
  const dt = lastFrame ? Math.min((timestamp - lastFrame) / 1000, .04) : 0;
  lastFrame = timestamp;
  if (running) {
    const data = model();
    if (data.moving) {
      speed += data.acceleration * dt;
      distanceDown += speed * dt;
      if (geometry && distanceDown >= geometry.length * .72) {
        distanceDown = geometry.length * .72;
        speed = 0;
        running = false;
        toggleButton.textContent = "Start";
      }
    } else {
      speed = 0;
    }
    updateReadings();
  }
  draw();
  requestAnimationFrame(frame);
}

function reset() {
  angleInput.value = 25; massInput.value = 2; frictionInput.value = .3;
  running = false; speed = 0; distanceDown = 0;
  toggleButton.textContent = "Start";
  updateReadings(); draw();
}

for (const input of [angleInput, massInput, frictionInput]) {
  input.addEventListener("input", () => { speed = 0; distanceDown = 0; updateReadings(); draw(); });
}
toggleButton.addEventListener("click", () => {
  if (!running && model().moving && geometry && distanceDown >= geometry.length * .72) distanceDown = 0;
  running = !running;
  toggleButton.textContent = running ? "Pause" : "Start";
});
document.getElementById("reset").addEventListener("click", reset);
themeButton.addEventListener("click", () => {
  const dark = document.documentElement.dataset.theme !== "dark";
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  themeButton.textContent = dark ? "Use light theme" : "Use dark theme";
  themeButton.setAttribute("aria-pressed", String(dark));
  resizeCanvas();
});
window.addEventListener("resize", resizeCanvas);
updateReadings(); resizeCanvas(); requestAnimationFrame(frame);
