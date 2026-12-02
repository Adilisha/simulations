(() => {
  const canvas = document.getElementById("simulation");
  const context = canvas.getContext("2d");
  const controls = {
    slope: document.getElementById("slope"),
    intercept: document.getElementById("intercept"),
    x: document.getElementById("input-x")
  };
  const number = value => Number(value);
  const format = value => {
    const rounded = Math.round(value * 10) / 10;
    return Object.is(rounded, -0) ? "0" : String(rounded);
  };
  const color = name => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

  function draw() {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) return;
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.clearRect(0, 0, width, height);

    const margin = { left: 48, right: 24, top: 24, bottom: 38 };
    const plotWidth = width - margin.left - margin.right;
    const plotHeight = height - margin.top - margin.bottom;
    const xMin = -10, xMax = 10, yMin = -10, yMax = 10;
    const px = x => margin.left + (x - xMin) / (xMax - xMin) * plotWidth;
    const py = y => margin.top + (yMax - y) / (yMax - yMin) * plotHeight;
    context.fillStyle = color("--canvas");
    context.fillRect(0, 0, width, height);
    context.font = "11px Segoe UI, sans-serif";
    context.textAlign = "center";
    context.textBaseline = "top";
    context.strokeStyle = color("--grid");
    context.lineWidth = 1;
    for (let x = xMin; x <= xMax; x += 1) {
      context.beginPath(); context.moveTo(px(x), margin.top); context.lineTo(px(x), margin.top + plotHeight); context.stroke();
      if (x % 2 === 0 && x !== 0) { context.fillStyle = color("--subtle"); context.fillText(String(x), px(x), py(0) + 7); }
    }
    for (let y = yMin; y <= yMax; y += 1) {
      context.beginPath(); context.moveTo(margin.left, py(y)); context.lineTo(margin.left + plotWidth, py(y)); context.stroke();
      if (y % 2 === 0 && y !== 0) { context.fillStyle = color("--subtle"); context.textAlign = "right"; context.textBaseline = "middle"; context.fillText(String(y), margin.left - 8, py(y)); }
    }
    context.strokeStyle = color("--axis");
    context.lineWidth = 1.5;
    context.beginPath(); context.moveTo(px(0), margin.top); context.lineTo(px(0), margin.top + plotHeight); context.moveTo(margin.left, py(0)); context.lineTo(margin.left + plotWidth, py(0)); context.stroke();
    context.fillStyle = color("--label");
    context.textAlign = "right"; context.textBaseline = "top"; context.fillText("x", margin.left + plotWidth, py(0) + 8);
    context.textAlign = "left"; context.textBaseline = "top"; context.fillText("y", px(0) + 7, margin.top);

    const m = number(controls.slope.value);
    const b = number(controls.intercept.value);
    context.save();
    context.beginPath(); context.rect(margin.left, margin.top, plotWidth, plotHeight); context.clip();
    context.strokeStyle = color("--line"); context.lineWidth = 3;
    context.beginPath(); context.moveTo(px(xMin), py(m * xMin + b)); context.lineTo(px(xMax), py(m * xMax + b)); context.stroke();
    const xIntercept = m === 0 ? null : -b / m;
    context.fillStyle = color("--intercept");
    if (xIntercept !== null && xIntercept >= xMin && xIntercept <= xMax) {
      context.beginPath(); context.arc(px(xIntercept), py(0), 5, 0, Math.PI * 2); context.fill();
    }
    if (b >= yMin && b <= yMax) { context.beginPath(); context.arc(px(0), py(b), 5, 0, Math.PI * 2); context.fill(); }
    const x = number(controls.x.value);
    const y = m * x + b;
    if (y >= yMin && y <= yMax) {
      context.setLineDash([4, 5]); context.strokeStyle = color("--point"); context.lineWidth = 1.5;
      context.beginPath(); context.moveTo(px(x), py(0)); context.lineTo(px(x), py(y)); context.stroke(); context.setLineDash([]);
      context.fillStyle = color("--point"); context.beginPath(); context.arc(px(x), py(y), 6, 0, Math.PI * 2); context.fill();
    }
    context.restore();

    const ruleSlope = format(m);
    const slopePart = m === 0 ? "" : m === 1 ? "x" : m === -1 ? "−x" : `${ruleSlope}x`;
    const interceptPart = b === 0 ? "" : b > 0 ? ` + ${format(b)}` : ` − ${format(Math.abs(b))}`;
    document.getElementById("slope-value").textContent = ruleSlope;
    document.getElementById("intercept-value").textContent = format(b);
    document.getElementById("input-value").textContent = format(x);
    document.getElementById("rule").textContent = `y = ${slopePart || (b === 0 ? "0" : format(b))}${slopePart ? interceptPart : ""}`;
    document.getElementById("output").textContent = format(y);
    document.getElementById("x-intercept").textContent = m === 0 ? (b === 0 ? "all x" : "none") : format(-b / m);
    document.getElementById("rate").textContent = `${m > 0 ? "+" : ""}${format(m)} y / x`;
  }

  Object.values(controls).forEach(control => control.addEventListener("input", draw));
  document.getElementById("reset").addEventListener("click", () => {
    controls.slope.value = "1"; controls.intercept.value = "0"; controls.x.value = "2"; draw();
  });
  document.getElementById("theme-toggle").addEventListener("click", event => {
    const dark = document.documentElement.dataset.theme !== "dark";
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    event.currentTarget.textContent = dark ? "Use light theme" : "Use dark theme";
    event.currentTarget.setAttribute("aria-pressed", String(dark));
    draw();
  });
  new ResizeObserver(draw).observe(canvas);
  draw();
})();
