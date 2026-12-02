(() => {
  const canvas = document.querySelector("#orbitCanvas");
  const ctx = canvas.getContext("2d");
  const chart = document.querySelector("#distanceChart");
  const chartCtx = chart.getContext("2d");
  const $ = (id) => document.getElementById(id);
  const presets = {
    Mercury: { a: 0.39, e: 0.206, period: 0.24, speed: 47.4 },
    Venus: { a: 0.72, e: 0.007, period: 0.62, speed: 35.0 },
    Earth: { a: 1, e: 0.017, period: 1, speed: 29.8 },
    Mars: { a: 1.52, e: 0.093, period: 1.88, speed: 24.1 },
    Jupiter: { a: 5.2, e: 0.049, period: 11.86, speed: 13.1 }
  };
  let state = { name: "Earth", eccentricity: presets.Earth.e, speed: 1, phase: 0, running: true };
  let lastTime = 0, width = 0, height = 0, dpr = 1;
  const earthE = 0.017;
  const orbitScale = (name) => Math.sqrt(presets[name].a);
  function resize() {
    const box = canvas.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = box.width; height = box.height;
    canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const cb = chart.getBoundingClientRect();
    chart.width = Math.round(cb.width * dpr); chart.height = Math.round(cb.height * dpr);
    chartCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw(); drawChart();
  }
  function setText() {
    const p = presets[state.name];
    const r = p.a * (1 - state.eccentricity * Math.cos(state.phase));
    const velocity = p.speed * Math.sqrt((1 + state.eccentricity * Math.cos(state.phase)) / (1 - state.eccentricity ** 2));
    $("eccentricityOut").textContent = state.eccentricity.toFixed(2);
    $("speedOut").textContent = `${state.speed.toFixed(1)}×`;
    $("periodReading").innerHTML = `${p.period.toFixed(2)} <i>yr</i>`;
    $("distanceReading").innerHTML = `${r.toFixed(2)} <i>AU</i>`;
    $("velocityReading").innerHTML = `${velocity.toFixed(1)} <i>km/s</i>`;
    $("progressReading").innerHTML = `${Math.floor((state.phase / (Math.PI * 2)) * 100)} <i>%</i>`;
    $("planetCaption").textContent = `${state.name.toUpperCase()} · ORBIT`;
    $("chartStatus").textContent = `— ${p.a.toFixed(2)} AU mean orbit`;
  }
  function draw() {
    if (!width || !height) return;
    ctx.clearRect(0, 0, width, height);
    const cx = width * .5, cy = height * .48;
    const base = Math.min(width * .36, height * .39);
    const scale = base / Math.max(1.4, orbitScale(state.name) * 1.22);
    const a = orbitScale(state.name) * scale, e = state.eccentricity;
    const b = a * Math.sqrt(1 - e * e);
    const fx = cx - a * e;
    for (let i = 0; i < 95; i++) {
      const x = (i * 197 + 38) % width, y = (i * 83 + 21) % height;
      ctx.fillStyle = `rgba(185,211,235,${((i % 5) + 2) / 40})`;
      ctx.fillRect(x, y, i % 11 === 0 ? 2 : 1, i % 11 === 0 ? 2 : 1);
    }
    const halo = ctx.createRadialGradient(fx, cy, 2, fx, cy, 28);
    halo.addColorStop(0, "#ffe6aa"); halo.addColorStop(.24, "#ffc66a77"); halo.addColorStop(1, "#ffc66a00");
    ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(fx, cy, 28, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ffcf78"; ctx.beginPath(); ctx.arc(fx, cy, 7, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#7791a94c"; ctx.lineWidth = 1; ctx.setLineDash([3, 5]);
    ctx.beginPath(); ctx.ellipse(fx, cy, a, b, 0, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
    const trail = 26;
    for (let i = trail; i >= 0; i--) {
      const t = state.phase - i * .025;
      const x = cx + a * Math.cos(t) - a * e, y = cy + b * Math.sin(t);
      ctx.fillStyle = `rgba(101,226,202,${.04 + (1 - i / trail) * .46})`;
      ctx.beginPath(); ctx.arc(x, y, 1.4 + (1 - i / trail) * 1.8, 0, Math.PI * 2); ctx.fill();
    }
    const px = cx + a * Math.cos(state.phase) - a * e;
    const py = cy + b * Math.sin(state.phase);
    const planetGlow = ctx.createRadialGradient(px, py, 1, px, py, 16);
    planetGlow.addColorStop(0, "#65e2ca88"); planetGlow.addColorStop(1, "#65e2ca00");
    ctx.fillStyle = planetGlow; ctx.beginPath(); ctx.arc(px, py, 16, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = state.name === "Mars" ? "#e78c70" : state.name === "Jupiter" ? "#eab87e" : "#65e2ca";
    ctx.beginPath(); ctx.arc(px, py, state.name === "Jupiter" ? 6 : 5, 0, Math.PI * 2); ctx.fill();
    ctx.font = "10px DM Mono, monospace"; ctx.fillStyle = "#486176";
    ctx.fillText(state.name.toUpperCase(), px + 11, py - 8);
    ctx.fillStyle = "#607589"; ctx.font = "9px DM Mono, monospace"; ctx.fillText("STAR", fx + 12, cy + 14);
    ctx.fillStyle = "#607589"; ctx.fillText("FOCUS", cx + 7, cy + 15);
  }
  function drawChart() {
    if (!chart.width) return;
    const w = chart.getBoundingClientRect().width, h = chart.getBoundingClientRect().height;
    chartCtx.clearRect(0, 0, w, h);
    const p = presets[state.name], e = state.eccentricity;
    const left = 25, right = w - 9, top = 7, bottom = h - 17;
    const max = p.a * 1.12, min = p.a * (1 - e) * .75;
    chartCtx.strokeStyle = "#d3dde6"; chartCtx.lineWidth = 1;
    for (let j = 0; j < 3; j++) {
      const y = top + (bottom - top) * j / 2;
      chartCtx.beginPath(); chartCtx.moveTo(left, y); chartCtx.lineTo(right, y); chartCtx.stroke();
    }
    chartCtx.strokeStyle = "#65e2ca"; chartCtx.lineWidth = 2; chartCtx.beginPath();
    for (let i = 0; i <= 100; i++) {
      const theta = Math.PI * 2 * i / 100;
      const r = p.a * (1 - e * Math.cos(theta));
      const x = left + (right - left) * i / 100;
      const y = bottom - (r - min) / (max - min || 1) * (bottom - top);
      if (!i) chartCtx.moveTo(x, y); else chartCtx.lineTo(x, y);
    }
    chartCtx.stroke();
    const phaseX = left + (right - left) * (state.phase / (Math.PI * 2));
    const r = p.a * (1 - e * Math.cos(state.phase));
    const phaseY = bottom - (r - min) / (max - min || 1) * (bottom - top);
    chartCtx.fillStyle = "#ffcf78"; chartCtx.beginPath(); chartCtx.arc(phaseX, phaseY, 3.5, 0, Math.PI * 2); chartCtx.fill();
    chartCtx.font = "8px DM Mono, monospace"; chartCtx.fillStyle = "#607589";
    chartCtx.fillText("0", left - 11, bottom + 12); chartCtx.fillText("1 year", right - 29, bottom + 12);
  }
  function frame(now) {
    if (state.running && lastTime) state.phase = (state.phase + (now - lastTime) * .00018 * state.speed) % (Math.PI * 2);
    lastTime = now;
    setText(); draw(); drawChart();
    requestAnimationFrame(frame);
  }
  $("planetSelect").addEventListener("change", (event) => {
    state.name = event.target.value; state.eccentricity = presets[state.name].e; $("eccentricity").value = state.eccentricity;
  });
  $("eccentricity").addEventListener("input", (event) => { state.eccentricity = Number(event.target.value); });
  $("speed").addEventListener("input", (event) => { state.speed = Number(event.target.value); });
  $("playButton").addEventListener("click", () => {
    state.running = !state.running;
    $("playIcon").textContent = state.running ? "Ⅱ" : "▶"; $("playText").textContent = state.running ? "Pause" : "Resume";
    $("playButton").setAttribute("aria-pressed", String(!state.running));
  });
  $("resetButton").addEventListener("click", () => {
    state = { name: "Earth", eccentricity: earthE, speed: 1, phase: 0, running: true };
    $("planetSelect").value = "Earth"; $("eccentricity").value = earthE; $("speed").value = 1;
    $("playIcon").textContent = "Ⅱ"; $("playText").textContent = "Pause"; $("playButton").setAttribute("aria-pressed", "false");
  });
  window.addEventListener("resize", resize);
  resize(); requestAnimationFrame(frame);
})();
