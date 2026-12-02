const canvas = document.getElementById("simulation");
const ctx = canvas.getContext("2d");
const topology = document.getElementById("topology");
const voltage = document.getElementById("voltage");
const r1 = document.getElementById("resistance-1");
const r2 = document.getElementById("resistance-2");
const internal = document.getElementById("internal");
const toggleButton = document.getElementById("toggle");
const themeButton = document.getElementById("theme-toggle");
let running = false;
let lastFrame = 0;
let phase = 0;

function model() {
  const a = Number(r1.value), b = Number(r2.value), v = Number(voltage.value), r = Number(internal.value);
  const load = topology.value === "series" ? a + b : a * b / (a + b);
  const current = v / (load + r);
  const loadPower = current * current * load;
  const lossPower = current * current * r;
  return { a, b, v, r, load, current, loadPower, lossPower, efficiency: loadPower + lossPower ? loadPower / (loadPower + lossPower) : 1 };
}

function updateReadings() {
  const d = model();
  document.getElementById("diagram-title").textContent = `${topology.value[0].toUpperCase()}${topology.value.slice(1)} circuit`;
  document.getElementById("voltage-value").value = `${d.v} V`;
  document.getElementById("resistance-1-value").value = `${d.a} Ω`;
  document.getElementById("resistance-2-value").value = `${d.b} Ω`;
  document.getElementById("internal-value").value = `${d.r.toFixed(1)} Ω`;
  document.getElementById("load-readout").textContent = `${d.load.toFixed(1)} Ω`;
  document.getElementById("current-readout").textContent = `${d.current.toFixed(2)} A`;
  document.getElementById("load-power-readout").textContent = `${d.loadPower.toFixed(2)} W`;
  document.getElementById("loss-readout").textContent = `${d.lossPower.toFixed(2)} W`;
  document.getElementById("input-power-readout").textContent = `${(d.loadPower + d.lossPower).toFixed(2)} W`;
  document.getElementById("efficiency-readout").textContent = `${(d.efficiency * 100).toFixed(1)}%`;
  document.getElementById("useful-bar").style.width = `${d.efficiency * 100}%`;
  document.getElementById("loss-bar").style.width = `${(1 - d.efficiency) * 100}%`;
  document.querySelector(".power-bar").setAttribute("aria-label", `Useful power ${(d.efficiency * 100).toFixed(1)} percent; internal loss ${((1 - d.efficiency) * 100).toFixed(1)} percent`);
}

function resizeCanvas() {
  const rect = canvas.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(rect.width * dpr); canvas.height = Math.round(rect.height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0); draw();
}

function drawResistor(x1, y1, x2, y2, label, color) {
  const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len;
  const nx = -uy, ny = ux, body = Math.min(54, len * .48), half = body / 2;
  const cx = (x1 + x2) / 2, cy = (y1 + y2) / 2;
  ctx.strokeStyle = color; ctx.lineWidth = 3; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(cx - ux * half, cy - uy * half); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx + ux * half, cy + uy * half); ctx.lineTo(x2, y2); ctx.stroke();
  ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue("--canvas").trim();
  ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.save(); ctx.translate(cx, cy); ctx.rotate(Math.atan2(dy, dx));
  ctx.beginPath(); ctx.roundRect(-body / 2, -12, body, 24, 5); ctx.fill(); ctx.stroke(); ctx.restore();
  ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue("--text").trim();
  ctx.font = "600 12px Segoe UI, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(label, cx + nx * 24, cy + ny * 24);
}

function drawDots(points, color, offset, spacing = 42) {
  const segments = [];
  let total = 0;
  for (let i = 1; i < points.length; i++) {
    const len = Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
    segments.push({ from: points[i - 1], to: points[i], len, start: total }); total += len;
  }
  for (let d = (offset % spacing + spacing) % spacing; d < total; d += spacing) {
    const seg = segments.find(s => d <= s.start + s.len);
    if (!seg) continue;
    const t = (d - seg.start) / seg.len;
    ctx.fillStyle = color; ctx.beginPath(); ctx.arc(seg.from.x + (seg.to.x - seg.from.x) * t, seg.from.y + (seg.to.y - seg.from.y) * t, 3.5, 0, Math.PI * 2); ctx.fill();
  }
}

