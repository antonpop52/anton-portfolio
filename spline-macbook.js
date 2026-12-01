const host=document.querySelector('.macbook-object');
if(host){
 const observer=new IntersectionObserver(async entries=>{
  if(!entries.some(e=>e.isIntersecting))return;observer.disconnect();
  const fallback=host.querySelector('model-viewer');const canvas=document.createElement('canvas');canvas.className='spline-macbook';canvas.setAttribute('aria-hidden','true');host.append(canvas);
  try{
   const {Application}=await import('https://unpkg.com/@splinetool/runtime@2.0.225/build/runtime.js');
   const app=new Application(canvas);await app.load('https://prod.spline.design/w75W47oCmL7I3fVe/scene.splinecode');app.setBackgroundColor('#ffffff');
   const mobile = matchMedia('(max-width: 640px)');
   const fitModel = () => app.setZoom(mobile.matches ? 0.32 : 1);
   fitModel();
   mobile.addEventListener('change', fitModel);
   host.dataset.spline='loaded';canvas.dataset.objects=app.getAllObjects().map(o=>o.name).join('|');fallback?.remove();
   const model=app.getAllObjects().find(o=>o.name==='Macbook Pro M1 Max 14 Inch');const angle=model?.rotation.y;let frame=0;
   const rotate=time=>{if(model&&typeof angle==='number')model.rotation.y=angle+Math.sin(time*.0003)*.35;frame=requestAnimationFrame(rotate)};
   const motion=matchMedia('(prefers-reduced-motion: reduce)');const sync=()=>{cancelAnimationFrame(frame);if(document.hidden||motion.matches){app.stop()}else{app.play();frame=requestAnimationFrame(rotate)}};document.addEventListener('visibilitychange',sync);motion.addEventListener('change',sync);sync();
  }catch(error){canvas.remove();host.dataset.spline='fallback';console.warn('Spline could not load; displaying the local MacBook model.',error.message)}
 },{rootMargin:'250px'});observer.observe(host);
}
