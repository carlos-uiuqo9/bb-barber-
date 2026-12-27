// Piezas 3D que giran al bajar por la página: el logo como moneda y el poste de barbería.
// Un solo motor dibuja todas y copia cada una en su propio lienzo.
import * as T from './three.module.min.js';
import {avance} from './avance.js';

const quieto=matchMedia('(prefers-reduced-motion:reduce)').matches;
const motor=new T.WebGLRenderer({antialias:true,alpha:true});
motor.toneMapping=T.NeutralToneMapping??T.LinearToneMapping;motor.setScissorTest(true);
let entorno;
{
  const e=new T.Scene();e.background=new T.Color('#4c4f55');
  const panel=(x,y,z,w,h,f)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(f,f,f),side:T.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);e.add(m)};
  panel(-5,2,3,2,7,6);panel(5,1,2,1.2,7,4);panel(0,6,1,6,4,3);panel(0,-5,3,5,2,1.4);
  const p=new T.PMREMGenerator(motor);entorno=p.fromScene(e,.03).texture;p.dispose();
}
const torno=(puntos,mat)=>new T.Mesh(new T.LatheGeometry(puntos.map(p=>new T.Vector2(...p)),96),mat);
const oro=new T.MeshStandardMaterial({color:'#e3a62f',metalness:1,roughness:.24});
const acero=new T.MeshStandardMaterial({color:'#eef0f3',metalness:.65,roughness:.2});

async function moneda(){
  const mapa=await new T.TextureLoader().loadAsync('img/logo.jpg');mapa.colorSpace=T.SRGBColorSpace;mapa.anisotropy=8;
  const g=new T.Group(),j=new T.Group();
  const cara=new T.MeshPhysicalMaterial({map:mapa,roughness:.4,clearcoat:.5,clearcoatRoughness:.2,emissive:'#fff',emissiveMap:mapa,emissiveIntensity:.6});
  for(const s of[1,-1]){const c=new T.Mesh(new T.CircleGeometry(1.0,96),cara);c.position.z=s*.11;if(s<0)c.rotation.y=Math.PI;g.add(c)}
  j.add(torno([[1,.105],[1.01,.15],[1.05,.165],[1.09,.14],[1.1,.1],[1.1,-.1],[1.09,-.14],[1.05,-.165],[1.01,-.15],[1,-.105]],oro));
  // canto estriado
  const n=120,estrias=new T.InstancedMesh(new T.BoxGeometry(.03,.2,.022),oro,n),o=new T.Object3D();
  for(let i=0;i<n;i++){const a=i/n*Math.PI*2;o.position.set(Math.cos(a)*1.1,0,Math.sin(a)*1.1);o.rotation.y=-a;o.updateMatrix();estrias.setMatrixAt(i,o.matrix)}
  j.add(estrias);j.rotation.x=Math.PI/2;g.add(j);
  return{g,alto:2.42,ancho:2.42,mueve(d){g.rotation.set(d*.5,d*Math.PI*2.2,0)}};
}
function poste(){
  const c=document.createElement('canvas');c.width=512;c.height=512;const x=c.getContext('2d');
  x.fillStyle='#fff';x.fillRect(0,0,512,512);
  // franjas inclinadas que calzan al dar la vuelta
  for(let i=-1;i<2;i++)for(const[col,dy]of[['#c90f1d',0],['#1450c8',256]]){x.fillStyle=col;x.beginPath();const y=i*512+dy;x.moveTo(0,y+512);x.lineTo(512,y);x.lineTo(512,y+128);x.lineTo(0,y+640);x.fill()}
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(1,2);t.anisotropy=8;
  const g=new T.Group(),tubo=new T.Mesh(new T.CylinderGeometry(.5,.5,2.7,96,1,true),new T.MeshPhysicalMaterial({map:t,roughness:.3,clearcoat:1,clearcoatRoughness:.06}));g.add(tubo);
  for(const s of[1,-1]){
    const k=new T.Group();
    k.add(torno([[.5,1.3],[.64,1.3],[.66,1.33],[.66,1.41],[.64,1.44],[.56,1.44]],oro),torno([[.56,1.44],[.58,1.5],[.58,1.78],[.55,1.9],[.44,2],[.26,2.05],[0,2.06]],acero));
    const b=new T.Mesh(new T.SphereGeometry(s>0?.24:.14,48,32),oro);b.position.y=s>0?2.24:2.14;k.add(b);
    if(s<0)k.rotation.x=Math.PI;g.add(k);
  }
  return{g,alto:5,ancho:1.5,sigue:true,mueve(d,seg){g.rotation.set(.12+d*.9,d*2,.1+d*.5);tubo.rotation.y=seg*.9}};
}
const PIEZAS={moneda,poste};

const vivas=[];let andando=false;
function dibujar(p,seg){
  const w=p.caja.clientWidth,h=p.caja.clientHeight;if(!w||!h)return;
  const r=Math.min(devicePixelRatio||1,2),W=Math.round(w*r),H=Math.round(h*r),s=motor.domElement;
  if(s.width<W||s.height<H)motor.setSize(Math.max(s.width,W),Math.max(s.height,H),false);
  if(p.lienzo.width!==W||p.lienzo.height!==H){p.lienzo.width=W;p.lienzo.height=H}
  p.pieza.mueve(p.d,seg);
  p.camara.aspect=w/h;p.camara.position.z=Math.max(p.pieza.alto,p.pieza.ancho/p.camara.aspect)/2/Math.tan(Math.PI*13/180)+.6;p.camara.updateProjectionMatrix();
  motor.setViewport(0,0,W,H);motor.setScissor(0,0,W,H);motor.render(p.escena,p.camara);
  const c=p.lienzo.getContext('2d');c.clearRect(0,0,W,H);c.drawImage(s,0,s.height-H,W,H,0,0,W,H);
}
function cuadro(ms){
  let sigue=false;
  for(const p of vivas){
    if(!p.visible)continue;
    const meta=avance(p.caja),antes=p.d;p.d+=(meta-p.d)*.16;if(Math.abs(meta-p.d)<.0008)p.d=meta;
    const gira=p.pieza.sigue&&!quieto;
    if(p.d!==antes||p.sucio||gira){dibujar(p,quieto?0:ms/1000);p.sucio=false}
    if(p.d!==meta||gira)sigue=true;
  }
  andando=sigue;if(sigue)requestAnimationFrame(cuadro);
}
const arrancar=()=>{if(!andando){andando=true;requestAnimationFrame(cuadro)}};

export async function iniciar(cajas){
  motor.setPixelRatio(1);
  await Promise.all([...cajas].map(async caja=>{
    const pieza=await PIEZAS[caja.dataset.pieza](),escena=new T.Scene(),lienzo=document.createElement('canvas');
    escena.environment=entorno;escena.add(pieza.g);
    const sol=new T.DirectionalLight('#fff',1);sol.position.set(-2,4,6);escena.add(sol);
    const p={caja,pieza,escena,lienzo,camara:new T.PerspectiveCamera(26,1,.1,60),d:avance(caja),visible:false,sucio:true};
    vivas.push(p);dibujar(p,0);caja.replaceChildren(lienzo);
    new IntersectionObserver(([e])=>{p.visible=e.isIntersecting;p.sucio=true;if(p.visible)arrancar()},{rootMargin:'100px'}).observe(caja);
    new ResizeObserver(()=>{p.sucio=true;arrancar()}).observe(caja);
  }));
  addEventListener('scroll',arrancar,{passive:true});
}
