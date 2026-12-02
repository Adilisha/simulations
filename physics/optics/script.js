const canvas = document.getElementById("simulation");
const ctx = canvas.getContext("2d");
const objectDistance = document.getElementById("object-distance");
const focalLength = document.getElementById("focal-length");
const objectHeight = document.getElementById("object-height");
const toggleButton = document.getElementById("toggle");
const themeButton = document.getElementById("theme-toggle");
let running = true;
let elapsed = 0;
let lastFrame = 0;

function optics() {
  const u = Number(objectDistance.value);
  const f = Number(focalLength.value);
  const height = Number(objectHeight.value);
  const atFocus = Math.abs(u - f) < 0.01;
  const v = atFocus ? Infinity : (u * f) / (u - f);
  const magnification = atFocus ? Infinity : -v / u;
  return { u, f, height, v, magnification, imageHeight: atFocus ? Infinity : magnification * height, atFocus, virtual: v < 0 };
}

function updateReadings() {
  const data = optics();
  document.getElementById("object-distance-value").value = `${data.u} cm`;
  document.getElementById("focal-length-value").value = `${data.f} cm`;
  document.getElementById("object-height-value").value = `${data.height} cm`;
  document.getElementById("image-distance-readout").textContent = data.atFocus ? "At infinity" : `${data.v.toFixed(1)} cm`;
  document.getElementById("magnification-readout").textContent = data.atFocus ? "∞" : `${data.magnification.toFixed(2)}×`;
  document.getElementById("image-height-readout").textContent = data.atFocus ? "At infinity" : `${data.imageHeight.toFixed(2)} cm`;
  document.getElementById("image-type-readout").textContent = data.atFocus ? "At infinity" : data.virtual ? "Virtual, upright" : "Real, inverted";
}

