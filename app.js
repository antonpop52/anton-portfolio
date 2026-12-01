'use strict';
document.documentElement.classList.add('js');
const reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
let motionPaused=reducedMotion.matches;
const glyphs={
'А':['01110','11011','11011','11111','11011','11011','11011'],'Б':['11111','11000','11000','11110','11011','11011','11110'],'В':['11110','10001','10001','11110','10001','10001','11110'],'Г':['11111','11000','11000','11000','11000','11000','11000'],'Д':['01110','01010','01010','01010','01010','11111','10001'],'Е':['11111','10000','10000','11110','10000','10000','11111'],'Ж':['10101','10101','10101','01110','10101','10101','10101'],'З':['11110','00011','00011','01110','00011','00011','11110'],'И':['10001','10001','10011','10101','11001','10001','10001'],'Й':['01010','00100','11011','11011','11111','11111','11011'],'К':['11011','11011','11110','11100','11110','11011','11011'],'Л':['00111','00101','00101','00101','00101','01001','10001'],'М':['11011','11111','11111','11011','11011','11011','11011'],'Н':['11011','11011','11011','11111','11011','11011','11011'],'О':['01110','11011','11011','11011','11011','11011','01110'],'П':['11111','10001','10001','10001','10001','10001','10001'],'Р':['11110','11011','11011','11110','11000','11000','11000'],'С':['01111','10000','10000','10000','10000','10000','01111'],'Т':['11111','00100','00100','00100','00100','00100','00100'],'У':['11011','11011','11011','01111','00011','00011','11110'],'Ф':['00100','11111','10101','10101','11111','00100','00100'],'Х':['11011','11011','01110','00100','01110','11011','11011'],'Ц':['11010','11010','11010','11010','11010','11111','00001'],'Ч':['11011','11011','11011','11111','00011','00011','00011'],'Ш':['10101','10101','10101','10101','10101','10101','11111'],'Щ':['10101','10101','10101','10101','10101','11111','00001'],'Ъ':['11000','01000','01110','01011','01011','01011','01110'],'Ы':['11001','11001','11101','11011','11011','11011','11101'],'Ь':['10000','10000','11110','10001','10001','10001','11110'],'Э':['11110','00011','00011','01111','00011','00011','11110'],'Ю':['10010','10101','10101','11101','10101','10101','10010'],'Я':['01111','10001','10001','01111','00101','01001','10001'],'?':['11110','00011','00011','00110','00100','00000','00100'],'.':['0','0','0','0','0','1','1'],' ':['000','000','000','000','000','000','000']};
Object.assign(glyphs,{L:['10000','10000','10000','10000','10000','10000','11111'],E:glyphs['Е'],O:['01110','10001','10001','10001','10001','10001','01110'],N:['10001','11001','11001','10101','10011','10011','10001'],I:['11111','00100','00100','00100','00100','00100','11111'],D:['11110','10001','10001','10001','10001','10001','11110']});
// A small vector alphabet keeps the reference's square pixel construction in Cyrillic.
document.querySelectorAll('[data-pixel]').forEach(el=>{
 const chars=Array.from(el.dataset.pixel);let x=0;const ns='http://www.w3.org/2000/svg';const svg=document.createElementNS(ns,'svg');svg.setAttribute('aria-hidden','true');svg.setAttribute('shape-rendering','crispEdges');svg.setAttribute('preserveAspectRatio','none');
 chars.forEach((ch,i)=>{const matrix=glyphs[ch]||glyphs['?'];const g=document.createElementNS(ns,'g');g.setAttribute('class','pixel-letter');g.style.setProperty('--i',String(i));matrix.forEach((row,y)=>{let start=-1;for(let j=0;j<=row.length;j++){if(row[j]==='1'&&start<0)start=j;if(row[j]!=='1'&&start>=0){const r=document.createElementNS(ns,'rect');r.setAttribute('x',String(x+start));r.setAttribute('y',String(y));r.setAttribute('width',String(j-start));r.setAttribute('height','1');r.setAttribute('fill','currentColor');g.append(r);start=-1;}}});svg.append(g);x+=matrix[0].length+1;});
 svg.setAttribute('viewBox',`0 0 ${x-1} 7`);el.replaceChildren(svg);
});
const reveals=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('visible');reveals.unobserve(e.target)}}),{threshold:.1});document.querySelectorAll('.reveal').forEach(e=>reveals.observe(e));
const serviceRows = document.querySelectorAll('.service-row');
for (const row of serviceRows) {
 row.addEventListener('pointerenter', () => {
  for (const serviceRow of serviceRows) serviceRow.classList.toggle('active', serviceRow === row);
 });
}
document.querySelector('.service-list').addEventListener('pointerleave', () => {
 for (const row of serviceRows) row.classList.remove('active');
});
let scrollFrame=0;function onScroll(){if(scrollFrame)return;scrollFrame=requestAnimationFrame(()=>{scrollFrame=0;if(motionPaused)return;const services=document.querySelector('.services');const rect=services.getBoundingClientRect();if(rect.bottom>0&&rect.top<innerHeight){const progress=Math.min(1,Math.max(0,(innerHeight-rect.top)/(innerHeight+rect.height)));document.querySelector('.foil-object').style.transform=`translateY(${(progress-.5)*100}px) rotate(${(progress-.5)*25}deg)`}})}window.addEventListener('scroll',onScroll,{passive:true});
function updateMotion() {
 document.body.classList.toggle('motion-paused', motionPaused);
 for (const model of document.querySelectorAll('model-viewer')) model.autoRotate = !motionPaused;
}
reducedMotion.addEventListener('change', event => {
 motionPaused = event.matches;
 updateMotion();
});
updateMotion();
