(() => {
  const canvas=document.querySelector("#simulation"),ctx=canvas.getContext("2d");
  const chart=document.querySelector("#chart"),cctx=chart.getContext("2d");
  const grassInput=document.querySelector("#grass"),rabbitInput=document.querySelector("#rabbits"),foxInput=document.querySelector("#foxes"),droughtInput=document.querySelector("#drought");
  const grassOut=document.querySelector("#grass-value"),rabbitOut=document.querySelector("#rabbits-value"),foxOut=document.querySelector("#foxes-value"),droughtOut=document.querySelector("#drought-value");
  const pause=document.querySelector("#pause"),reset=document.querySelector("#reset"),themeToggle=document.querySelector("#theme-toggle"),status=document.querySelector("#status");
  const statR=document.querySelector("#stat-rabbits"),statF=document.querySelector("#stat-foxes"),statG=document.querySelector("#stat-grass");
  let grass=55,startRabbits=35,startFoxes=6,drought=0,running=true,w=0,h=0,last=0,chartTimer=0;
  let rabbits=[],foxes=[],plants=[],history=[];
  const rand=(a,b)=>a+Math.random()*(b-a);
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  function rabbit(x,y){return{x:x??rand(15,w-15),y:y??rand(15,h-15),vx:rand(-20,20),vy:rand(-20,20),energy:rand(55,90),age:0}}
  function fox(x,y){return{x:x??rand(15,w-15),y:y??rand(15,h-15),vx:rand(-16,16),vy:rand(-16,16),energy:rand(70,110),age:0}}
  function plant(){return{x:rand(8,w-8),y:rand(8,h-8),size:rand(2,4)}}
  function resetSimulation(){
    rabbits=[];foxes=[];plants=[];history=[];
    for(let i=0;i<startRabbits;i++)rabbits.push(rabbit());
    for(let i=0;i<startFoxes;i++)foxes.push(fox());
    for(let i=0;i<140;i++)plants.push(plant());
  }
  function resize(){
    const r=canvas.getBoundingClientRect(),d=devicePixelRatio||1;w=r.width;h=r.height;canvas.width=w*d;canvas.height=h*d;ctx.setTransform(d,0,0,d,0,0);
    const cr=chart.getBoundingClientRect(),cd=devicePixelRatio||1;chart.width=cr.width*cd;chart.height=cr.height*cd;cctx.setTransform(cd,0,0,cd,0,0);
  }
  function moveAgent(a,dt,speed){
    a.age+=dt;a.energy-=dt*(a===undefined?0:1);
    a.vx+=rand(-18,18)*dt;a.vy+=rand(-18,18)*dt;
    const mag=Math.hypot(a.vx,a.vy)||1;a.vx=a.vx/mag*speed;a.vy=a.vy/mag*speed;
    a.x+=a.vx*dt;a.y+=a.vy*dt;
    if(a.x<8||a.x>w-8){a.vx*=-1;a.x=clamp(a.x,8,w-8)}
    if(a.y<8||a.y>h-8){a.vy*=-1;a.y=clamp(a.y,8,h-8)}
  }
  function update(dt){
    const plantGrowth=(grass/100)*(1-drought/135);
    if(plants.length<140*Math.max(.15,plantGrowth)&&Math.random()<dt*plantGrowth*12)plants.push(plant());
    if(plants.length>Math.ceil(140*(.25+plantGrowth*.75)))plants.splice(0,plants.length-Math.ceil(140*(.25+plantGrowth*.75)));
    const nextR=[];
    for(const r of rabbits){
      moveAgent(r,dt,28);r.energy-=dt*.7;
      let nearest=-1,best=16;
      for(let i=0;i<plants.length;i++){const p=plants[i],d=Math.hypot(r.x-p.x,r.y-p.y);if(d<best){best=d;nearest=i}}
      if(nearest>=0){r.energy+=18;plants.splice(nearest,1)}
      if(r.energy>115&&rabbits.length+nextR.length<220&&r.age>3){r.energy-=55;nextR.push(rabbit(r.x+rand(-6,6),r.y+rand(-6,6)))}
      if(r.energy>0&&r.age<75)nextR.push(r);
    }
    rabbits=nextR;
    const eaten=new Set();
    const nextF=[];
    for(const f of foxes){
      moveAgent(f,dt,38);f.energy-=dt*1.1;
      let target=null,best=220;
      for(const r of rabbits){const d=Math.hypot(f.x-r.x,f.y-r.y);if(d<best){best=d;target=r}}
      if(target){const d=Math.max(1,Math.hypot(target.x-f.x,target.y-f.y));f.vx=(target.x-f.x)/d*38;f.vy=(target.y-f.y)/d*38}
      if(best<9){eaten.add(target);f.energy+=48}
      if(f.energy>150&&foxes.length+nextF.length<55&&f.age>4){f.energy-=70;nextF.push(fox(f.x+rand(-8,8),f.y+rand(-8,8)))}
      if(f.energy>0&&f.age<95)nextF.push(f);
    }
    foxes=nextF;if(eaten.size)rabbits=rabbits.filter(r=>!eaten.has(r));
  }
  function draw(){
    ctx.clearRect(0,0,w,h);ctx.fillStyle=getComputedStyle(document.documentElement).getPropertyValue("--canvas").trim();ctx.fillRect(0,0,w,h);
    ctx.fillStyle="#75aa50";
    for(const p of plants){ctx.beginPath();ctx.moveTo(p.x,p.y+3);ctx.quadraticCurveTo(p.x-3,p.y,p.x,p.y-p.size);ctx.moveTo(p.x,p.y+3);ctx.quadraticCurveTo(p.x+3,p.y,p.x,p.y-p.size);ctx.strokeStyle="#75aa50";ctx.lineWidth=1;ctx.stroke()}
    for(const r of rabbits){ctx.beginPath();ctx.ellipse(r.x,r.y,5,3.5,Math.atan2(r.vy,r.vx),0,Math.PI*2);ctx.fillStyle="#cfd7cb";ctx.fill();ctx.beginPath();ctx.arc(r.x+Math.cos(Math.atan2(r.vy,r.vx))*4,r.y+Math.sin(Math.atan2(r.vy,r.vx))*4,1.5,0,Math.PI*2);ctx.fillStyle="#4d554b";ctx.fill()}
    for(const f of foxes){ctx.beginPath();ctx.ellipse(f.x,f.y,7,4.5,Math.atan2(f.vy,f.vx),0,Math.PI*2);ctx.fillStyle="#df7445";ctx.fill();ctx.beginPath();ctx.moveTo(f.x-5,f.y-3);ctx.lineTo(f.x-8,f.y-7);ctx.lineTo(f.x-2,f.y-5);ctx.fill()}
  }
  function drawChart(){
    const r=chart.getBoundingClientRect(),cw=r.width,ch=r.height;if(!cw||!ch)return;cctx.clearRect(0,0,cw,ch);
    const grid=getComputedStyle(document.documentElement).getPropertyValue("--grid").trim();cctx.strokeStyle=grid;cctx.lineWidth=1;
    for(let i=1;i<4;i++){const y=ch*i/4;cctx.beginPath();cctx.moveTo(0,y);cctx.lineTo(cw,y);cctx.stroke()}
    if(history.length<2){cctx.fillStyle="#9aa8bd";cctx.font="11px system-ui";cctx.textAlign="center";cctx.fillText("Collecting data…",cw/2,ch/2);return}
    const max=Math.max(20,...history.flatMap(p=>[p.r,p.f]));
    function plot(key,color){cctx.beginPath();history.forEach((p,i)=>{const x=i/(history.length-1)*cw,y=ch-4-p[key]/max*(ch-10);i?cctx.lineTo(x,y):cctx.moveTo(x,y)});cctx.strokeStyle=color;cctx.lineWidth=2;cctx.stroke()}
    plot("r","#b9d58c");plot("f","#df7445");
  }
  function record(dt){chartTimer+=dt;if(chartTimer<.25)return;chartTimer=0;history.push({r:rabbits.length,f:foxes.length});if(history.length>240)history.shift();drawChart()}
  function updateStats(){
    statR.textContent=rabbits.length;statF.textContent=foxes.length;statG.textContent=Math.round(plants.length/140*100)+"%";
    status.innerHTML="<strong>Ecological note:</strong> Predator and prey populations often oscillate, but random motion and local encounters make the pattern irregular.";
    if(rabbits.length===0&&foxes.length===0)status.innerHTML="<strong>Collapse:</strong> both populations are extinct.";
    else if(rabbits.length===0)status.innerHTML="<strong>Prey extinct:</strong> foxes will soon lose their food supply.";
    else if(foxes.length===0)status.innerHTML="<strong>Predators absent:</strong> rabbits are now limited mainly by grass.";
  }
  function updateOutputs(){
    rabbitOut.textContent=startRabbits;foxOut.textContent=startFoxes;droughtOut.textContent=drought+"%";
    grassOut.textContent=grass<35?"Dry":grass<70?"Medium":"Lush";
  }
  grassInput.addEventListener("input",()=>{grass=+grassInput.value;updateOutputs()});
  rabbitInput.addEventListener("input",()=>{startRabbits=+rabbitInput.value;updateOutputs()});
  foxInput.addEventListener("input",()=>{startFoxes=+foxInput.value;updateOutputs()});
  droughtInput.addEventListener("input",()=>{drought=+droughtInput.value;updateOutputs()});
  pause.addEventListener("click",()=>{running=!running;pause.textContent=running?"Pause":"Resume"});
  reset.addEventListener("click",()=>{
    grass=55;startRabbits=35;startFoxes=6;drought=0;
    grassInput.value=55;rabbitInput.value=35;foxInput.value=6;droughtInput.value=0;
    running=true;pause.textContent="Pause";updateOutputs();resetSimulation();updateStats();
  });
  themeToggle.addEventListener("click",()=>{const root=document.documentElement,light=root.dataset.theme==="light";root.dataset.theme=light?"dark":"light";themeToggle.textContent=light?"Use light theme":"Use dark theme";document.querySelector('meta[name="theme-color"]').content=light?"#111827":"#f4f7ef";draw();drawChart()});
  function frame(ts){if(!last)last=ts;const dt=Math.min(.05,(ts-last)/1000);last=ts;if(running){update(dt);record(dt)}updateStats();draw();requestAnimationFrame(frame)}
  new ResizeObserver(resize).observe(canvas);new ResizeObserver(drawChart).observe(chart);
  resize();resetSimulation();updateOutputs();requestAnimationFrame(frame);
})();
