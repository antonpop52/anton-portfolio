"use strict";
(() => {
 const id=(s)=>document.getElementById(s);
 const form=id("feedback-form"),result=id("quiz-result"),options=id("quiz-options"),error=id("quiz-error");
 const question=id("quiz-question"),hint=id("quiz-hint"),progress=id("quiz-progress"),counter=id("quiz-counter");
 const prev=id("quiz-back"),next=id("quiz-next"),summary=id("quiz-summary"),status=id("quiz-status");
 const first={q:"С чем хотите обратиться?",label:"Услуга",hint:"Выберите то, что ближе к вашему вопросу.",items:[
  ["Имплантация и протезирование","implant"],["Лечение кариеса","tooth"],["Профессиональная гигиена","shine"],
  ["Ортодонтия","align"],["Детский приём","smile"],["Пока не знаю","help"]
 ]};
 const jaw={q:"Где нужно восстановить зубы?",label:"Область",hint:"Если пока не уверены, это можно уточнить с врачом.",items:[["На верхней челюсти","upper"],["На нижней челюсти","lower"],["На обеих челюстях","both"],["Пока не знаю","help"]]};
 const visit={q:"Какой это визит?",label:"Тип визита",hint:"Это поможет собрать вопросы к консультации.",items:[["Первичная консультация","visit"],["Повторный визит","repeat"],["Хочу второе мнение","chat"]]};
 const when={q:"Когда вам удобно прийти?",label:"Срок",hint:"На этом шаге не нужно выбирать точную дату.",items:[["На этой неделе","visit"],["В ближайший месяц","calendar"],["Дата пока не важна","time"]]};
 const topic={q:"Что хотите уточнить на консультации?",label:"Вопрос",hint:"Можно выбрать один главный вопрос.",items:[["Стоимость","cost"],["Как проходит приём","chat"],["Как подготовиться","list"],["Пока нет вопросов","help"]]};
 const art={
  implant:'<path d="M17 7h30l-5 20H22zM27 27v25h10V27m-13 9 16-3m-16 9 16-3m-16 9 16-3"/>',
  tooth:'<path d="M31 13c6-7 22-4 22 9 0 8-5 12-6 21-1 6-4 10-7 10-6 0-3-18-8-18s-2 18-8 18c-4 0-6-4-7-10-1-8-6-13-6-21 0-13 15-16 20-9z"/>',
  shine:'<path d="m31 7 4 15 15 4-15 4-4 15-4-15-15-4 15-4zM49 32l2.5 8.5L60 43l-8.5 2.5L49 54l-2.5-8.5L38 43l8.5-2.5z"/>',
  align:'<path d="M11 19c0 12 9 24 21 24s21-12 21-24M16 20l5 8m5-4 3 10m9-10-3 10m13-14-5 8"/>',
  smile:'<circle cx="32" cy="31" r="20"/><path d="M23 35q9 12 18 0"/><circle cx="25" cy="26" r="1.5"/><circle cx="39" cy="26" r="1.5"/>',
  help:'<circle cx="32" cy="31" r="20"/><path d="M26 26a6 6 0 1 1 8 6c-2 1-2 3-2 4m0 5h.01"/>',
  visit:'<rect x="14" y="12" width="36" height="42" rx="6"/><path d="M23 8v9m18-9v9M14 23h36m-26 14 5 5 11-11"/>',
  repeat:'<path d="M46 15a19 19 0 1 0 4 21M46 7v10H36"/>',
  chat:'<path d="M13 18a6 6 0 0 1 6-6h26a6 6 0 0 1 6 6v20a6 6 0 0 1-6 6H28l-11 8v-8a5 5 0 0 1-4-5zM22 25h20m-20 8h13"/>',
  calendar:'<rect x="12" y="15" width="40" height="37" rx="5"/><path d="M22 9v12m20-12v12m-30 6h40m-30 9h4m8 0h4m-16 7h4"/>',
  time:'<circle cx="32" cy="32" r="20"/><path d="M32 20v13l9 5"/>',
  cost:'<path d="M27 48V15h10a8 8 0 0 1 0 16H23m0 8h17"/>',
  list:'<rect x="16" y="11" width="32" height="42" rx="5"/><path d="M25 23h14m-14 9h14m-14 9h9"/>'
 };
 const jawLine='M9 22q4-9 12-9h22q8 0 12 9-5 6-11 6H20q-6 0-11-6zm10-6 1 9m7-11 1 12m8-12-1 12m9-10-1 9';
 const jawHalf=(flip,muted)=>`<path opacity="${muted?.27:1}" ${flip?'transform="translate(0 61) scale(1 -1)"':''} d="${jawLine}"/>`;
 const svg=(type)=>`<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false">${["upper","lower","both"].includes(type)?jawHalf(false,type==="lower")+jawHalf(true,type==="upper"):art[type]}</svg>`;
 const answer=Array(4).fill(null);let step=0;
 const steps=()=>[first,answer[0]===first.items[0][0]?jaw:visit,when,topic];
 function draw(moveFocus=false){
  const current=steps()[step];
  question.textContent=current.q;hint.textContent=current.hint;counter.textContent=`Шаг ${step+1} из ${answer.length}`;
  progress.value=step+1;prev.disabled=step===0;next.textContent=step===answer.length-1?"Посмотреть ответы":"Далее";
  error.hidden=true;options.replaceChildren();
  current.items.forEach(([label,icon],i)=>{
    const card=document.createElement("label");card.className="quiz-card";
    const radio=document.createElement("input");radio.type="radio";radio.name="quiz-answer";radio.value=label;radio.checked=answer[step]===label;
    const pict=document.createElement("span");pict.className="quiz-icon";pict.innerHTML=svg(icon);
    const text=document.createElement("span");text.className="quiz-text";text.textContent=label;
    const check=document.createElement("span");check.className="quiz-check";check.setAttribute("aria-hidden","true");check.textContent="✓";
    card.append(radio,pict,text,check);
    radio.addEventListener("change",()=>{if(step===0&&answer[0]!==label){answer[1]=null;}answer[step]=label;error.hidden=true;});
    options.append(card);
  });
  if(moveFocus)question.focus();
 }
 form.addEventListener("submit",event=>{
  event.preventDefault();
  if(!answer[step]){error.hidden=false;options.querySelector("input")?.focus();return;}
  if(step<answer.length-1){step++;draw(true);return;}
  summary.replaceChildren();
  steps().forEach(({label},i)=>{
   const row=document.createElement("div"), key=document.createElement("dt"),value=document.createElement("dd");
   key.textContent=label;value.textContent=answer[i];row.append(key,value);summary.append(row);
  });
  status.textContent="";form.hidden=true;result.hidden=false;id("quiz-result-title").focus();
 });
 prev.addEventListener("click",()=>{if(step>0){step--;draw(true);}});
 id("quiz-edit").addEventListener("click",()=>{step=0;result.hidden=true;form.hidden=false;draw(true);});
 id("quiz-book").addEventListener("click",()=>window.openBooking(answer[0]));
 id("quiz-copy").addEventListener("click",async()=>{
  const text=steps().map(({label},i)=>label+": "+answer[i]).join("\n");
  try{await navigator.clipboard.writeText(text);status.textContent="Ответы скопированы.";}
  catch{const box=document.createElement("textarea");box.value=text;box.readOnly=true;box.setAttribute("aria-label","Ответы для копирования");box.rows=4;
   if(!result.querySelector("textarea"))result.append(box);
   const area=result.querySelector("textarea");area.focus();area.select();status.textContent="Выделил ответы. Скопируйте их вручную.";}
 });
 draw();
})();
