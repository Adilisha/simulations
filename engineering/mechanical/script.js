const canvas = document.getElementById("simulation");
const ctx = canvas.getContext("2d");
const machine = document.getElementById("machine");
const arm = document.getElementById("arm");
const strands = document.getElementById("strands");
const mass = document.getElementById("mass");
const efficiency = document.getElementById("efficiency");
const toggleButton = document.getElementById("toggle");
const themeButton = document.getElementById("theme-toggle");
let running = false;
let lastFrame = 0;
let lift = 0;

function model() {
  const ima = machine.value === "lever" ? Number(arm.value) : Number(strands.value);
  const loadForce = Number(mass.value) * 9.81;
  const eta = Number(efficiency.value) / 100;
  return { ima, loadForce, eta, effort: loadForce / (ima * eta), inputDistance: ima };
}

function updateReadings() {
  const d = model();
  document.getElementById("diagram-title").textContent = machine.value === "lever" ? "Lever" : "Block and tackle";
  document.getElementById("lever-control").hidden = machine.value !== "lever";
  document.getElementById("pulley-control").hidden = machine.value !== "pulley";
  document.getElementById("arm-value").value = `${Number(arm.value).toFixed(1)}×`;
  document.getElementById("strands-value").value = strands.value;
  document.getElementById("mass-value").value = `${mass.value} kg`;
  document.getElementById("efficiency-value").value = `${efficiency.value}%`;
  document.getElementById("ma-readout").textContent = `${d.ima.toFixed(1)}×`;
  document.getElementById("load-readout").textContent = `${d.loadForce.toFixed(0)} N`;
  document.getElementById("effort-readout").textContent = `${d.effort.toFixed(1)} N`;
  document.getElementById("distance-readout").textContent = `${d.inputDistance.toFixed(2)} m`;
}

function resizeCanvas() {
  const rect = canvas.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(rect.width * dpr); canvas.height = Math.round(rect.height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0); draw();
}

function arrow(x1, y1, x2, y2, color, label) {
  ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  const angle = Math.atan2(y2 - y1, x2 - x1);
  ctx.beginPath(); ctx.moveTo(x2, y2); ctx.lineTo(x2 - 9 * Math.cos(angle - .45), y2 - 9 * Math.sin(angle - .45)); ctx.lineTo(x2 - 9 * Math.cos(angle + .45), y2 - 9 * Math.sin(angle + .45)); ctx.closePath(); ctx.fill();
  ctx.font = "600 12px Segoe UI, sans-serif"; ctx.textAlign = "center"; ctx.fillText(label, x2, y2 + (y2 < y1 ? -10 : 18));
}

function drawLoad(x, y, color, label) {
  ctx.fillStyle = color; ctx.strokeStyle = color;
  ctx.beginPath(); ctx.moveTo(x - 9, y - 10); ctx.lineTo(x + 9, y - 10); ctx.lineTo(x, y + 2); ctx.closePath(); ctx.fill();
  ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue("--canvas").trim();
  ctx.beginPath(); ctx.roundRect(x - 27, y + 3, 54, 38, 6); ctx.fill();
  ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = color; ctx.font = "700 11px Segoe UI, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(label, x, y + 22);
}

function drawLever(w, h, color) {
  const left = w * .19, right = w * .85, groundY = h * .84;
  const d = model(), pivotX = left + (right - left) / (d.ima + 1), pivotY = h * .60 - 5;
  const effortDrop = lift * Math.min(h * .1, 40), loadRise = effortDrop / d.ima;
  const leftY = pivotY - loadRise, rightY = pivotY + effortDrop;
  ctx.strokeStyle = color("--machine"); ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(w * .08, groundY); ctx.lineTo(w * .92, groundY); ctx.stroke();
  ctx.fillStyle = color("--machine"); ctx.beginPath(); ctx.moveTo(pivotX, pivotY + 8); ctx.lineTo(pivotX - 18, pivotY + 42); ctx.lineTo(pivotX + 18, pivotY + 42); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = color("--machine"); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(pivotX, pivotY + 42); ctx.lineTo(pivotX, groundY); ctx.stroke();
  ctx.strokeStyle = color("--machine"); ctx.lineWidth = 9; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(left, leftY); ctx.lineTo(right, rightY); ctx.stroke();
  const loadY = leftY + 17;
  ctx.strokeStyle = color("--output-force"); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(left, loadY - 3); ctx.lineTo(left, loadY + 12); ctx.stroke();
  drawLoad(left, loadY + 10, color("--output-force"), `${mass.value} kg`);
  const effortX = right - 3, effortY = rightY;
  arrow(effortX, effortY - 24, effortX, effortY + 28, color("--input"), `${d.effort.toFixed(0)} N effort`);
  ctx.fillStyle = color("--muted"); ctx.font = "600 12px Segoe UI, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";
  ctx.fillText("Load arm 1×", (left + pivotX) / 2, groundY + 18);
  ctx.fillText(`Effort arm ${d.ima.toFixed(1)}×`, (pivotX + right) / 2, groundY + 18);
}

