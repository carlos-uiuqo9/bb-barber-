// Vitrina de productos en 3D. Un solo lienzo muestra el producto elegido, que se gira arrastrando.
import * as T from './three.module.min.js';
import {avance} from './avance.js';

const quieto=matchMedia('(prefers-reduced-motion:reduce)').matches;
const lector=new T.TextureLoader();
const textura=async n=>{const t=await lector.loadAsync(`img/3d/${n}.jpg`);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t};
const plastico=(color,mas={})=>new T.MeshPhysicalMaterial({color,roughness:.38,clearcoat:.5,clearcoatRoughness:.25,...mas});
const torno=(puntos,mat)=>new T.Mesh(new T.LatheGeometry(puntos.map(p=>new T.Vector2(...p)),96),mat);

// La tapa mira al frente para que se lea la etiqueta.
async function cera(nombre,color,base){
  const g=new T.Group(),j=new T.Group(),mapa=await textura('tapa-'+nombre);
  j.add(torno([[0,-.42],[.86,-.42],[.93,-.39],[.95,-.34],[.95,.02]],plastico(base,{roughness:.16,clearcoat:1})));
  j.add(torno([[.95,0],[1,0],[1,.33],[.992,.365],[.965,.385]],plastico(color)));
  const cara=new T.Mesh(new T.CircleGeometry(.968,96),new T.MeshPhysicalMaterial({map:mapa,roughness:.45,clearcoat:.35,clearcoatRoughness:.3}));
  cara.rotation.x=-Math.PI/2;cara.position.y=.385;j.add(cara);
  j.rotation.x=Math.PI/2;g.add(j);
  g.userData={yaw:-.42,pitch:.3,alto:2.45};return g;
}
// La etiqueta solo se fotografió por delante, así que se repite por detrás.
async function etiqueta(nombre,perfil,mat){
  const t=await textura('etiqueta-'+nombre);
  t.wrapS=T.RepeatWrapping;t.repeat.x=2;t.offset.x=.5;
  const m=torno(perfil,new T.MeshPhysicalMaterial({map:t,...mat})),p=m.geometry.attributes.position,uv=m.geometry.attributes.uv;
  const a=perfil[0][1],b=perfil.at(-1)[1];
  for(let i=0;i<p.count;i++)uv.setY(i,(p.getY(i)-a)/(b-a));
  return m;
}
async function polvo(){
  const g=new T.Group(),gris=plastico('#3b4046');
  g.add(await etiqueta('polvo',[[.52,-1.42],[.53,-1.1],[.535,.6],[.545,.78],[.525,.81],[.525,.85],[.525,1.38]],{roughness:.35,clearcoat:.6,clearcoatRoughness:.2}));
  g.add(torno([[.525,1.38],[.515,1.42],[.49,1.44],[0,1.445]],gris),torno([[0,-1.47],[.48,-1.47],[.51,-1.45],[.52,-1.42]],gris));
  g.userData={yaw:-.1,pitch:.14,alto:3.35};return g;
}
async function bebida(){
  const g=new T.Group(),metal=new T.MeshStandardMaterial({color:'#aeb2b8',metalness:.95,roughness:.28}),negro=new T.MeshStandardMaterial({color:'#25272b',metalness:.85,roughness:.3});
  g.add(await etiqueta('bebida',[[.61,-1.36],[.645,-1.3],[.65,-1.2],[.65,1.12],[.64,1.18],[.57,1.38]],{roughness:.28,metalness:.25,clearcoat:.7,clearcoatRoughness:.15}));
  g.add(torno([[0,-1.38],[.44,-1.38],[.48,-1.45],[.52,-1.45],[.61,-1.36]],metal),torno([[.57,1.38],[.585,1.42],[.58,1.45],[.55,1.45],[.53,1.36],[.5,1.35],[0,1.36]],negro));
  const anilla=new T.Mesh(new T.TorusGeometry(.13,.035,12,40),negro);
  anilla.rotation.x=Math.PI/2;anilla.scale.set(.85,1.25,1);anilla.position.set(0,1.385,.12);g.add(anilla);
  g.userData={yaw:-.08,pitch:.2,alto:3.45};return g;
}
const MODELOS={
  roja:()=>cera('roja','#c01822','#4d1519'),
  negra:()=>cera('negra','#33373a','#17191b'),
  fibra:()=>cera('fibra','#e9e9e4','#8d9092'),
  polvo,bebida
};

const lienzo=document.createElement('canvas');
const motor=new T.WebGLRenderer({canvas:lienzo,antialias:true,alpha:true,preserveDrawingBuffer:true});
motor.toneMapping=T.NeutralToneMapping??T.LinearToneMapping;
const escena=new T.Scene(),camara=new T.PerspectiveCamera(24,.9,.1,50);
{
  const estudio=new T.Scene();estudio.background=new T.Color('#5c5f65');
  const panel=(x,y,z,w,h,f)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(f,f,f),side:T.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);estudio.add(m)};
  panel(-5,2,3,2,7,5);panel(5,1,2,1.2,7,3.5);panel(0,6,1,6,4,3);
  const p=new T.PMREMGenerator(motor);escena.environment=p.fromScene(estudio,.03).texture;p.dispose();
}
const sol=new T.DirectionalLight('#fff',.8);sol.position.set(-2,4,6);escena.add(sol);

