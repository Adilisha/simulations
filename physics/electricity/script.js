const canvas = document.getElementById("simulation");
const ctx = canvas.getContext("2d");
const topology = document.getElementById("topology");
const voltage = document.getElementById("voltage");
const resistor1 = document.getElementById("resistance-1");
const resistor2 = document.getElementById("resistance-2");
const toggleButton = document.getElementById("toggle");
const themeButton = document.getElementById("theme-toggle");
let running = true;
let elapsed = 0;
let lastFrame = 0;

function model() {
  const volts = Number(voltage.value);
  const r1 = Number(resistor1.value);
  const r2 = Number(resistor2.value);
  const parallel = topology.value === "parallel";
  const resistance = parallel ? (r1 * r2) / (r1 + r2) : r1 + r2;
  const current = volts / resistance;
  const branch1 = parallel ? volts / r1 : current;
  const branch2 = parallel ? volts / r2 : current;
  return { volts, r1, r2, parallel, resistance, current, branch1, branch2, power: volts * current };
}

function updateReadings() {
  const data = model();
  document.getElementById("diagram-title").textContent = `${topology.value[0].toUpperCase()}${topology.value.slice(1)} circuit`;
  document.getElementById("voltage-value").value = `${data.volts} V`;
  document.getElementById("resistance-1-value").value = `${data.r1} Ω`;
  document.getElementById("resistance-2-value").value = `${data.r2} Ω`;
  document.getElementById("equivalent-readout").textContent = `${data.resistance.toFixed(1)} Ω`;
  document.getElementById("current-readout").textContent = `${data.current.toFixed(2)} A`;
  document.getElementById("branch-readout").textContent = `${data.branch1.toFixed(2)} / ${data.branch2.toFixed(2)} A`;
  document.getElementById("power-readout").textContent = `${data.power.toFixed(2)} W`;
}

function resizeCanvas() {
  const rect = canvas.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(rect.width * dpr);
  canvas.height = Math.round(rect.height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  draw();
}

function drawResistor(x1, y1, x2, y2, label, color) {
  const horizontal = Math.abs(x2 - x1) > Math.abs(y2 - y1);
  const length = horizontal ? Math.abs(x2 - x1) : Math.abs(y2 - y1);
  const direction = horizontal ? Math.sign(x2 - x1) : Math.sign(y2 - y1);
  const cx = (x1 + x2) / 2;
  const cy = (y1 + y2) / 2;
  const bodyLength = Math.min(68, length * 0.62);
  const bodyWidth = 34;
  ctx.strokeStyle = color;
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  ctx.beginPath();
  if (horizontal) {
    ctx.moveTo(x1, y1); ctx.lineTo(cx - bodyLength / 2, cy);
    ctx.moveTo(cx + bodyLength / 2, cy); ctx.lineTo(x2, y2);
  } else {
    ctx.moveTo(x1, y1); ctx.lineTo(cx, cy - bodyLength / 2);
    ctx.moveTo(cx, cy + bodyLength / 2); ctx.lineTo(x2, y2);
  }
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.beginPath();
  if (horizontal) ctx.roundRect(cx - bodyLength / 2, cy - bodyWidth / 2, bodyLength, bodyWidth, 7);
  else ctx.roundRect(cx - bodyWidth / 2, cy - bodyLength / 2, bodyWidth, bodyLength, 7);
  ctx.fill();
  ctx.fillStyle = "#18263a";
  ctx.font = "700 13px Segoe UI, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, cx, cy);
  ctx.textBaseline = "alphabetic";
}

function drawBattery(x, top, bottom, styles) {
  const cy = (top + bottom) / 2;
  ctx.strokeStyle = styles.wire;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x, top); ctx.lineTo(x, cy - 15);
  ctx.moveTo(x, cy + 15); ctx.lineTo(x, bottom);
  ctx.stroke();
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(x - 19, cy - 9); ctx.lineTo(x + 19, cy - 9); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x - 11, cy + 10); ctx.lineTo(x + 11, cy + 10); ctx.stroke();
  ctx.fillStyle = styles.accent;
  ctx.font = "700 16px Segoe UI, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("+", x + 31, cy - 3);
  ctx.fillText("−", x + 31, cy + 22);
}

