/* Tela de carregamento: contagem ligada ao carregamento real e saída em chuva de código */
{
const el=document.getElementById('loader');
if(el){
  const root=document.documentElement;
  const out=el.querySelector('output');
  const MIN=1500;            /* duração mínima da contagem (ms) */
  const MAX=8000;            /* se algo travar, libera o site mesmo assim */
  const start=performance.now();

  /* etapas reais: fontes, página inteira (3D incluso) e dados dos projetos */
  const steps={fonts:false,load:false,data:false};
  const doneCount=()=>Object.values(steps).filter(Boolean).length;
  document.fonts?.ready.then(()=>steps.fonts=true)??(steps.fonts=true);
  if(document.readyState==='complete')steps.load=true;else addEventListener('load',()=>steps.load=true);
  addEventListener('site:ready',()=>steps.data=true);

  let shown=0,finished=false,last=start;
  const tick=now=>{
    const elapsed=now-start,dt=Math.min(now-last,250);last=now;
    const real=doneCount()/3;                       /* 0..1 do que já carregou */
    const timeCap=Math.min(1,elapsed/MIN);          /* não passa do ritmo mínimo */
    let target=Math.min(real,timeCap)*100;
    if(real<1)target=Math.min(target,92+real*6);    /* segura perto do fim até tudo carregar */
    if(elapsed>MAX)target=100;
    shown+=(target-shown)*(1-Math.exp(-dt/110)); /* suavização por tempo, igual em qualquer aparelho */
    if(target-shown<0.4&&target>=100)shown=100;
    const v=Math.floor(shown);
    out.textContent=v+'%';
    el.style.setProperty('--p',shown.toFixed(2));
    if(v>=100&&!finished){finished=true;setTimeout(leave,280);return}
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);

  const done=()=>{el.remove();root.classList.remove('loading');dispatchEvent(new Event('loader:done'))};

  const leave=()=>{
    el.classList.add('out');
    setTimeout(rain,380);
  };

  /* chuva de código: cada coluna desce, acima dela a home aparece */
  const rain=()=>{
    const c=document.createElement('canvas');el.appendChild(c);
    const ctx=c.getContext('2d');
    const dpr=Math.min(devicePixelRatio||1,2);
    const W=innerWidth,H=innerHeight;
    c.width=W*dpr;c.height=H*dpr;ctx.scale(dpr,dpr);
    const fs=W<600?14:16;
    const cols=Math.ceil(W/fs);
    const TRAIL=fs*16;
    const T=1500;
    const CH='01{}[]<>/=;:+*#$&アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホ0101ABCDEFXYZconstletfn=>';
    const pick=()=>CH[Math.random()*CH.length|0];
    const col=Array.from({length:cols},()=>({
      delay:Math.random()*T*0.28,
      speed:(H+TRAIL+40)/(T*(0.62+Math.random()*0.38)),
      ch:Array.from({length:18},pick)
    }));
    /* cor do fundo do loader (mesmo tom do gradiente) */
    const bg=ctx.createLinearGradient(0,0,0,H);bg.addColorStop(0,'#0a1020');bg.addColorStop(.6,'#121a2b');bg.addColorStop(1,'#0a1020');
    ctx.font=`500 ${fs}px "SFMono-Regular",Consolas,"Liberation Mono",monospace`;
    ctx.textAlign='center';ctx.textBaseline='bottom';
    const t0=performance.now();
    const frame=now=>{
      const t=now-t0;
      ctx.clearRect(0,0,W,H);
      let alive=false;
      for(let i=0;i<cols;i++){
        const k=col[i],x=i*fs;
        const y=Math.max(0,(t-k.delay)*k.speed);  /* frente da coluna */
        if(y<H+TRAIL)alive=true;
        /* abaixo da frente: o loader ainda cobre */
        if(y<H){ctx.fillStyle=bg;ctx.fillRect(x,y,fs+1,H-y)}
        if(t<k.delay)continue;
        /* rastro de caracteres acima da frente, sumindo */
        if(Math.random()<0.25)k.ch[Math.random()*k.ch.length|0]=pick();
        for(let j=0;j<k.ch.length;j++){
          const cy=y-j*fs;if(cy<0)break;if(cy>H+fs)continue;
          const a=1-j/k.ch.length;
          ctx.fillStyle=j===0?`rgba(235,243,255,${a})`:j<3?`rgba(156,193,255,${a})`:`rgba(79,140,255,${a*0.8})`;
          ctx.fillText(k.ch[j],x+fs/2,cy);
        }
      }
      if(!el.classList.contains('rain'))el.classList.add('rain'); /* só depois do 1º quadro, sem piscar */
      if(alive&&t<T*1.6)requestAnimationFrame(frame);else done();
    };
    frame(performance.now());
  };
}
}
