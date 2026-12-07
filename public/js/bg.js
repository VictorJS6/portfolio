/* Fundo 3D: formas geométricas flutuando numa "outra dimensão", reagindo à rolagem */
{
const canvas=document.getElementById('bg');
let renderer;
try{
  if(!window.THREE)throw 0;
  renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'low-power'});
}catch{canvas.remove()}

if(renderer){
  const scene=new THREE.Scene();
  const camera=new THREE.PerspectiveCamera(45,1,0.1,100);
  camera.position.z=12;
  scene.fog=new THREE.Fog(0x000000,10,26);

  /* luz: céu azul, chão cinza, uma luz de recorte para dar volume */
  const hemi=new THREE.HemisphereLight(0x9cc1ff,0x4a5260,0.9);
  const key=new THREE.DirectionalLight(0xffffff,0.9);key.position.set(-5,6,8);
  const rim=new THREE.PointLight(0x4f8cff,1.2,40);rim.position.set(6,-4,6);
  scene.add(hemi,key,rim);

  const geos=[
    new THREE.IcosahedronGeometry(1,0),
    new THREE.OctahedronGeometry(1,0),
    new THREE.TorusGeometry(0.8,0.28,20,48),
    new THREE.BoxGeometry(1.3,1.3,1.3),
    new THREE.TetrahedronGeometry(1.1,0),
    new THREE.DodecahedronGeometry(0.95,0),
    new THREE.ConeGeometry(0.8,1.5,4),
    new THREE.TorusKnotGeometry(0.6,0.18,90,12)
  ];
  const mats={
    blue:new THREE.MeshStandardMaterial({color:0x3d6fe0,metalness:0.35,roughness:0.3,flatShading:true,transparent:true,opacity:0.92}),
    grey:new THREE.MeshStandardMaterial({color:0x8d98a8,metalness:0.5,roughness:0.35,flatShading:true,transparent:true,opacity:0.9}),
    deep:new THREE.MeshStandardMaterial({color:0x1f3f8f,metalness:0.4,roughness:0.4,flatShading:true,transparent:true,opacity:0.9})
  };
  const edgeMat=new THREE.LineBasicMaterial({color:0xbcd3ff,transparent:true,opacity:0.35});

  /* posições fixas por semente: mesmas formas em toda visita */
  let seed=7;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
  const SPAN=34; /* altura do "túnel" vertical em unidades 3D; as formas fazem loop nele */
  const shapes=[];
  const COUNT=innerWidth<700?9:14;
  for(let i=0;i<COUNT;i++){
    const g=geos[i%geos.length];
    const m=[mats.blue,mats.grey,mats.deep][i%3];
    const mesh=new THREE.Mesh(g,m);
    mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(g),edgeMat));
    const side=i%2?1:-1;
    const z=-2-rnd()*9;                         /* profundidade: perto anda mais rápido */
    const x=side*(4.2+rnd()*3.6)*(1-z/22);      /* nas laterais, longe do texto */
    mesh.userData={x,y0:(i/COUNT)*SPAN-SPAN/2+rnd()*2,z,
      speed:0.0038+z*0.00012,                    /* parallax: as mais próximas andam mais */
      rs:[(rnd()-.5)*0.25,(rnd()-.5)*0.3],
      bob:rnd()*Math.PI*2};
    const s=1.05+rnd()*1.15;mesh.scale.setScalar(s);  /* tamanho das formas */
    mesh.rotation.set(rnd()*3,rnd()*3,0);
    scene.add(mesh);shapes.push(mesh);
  }

  /* cores por tema */
  const applyTheme=()=>{
    const t=document.documentElement.dataset.theme;
    const dark=t?t==='dark':matchMedia('(prefers-color-scheme: dark)').matches;
    scene.fog.color.set(dark?0x0d1424:0xdfe6ef);
    hemi.intensity=dark?1.1:1.05;key.intensity=dark?1.1:0.9;
    mats.grey.color.set(dark?0x5d6878:0x9aa5b4);
    mats.deep.color.set(dark?0x24448f:0x2c55b8);
    edgeMat.opacity=dark?0.4:0.5;
    edgeMat.color.set(dark?0x9dbbff:0xffffff);
  };
  applyTheme();
  new MutationObserver(applyTheme).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change',applyTheme);

  const resize=()=>{
    const w=innerWidth,h=innerHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));
    renderer.setSize(w,h,false);
    camera.aspect=w/h;
    camera.position.z=w<700?15:12;               /* no celular afasta para as formas ficarem menores */
    camera.updateProjectionMatrix();
    draw(performance.now());
  };

  let scroll=scrollY,smooth=scrollY,running=true;
  const wrap=v=>((v+SPAN/2)%SPAN+SPAN)%SPAN-SPAN/2;
  const draw=now=>{
    const t=now/1000;
    const xs=Math.min(1,Math.max(0.5,camera.aspect/1.4)); /* telas estreitas: formas mais perto do centro */
    for(const m of shapes){
      const u=m.userData;
      m.position.set(u.x*xs,wrap(u.y0+smooth*u.speed)+Math.sin(t*0.5+u.bob)*0.15,u.z);
      m.rotation.x=u.rs[0]*t+smooth*0.0012+u.bob;
      m.rotation.y=u.rs[1]*t+smooth*0.0009;
    }
    camera.rotation.z=Math.sin(smooth*0.0004)*0.03; /* leve inclinação ao rolar */
    renderer.render(scene,camera);
  };
  const loop=now=>{
    if(!running)return;
    smooth+=(scroll-smooth)*0.08;
    draw(now);
    requestAnimationFrame(loop);
  };
  addEventListener('scroll',()=>{scroll=scrollY},{passive:true});
  const resizeObs=new ResizeObserver(resize);resizeObs.observe(document.documentElement);
  document.addEventListener('visibilitychange',()=>{
    running=!document.hidden;
    if(running)requestAnimationFrame(loop);
  });
  resize();
  running=true;
  requestAnimationFrame(loop);
}
}