const limitar=(v,a,b)=>Math.min(b,Math.max(a,v)),hechos={};
const v={m:null,id:'',yaw:0,pitch:0,vaiven:0,vel:0,t:0,entra:0,mano:false,tocado:false,visible:false,sucio:true};
let andando=false,antes=0;
function pintar(){
  const w=lienzo.clientWidth,h=lienzo.clientHeight;if(!w||!h||!v.m)return;
  const d=Math.min(devicePixelRatio||1,2),s=motor.getSize(new T.Vector2());
  if(motor.getPixelRatio()!==d)motor.setPixelRatio(d);
  if(s.x!==w||s.y!==h)motor.setSize(w,h,false);
  const alto=v.m.userData.alto*1.06;
  camara.aspect=w/h;camara.position.z=alto/2/Math.tan(Math.PI*12/180)/Math.min(1,camara.aspect*(alto<3?1:1.2));camara.updateProjectionMatrix();
  const k=v.entra*v.entra;
  const baja=avance(lienzo.parentElement);   // al bajar, el envase llega girando y se va girando
  v.m.rotation.set(v.pitch+baja*.5,v.yaw+v.vaiven+k*4.5+baja*3.4,-baja*.35);v.m.scale.setScalar(1-k*.35);
  motor.render(escena,camara);
}
function cuadro(t){
  const dt=Math.min((t-antes)/1000,.05);antes=t;
  if(!v.visible||!v.m){andando=false;return}
  if(!v.mano){v.yaw+=v.vel*dt;v.vel*=Math.exp(-2.6*dt);if(Math.abs(v.vel)<.02)v.vel=0}
  v.entra=Math.max(0,v.entra-dt/.8);
  const solo=!v.tocado&&!quieto;
  if(solo){v.t+=dt;v.vaiven=Math.sin(v.t*.8)*.28}
  const sigue=v.mano||v.vel||v.entra||solo;
  if(sigue||v.sucio){pintar();v.sucio=false}
  andando=!!sigue;if(sigue)requestAnimationFrame(cuadro);
}
function arrancar(){v.sucio=true;if(!andando){andando=true;antes=performance.now();requestAnimationFrame(cuadro)}}
function tocar(){if(!v.tocado){v.tocado=true;v.yaw+=v.vaiven;v.vaiven=0}arrancar()}
let px=0,py=0,pt=0;
lienzo.addEventListener('pointerdown',e=>{tocar();v.mano=true;v.vel=0;px=e.clientX;py=e.clientY;pt=e.timeStamp;lienzo.setPointerCapture(e.pointerId);arrancar()});
lienzo.addEventListener('pointermove',e=>{
  if(!v.mano)return;
  const k=Math.PI*1.5/Math.min(lienzo.clientWidth,560),dx=(e.clientX-px)*k,dt=Math.max(e.timeStamp-pt,1)/1000;
  v.yaw+=dx;v.vel=limitar(v.vel*.5+dx/dt*.5,-9,9);
  v.pitch=limitar(v.pitch+(e.clientY-py)*k*.7,-.7,1);
  px=e.clientX;py=e.clientY;pt=e.timeStamp;
});
const soltar=e=>{if(!v.mano)return;v.mano=false;if(quieto||e.timeStamp-pt>80)v.vel=0;arrancar()};
lienzo.addEventListener('pointerup',soltar);lienzo.addEventListener('pointercancel',soltar);
lienzo.addEventListener('keydown',e=>{
  const g={ArrowLeft:[-.25,0],ArrowRight:[.25,0],ArrowUp:[0,-.15],ArrowDown:[0,.15]}[e.key];
  if(!g)return;e.preventDefault();tocar();v.yaw+=g[0];v.pitch=limitar(v.pitch+g[1],-.7,1);
});
async function mostrar(id,nombre){
  if(v.id===id&&v.m)return;
  v.id=id;const m=await (hechos[id]??=MODELOS[id]());
  if(v.id!==id)return;   // ya eligieron otro
  if(v.m)escena.remove(v.m);
  v.m=m;escena.add(m);
  Object.assign(v,{yaw:m.userData.yaw,pitch:m.userData.pitch,vaiven:0,vel:0,t:0,tocado:false,entra:quieto?0:1});
  lienzo.setAttribute('aria-label',nombre+'. Modelo 3D: gíralo con las flechas o arrastrando.');
  arrancar();
}
export async function iniciar(caja,id,nombre){
  lienzo.tabIndex=0;lienzo.setAttribute('role','img');
  await mostrar(id,nombre);caja.append(lienzo);
  new IntersectionObserver(([e])=>{v.visible=e.isIntersecting;if(v.visible)arrancar()},{rootMargin:'200px'}).observe(lienzo);
  addEventListener('scroll',()=>{if(v.visible)arrancar()},{passive:true});
  new ResizeObserver(arrancar).observe(lienzo);
  return{mostrar};
}
