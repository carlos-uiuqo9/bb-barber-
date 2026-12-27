// Cuánto falta para que un elemento llegue a su punto de reposo (el centro de la pantalla).
// 0 = en reposo; 1 = a una pantalla de distancia, negativo antes de llegar y positivo después.
// Con "Reducir movimiento" activado (común en iPhone) los efectos siguen, pero a la mitad.
const fuerza=matchMedia('(prefers-reduced-motion:reduce)').matches?.5:1;
export function avance(e){
  let y=e.offsetHeight/2;for(let n=e;n;n=n.offsetParent)y+=n.offsetTop;
  const alto=innerHeight,fin=document.documentElement.scrollHeight-alto,reposo=Math.min(fin,Math.max(0,y-alto/2));
  const d=(scrollY-reposo)/alto,libre=.12;
  return Math.abs(d)<libre?0:(d-Math.sign(d)*libre)*fuerza;
}
// Las fotos marcadas con data-inclina giran como paneles mientras se baja.
export function inclinar(fotos){
  let pide=0;
  const pinta=()=>{pide=0;for(const f of fotos){
    const d=Math.max(-.8,Math.min(.8,avance(f)));
    f.style.transform=d?`perspective(1200px) rotateY(${d*f.dataset.inclina}deg) rotateX(${-d*16}deg) scale(${1-Math.abs(d)*.14})`:'';
  }};
  const avisa=()=>{pide||=requestAnimationFrame(pinta)};
  addEventListener('scroll',avisa,{passive:true});addEventListener('resize',avisa);pinta();
}
