import * as T from './three.js';
import {wrench,nut,bolt} from './wrench.js';
import {hammer} from './hammer.js';
import {tape} from './tape.js';

// Pre-filtered studio reflections, baked once to avoid generating an HDR
// environment on every phone. The PNG stores sqrt(radiance/9) in CubeUV layout.
async function lightMap(){
  const img=await new T.ImageLoader().loadAsync(new URL('./studio-map.png',import.meta.url).href);
  const canvas=document.createElement('canvas');
  const w=canvas.width=img.width, h=canvas.height=img.height;
  const ctx=canvas.getContext('2d');
  ctx.drawImage(img,0,0);
  const pixels=ctx.getImageData(0,0,w,h).data;
  const data=new Uint16Array(pixels.length);
  const table=Array.from({length:256},(_,i)=>T.DataUtils.toHalfFloat(9*(i/255)**2));
  for(let i=0;i<pixels.length;i++)data[i]=table[i%4===3?85:pixels[i]];
  const tex=new T.DataTexture(data,w,h,T.RGBAFormat,T.HalfFloatType);
  tex.mapping=T.CubeUVReflectionMapping;
  tex.minFilter=tex.magFilter=T.LinearFilter;
  tex.needsUpdate=true;
  return tex;
}
const finish=(color,metalness,roughness)=>new T.MeshStandardMaterial({color,metalness,roughness});
async function start(view){
  const canvas=view.querySelector('canvas');
  const context=canvas.getContext('webgl2',{antialias:true,alpha:true});
  if(!context)return;
  const renderer=new T.WebGLRenderer({canvas,context,antialias:true,alpha:true});
  renderer.toneMapping=T.NeutralToneMapping;
  renderer.toneMappingExposure=.925;
  renderer.setClearColor(0,0);
  const camera=new T.OrthographicCamera(-3.2,3.2,2.4,-2.4,.1,40);
  camera.position.z=10;
  const scene=new T.Scene();
  scene.environment=await lightMap();
  scene.environmentIntensity=.88;
  function light(color,power,x,y,z){
    const beam=new T.DirectionalLight(color,power);
    beam.position.set(x,y,z);
    scene.add(beam);
  }
  light(0xfff9f3,1.65,-4,7,3);
  light(0xc7dfff,.47,5,-3,3);
  light(0xff650c,1.95,4,6,-5);
  const m={
    steel:finish(0xcbd0d5,.91,.245),chrome:finish(0xebeff4,.97,.165),
    darkSteel:finish(0x5c616a,.83,.34),rubber:finish(0x24262b,.01,.66),
    black:finish(0x101015,.04,.59),orange:finish(0xff5b02,.07,.50),white:finish(0xffffff,0,.6)
  };
  // Grain follows the tool's local axes even as it turns.
  const noise=new Uint8Array(384*384*4);
  let seed=65;
  for(let i=0;i<noise.length;i+=4){
    seed=(seed*16807)%2147483647;
    noise[i]=noise[i+1]=noise[i+2]=204+Math.round(seed/2147483647*51);
    noise[i+3]=255;
  }
  const grain=new T.DataTexture(noise,384,384);
  grain.wrapS=grain.wrapT=T.RepeatWrapping;
  grain.magFilter=grain.minFilter=T.LinearFilter;
  grain.repeat.set(.31,1.02);grain.needsUpdate=true;
  m.steel.roughnessMap=m.steel.map=grain;
  m.steel.roughness=.34;
  const orbit=new T.Group(), model=new T.Group();
  scene.add(orbit);orbit.add(model);
  const modes=[
    {make:wrench,angles:[.285,.45,.845],width:5.01,height:4.12},
    {make:hammer,angles:[.25,.64,-.78],width:5.08,height:4.24},
    {make:tape,angles:[.28,.39,-.22],width:5.23,height:4.0}
  ];
  const details=[
    [nut(m),.6,2.01,1.06,.44,-.6,.11],
    [bolt(m),.72,-2,-.93,.47,-.48,-.74],
    [nut(m),.34,-.59,-1.64,-.67,.38,.73],
  ];
  for (const [obj,scale,x,y,a,b,c] of details) {
    scene.add(obj);
    obj.scale.setScalar(scale);
    obj.position.set(x,y,-3.2);obj.rotation.set(a,b,c);
  }
  let pose,index=-1,yaw=0,pitch=0,press=null;
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  let shown=false,dirty=true,frame,then=0,elapsed=0,active=true;
  function render(){
    const [a,b]=pose.angles;
    const t=motion.matches?0:elapsed;
    orbit.position.y=Math.sin(t*1.26)*.046;
    model.rotation.set(a+pitch,b+yaw+Math.sin(t*.78)*.115,0);
    for (const [n,[obj,,x,y,,b,c]] of details.entries()){
      obj.position.x=index===1?-x:x;
      obj.position.y=(index===2?(n===0?1.75:n===1?-1.51:-1.93):y)+.082*Math.sin(t*(1.28+n*.19));
      obj.rotation.y=b+.21*Math.sin(t*.76);
      obj.rotation.z=c+Math.sin(t*.58)*.33;
    }
    renderer.render(scene,camera);
    dirty=false;
  }
  function animate(now){
    frame=0;
    if(!active || !shown || document.hidden)return;
    if(dirty||now-then>=1000/32){
      if(!press&&!motion.matches)elapsed+=Math.min(65,now-then)*.001;
      then=now;
      render();
    }
    if(!motion.matches&&!press)frame=requestAnimationFrame(animate);
  }
  function paint(){
    dirty=true;
    if(!frame)frame=requestAnimationFrame(animate);
  }
  function size(){
    const w=canvas.clientWidth;
    if(!w)return;
    const target=Math.min(1440,Math.round(w*Math.min(2,devicePixelRatio||1)));
    if(canvas.width===target)return;
    renderer.setSize(target,Math.round(target*.75),false);
    paint();
  }
  function reset(){yaw=pitch=elapsed=0;paint()}
  function select(){
    const next=Number(view.dataset.model||0);
    if(index===next)return;
    const changing=index>=0;
    index=next;
    model.clear();
    pose=modes[index];
    pose.mesh??=pose.make(m);
    model.add(pose.mesh);
    const [a,b,c]=pose.angles;
    orbit.position.set(0,0,0);
    orbit.rotation.z=c;
    model.rotation.set(a,b,0);
    model.position.set(0,0,0);
    model.scale.setScalar(1);
    const bounds=new T.Box3().setFromObject(orbit,true);
    const dim=bounds.getSize(new T.Vector3());
    const scale=Math.min(pose.width/dim.x,pose.height/dim.y);
    model.scale.setScalar(scale);
    const center=bounds.getCenter(new T.Vector3()).applyAxisAngle(new T.Vector3(0,0,1),-c);
    model.position.copy(center).multiplyScalar(-scale);
    reset();
    if(active)render();
    if(changing && active && !motion.matches){
      canvas.animate([{opacity:.25,transform:'translateY(7px) scale(.96)'},{opacity:1,transform:'none'}],
        {duration:300,easing:'cubic-bezier(.2,.8,.25,1)'});
    }
  }
  canvas.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0)return;
    canvas.setPointerCapture(e.pointerId);
    press={x:e.clientX,y:e.clientY,yaw,pitch};
  });
  canvas.addEventListener('pointermove',e=>{
    if(!press||!e.isPrimary)return;
    const ratio=Math.PI*2/canvas.clientWidth;
    yaw=press.yaw+(e.clientX-press.x)*ratio;
    pitch=press.pitch+(e.clientY-press.y)*ratio;
    paint();
  });
  canvas.addEventListener('lostpointercapture',()=>{press=null;paint()});
  canvas.addEventListener('dblclick',reset);
  canvas.addEventListener('keydown',e=>{
    if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home'].includes(e.key))return;
    e.preventDefault();
    if(e.key==='Home')return reset();
    if(e.key==='ArrowLeft'||e.key==='ArrowRight')yaw+=e.key==='ArrowLeft'?-.28:.28;
    else pitch+=e.key==='ArrowUp'?-.28:.28;
    paint();
  });
  function showCanvas(enabled){
    active=enabled;
    view.classList.toggle('live',enabled);
    canvas.tabIndex=enabled?0:-1;
  }
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();showCanvas(false)});
  canvas.addEventListener('webglcontextrestored',()=>{showCanvas(true);paint()});
  size();
  select();
  showCanvas(true);
  view.addEventListener('modelchange',select);
  document.getElementById('reset-tool').addEventListener('click',reset);
  document.addEventListener('visibilitychange',paint);
  motion.addEventListener('change',paint);
  new ResizeObserver(size).observe(canvas);
  new IntersectionObserver(([info])=>{shown=info.isIntersecting;paint()}).observe(view);
}
const viewer=document.getElementById('viewer');
// Load the still first. The catalog and navigation can run while the GPU starts.
// A visitor opening a product link directly does not need a renderer at all.
if(viewer && 'IntersectionObserver' in window){
  const firstView=new IntersectionObserver(([entry])=>{
    if(!entry.isIntersecting)return;
    firstView.disconnect();
    function begin(){
      start(viewer).catch(error=>{
        viewer.classList.remove('live');
        console.warn('Using still illustrations.',error);
      });
    }
    if('requestIdleCallback' in window)requestIdleCallback(begin,{timeout:1100});
    else setTimeout(begin,100);
  });
  firstView.observe(viewer);
}
