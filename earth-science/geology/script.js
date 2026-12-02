(() => {
  const canvas = document.querySelector("#tectonicsCanvas"), ctx = canvas.getContext("2d");
  const chart = document.querySelector("#motionChart"), chartCtx = chart.getContext("2d");
  const $ = (id) => document.getElementById(id);
  const labels = {
    convergent: { action: "Convergence", feature: "Mountain arc", caption: "CONVERGENT BOUNDARY" },
    divergent: { action: "Separation", feature: "Rift valley", caption: "DIVERGENT BOUNDARY" },
    transform: { action: "Lateral shear", feature: "Fault zone", caption: "TRANSFORM BOUNDARY" }
  };
  const model = { type: "convergent", rate: 5, timeScale: 1, elapsed: 0, running: true };
  let w = 0, h = 0, dpr = 1, last = 0, history = [0];
  function resize() {
    const box = canvas.getBoundingClientRect(); w = box.width; h = box.height; dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const cb = chart.getBoundingClientRect();
    chart.width = Math.round(cb.width * dpr); chart.height = Math.round(cb.height * dpr); chartCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw(); drawChart();
  }
  function metrics() {
    const ma = model.elapsed / 1e6;
    const displacement = model.rate * ma * 10; // cm/yr sustained over one million years, expressed in km.
    $("rateOut").textContent = `${model.rate.toFixed(1)} cm/yr`;
    $("timeScaleOut").textContent = `${model.timeScale.toFixed(2)}×`;
    $("motionReading").textContent = labels[model.type].action;
    $("speedReading").innerHTML = `${model.rate.toFixed(1)} <i>cm/yr</i>`;
    $("timeReading").innerHTML = `${ma.toFixed(2)} <i>Ma</i>`;
    $("featureReading").textContent = labels[model.type].feature;
    $("boundaryCaption").textContent = labels[model.type].caption;
    $("chartStatus").textContent = `MODEL TIME · ${ma.toFixed(2)} Ma`;
    $("chartStatus").setAttribute("aria-label", `Model time ${ma.toFixed(2)} million years`);
    return displacement;
  }
  function line(x1, y1, x2, y2, color, width = 2) {
    ctx.strokeStyle = color; ctx.lineWidth = width; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  }
  function arrow(x1, y1, x2, y2) {
    const a = Math.atan2(y2 - y1, x2 - x1), size = 8;
    line(x1, y1, x2, y2, "#65e2ca", 2);
    ctx.fillStyle = "#65e2ca"; ctx.beginPath(); ctx.moveTo(x2, y2); ctx.lineTo(x2 - size * Math.cos(a - .45), y2 - size * Math.sin(a - .45)); ctx.lineTo(x2 - size * Math.cos(a + .45), y2 - size * Math.sin(a + .45)); ctx.closePath(); ctx.fill();
  }
  function draw() {
    if (!w || !h) return;
    ctx.clearRect(0, 0, w, h);
    const center = w * .5, surface = h * .46, mantleTop = h * .69, phase = model.elapsed * .000006;
    const shift = Math.min(42, model.elapsed / 1e6 * model.rate * 1.1) * Math.sin(phase * .2 + .4);
    const left = center - 3, right = center + 3;
    const mantle = ctx.createLinearGradient(0, mantleTop, 0, h);
    mantle.addColorStop(0, "#693f47"); mantle.addColorStop(1, "#261f34");
    ctx.fillStyle = mantle; ctx.fillRect(0, mantleTop, w, h - mantleTop);
    for (let i = 0; i < 13; i++) {
      const y = mantleTop + 10 + i * 18;
      ctx.strokeStyle = `rgba(255,154,119,${.04 + (i % 3) * .015})`;
      ctx.beginPath(); ctx.moveTo(0, y + Math.sin(phase + i) * 4); ctx.bezierCurveTo(w * .3, y - 10, w * .7, y + 10, w, y); ctx.stroke();
    }
    if (model.type === "convergent") {
      ctx.fillStyle = "#788b80";
      ctx.beginPath(); ctx.moveTo(0, surface - 8); ctx.lineTo(center - 75, surface - 8); ctx.lineTo(center - 28, surface - 18); ctx.lineTo(center - 13, surface - 45); ctx.lineTo(center - 2, surface - 22); ctx.lineTo(center + 15, surface - 56); ctx.lineTo(center + 37, surface - 24); ctx.lineTo(center + 66, surface - 8); ctx.lineTo(w, surface - 8); ctx.lineTo(w, mantleTop); ctx.lineTo(center + 5, mantleTop); ctx.lineTo(center - 9, mantleTop + 55); ctx.lineTo(center - 40, mantleTop + 26); ctx.lineTo(center - 70, mantleTop); ctx.lineTo(0, mantleTop); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#477a86"; ctx.beginPath(); ctx.moveTo(0, surface); ctx.lineTo(center - 14, surface); ctx.lineTo(center + 20, mantleTop + 20); ctx.lineTo(center + 6, mantleTop + 34); ctx.lineTo(center - 28, mantleTop); ctx.lineTo(0, mantleTop); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#7894a2"; ctx.beginPath(); ctx.moveTo(center + 2, surface - 3); ctx.lineTo(w, surface - 3); ctx.lineTo(w, mantleTop); ctx.lineTo(center + 14, mantleTop + 18); ctx.lineTo(center - 4, surface + 22); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#d77c60"; ctx.beginPath(); ctx.moveTo(center + 15, surface - 26); ctx.lineTo(center + 20, surface - 45); ctx.lineTo(center + 26, surface - 26); ctx.fill();
      ctx.fillStyle = "#eb9a73"; ctx.beginPath(); ctx.ellipse(center + 21, surface - 44, 13, 5, 0, 0, Math.PI * 2); ctx.fill();
      arrow(center - 130, surface - 80, center - 28, surface - 80); arrow(center + 130, surface - 80, center + 28, surface - 80);
      ctx.fillStyle = "#8b4e38"; ctx.font = "9px monospace"; ctx.fillText("VOLCANOES", center + 43, surface - 45);
    } else if (model.type === "divergent") {
      ctx.fillStyle = "#647f7a";
      ctx.beginPath(); ctx.moveTo(0, surface - 5); ctx.lineTo(center - 65, surface - 5); ctx.lineTo(center - 22, surface + 15); ctx.lineTo(center, surface + 27); ctx.lineTo(center + 23, surface + 14); ctx.lineTo(center + 68, surface - 5); ctx.lineTo(w, surface - 5); ctx.lineTo(w, mantleTop); ctx.lineTo(0, mantleTop); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#2d7980"; ctx.beginPath(); ctx.moveTo(center - 22, surface + 13); ctx.lineTo(center + 23, surface + 13); ctx.lineTo(center + 14, mantleTop); ctx.lineTo(center - 12, mantleTop); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "#ec9a73"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(center, mantleTop); ctx.lineTo(center, surface + 27); ctx.stroke();
      arrow(center - 46, surface - 61, center - 115, surface - 61); arrow(center + 46, surface - 61, center + 115, surface - 61);
      for (let i = 0; i < 4; i++) {
        const x = center + (i - 1.5) * 8, offset = Math.sin(phase + i) * 4;
        line(x, mantleTop + 35, x + offset, surface + 22, "#f2a17a", 1.5);
      }
      ctx.fillStyle = "#8b4e38"; ctx.font = "9px monospace"; ctx.fillText("NEW CRUST", center + 16, mantleTop + 57);
    } else {
      ctx.fillStyle = "#73877f";
      ctx.beginPath(); ctx.moveTo(0, surface - 5); ctx.lineTo(center - 8, surface - 5); ctx.lineTo(center + 5, mantleTop); ctx.lineTo(0, mantleTop); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#637f81"; ctx.beginPath(); ctx.moveTo(w, surface - 5); ctx.lineTo(center + 8, surface - 5); ctx.lineTo(center - 5, mantleTop); ctx.lineTo(w, mantleTop); ctx.closePath(); ctx.fill();
      const offset = Math.sin(phase) * 11;
      line(center - 8 + offset, surface - 5, center - 8 + offset, mantleTop, "#e7896d", 3);
      line(center + 8 - offset, surface - 5, center + 8 - offset, mantleTop, "#e7896d", 3);
      arrow(center - 92, surface - 55, center - 28, surface - 55); arrow(center + 92, surface - 55, center + 28, surface - 55);
      ctx.strokeStyle = "#e69c74"; ctx.setLineDash([3, 5]); ctx.beginPath(); ctx.moveTo(center, surface - 4); ctx.lineTo(center, mantleTop); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = "#8b4e38"; ctx.font = "9px monospace"; ctx.fillText("FAULT", center + 20, mantleTop - 8);
    }
    line(0, surface, w, surface, "#c2b9a2", 2);
    ctx.fillStyle = "#526576"; ctx.font = "10px monospace"; ctx.fillText("LITHOSPHERE", 15, mantleTop - 12);
    ctx.fillStyle = "#7b4e58"; ctx.fillText("SLOWLY FLOWING MANTLE", 15, h - 15);
    const glow = ctx.createRadialGradient(center, h * .83, 4, center, h * .83, 55);
    glow.addColorStop(0, "#ff926622"); glow.addColorStop(1, "#ff926600");
    ctx.fillStyle = glow; ctx.fillRect(center - 55, h * .83 - 55, 110, 110);
  }
  function drawChart() {
    if (!chart.width) return;
    const cw = chart.getBoundingClientRect().width, ch = chart.getBoundingClientRect().height;
    chartCtx.clearRect(0, 0, cw, ch);
    const distance = metrics();
    const plotMax = Math.max(100, distance, ...history) * 1.1;
    const left = 36, right = cw - 9, top = 7, bottom = ch - 17;
    chartCtx.font = "8px monospace"; chartCtx.fillStyle = "#607589"; chartCtx.strokeStyle = "#d3dde6";
    [0, .5, 1].forEach((fraction) => {
      const y = bottom - fraction * (bottom - top);
      chartCtx.beginPath(); chartCtx.moveTo(left, y); chartCtx.lineTo(right, y); chartCtx.stroke();
      chartCtx.fillText(String(Math.round(plotMax * fraction)), 4, y + 3);
    });
    chartCtx.strokeStyle = "#65e2ca"; chartCtx.lineWidth = 2; chartCtx.beginPath();
    history.forEach((v, i) => {
      const x = left + (right - left) * i / Math.max(1, history.length - 1);
      const y = bottom - v / plotMax * (bottom - top);
      if (!i) chartCtx.moveTo(x, y); else chartCtx.lineTo(x, y);
    });
    chartCtx.stroke();
    chartCtx.fillStyle = "#ffce76"; chartCtx.beginPath(); chartCtx.arc(right - 2, bottom - distance / plotMax * (bottom - top), 3, 0, Math.PI * 2); chartCtx.fill();
    chartCtx.font = "8px monospace"; chartCtx.fillStyle = "#607589"; chartCtx.fillText("CUMULATIVE MOTION (km)", right - 140, ch - 2);
  }
  function frame(now) {
    const dt = last ? Math.min((now - last) / 1000, .05) : 0; last = now;
    if (model.running && dt) {
      model.elapsed += dt * model.timeScale * 1000000;
      if (history.length > 200) history.shift();
      history.push(model.rate * model.elapsed / 1e5);
    }
    metrics(); draw(); drawChart(); requestAnimationFrame(frame);
  }
  $("boundary").addEventListener("change", (event) => { model.type = event.target.value; });
  $("rate").addEventListener("input", (event) => { model.rate = Number(event.target.value); });
  $("timeScale").addEventListener("input", (event) => { model.timeScale = Number(event.target.value); });
  $("playButton").addEventListener("click", () => {
    model.running = !model.running;
    $("playIcon").textContent = model.running ? "Ⅱ" : "▶"; $("playText").textContent = model.running ? "Pause" : "Resume";
    $("playButton").setAttribute("aria-pressed", String(!model.running));
  });
  $("resetButton").addEventListener("click", () => {
    Object.assign(model, { type: "convergent", rate: 5, timeScale: 1, elapsed: 0, running: true });
    $("boundary").value = "convergent"; $("rate").value = 5; $("timeScale").value = 1; history = [0];
    $("playIcon").textContent = "Ⅱ"; $("playText").textContent = "Pause"; $("playButton").setAttribute("aria-pressed", "false");
  });
  window.addEventListener("resize", resize); resize(); requestAnimationFrame(frame);
})();