function draw() {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (!w || !h) return;
  const css = getComputedStyle(document.documentElement), color = name => css.getPropertyValue(name).trim();
  const d = model(), left = w * .18, right = w * .82, top = h * .27, bottom = h * .73;
  ctx.clearRect(0, 0, w, h); ctx.lineCap = "round"; ctx.lineJoin = "round";
  ctx.strokeStyle = color("--wire"); ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(left, top); ctx.lineTo(right, top); ctx.lineTo(right, bottom); ctx.lineTo(left, bottom); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(left, top); ctx.lineTo(left, h * .43); ctx.moveTo(left, h * .57); ctx.lineTo(left, bottom); ctx.stroke();
  ctx.strokeStyle = color("--battery"); ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(left - 12, h * .43); ctx.lineTo(left + 12, h * .43); ctx.moveTo(left - 7, h * .57); ctx.lineTo(left + 7, h * .57); ctx.stroke();
  ctx.fillStyle = color("--text"); ctx.font = "700 13px Segoe UI, sans-serif"; ctx.textAlign = "left";
  ctx.fillText("+", left - 28, h * .42); ctx.fillText("−", left - 27, h * .59);
  ctx.textAlign = "center"; ctx.fillStyle = color("--battery"); ctx.fillText(`${d.v} V source · r = ${d.r.toFixed(1)} Ω`, left, h * .84);

  if (topology.value === "series") {
    drawResistor(w * .39, top, w * .51, top, `R₁ ${d.a} Ω`, color("--resistor"));
    drawResistor(w * .61, top, w * .73, top, `R₂ ${d.b} Ω`, color("--resistor"));
    drawDots([{ x: left, y: top }, { x: right, y: top }, { x: right, y: bottom }, { x: left, y: bottom }, { x: left, y: top }], color("--charge"), phase);
  } else {
    const branch1 = w * .44, branch2 = w * .65;
    ctx.strokeStyle = color("--wire"); ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(branch1, top); ctx.lineTo(branch2, top); ctx.moveTo(branch1, bottom); ctx.lineTo(branch2, bottom); ctx.stroke();
    drawResistor(branch1, top, branch1, bottom, `R₁ ${d.a} Ω`, color("--resistor"));
    drawResistor(branch2, top, branch2, bottom, `R₂ ${d.b} Ω`, color("--resistor"));
    drawDots([{ x: left, y: top }, { x: right, y: top }, { x: right, y: bottom }, { x: left, y: bottom }, { x: left, y: top }], color("--charge"), phase);
    drawDots([{ x: branch1, y: top }, { x: branch1, y: bottom }], color("--charge"), phase, 32);
    drawDots([{ x: branch2, y: top }, { x: branch2, y: bottom }], color("--charge"), phase + 12, 32);
  }
  ctx.fillStyle = color("--muted"); ctx.font = "600 13px Segoe UI, sans-serif"; ctx.textAlign = "center";
  ctx.fillText(`I = ${d.current.toFixed(2)} A`, w * .5, h * .15);
}

function frame(timestamp) {
  const dt = lastFrame ? Math.min((timestamp - lastFrame) / 1000, .05) : 0;
  lastFrame = timestamp;
  if (running) phase += dt * (80 + model().current * 100);
  draw(); requestAnimationFrame(frame);
}
function reset() {
  topology.value = "series"; voltage.value = 12; r1.value = 12; r2.value = 18; internal.value = 1;
  running = false; phase = 0; toggleButton.textContent = "Start"; updateReadings(); draw();
}
[topology, voltage, r1, r2, internal].forEach(input => input.addEventListener("input", () => { updateReadings(); draw(); }));
toggleButton.addEventListener("click", () => { running = !running; toggleButton.textContent = running ? "Pause" : "Start"; });
document.getElementById("reset").addEventListener("click", reset);
themeButton.addEventListener("click", () => {
  const light = document.documentElement.dataset.theme !== "light";
  document.documentElement.dataset.theme = light ? "light" : "dark"; themeButton.textContent = light ? "Use dark theme" : "Use light theme";
  themeButton.setAttribute("aria-pressed", String(!light)); resizeCanvas();
});
window.addEventListener("resize", resizeCanvas);
updateReadings(); resizeCanvas(); requestAnimationFrame(frame);