function draw() {
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  if (!w || !h) return;
  const data = model();
  const css = getComputedStyle(document.documentElement);
  const styles = {
    wire: css.getPropertyValue("--wire").trim(),
    accent: css.getPropertyValue("--accent").trim(),
    charge: css.getPropertyValue("--charge").trim(),
    resistor: css.getPropertyValue("--resistor").trim(),
    text: css.getPropertyValue("--text").trim(),
    muted: css.getPropertyValue("--muted").trim()
  };
  ctx.clearRect(0, 0, w, h);
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  ctx.strokeStyle = styles.wire;

  const left = w * 0.2;
  const right = w * 0.8;
  const top = h * 0.24;
  const bottom = h * 0.76;
  const centerY = (top + bottom) / 2;
  const batteryGap = 31;
  ctx.beginPath();
  ctx.moveTo(left, top); ctx.lineTo(left, centerY - batteryGap);
  ctx.moveTo(left, centerY + batteryGap); ctx.lineTo(left, bottom);
  ctx.stroke();
  drawBattery(left, top, bottom, styles);
  ctx.fillStyle = styles.text;
  ctx.font = "600 13px Segoe UI, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(`${data.volts} V`, left, bottom + 42);
  ctx.fillStyle = styles.muted;
  ctx.font = "12px Segoe UI, sans-serif";
  ctx.fillText("battery", left, bottom + 61);

  const pathSets = [];
  if (!data.parallel) {
    const bodyLength = Math.min(68, (right - left) * 0.24);
    const resistorCount = 2;
    const gap = 30;
    const total = bodyLength * resistorCount + gap * (resistorCount - 1);
    const start = (left + right - total) / 2;
    ctx.beginPath();
    ctx.moveTo(left, top); ctx.lineTo(start, top);
    ctx.moveTo(start + bodyLength, top); ctx.lineTo(start + bodyLength + gap, top);
    ctx.moveTo(start + bodyLength + gap + bodyLength, top); ctx.lineTo(right, top);
    ctx.lineTo(right, bottom); ctx.lineTo(left, bottom);
    ctx.stroke();
    drawResistor(start, top, start + bodyLength, top, `R₁ ${data.r1} Ω`, styles.resistor);
    drawResistor(start + bodyLength + gap, top, start + bodyLength + gap + bodyLength, top, `R₂ ${data.r2} Ω`, styles.resistor);
    pathSets.push([{ x: left, y: top }, { x: right, y: top }, { x: right, y: bottom }, { x: left, y: bottom }]);
  } else {
    const branchX1 = left + (right - left) * 0.38;
    const branchX2 = left + (right - left) * 0.72;
    const upperBranch = top + (bottom - top) * 0.3;
    const lowerBranch = top + (bottom - top) * 0.7;
    ctx.beginPath();
    ctx.moveTo(left, top); ctx.lineTo(right, top);
    ctx.moveTo(left, bottom); ctx.lineTo(right, bottom);
    ctx.moveTo(branchX1, top); ctx.lineTo(branchX1, upperBranch);
    ctx.moveTo(branchX1, lowerBranch); ctx.lineTo(branchX1, bottom);
    ctx.moveTo(branchX2, top); ctx.lineTo(branchX2, upperBranch);
    ctx.moveTo(branchX2, lowerBranch); ctx.lineTo(branchX2, bottom);
    ctx.stroke();
    drawResistor(branchX1, upperBranch, branchX1, lowerBranch, "R₁", styles.resistor);
    drawResistor(branchX2, upperBranch, branchX2, lowerBranch, "R₂", styles.resistor);
    pathSets.push([{ x: left, y: top }, { x: branchX1, y: top }, { x: branchX1, y: bottom }, { x: left, y: bottom }]);
    pathSets.push([{ x: left, y: top }, { x: branchX2, y: top }, { x: branchX2, y: bottom }, { x: left, y: bottom }]);
  }

  const amps = [data.branch1, data.branch2];
  for (let pathIndex = 0; pathIndex < pathSets.length; pathIndex++) {
    const path = pathSets[pathIndex];
    const lengths = path.slice(1).map((point, index) => Math.hypot(point.x - path[index].x, point.y - path[index].y));
    const perimeter = lengths.reduce((sum, length) => sum + length, 0);
    const count = data.parallel ? 5 : 10;
    const speed = 0.1 + amps[pathIndex] * 0.16;
    for (let i = 0; i < count; i++) {
      let distance = ((elapsed * speed + i / count) % 1) * perimeter;
      let segment = 0;
      while (segment < lengths.length - 1 && distance > lengths[segment]) {
        distance -= lengths[segment];
        segment++;
      }
      const a = path[segment];
      const b = path[segment + 1];
      const t = distance / lengths[segment];
      ctx.fillStyle = styles.charge;
      ctx.beginPath();
      ctx.arc(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function frame(timestamp) {
  const dt = lastFrame ? Math.min((timestamp - lastFrame) / 1000, 0.05) : 0;
  lastFrame = timestamp;
  if (running) elapsed += dt;
  draw();
  requestAnimationFrame(frame);
}

for (const input of [topology, voltage, resistor1, resistor2]) {
  input.addEventListener("input", () => { updateReadings(); draw(); });
  input.addEventListener("change", () => { updateReadings(); draw(); });
}
toggleButton.addEventListener("click", () => {
  running = !running;
  toggleButton.textContent = running ? "Pause" : "Start";
  toggleButton.setAttribute("aria-label", running ? "Pause animation" : "Start animation");
});
document.getElementById("reset").addEventListener("click", () => {
  topology.value = "series";
  voltage.value = 9;
  resistor1.value = 18;
  resistor2.value = 12;
  elapsed = 0;
  running = true;
  toggleButton.textContent = "Pause";
  updateReadings();
  draw();
});
themeButton.addEventListener("click", () => {
  const dark = document.documentElement.dataset.theme !== "dark";
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  themeButton.textContent = dark ? "Use light theme" : "Use dark theme";
  themeButton.setAttribute("aria-pressed", String(dark));
  resizeCanvas();
});
window.addEventListener("resize", resizeCanvas);
updateReadings();
resizeCanvas();
requestAnimationFrame(frame);