function resizeCanvas() {
  const rect = canvas.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(rect.width * dpr);
  canvas.height = Math.round(rect.height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  draw();
}

function line(a, b, color, width = 2, dash = []) {
  ctx.strokeStyle = color; ctx.lineWidth = width; ctx.setLineDash(dash);
  ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  ctx.setLineDash([]);
}

function pointAt(points, progress) {
  const lengths = [];
  let total = 0;
  for (let i = 1; i < points.length; i++) {
    const length = Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
    lengths.push(length); total += length;
  }
  let distance = ((progress % 1) + 1) % 1 * total;
  for (let i = 0; i < lengths.length; i++) {
    if (distance <= lengths[i] || i === lengths.length - 1) {
      const t = lengths[i] ? distance / lengths[i] : 0;
      return { x: points[i].x + (points[i + 1].x - points[i].x) * t, y: points[i].y + (points[i + 1].y - points[i].y) * t };
    }
    distance -= lengths[i];
  }
  return points[0];
}

function drawArrow(x, baseY, height, color, label) {
  const top = baseY - height;
  ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(x, baseY); ctx.lineTo(x, top); ctx.stroke();
  const direction = height >= 0 ? -1 : 1;
  ctx.beginPath(); ctx.moveTo(x, top);
  ctx.lineTo(x - 6, top + direction * 10); ctx.lineTo(x + 6, top + direction * 10); ctx.closePath(); ctx.fill();
  ctx.font = "600 12px Segoe UI, sans-serif"; ctx.textAlign = "center";
  ctx.fillText(label, x, height >= 0 ? top - 8 : top + 20);
}

function draw() {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (!w || !h) return;
  const data = optics();
  const styles = getComputedStyle(document.documentElement);
  const ray = styles.getPropertyValue("--ray").trim();
  const centralColor = styles.getPropertyValue("--ray2").trim();
  const ray3Color = styles.getPropertyValue("--ray3").trim();
  const axis = styles.getPropertyValue("--axis").trim();
  const lensColor = styles.getPropertyValue("--lens").trim();
  const extentX = Math.max(data.u, data.f, data.atFocus ? data.f * 1.6 : Math.abs(data.v), 4);
  const extentY = Math.max(data.height, data.atFocus ? data.height * 1.8 : Math.abs(data.imageHeight), 3);
  const scale = Math.max(.8, Math.min((w * .43) / extentX, (h * .32) / extentY));
  const originX = w / 2;
  const axisY = h * .53;
  const rightEdge = (w * .47) / scale;
  const px = x => originX + x * scale;
  const py = y => axisY - y * scale;
  const p = (x, y) => ({ x: px(x), y: py(y) });
  const objectTop = p(-data.u, data.height);
  const objectBase = p(-data.u, 0);
  const lensTop = p(0, Math.min(extentY * .78, h * .35 / scale));
  const lensBottom = p(0, -Math.min(extentY * .78, h * .35 / scale));
  const fLeft = p(-data.f, 0), fRight = p(data.f, 0);
  const endX = rightEdge;
  const parallelEnd = data.height * (1 - endX / data.f);
  const centerSlope = -data.height / data.u;
  const centerEnd = centerSlope * endX;
  const ray1 = [objectTop, p(0, data.height), p(endX, parallelEnd)];
  const centralRay = [objectTop, p(0, 0), p(endX, centerEnd)];
  const focalRayHeight = data.atFocus ? null : -(data.height * data.f) / (data.u - data.f);
  const ray3 = data.atFocus ? null : [objectTop, p(0, focalRayHeight), p(endX, focalRayHeight)];
  ctx.clearRect(0, 0, w, h);
  line({ x: 16, y: axisY }, { x: w - 16, y: axisY }, axis, 1.5);
  for (const focus of [fLeft, fRight]) {
    ctx.fillStyle = axis; ctx.beginPath(); ctx.arc(focus.x, focus.y, 4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = styles.getPropertyValue("--muted").trim();
  ctx.font = "12px Segoe UI, sans-serif"; ctx.textAlign = "center";
  ctx.fillText("F", fLeft.x, axisY + 19); ctx.fillText("F", fRight.x, axisY + 19);
  ctx.font = "600 12px Segoe UI, sans-serif"; ctx.fillText("principal axis", w - 63, axisY - 9);
  ctx.beginPath();
  ctx.moveTo(originX - 7, lensTop.y);
  ctx.quadraticCurveTo(originX - 22, axisY, originX - 7, lensBottom.y);
  ctx.lineTo(originX + 7, lensBottom.y);
  ctx.quadraticCurveTo(originX + 22, axisY, originX + 7, lensTop.y);
  ctx.closePath();
  ctx.globalAlpha = .14;
  ctx.fillStyle = lensColor;
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = lensColor; ctx.lineWidth = 3; ctx.stroke();
  line(ray1[0], ray1[1], ray, 2.3); line(ray1[1], ray1[2], ray, 2.3);
  line(centralRay[0], centralRay[1], centralColor, 2.3);
  line(centralRay[1], centralRay[2], centralColor, 2.3);
  if (ray3) {
    line(ray3[0], ray3[1], ray3Color, 2.3);
    line(ray3[1], ray3[2], ray3Color, 2.3);
  }
  if (data.virtual) {
    const imagePoint = p(data.v, data.imageHeight);
    line(ray1[1], imagePoint, styles.getPropertyValue("--image").trim(), 1.8, [6, 6]);
    line(centralRay[1], imagePoint, styles.getPropertyValue("--image").trim(), 1.8, [6, 6]);
  }
  drawArrow(objectBase.x, objectBase.y, data.height * scale, styles.getPropertyValue("--object").trim(), "object");
  if (!data.atFocus) {
    const imageBase = p(data.v, 0);
    const imageTop = p(data.v, data.imageHeight);
    drawArrow(imageBase.x, imageBase.y, data.imageHeight * scale, styles.getPropertyValue("--image").trim(), data.virtual ? "virtual image" : "image");
    if (data.virtual) {
      ctx.setLineDash([4, 4]); ctx.strokeStyle = styles.getPropertyValue("--image").trim(); ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(imageTop.x, axisY); ctx.lineTo(imageTop.x, imageTop.y); ctx.stroke(); ctx.setLineDash([]);
    }
  } else {
    ctx.fillStyle = styles.getPropertyValue("--muted").trim(); ctx.font = "600 12px Segoe UI, sans-serif"; ctx.textAlign = "right";
    ctx.fillText("rays emerge parallel", w - 14, axisY - 20);
  }
  const dots = [
    [pointAt(ray1, elapsed * .18), ray],
    [pointAt(centralRay, (elapsed * .18 + .5) % 1), centralColor]
  ];
  if (ray3) dots.push([pointAt(ray3, (elapsed * .18 + .25) % 1), ray3Color]);
  for (const [dot, color] of dots) {
    ctx.fillStyle = color; ctx.beginPath(); ctx.arc(dot.x, dot.y, 4.5, 0, Math.PI * 2); ctx.fill();
  }
}

function frame(timestamp) {
  const dt = lastFrame ? Math.min((timestamp - lastFrame) / 1000, .05) : 0;
  lastFrame = timestamp;
  if (running) elapsed += dt;
  draw();
  requestAnimationFrame(frame);
}

for (const input of [objectDistance, focalLength, objectHeight]) input.addEventListener("input", () => { updateReadings(); draw(); });
toggleButton.addEventListener("click", () => {
  running = !running;
  toggleButton.textContent = running ? "Pause" : "Start";
});
document.getElementById("reset").addEventListener("click", () => {
  objectDistance.value = 30; focalLength.value = 12; objectHeight.value = 4;
  running = true; elapsed = 0; toggleButton.textContent = "Pause";
  updateReadings(); draw();
});
themeButton.addEventListener("click", () => {
  const dark = document.documentElement.dataset.theme !== "dark";
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  themeButton.textContent = dark ? "Use light theme" : "Use dark theme";
  themeButton.setAttribute("aria-pressed", String(dark));
  resizeCanvas();
});
window.addEventListener("resize", resizeCanvas);
updateReadings(); resizeCanvas(); requestAnimationFrame(frame);
