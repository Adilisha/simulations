(() => {
  const canvas = document.querySelector("#climateCanvas"), ctx = canvas.getContext("2d");
  const chart = document.querySelector("#temperatureChart"), chartCtx = chart.getContext("2d");
  const $ = (id) => document.getElementById(id);
  const sigma = 5.670374419e-8, baseline = 288.15;
  const model = { greenhouse: 1.2, solar: 1361, albedo: .3, running: true, elapsed: 0, temp: baseline };
  let w = 0, h = 0, dpr = 1, last = 0, history = [];
  function equilibrium() {
    const absorbed = model.solar * (1 - model.albedo) / 4;
    const trapping = 1 + .55 * model.greenhouse;
    return { absorbed, tempK: Math.pow(absorbed * trapping / sigma, .25) };
  }
  function updateReadings(dt = 0) {
    const result = equilibrium(), targetC = result.tempK - 273.15, baseC = baseline - 273.15;
    if (model.running && dt) {
      model.elapsed += dt * .018;
      model.temp += (targetC - model.temp) * Math.min(1, dt * .32);
    } else if (!model.elapsed) model.temp = targetC;
    $("greenhouseOut").textContent = `${model.greenhouse.toFixed(2)}×`;
    $("sunlightOut").textContent = `${Math.round(model.solar)} W/m²`;
    $("albedoOut").textContent = model.albedo.toFixed(2);
    $("tempReading").innerHTML = `${model.temp.toFixed(1)} <i>°C</i>`;
    $("absorbedReading").innerHTML = `${result.absorbed.toFixed(0)} <i>W/m²</i>`;
    const outgoing = sigma * Math.pow(model.temp + 273.15, 4) / (1 + .55 * model.greenhouse);
    $("outgoingReading").innerHTML = `${outgoing.toFixed(0)} <i>W/m²</i>`;
    const delta = model.temp - baseC;
    $("changeReading").innerHTML = `${delta >= 0 ? "+" : ""}${delta.toFixed(1)} <i>°C</i>`;
    if (model.running && history.length < 220) history.push(model.temp);
    else if (model.running && Math.floor(model.elapsed) % 4 === 0 && history.length < 240) history.push(model.temp);
    if (history.length > 240) history.shift();
  }
  function resize() {
    const box = canvas.getBoundingClientRect(); dpr = Math.min(window.devicePixelRatio || 1, 2); w = box.width; h = box.height;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const cb = chart.getBoundingClientRect();
    chart.width = Math.round(cb.width * dpr); chart.height = Math.round(cb.height * dpr); chartCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw(); drawChart();
  }
  function arrow(x1, y1, x2, y2, color, dashed = false) {
    const angle = Math.atan2(y2 - y1, x2 - x1), size = 7;
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 2; ctx.setLineDash(dashed ? [5, 5] : []);
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); ctx.setLineDash([]);
    ctx.beginPath(); ctx.moveTo(x2, y2); ctx.lineTo(x2 - size * Math.cos(angle - .45), y2 - size * Math.sin(angle - .45)); ctx.lineTo(x2 - size * Math.cos(angle + .45), y2 - size * Math.sin(angle + .45)); ctx.closePath(); ctx.fill();
  }
  function draw() {
    if (!w || !h) return;
    ctx.clearRect(0, 0, w, h);
    const cx = w * .5, cy = h * .63, radius = Math.min(w * .2, h * .23);
    const progress = model.elapsed * 2;
    const sun = ctx.createRadialGradient(w * .13, h * .23, 3, w * .13, h * .23, 42);
    sun.addColorStop(0, "#fff0bd"); sun.addColorStop(.24, "#ffc66a"); sun.addColorStop(1, "#ffc66a00");
    ctx.fillStyle = sun; ctx.beginPath(); ctx.arc(w * .13, h * .23, 42, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ffcf78"; ctx.beginPath(); ctx.arc(w * .13, h * .23, 12, 0, Math.PI * 2); ctx.fill();
    ctx.font = "9px monospace"; ctx.fillStyle = "#a9bacb"; ctx.fillText("SUN", w * .13 - 10, h * .23 + 31);
    // Rays that reach the surface depend on the share of sunlight not reflected.
    const transmission = 1 - model.albedo;
    for (let i = 0; i < 4; i++) {
      const sx = w * (.18 + i * .045), ex = cx - radius * .62 + i * radius * .38;
      const ey = cy - radius * .53;
      arrow(sx, h * .29 + (i % 2) * 5, ex, ey, i / 4 < transmission ? "#ffce76" : "#647b92", false);
    }
    const atmo = ctx.createRadialGradient(cx, cy, radius * .83, cx, cy, radius * 1.42);
    atmo.addColorStop(0, "#57c6d000"); atmo.addColorStop(.78, `rgba(101,226,202,${.05 + model.greenhouse * .06})`); atmo.addColorStop(1, "#65e2ca00");
    ctx.fillStyle = atmo; ctx.beginPath(); ctx.arc(cx, cy, radius * 1.42, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#65e2ca77"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(cx, cy, radius * 1.13, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
    const earth = ctx.createLinearGradient(cx, cy - radius, cx, cy + radius);
    earth.addColorStop(0, "#3d9fa0"); earth.addColorStop(.52, "#24736f"); earth.addColorStop(1, "#142d46");
    ctx.fillStyle = earth; ctx.beginPath(); ctx.arc(cx, cy, radius, 0, Math.PI * 2); ctx.fill();
    ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, radius, 0, Math.PI * 2); ctx.clip();
    ctx.fillStyle = "#74b889"; ctx.beginPath(); ctx.ellipse(cx - radius * .3, cy - radius * .17, radius * .37, radius * .2, -.55, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx + radius * .36, cy + radius * .18, radius * .26, radius * .14, .6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#d5e6db"; ctx.beginPath(); ctx.ellipse(cx, cy - radius * .82, radius * .2, radius * .08, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    ctx.strokeStyle = "#69d8cd55"; ctx.beginPath(); ctx.arc(cx, cy, radius * 1.07, 0, Math.PI * 2); ctx.stroke();
    const trapped = model.greenhouse / 2;
    for (let i = 0; i < 3; i++) {
      const x = cx + (i - 1) * radius * .42, bounce = Math.sin(progress + i * 1.4) * 6;
      arrow(x, cy - radius * .88, x + (i - 1) * 12, cy - radius * (1.55 - trapped * .35) + bounce, "#ef9a79", true);
      if (i < 2) arrow(x + (i - 1) * 12, cy - radius * (1.55 - trapped * .35) + bounce, x + radius * .2, cy - radius * .62, "#ef9a79", false);
    }
    arrow(cx + radius * .55, cy - radius * .82, cx + radius * .95, cy - radius * 1.48, "#ef9a79", true);
    ctx.fillStyle = "#d4e0ea"; ctx.font = "11px system-ui"; ctx.textAlign = "center"; ctx.fillText("ATMOSPHERE", cx, cy - radius * 1.35);
    ctx.fillStyle = "#c8d6e0"; ctx.fillText("EARTH", cx, cy + radius * 1.5); ctx.textAlign = "start";
    ctx.font = "9px monospace"; ctx.fillStyle = "#f4ce91"; ctx.fillText("REFLECTED", w * .24, h * .46);
    ctx.fillStyle = "#efaa93"; ctx.fillText("HEAT TRAPPED & RE-EMITTED", cx + radius * 1.22, cy + radius * .05);
  }
  function drawChart() {
    if (!chart.width) return;
    const cw = chart.getBoundingClientRect().width, ch = chart.getBoundingClientRect().height;
    chartCtx.clearRect(0, 0, cw, ch);
    const left = 34, right = cw - 8, top = 7, bottom = ch - 17, min = -35, max = 45;
    chartCtx.font = "8px monospace"; chartCtx.fillStyle = "#8192a5"; chartCtx.strokeStyle = "#293b4e";
    [-20, 0, 20, 40].forEach((v) => {
      const y = bottom - (v - min) / (max - min) * (bottom - top);
      chartCtx.beginPath(); chartCtx.moveTo(left, y); chartCtx.lineTo(right, y); chartCtx.stroke();
      chartCtx.fillText(String(v), 4, y + 3);
    });
    const target = equilibrium().tempK - 273.15;
    if (history.length) {
      chartCtx.strokeStyle = "#65e2ca"; chartCtx.lineWidth = 2; chartCtx.beginPath();
      history.forEach((v, i) => {
        const x = left + (right - left) * i / Math.max(1, history.length - 1);
        const y = bottom - (v - min) / (max - min) * (bottom - top);
        if (!i) chartCtx.moveTo(x, y); else chartCtx.lineTo(x, y);
      });
      chartCtx.lineTo(right, bottom - (target - min) / (max - min) * (bottom - top)); chartCtx.stroke();
    }
    const yy = bottom - (target - min) / (max - min) * (bottom - top);
    chartCtx.strokeStyle = "#ffce76"; chartCtx.setLineDash([3, 4]); chartCtx.beginPath(); chartCtx.moveTo(left, yy); chartCtx.lineTo(right, yy); chartCtx.stroke(); chartCtx.setLineDash([]);
    chartCtx.fillStyle = "#ffce76"; chartCtx.beginPath(); chartCtx.arc(right - 2, yy, 3, 0, Math.PI * 2); chartCtx.fill();
    chartCtx.fillStyle = "#8192a5"; chartCtx.fillText("SIMULATED TIME", right - 83, ch - 2);
  }
  function frame(now) {
    const dt = last ? Math.min((now - last) / 1000, .05) : 0; last = now;
    updateReadings(dt); draw(); drawChart(); requestAnimationFrame(frame);
  }
  [["greenhouse", "greenhouse"], ["sunlight", "solar"], ["albedo", "albedo"]].forEach(([id, key]) => {
    $(id).addEventListener("input", (event) => {
      model[key] = Number(event.target.value);
      if (history.length) history.push(model.temp);
    });
  });
  $("playButton").addEventListener("click", () => {
    model.running = !model.running;
    $("playIcon").textContent = model.running ? "Ⅱ" : "▶"; $("playText").textContent = model.running ? "Pause" : "Resume";
    $("playButton").setAttribute("aria-pressed", String(!model.running));
  });
  $("resetButton").addEventListener("click", () => {
    Object.assign(model, { greenhouse: 1.2, solar: 1361, albedo: .3, running: true, elapsed: 0, temp: baseline - 273.15 });
    $("greenhouse").value = 1.2; $("sunlight").value = 1361; $("albedo").value = .3; history = [];
    $("playIcon").textContent = "Ⅱ"; $("playText").textContent = "Pause"; $("playButton").setAttribute("aria-pressed", "false");
  });
  window.addEventListener("resize", resize); resize(); requestAnimationFrame(frame);
})();
