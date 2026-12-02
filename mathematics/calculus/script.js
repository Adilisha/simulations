(() => {
  const canvas = document.getElementById("simulation");
  const context = canvas.getContext("2d");
  const selector = document.getElementById("function");
  const position = document.getElementById("position");
  const step = document.getElementById("step");
  const functions = {
    quadratic: { value: x => x * x / 4, derivative: x => x / 2 },
    sine: { value: x => Math.sin(x), derivative: x => Math.cos(x) },
    cubic: { value: x => 0.12 * x ** 3 - 0.5 * x, derivative: x => 0.36 * x * x - 0.5 }
  };
  const format = value => {
    const rounded = Math.round(value * 100) / 100;
    return (Object.is(rounded, -0) ? 0 : rounded).toFixed(2);
  };
  const color = name => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

  function draw() {
    const width = canvas.clientWidth, height = canvas.clientHeight;
    if (!width || !height) return;
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.round(width * ratio); canvas.height = Math.round(height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0); context.clearRect(0, 0, width, height);
    const margin = { left: 48, right: 22, top: 24, bottom: 38 };
    const plotWidth = width - margin.left - margin.right, plotHeight = height - margin.top - margin.bottom;
    const xMin = -5, xMax = 5, yMin = -6, yMax = 6;
    const px = x => margin.left + (x - xMin) / (xMax - xMin) * plotWidth;
    const py = y => margin.top + (yMax - y) / (yMax - yMin) * plotHeight;
    context.fillStyle = color("--canvas"); context.fillRect(0, 0, width, height);
    context.font = "11px Segoe UI, sans-serif"; context.textAlign = "center"; context.textBaseline = "top";
    context.strokeStyle = color("--grid"); context.lineWidth = 1;
    for (let x = xMin; x <= xMax; x += 1) {
      context.beginPath(); context.moveTo(px(x), margin.top); context.lineTo(px(x), margin.top + plotHeight); context.stroke();
      if (x !== 0) { context.fillStyle = color("--subtle"); context.fillText(String(x), px(x), py(0) + 7); }
    }
    for (let y = yMin; y <= yMax; y += 1) {
      context.beginPath(); context.moveTo(margin.left, py(y)); context.lineTo(margin.left + plotWidth, py(y)); context.stroke();
      if (y !== 0) { context.fillStyle = color("--subtle"); context.textAlign = "right"; context.textBaseline = "middle"; context.fillText(String(y), margin.left - 8, py(y)); }
    }
    context.strokeStyle = color("--axis"); context.lineWidth = 1.5;
    context.beginPath(); context.moveTo(px(0), margin.top); context.lineTo(px(0), margin.top + plotHeight); context.moveTo(margin.left, py(0)); context.lineTo(margin.left + plotWidth, py(0)); context.stroke();
    const fn = functions[selector.value], x = Number(position.value), dx = Number(step.value);
    const y = fn.value(x), derivative = fn.derivative(x), secant = (fn.value(x + dx) - y) / dx;
    const tangent = X => y + derivative * (X - x);
    context.save(); context.beginPath(); context.rect(margin.left, margin.top, plotWidth, plotHeight); context.clip();
    context.strokeStyle = color("--curve"); context.lineWidth = 3; context.beginPath();
    for (let index = 0; index <= 500; index++) {
      const currentX = xMin + (xMax - xMin) * index / 500;
      const currentY = fn.value(currentX);
      if (index === 0) context.moveTo(px(currentX), py(currentY)); else context.lineTo(px(currentX), py(currentY));
    }
    context.stroke();
    context.strokeStyle = color("--tangent"); context.lineWidth = 2; context.beginPath(); context.moveTo(px(xMin), py(tangent(xMin))); context.lineTo(px(xMax), py(tangent(xMax))); context.stroke();
    context.setLineDash([5, 5]); context.strokeStyle = color("--secant"); context.lineWidth = 2;
    context.beginPath(); context.moveTo(px(x), py(y)); context.lineTo(px(x + dx), py(fn.value(x + dx))); context.stroke(); context.setLineDash([]);
    context.fillStyle = color("--tangent"); context.beginPath(); context.arc(px(x), py(y), 5.5, 0, Math.PI * 2); context.fill();
    context.restore();

    const intercept = y - derivative * x;
    const slopeTerm = Math.abs(derivative) < 0.005
      ? ""
      : `${derivative < 0 ? "−" : ""}${format(Math.abs(derivative))}x`;
    const equation = !slopeTerm
      ? `y = ${intercept < 0 ? "− " : ""}${format(Math.abs(intercept))}`
      : Math.abs(intercept) < 0.005
        ? `y = ${slopeTerm}`
        : `y = ${slopeTerm} ${intercept < 0 ? "−" : "+"} ${format(Math.abs(intercept))}`;
    document.getElementById("position-value").textContent = Number(position.value).toFixed(1);
    document.getElementById("step-value").textContent = Number(step.value).toFixed(1);
    document.getElementById("function-value").textContent = format(y);
    document.getElementById("derivative-value").textContent = format(derivative);
    document.getElementById("secant-value").textContent = format(secant);
    document.getElementById("tangent-equation").textContent = equation;
  }

  selector.addEventListener("change", draw); position.addEventListener("input", draw); step.addEventListener("input", draw);
  document.getElementById("reset").addEventListener("click", () => { selector.value = "quadratic"; position.value = "1"; step.value = "0.5"; draw(); });
  document.getElementById("theme-toggle").addEventListener("click", event => {
    const dark = document.documentElement.dataset.theme !== "dark";
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    event.currentTarget.textContent = dark ? "Use light theme" : "Use dark theme";
    event.currentTarget.setAttribute("aria-pressed", String(dark)); draw();
  });
  new ResizeObserver(draw).observe(canvas);
  draw();
})();
