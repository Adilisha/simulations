(() => {
  const canvas = document.querySelector("#simulation");
  const ctx = canvas.getContext("2d");
  const chart = document.querySelector("#chart");
  const cctx = chart.getContext("2d");
  const tempInput = document.querySelector("#temperature");
  const glucoseInput = document.querySelector("#glucose");
  const oxygenInput = document.querySelector("#oxygen");
  const tempOut = document.querySelector("#temperature-value");
  const glucoseOut = document.querySelector("#glucose-value");
  const oxygenOut = document.querySelector("#oxygen-value");
  const pause = document.querySelector("#pause");
  const reset = document.querySelector("#reset");
  const themeToggle = document.querySelector("#theme-toggle");
  const statATP = document.querySelector("#stat-atp");
  const statTotal = document.querySelector("#stat-total");
  const statEfficiency = document.querySelector("#stat-efficiency");
  let temperature = 37, glucose = 70, oxygen = 80, running = true;
  let w=0,h=0,last=0,elapsed=0,total=0,chartTimer=0;
  let molecules=[],history=[];

  const rand=(a,b)=>a+Math.random()*(b-a);
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  function spawnMolecule(type){return{x:rand(25,w-25),y:rand(25,h-25),vx:rand(-18,18),vy:rand(-18,18),type,r:rand(2.5,4)}}
  function resetSimulation(){
    molecules=[];
    for(let i=0;i<45;i++) molecules.push(spawnMolecule(i%4===0?"atp":i%3===0?"oxygen":"glucose"));
    elapsed=0;total=0;history=[];chartTimer=0;
  }
  function resize(){
    const r=canvas.getBoundingClientRect(), d=devicePixelRatio||1;
    w=r.width;h=r.height;canvas.width=w*d;canvas.height=h*d;ctx.setTransform(d,0,0,d,0,0);
    const cr=chart.getBoundingClientRect(), cd=devicePixelRatio||1;
    chart.width=cr.width*cd;chart.height=cr.height*cd;cctx.setTransform(cd,0,0,cd,0,0);
    molecules.forEach(m=>{m.x=clamp(m.x,15,w-15);m.y=clamp(m.y,15,h-15)});
  }
  function produce(){
    const substrate=glucose/100;
    const oxygenFactor=oxygen/100;
    const thermal=temperature>45?0.35:temperature<10?0.35:1-Math.abs(37-temperature)/38;
    return 32*substrate*Math.pow(oxygenFactor,0.7)*clamp(thermal,0.15,1);
  }
  function efficiency(){
    const max=32;return clamp(produce()/max*100,0,100);
  }
  function update(dt){
    const motion=.35+temperature/55;
    molecules.forEach(m=>{
      m.x+=m.vx*dt*motion;m.y+=m.vy*dt*motion;
      if(m.x<12||m.x>w-12)m.vx*=-1;
      if(m.y<12||m.y>h-12)m.vy*=-1;
    });
    const rate=produce();
    total+=rate*dt;
  }
  function drawOrganelles(){
    const cx=w/2,cy=h/2,rx=Math.min(w*.43,h*.42),ry=Math.min(h*.41,w*.34);
    ctx.beginPath();ctx.ellipse(cx,cy,rx,ry,0,0,Math.PI*2);
    ctx.fillStyle=getComputedStyle(document.documentElement).getPropertyValue("--canvas").trim();ctx.fill();
    ctx.strokeStyle="#78d5ca";ctx.lineWidth=6;ctx.stroke();
    ctx.strokeStyle="rgba(120,213,202,.32)";ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(cx,cy,rx-9,ry-9,0,0,Math.PI*2);ctx.stroke();
    ctx.beginPath();ctx.arc(cx+rx*.12,cy-ry*.15,Math.min(52,ry*.25),0,Math.PI*2);
    ctx.fillStyle="#5f4e82";ctx.fill();ctx.strokeStyle="#9d7fe8";ctx.lineWidth=3;ctx.stroke();
    ctx.beginPath();ctx.arc(cx+rx*.12,cy-ry*.15,12,0,Math.PI*2);ctx.fillStyle="#bea8f2";ctx.fill();
    for(let i=0;i<7;i++){
      const angle=i*2.399,a=cx-rx*.65+(i%3)*rx*.38,b=cy-ry*.35+(i%4)*ry*.28;
      ctx.save();ctx.translate(a,b);ctx.rotate(angle*.2);
      ctx.beginPath();ctx.ellipse(0,0,23,12,0,0,Math.PI*2);ctx.fillStyle="#315d72";ctx.fill();ctx.strokeStyle="#58bfae";ctx.lineWidth=3;ctx.stroke();
      ctx.beginPath();ctx.moveTo(-15,0);ctx.bezierCurveTo(-5,-8,5,8,15,0);ctx.strokeStyle="#9de1d1";ctx.lineWidth=2;ctx.stroke();ctx.restore();
    }
  }
  function draw(){
    ctx.clearRect(0,0,w,h);drawOrganelles();
    molecules.forEach(m=>{
      ctx.beginPath();ctx.arc(m.x,m.y,m.r,0,Math.PI*2);
      ctx.fillStyle=m.type==="glucose"?"#ef9e3d":m.type==="oxygen"?"#57a6f7":"#62d8bd";ctx.fill();
      ctx.strokeStyle="rgba(255,255,255,.45)";ctx.lineWidth=.7;ctx.stroke();
    });
  }
  function drawChart(){
    const r=chart.getBoundingClientRect(),cw=r.width,ch=r.height;if(!cw||!ch)return;
    cctx.clearRect(0,0,cw,ch);const grid=getComputedStyle(document.documentElement).getPropertyValue("--grid").trim();
    cctx.strokeStyle=grid;cctx.lineWidth=1;
    for(let i=1;i<4;i++){const y=ch*i/4;cctx.beginPath();cctx.moveTo(0,y);cctx.lineTo(cw,y);cctx.stroke()}
    if(history.length<2){cctx.fillStyle="#9aa8bd";cctx.font="11px system-ui";cctx.textAlign="center";cctx.fillText("Collecting data…",cw/2,ch/2);return}
    const max=Math.max(32,...history);cctx.beginPath();
    history.forEach((v,i)=>{const x=i/(history.length-1)*cw,y=ch-4-v/max*(ch-10);i?cctx.lineTo(x,y):cctx.moveTo(x,y)});
    cctx.strokeStyle="#62d8bd";cctx.lineWidth=2;cctx.stroke();
  }
  function record(dt){
    chartTimer+=dt;if(chartTimer<.25)return;chartTimer=0;history.push(produce());if(history.length>240)history.shift();drawChart();
  }
  function updateStats(){
    const rate=produce();statATP.textContent=rate.toFixed(1)+"/s";statTotal.textContent=Math.round(total).toLocaleString();statEfficiency.textContent=Math.round(efficiency())+"%";
  }
  function updateOutputs(){tempOut.textContent=temperature+"°C";glucoseOut.textContent=glucose+"%";oxygenOut.textContent=oxygen+"%"}
  tempInput.addEventListener("input",()=>{temperature=+tempInput.value;updateOutputs()});
  glucoseInput.addEventListener("input",()=>{glucose=+glucoseInput.value;updateOutputs()});
  oxygenInput.addEventListener("input",()=>{oxygen=+oxygenInput.value;updateOutputs()});
  pause.addEventListener("click",()=>{running=!running;pause.textContent=running?"Pause":"Resume"});
  reset.addEventListener("click",()=>{temperature=37;glucose=70;oxygen=80;tempInput.value=37;glucoseInput.value=70;oxygenInput.value=80;running=true;pause.textContent="Pause";updateOutputs();resetSimulation()});
  themeToggle.addEventListener("click",()=>{
    const root=document.documentElement;const light=root.dataset.theme==="light";root.dataset.theme=light?"dark":"light";themeToggle.textContent=light?"Use light theme":"Use dark theme";document.querySelector('meta[name="theme-color"]').content=light?"#111827":"#f3f7f7";draw();drawChart();
  });
  function frame(ts){if(!last)last=ts;const dt=Math.min(.05,(ts-last)/1000);last=ts;if(running){update(dt);record(dt)}elapsed+=running?dt:0;updateStats();draw();requestAnimationFrame(frame)}
  new ResizeObserver(resize).observe(canvas);new ResizeObserver(drawChart).observe(chart);
  resize();resetSimulation();updateOutputs();requestAnimationFrame(frame);
})();