function drawPulley(w, h, color) {
  const n = Number(strands.value), top = h * .22, bottom = h * (.70 - lift * .28);
  const center = w * .52, width = Math.min(w * .62, 380), x1 = center - width / 2, x2 = center + width / 2;
  const gap = width / (n + 1), blockTop = bottom - 19, radius = Math.max(12, Math.min(20, width / (n * 2.2)));
  ctx.strokeStyle = color("--machine"); ctx.lineWidth = 7; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(x1 - 20, top); ctx.lineTo(x2 + 20, top); ctx.stroke();
  ctx.strokeStyle = color("--machine"); ctx.lineWidth = 2.5;
  for (let i = 0; i < n; i++) {
    const x = x1 + gap * (i + 1);
    ctx.beginPath(); ctx.moveTo(x, top + 8); ctx.lineTo(x, blockTop); ctx.stroke();
  }
  ctx.fillStyle = color("--canvas"); ctx.strokeStyle = color("--machine"); ctx.lineWidth = 3;
  for (let i = 0; i < n; i++) {
    const x = x1 + gap * (i + 1);
    ctx.beginPath(); ctx.arc(x, top + 17, radius, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(x, bottom, radius, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  ctx.fillStyle = color("--machine"); ctx.fillRect(x1, top + 27, width, 10);
  ctx.fillRect(x1 + width * .13, blockTop + 14, width * .74, 12);
  const loadX = center, loadY = blockTop + 24;
  drawLoad(loadX, loadY, color("--output-force"), `${mass.value} kg`);
  const effortX = x2 + 24;
  ctx.strokeStyle = color("--input"); ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(effortX, top + 17); ctx.lineTo(effortX, h * .57); ctx.stroke();
  arrow(effortX, h * .46, effortX, h * .64, color("--input"), `${model().effort.toFixed(0)} N effort`);
  ctx.fillStyle = color("--muted"); ctx.font = "600 12px Segoe UI, sans-serif"; ctx.textAlign = "center";
  ctx.fillText(`${n} supporting strands · IMA ${n}×`, center, h * .88);
}

function draw() {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (!w || !h) return;
  const css = getComputedStyle(document.documentElement), color = name => css.getPropertyValue(name).trim();
  ctx.clearRect(0, 0, w, h);
  if (machine.value === "lever") drawLever(w, h, color); else drawPulley(w, h, color);
}

function frame(timestamp) {
  const dt = lastFrame ? Math.min((timestamp - lastFrame) / 1000, .05) : 0;
  lastFrame = timestamp;
  if (running) {
    lift = Math.min(1, lift + dt * .16);
    if (lift >= 1) { running = false; toggleButton.textContent = "Start"; }
  }
  draw(); requestAnimationFrame(frame);
}
function reset() {
  machine.value = "lever"; arm.value = 3; strands.value = 4; mass.value = 20; efficiency.value = 80;
  running = false; lift = 0; toggleButton.textContent = "Start"; updateReadings(); draw();
}
[machine, arm, strands, mass, efficiency].forEach(input => input.addEventListener("input", () => { updateReadings(); draw(); }));
toggleButton.addEventListener("click", () => {
  if (lift >= 1) lift = 0;
  running = !running; toggleButton.textContent = running ? "Pause" : "Start";
});
document.getElementById("reset").addEventListener("click", reset);
themeButton.addEventListener("click", () => {
  const light = document.documentElement.dataset.theme !== "light";
  document.documentElement.dataset.theme = light ? "light" : "dark"; themeButton.textContent = light ? "Use dark theme" : "Use light theme";
  themeButton.setAttribute("aria-pressed", String(!light)); resizeCanvas();
});
window.addEventListener("resize", resizeCanvas);
updateReadings(); resizeCanvas(); requestAnimationFrame(frame);
