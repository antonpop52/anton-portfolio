"use strict";
window.openBooking = (() => {
 const find=(s)=>document.querySelector(s), get=(s)=>document.getElementById(s);
 const dialog=get("booking"),form=get("booking-form"),service=get("service");
 const dayButton=get("day-button"),dayLabel=get("day-label"),calendar=get("calendar"), days=get("cal-days");
 const prev=get("cal-prev"),next=get("cal-next"),monthLabel=get("cal-month"),times=get("time-options"),timeHint=get("time-hint"),error=get("booking-error");
 const title=get("booking-title"),note=get("booking-note"),confirm=get("confirmation"),summary=get("summary");
 const zone="Europe/Moscow", dayMs=86400000, storageKey="filin-local-visits-v1";
 const dt=(options)=>new Intl.DateTimeFormat("ru-RU",{...options,timeZone:zone});
 const monthFormat=dt({month:"long",year:"numeric"}), fullDate=dt({weekday:"long",day:"numeric",month:"long"});
 const clockDate = new Intl.DateTimeFormat("en-CA",{timeZone:zone,year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"});
 const timeList=["09:30","10:30","11:30","12:30","14:00","15:00","16:00","17:00","18:00","19:00"];
 const getParts=()=>Object.fromEntries(clockDate.formatToParts(new Date()).filter(x=>x.type!=="literal").map(x=>[x.type,+x.value]));
 const textDate=(stamp)=>fullDate.format(new Date(stamp));
 const stampId=(stamp)=>new Date(stamp).toISOString().slice(0,10);
 const monthOf=(stamp)=>{const d=new Date(stamp);return Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),1,12);};
 const moveMonth=(stamp,n)=>{const d=new Date(stamp);return Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+n,1,12);};
 const localMemory=new Set();
 const readLocal=()=>{try{const rows=JSON.parse(localStorage.getItem(storageKey)||"[]");return new Set(Array.isArray(rows)?rows.filter(x=>typeof x==="string"):[]);}catch{return new Set();}};
 let local=readLocal(), start=0,end=0,month=0,chosenDay=null,chosenTime=null;
 const slotKey=(stamp,t)=>stampId(stamp)+" "+t;
 const remember=(stamp,t)=>{
  const key=slotKey(stamp,t);localMemory.add(key);local.add(key);
  try{const rows=[...new Set([...readLocal(),...local])].filter(x=>x.slice(0,10)>=stampId(start));localStorage.setItem(storageKey,JSON.stringify(rows));return true;}catch{return false;}
 };
 function availability(stamp){
  const n=Math.floor(stamp/dayMs), d=new Date(stamp), p=getParts();
  const today=Date.UTC(p.year,p.month-1,p.day,12);
  return timeList.map((t,i)=>{
   const [h,m]=t.split(":").map(Number);
   return {t,free:stamp>=start&&stamp<=end&&(n+3*i)%7>=2&&(n+5*i)%11!==0&&!(d.getUTCDay()===0&&i>6)&&!(stamp===today&&h*60+m<=p.hour*60+p.minute+30)&&!local.has(slotKey(stamp,t))};
  });
 }
 function showError(text=""){error.textContent=text;error.hidden=!text;}
 function calendarOpen(open){calendar.hidden=!open;dayButton.setAttribute("aria-expanded",String(open));}
 function renderCalendar(){
  monthLabel.textContent=monthFormat.format(new Date(month));
  prev.disabled=month<=monthOf(start);next.disabled=month>=monthOf(end);
  const offset=(new Date(month).getUTCDay()+6)%7, count=Math.round((moveMonth(month,1)-month)/dayMs);
  days.replaceChildren();
  for(let i=0;i<offset;i++){const s=document.createElement("span");s.setAttribute("aria-hidden","true");days.append(s);}
  for(let i=0;i<count;i++){
   const stamp=month+i*dayMs, button=document.createElement("button"), inRange=stamp>=start&&stamp<=end;
   const hasTime=inRange&&availability(stamp).some(x=>x.free);
   button.type="button";button.textContent=String(i+1);button.dataset.date=stampId(stamp);button.disabled=!inRange;
   button.setAttribute("aria-label",textDate(stamp)+(inRange?(hasTime?", есть свободное время":", нет свободного времени"):""));
   button.setAttribute("aria-pressed",String(chosenDay===stamp));if(hasTime)button.classList.add("day-free");
   button.addEventListener("click",()=>{
    if(chosenDay!==stamp)chosenTime=null;chosenDay=stamp;dayLabel.textContent=textDate(stamp);calendarOpen(false);renderTimes();showError();dayButton.focus();
   });days.append(button);
  }
 }
 function renderTimes(){
  times.replaceChildren();
  if(chosenDay===null){timeHint.textContent="Сначала выберите день.";return;}
  const options=availability(chosenDay);
  timeHint.textContent=options.some(x=>x.free)?"Занятое время зачёркнуто.":"В этот день нет свободного времени. Выберите другой день.";
  for(const {t,free} of options){
   const b=document.createElement("button");b.type="button";b.textContent=t;b.disabled=!free;
   b.setAttribute("aria-pressed",String(chosenTime===t));b.setAttribute("aria-label",t+(free?", свободно":", занято"));
   b.addEventListener("click",()=>{chosenTime=t;for(const el of times.children)el.setAttribute("aria-pressed",String(el===b));showError();});times.append(b);
  }
 }
 dayButton.addEventListener("click",()=>{const open=calendar.hidden;if(open){month=monthOf(chosenDay??start);renderCalendar();}calendarOpen(open);});
 prev.addEventListener("click",()=>{month=moveMonth(month,-1);renderCalendar();if(prev.disabled)next.focus();});
 next.addEventListener("click",()=>{month=moveMonth(month,1);renderCalendar();if(next.disabled)prev.focus();});
 calendar.addEventListener("keydown",event=>{if(event.key==="Escape"){event.preventDefault();event.stopPropagation();calendarOpen(false);dayButton.focus();}});
 form.addEventListener("submit",event=>{
  event.preventDefault();local=new Set([...readLocal(),...localMemory]);
  if(chosenDay===null){showError("Выберите день.");dayButton.focus();return;}
  if(!availability(chosenDay).some(x=>x.free&&x.t===chosenTime)){chosenTime=null;renderTimes();showError("Выберите свободное время.");times.querySelector("button:not(:disabled)")?.focus();return;}
  const saved=remember(chosenDay,chosenTime);
  summary.textContent=service.value+" · "+textDate(chosenDay)+" в "+chosenTime+" (МСК). "+(saved?"Выбор сохранён на этом устройстве. ":"Выбор не сохранится после закрытия страницы. ")+"Заявка не отправлена.";
  title.textContent="Время выбрано";note.hidden=true;form.hidden=true;confirm.hidden=false;confirm.querySelector("button").focus();
 });
 dialog.addEventListener("click",event=>{if(event.target===dialog)dialog.close();});
 return (name)=>{
  const services=window.filinServices??[];
  service.replaceChildren(...services.map(n=>new Option(n,n)));
  service.value=services.includes(name)?name:services[0];
  const p=getParts();start=Date.UTC(p.year,p.month-1,p.day,12);end=start+30*dayMs;month=monthOf(start);
  local=new Set([...readLocal(),...localMemory]);chosenDay=null;chosenTime=null;
  dayLabel.textContent="Выбрать день";calendarOpen(false);renderTimes();showError();
  form.hidden=false;confirm.hidden=true;note.hidden=false;title.textContent="Запись на приём";dialog.showModal();
 };
})();
