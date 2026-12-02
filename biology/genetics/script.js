(() => {
  const canvas=document.querySelector("#simulation"),ctx=canvas.getContext("2d");
  const chart=document.querySelector("#chart"),cctx=chart.getContext("2d");
  const aInput=document.querySelector("#initial-a"),sInput=document.querySelector("#selection"),mInput=document.querySelector("#mutate"),bInput=document.querySelector("#bottleneck");
  const aOut=document.querySelector("#initial-a-value"),sOut=document.querySelector("#selection-value"),mOut=document.querySelector("#mutate-value"),bOut=document.querySelector("#bottleneck-value");
  const pause=document.querySelector("#pause"),reset=document.querySelector("#reset"),themeToggle=document.querySelector("#theme-toggle");
  const statA=document.querySelector("#stat-a"),statTypes=document.querySelector("#stat-types"),statGen=document.querySelector("#stat-gen"),badge=document.querySelector("#generation");
  let initialA=.5,selection=.2,mutation=.005,popSize=200,running=true,w=0,h=0,last=0,generation=0,timer=0;
  let organisms=[],history=[];
  const rand=(a,b)=>a+Math.random()*(b-a);
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  function makeOrganism(genotype){return{x:rand(12,w-12),y:rand(12,h-12),vx:rand(-14,14),vy:rand(-14,14),genotype,phase:rand(0,Math.PI*2)}}
  function genotypeFromAlleles(p){
    const x=Math.random()<p?"A":"a",y=Math.random()<p?"A":"a";return x===y?(x==="A"?"AA":"aa"):(x==="A"?"Aa":"Aa");
  }
  function resetSimulation(){
    generation=0;organisms=[];history=[];
    for(let i=0;i<popSize;i++)organisms.push(makeOrganism(genotypeFromAlleles(initialA)));
    record();
  }
  function resize(){
    const r=canvas.getBoundingClientRect(),d=devicePixelRatio||1;w=r.width;h=r.height;canvas.width=w*d;canvas.height=h*d;ctx.setTransform(d,0,0,d,0,0);
    const cr=chart.getBoundingClientRect(),cd=devicePixelRatio||1;chart.width=cr.width*cd;chart.height=cr.height*cd;cctx.setTransform(cd,0,0,cd,0,0);
  }
  function alleleFrequency(){
    let copies=0;
    for(const o of organisms){copies+=o.genotype==="AA"?2:o.genotype==="Aa"?1:0}
    return organisms.length?copies/(organisms.length*2):0;
  }
  function nextGeneration(){
    let p=alleleFrequency();
    const next=[];
    for(let i=0;i<popSize;i++){
      let genotype=genotypeFromAlleles(p);
      let alleles=genotype==="AA"?["A","A"]:genotype==="aa"?["a","a"]:["A","a"];
      alleles=alleles.map(a=>Math.random()<mutation?(a==="A"?"a":"A"):a);
      genotype=alleles[0]===alleles[1]?(alleles[0]==="A"?"AA":"aa"):"Aa";
      const survival=genotype==="aa"?1/(1+selection):genotype==="Aa"?1:1+selection*.15;
      if(Math.random()<clamp(survival,0,1.15))next.push(makeOrganism(genotype));
    }
    while(next.length<popSize)next.push(makeOrganism(genotypeFromAlleles(p)));
    organisms=next.slice(0,popSize);generation++;
  }
  function update(dt){
    organisms.forEach(o=>{o.phase+=dt;o.x+=o.vx*dt;o.y+=o.vy*dt;if(o.x<8||o.x>w-8)o.vx*=-1;if(o.y<8||o.y>h-8)o.vy*=-1;o.x=clamp(o.x,8,w-8);o.y=clamp(o.y,8,h-8)});
  }
  function draw(){
    ctx.clearRect(0,0,w,h);ctx.fillStyle=getComputedStyle(document.documentElement).getPropertyValue("--canvas").trim();ctx.fillRect(0,0,w,h);
    for(const o of organisms){
      const color=o.genotype==="AA"?"#9d78df":o.genotype==="Aa"?"#55a6d7":"#d8d6e5";
      ctx.beginPath();ctx.arc(o.x,o.y,6+Math.sin(o.phase*2)*.5,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();
      ctx.beginPath();ctx.arc(o.x-2,o.y-1,1.5,0,Math.PI*2);ctx.fillStyle="rgba(20,26,45,.55)";ctx.fill();
    }
  }
  function record(){
    const p=alleleFrequency(),aa=organisms.filter(o=>o.genotype==="AA").length,aahet=organisms.filter(o=>o.genotype==="Aa").length,aaRec=organisms.filter(o=>o.genotype==="aa").length;
    history.push({p,dominant:(aa+aahet)/(organisms.length||1)});if(history.length>240)history.shift();drawChart();
  }
  function drawChart(){
    const r=chart.getBoundingClientRect(),cw=r.width,ch=r.height;if(!cw||!ch)return;cctx.clearRect(0,0,cw,ch);
    const grid=getComputedStyle(document.documentElement).getPropertyValue("--grid").trim();cctx.strokeStyle=grid;cctx.lineWidth=1;
    for(let i=1;i<4;i++){const y=ch*i/4;cctx.beginPath();cctx.moveTo(0,y);cctx.lineTo(cw,y);cctx.stroke()}
    if(history.length<2){cctx.fillStyle="#9aa8bd";cctx.font="11px system-ui";cctx.textAlign="center";cctx.fillText("Collecting data…",cw/2,ch/2);return}
    function plot(key,color){cctx.beginPath();history.forEach((p,i)=>{const x=i/(history.length-1)*cw,y=ch-4-p[key]*(ch-10);i?cctx.lineTo(x,y):cctx.moveTo(x,y)});cctx.strokeStyle=color;cctx.lineWidth=2;cctx.stroke()}
    plot("p","#9d78df");plot("dominant","#55a6d7");
  }
  function updateStats(){
    const p=alleleFrequency(),counts={AA:0,Aa:0,aa:0};organisms.forEach(o=>counts[o.genotype]++);
    statA.textContent=Math.round(p*100)+"%";statTypes.textContent=`${counts.AA}/${counts.Aa}/${counts.aa}`;statGen.textContent=generation;badge.textContent=`Generation ${generation}`;
  }
  function updateOutputs(){aOut.textContent=Math.round(initialA*100)+"%";sOut.textContent=Math.round(selection*100)+"%";mOut.textContent=(mutation*100).toFixed(1)+"%";bOut.textContent=popSize}
  aInput.addEventListener("input",()=>{initialA=+aInput.value/100;updateOutputs()});
  sInput.addEventListener("input",()=>{selection=+sInput.value/100;updateOutputs()});
  mInput.addEventListener("input",()=>{mutation=+mInput.value/100;updateOutputs()});
  bInput.addEventListener("input",()=>{popSize=+bInput.value;updateOutputs()});
  pause.addEventListener("click",()=>{running=!running;pause.textContent=running?"Pause":"Resume"});
  reset.addEventListener("click",()=>{initialA=.5;selection=.2;mutation=.005;popSize=200;aInput.value=50;sInput.value=20;mInput.value=.5;bInput.value=200;running=true;pause.textContent="Pause";updateOutputs();resetSimulation()});
  themeToggle.addEventListener("click",()=>{const root=document.documentElement,light=root.dataset.theme==="light";root.dataset.theme=light?"dark":"light";themeToggle.textContent=light?"Use light theme":"Use dark theme";document.querySelector('meta[name="theme-color"]').content=light?"#111827":"#f5f3fb";draw();drawChart()});
  function frame(ts){if(!last)last=ts;const dt=Math.min(.05,(ts-last)/1000);last=ts;if(running){update(dt);timer+=dt;if(timer>=.9){timer=0;nextGeneration();record()}}updateStats();draw();requestAnimationFrame(frame)}
  new ResizeObserver(resize).observe(canvas);new ResizeObserver(drawChart).observe(chart);
  resize();resetSimulation();updateOutputs();requestAnimationFrame(frame);
})();
