(() => {
  const canvas = document.getElementById("simulation");
  const context = canvas.getContext("2d");
  const meanControl = document.getElementById("population-mean");
  const sdControl = document.getElementById("population-sd");
  const sizeControl = document.getElementById("sample-size");
  const sampleMeans = [];
  let latestSample = [];
  const color = name => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  const format = value => {
    const rounded = Math.round(value * 100) / 100;
    return (Object.is(rounded, -0) ? 0 : rounded).toFixed(2);
  };

  function gaussian() {
    const u = Math.max(Number.EPSILON, Math.random());
    const v = Math.random();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }

  function generateSample(render = true) {
    const mean = Number(meanControl.value), sd = Number(sdControl.value);
    const sample = Array.from({ length: Number(sizeControl.value) }, () => mean + sd * gaussian());
    const sampleMean = sample.reduce((sum, value) => sum + value, 0) / sample.length;
    const variance = sample.reduce((sum, value) => sum + (value - sampleMean) ** 2, 0) / (sample.length - 1);
    latestSample = sample;
    sampleMeans.push(sampleMean);
    if (sampleMeans.length > 500) sampleMeans.shift();
    document.getElementById("sample-mean").textContent = format(sampleMean);
    document.getElementById("sample-sd").textContent = format(Math.sqrt(variance));
    document.getElementById("replicate-count").textContent = String(sampleMeans.length);
    if (render) draw();
  }

  function draw() {
    const width = canvas.clientWidth, height = canvas.clientHeight;
    if (!width || !height) return;
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.round(width * ratio); canvas.height = Math.round(height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0); context.clearRect(0, 0, width, height);
    context.fillStyle = color("--canvas"); context.fillRect(0, 0, width, height);
    const mu = Number(meanControl.value), sigma = Number(sdControl.value), n = Number(sizeControl.value);
    const standardError = sigma / Math.sqrt(n);
    document.getElementById("mean-value").textContent = format(mu);
    document.getElementById("sd-value").textContent = Number(sigma).toFixed(1);
    document.getElementById("size-value").textContent = String(n);
    document.getElementById("standard-error").textContent = format(standardError);

    const left = 54, right = 22, plotWidth = width - left - right;
    const topStart = 44, chartGap = 54;
    const topHeight = Math.max(130, Math.round((height - chartGap - 98) * 0.47));
    const bottomStart = topStart + topHeight + chartGap, bottomHeight = height - bottomStart - 45;
    const xMin = mu - 4 * sigma, xMax = mu + 4 * sigma;
    const topMaxY = 1 / (sigma * Math.sqrt(2 * Math.PI));
    const px = (value, min, max) => left + (value - min) / (max - min) * plotWidth;
    const normalPdf = (value, center, spread) => Math.exp(-0.5 * ((value - center) / spread) ** 2) / (spread * Math.sqrt(2 * Math.PI));
    context.font = "11px Segoe UI, sans-serif";

    context.fillStyle = color("--label"); context.textAlign = "left"; context.textBaseline = "alphabetic";
    context.font = "600 12px Segoe UI, sans-serif"; context.fillText("One sample from the population", left, 25);
    context.font = "11px Segoe UI, sans-serif";
    const topY = value => topStart + topHeight - value / topMaxY * (topHeight - 22);
    context.strokeStyle = color("--grid"); context.lineWidth = 1;
    for (let index = 0; index <= 4; index++) {
      const value = xMin + (xMax - xMin) * index / 4;
      const x = px(value, xMin, xMax);
      context.beginPath(); context.moveTo(x, topStart); context.lineTo(x, topStart + topHeight); context.stroke();
      context.fillStyle = color("--subtle"); context.textAlign = "center"; context.textBaseline = "top"; context.fillText(format(value), x, topStart + topHeight + 6);
    }
    context.strokeStyle = color("--axis"); context.beginPath(); context.moveTo(left, topStart + topHeight); context.lineTo(width - right, topStart + topHeight); context.stroke();
    context.beginPath();
    for (let index = 0; index <= 200; index++) {
      const value = xMin + (xMax - xMin) * index / 200;
      const point = [px(value, xMin, xMax), topY(normalPdf(value, mu, sigma))];
      if (index === 0) context.moveTo(...point); else context.lineTo(...point);
    }
    context.strokeStyle = color("--population"); context.lineWidth = 2.5; context.stroke();
    const baseline = topStart + topHeight - 5;
    latestSample.forEach((value, index) => {
      if (value < xMin || value > xMax) return;
      context.fillStyle = color("--means"); context.beginPath();
      context.arc(px(value, xMin, xMax), baseline - (index % 3) * 5, 3.5, 0, Math.PI * 2); context.fill();
    });
    const meanX = px(mu, xMin, xMax);
    context.strokeStyle = color("--mean"); context.setLineDash([4, 4]); context.beginPath(); context.moveTo(meanX, topStart); context.lineTo(meanX, topStart + topHeight); context.stroke(); context.setLineDash([]);
    context.fillStyle = color("--label"); context.textAlign = "left"; context.textBaseline = "middle"; context.fillText("Sample observations", left, topStart + topHeight + 27);

    context.font = "600 12px Segoe UI, sans-serif"; context.textBaseline = "alphabetic"; context.fillStyle = color("--label");
    context.fillText("Distribution of repeated sample means", left, bottomStart - 16);
    const meanMin = mu - 4 * standardError, meanMax = mu + 4 * standardError;
    const bottomY = value => bottomStart + bottomHeight - value * bottomHeight * 0.9 / (topMaxY * Math.sqrt(n));
    context.strokeStyle = color("--grid"); context.lineWidth = 1;
    for (let index = 0; index <= 4; index++) {
      const value = meanMin + (meanMax - meanMin) * index / 4;
      const x = px(value, meanMin, meanMax);
      context.beginPath(); context.moveTo(x, bottomStart); context.lineTo(x, bottomStart + bottomHeight); context.stroke();
      context.fillStyle = color("--subtle"); context.font = "11px Segoe UI, sans-serif"; context.textAlign = "center"; context.textBaseline = "top"; context.fillText(format(value), x, bottomStart + bottomHeight + 6);
    }
    context.strokeStyle = color("--axis"); context.beginPath(); context.moveTo(left, bottomStart + bottomHeight); context.lineTo(width - right, bottomStart + bottomHeight); context.stroke();
    const bins = 20, counts = Array(bins).fill(0), binWidth = (meanMax - meanMin) / bins;
    sampleMeans.forEach(value => {
      const index = Math.floor((value - meanMin) / binWidth);
      if (index >= 0 && index < bins) counts[index]++;
    });
    const densityScale = sampleMeans.length ? 1 / (sampleMeans.length * binWidth) : 0;
    const barWidth = plotWidth / bins;
    counts.forEach((count, index) => {
      const density = count * densityScale;
      const barHeight = (bottomStart + bottomHeight) - bottomY(density);
      if (barHeight <= 0) return;
      context.fillStyle = color("--means");
      context.globalAlpha = 0.55;
      context.fillRect(left + index * barWidth + 1, bottomStart + bottomHeight - barHeight, Math.max(1, barWidth - 2), barHeight);
      context.globalAlpha = 1;
    });
    context.beginPath();
    for (let index = 0; index <= 200; index++) {
      const value = meanMin + (meanMax - meanMin) * index / 200;
      const point = [px(value, meanMin, meanMax), bottomY(normalPdf(value, mu, standardError))];
      if (index === 0) context.moveTo(...point); else context.lineTo(...point);
    }
    context.strokeStyle = color("--population"); context.lineWidth = 2.5; context.stroke();
    const bottomMeanX = px(mu, meanMin, meanMax);
    context.strokeStyle = color("--mean"); context.setLineDash([4, 4]); context.beginPath(); context.moveTo(bottomMeanX, bottomStart); context.lineTo(bottomMeanX, bottomStart + bottomHeight); context.stroke(); context.setLineDash([]);
  }

  [meanControl, sdControl, sizeControl].forEach(control => control.addEventListener("input", () => {
    sampleMeans.length = 0; latestSample = [];
    document.getElementById("sample-mean").textContent = "—";
    document.getElementById("sample-sd").textContent = "—";
    document.getElementById("replicate-count").textContent = "0";
    draw();
  }));
  document.getElementById("draw-sample").addEventListener("click", generateSample);
  document.getElementById("run-samples").addEventListener("click", () => {
    for (let index = 0; index < 100; index++) generateSample(false);
    draw();
  });
  document.getElementById("reset").addEventListener("click", () => {
    meanControl.value = "0"; sdControl.value = "1.5"; sizeControl.value = "8";
    sampleMeans.length = 0; latestSample = [];
    document.getElementById("sample-mean").textContent = "—";
    document.getElementById("sample-sd").textContent = "—";
    document.getElementById("replicate-count").textContent = "0";
    draw();
  });
  document.getElementById("theme-toggle").addEventListener("click", event => {
    const dark = document.documentElement.dataset.theme !== "dark";
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    event.currentTarget.textContent = dark ? "Use light theme" : "Use dark theme";
    event.currentTarget.setAttribute("aria-pressed", String(dark)); draw();
  });
  new ResizeObserver(draw).observe(canvas);
  draw();
})();
