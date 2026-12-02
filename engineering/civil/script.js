const canvas = document.getElementById("simulation");
const ctx = canvas.getContext("2d");
const inputs = ["load", "position", "span"].map(id => document.getElementById(id));
const toggleButton = document.getElementById("toggle");
const themeButton = document.getElementById("theme-toggle");
let running = false;
let lastFrame = 0;
let elapsed = 0;

function model() {
  const P = Number(inputs[0].value);
  const L = Number(inputs[2].value);
  const a = L * Number(inputs[1].value) / 100;
  return { P, L, a, left: P * (L - a) / L, right: P * a / L, moment: P * a * (L - a) / L };
}

function updateReadings() {
  const { P, L, a, left, right, moment } = model();
  document.getElementById("load-value").value = `${P} kN`;
  document.getElementById("position-value").value = `${inputs[1].value}% of span`;
  document.getElementById("span-value").value = `${L} m`;
  document.getElementById("left-readout").textContent = `${left.toFixed(1)} kN`;
  document.getElementById("right-readout").textContent = `${right.toFixed(1)} kN`;
  document.getElementById("moment-readout").textContent = `${moment.toFixed(1)} kN·m`;
  document.getElementById("location-readout").textContent = `${a.toFixed(1)} m`;
}

function resizeCanvas() {
  const rect = canvas.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(rect.width * dpr);
  canvas.height = Math.round(rect.height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  draw();
}

function drawArrow(x, y, length, color, label, direction = 1) {
  const endY = y + length * direction;
  ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, endY); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x, endY); ctx.lineTo(x - 5, endY - 8 * direction); ctx.lineTo(x + 5, endY - 8 * direction); ctx.closePath(); ctx.fill();
  ctx.font = "600 12px Segoe UI, sans-serif"; ctx.textAlign = "center"; ctx.fillText(label, x, endY + (direction > 0 ? 17 : -8));
}

function draw() {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (!w || !h) return;
  const css = getComputedStyle(document.documentElement);
  const color = name => css.getPropertyValue(name).trim();
  const { P, L, a, left, right, moment } = model();
  const x1 = w * .12, x2 = w * .88, span = x2 - x1;
  const loadX = x1 + span * a / L;
  const beamY = h * .42;
  const bend = Math.min(moment / 260, 1) * Math.min(h * .09, 34);
  const norm = Math.max(P * L / 4, 1);
  ctx.clearRect(0, 0, w, h);
  ctx.lineCap = "round";

  ctx.strokeStyle = color("--divider"); ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(x1, beamY + 45); ctx.lineTo(x2, beamY + 45); ctx.stroke();
  ctx.fillStyle = color("--beam"); ctx.beginPath(); ctx.moveTo(x1, beamY + 12); ctx.lineTo(x1 + 16, beamY + 43); ctx.lineTo(x1 - 16, beamY + 43); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(x2, beamY + 12); ctx.lineTo(x2 + 16, beamY + 43); ctx.lineTo(x2 - 16, beamY + 43); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = color("--beam"); ctx.lineWidth = 10;
  ctx.beginPath();
  for (let i = 0; i <= 50; i++) {
    const t = i / 50, x = x1 + t * span;
    const shape = Math.max(0, 1 - Math.abs(t - a / L) / Math.max(a / L, 1 - a / L));
    const y = beamY + bend * shape;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();

  const boxW = Math.min(42, span * .1), boxY = beamY - 58;
  ctx.fillStyle = color("--load"); ctx.strokeStyle = color("--load");
  ctx.beginPath(); ctx.roundRect(loadX - boxW / 2, boxY, boxW, 28, 5); ctx.fill();
  ctx.fillStyle = color("--page"); ctx.font = "700 12px Segoe UI, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(`${P} kN`, loadX, boxY + 14);
  drawArrow(loadX, boxY - 5, 23, color("--load"), "P", 1);
  drawArrow(x1, beamY + 98, 36 + left / Math.max(P, 1) * 8, color("--reaction"), `Rₗ ${left.toFixed(0)}`, -1);
  drawArrow(x2, beamY + 98, 36 + right / Math.max(P, 1) * 8, color("--reaction"), `Rᵣ ${right.toFixed(0)}`, -1);

  const diagramY = h * .68, momentHeight = Math.max(4, Math.min(h * .14, moment / norm * h * .14));
  ctx.strokeStyle = color("--divider"); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x1, diagramY); ctx.lineTo(x2, diagramY); ctx.stroke();
  ctx.fillStyle = color("--moment"); ctx.globalAlpha = .22; ctx.beginPath(); ctx.moveTo(x1, diagramY);
  for (let i = 0; i <= 50; i++) {
    const t = i / 50, m = t <= a / L ? left * L * t : right * L * (1 - t);
    ctx.lineTo(x1 + t * span, diagramY + momentHeight * m / Math.max(moment, 1));
  }
  ctx.lineTo(x2, diagramY); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1;
  ctx.strokeStyle = color("--moment"); ctx.lineWidth = 3; ctx.beginPath();
  ctx.moveTo(x1, diagramY);
  for (let i = 0; i <= 50; i++) {
    const t = i / 50, m = t <= a / L ? left * L * t : right * L * (1 - t);
    ctx.lineTo(x1 + t * span, diagramY + momentHeight * m / Math.max(moment, 1));
  }
  ctx.stroke();
  ctx.fillStyle = color("--muted"); ctx.font = "600 12px Segoe UI, sans-serif"; ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
  ctx.fillText("Bending moment diagram", x1, diagramY - 13);
  ctx.fillText("0", x1 - 3, diagramY + 23); ctx.textAlign = "right"; ctx.fillText("0", x2 + 3, diagramY + 23);
  ctx.textAlign = "center"; ctx.fillStyle = color("--moment"); ctx.fillText(`${moment.toFixed(1)} kN·m`, loadX, diagramY + momentHeight + 20);
}

function frame(timestamp) {
  const dt = lastFrame ? Math.min((timestamp - lastFrame) / 1000, .05) : 0;
  lastFrame = timestamp;
  if (running) {
    elapsed += dt * .12;
    const t = (Math.sin(elapsed) + 1) / 2;
    inputs[1].value = String(Math.round(5 + t * 90));
    updateReadings();
  }
  draw();
  requestAnimationFrame(frame);
}

function reset() {
  inputs[0].value = 20; inputs[1].value = 50; inputs[2].value = 20;
  running = false; elapsed = 0; toggleButton.textContent = "Start"; updateReadings(); draw();
}
inputs.forEach(input => input.addEventListener("input", () => { updateReadings(); draw(); }));
toggleButton.addEventListener("click", () => { running = !running; toggleButton.textContent = running ? "Pause" : "Start"; });
document.getElementById("reset").addEventListener("click", reset);
themeButton.addEventListener("click", () => {
  const light = document.documentElement.dataset.theme !== "light";
  document.documentElement.dataset.theme = light ? "light" : "dark";
  themeButton.textContent = light ? "Use dark theme" : "Use light theme";
  themeButton.setAttribute("aria-pressed", String(!light)); resizeCanvas();
});
window.addEventListener("resize", resizeCanvas);
updateReadings(); resizeCanvas(); requestAnimationFrame(frame);
