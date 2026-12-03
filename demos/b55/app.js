import {localRequest} from "./local.mjs";
import {jobs,clockParts,plusDays,weekday,dayLabel,rub,start,quote} from "./engine.mjs";
const $=id=>document.getElementById(id);
const messages=$("messages"), suggestions=$("suggestions"), send=$("send");
let state=start(), history=[], busy=false, answered=false;
let today=clockParts().date, slots=[], selectedDate=null, month=today.slice(0,7);
const monthLabel=new Intl.DateTimeFormat("ru-RU",{year:"numeric",month:"long",timeZone:"UTC"});
const safeText=(el,value)=>{el.textContent=value;};
const defaultNote="Не отправляйте телефон, госномер или другие личные данные.";
function button(text,opts={}){
 const b=document.createElement("button");b.type="button";b.textContent=text;
 if(opts.label)b.setAttribute("aria-label",opts.label);
 if(opts.pressed!==undefined)b.setAttribute("aria-pressed",opts.pressed);
 if(opts.disabled)b.disabled=true;
 return b;
}
async function api(url,data){return localRequest(url,data);}
function add(text,kind="agent",record=true){
 const box=document.createElement("article"),name=document.createElement("small"),p=document.createElement("p");
 box.className="message "+kind;name.textContent=kind==="you"?"Вы":"Автосервис B-55";p.textContent=text;box.append(name,p);messages.append(box);messages.scrollTop=messages.scrollHeight;
 if(record)history.push({role:kind==="you"?"you":"agent",text});
}
function monthShift(value,n){
 const [y,m]=value.split("-").map(Number);
 return new Date(Date.UTC(y,m-1+n,1)).toISOString().slice(0,7);
}
function monthDayCount(value){const [y,m]=value.split("-").map(Number);return new Date(Date.UTC(y,m,0)).getUTCDate();}
function sameRange(date){return typeof date==="string"&&date>=today&&date<=plusDays(today,30);}
function renderCalendar(){
 safeText($("month"),monthLabel.format(new Date(month+"-01T12:00:00Z")).replace(/ г\.$/,""));
 $("previous").disabled=busy||month<=today.slice(0,7);
 $("next").disabled=busy||month>=plusDays(today,30).slice(0,7);
 const q=quote(state), map=new Map();
 for(const x of slots){if(!map.has(x.date))map.set(x.date,[]);map.get(x.date).push(x);}
 const days=document.createDocumentFragment(), offset=(weekday(month+"-01")+6)%7;
 for(let i=0;i<offset;i++){const gap=document.createElement("span");gap.setAttribute("aria-hidden","true");days.append(gap);}
 for(let i=1;i<=monthDayCount(month);i++){
  const date=month+"-"+String(i).padStart(2,"0"), isOpen=!!map.get(date)?.some(x=>x.minutes>=q.minutes);
  const el=button(i,{label:dayLabel(date)+(isOpen?", есть свободное время":", нет свободных мест"),pressed:selectedDate===date,disabled:busy||!sameRange(date)||!isOpen});
  el.dataset.date=date;
  el.addEventListener("click",()=>{selectedDate=date;renderCalendar();$("days").querySelector('[data-date="'+date+'"]')?.focus();});days.append(el);
 }
 $("days").replaceChildren(days);
 const times=$("times");
 safeText($("date-label"),selectedDate?dayLabel(selectedDate):"Выберите день");
 const daySlots=map.get(selectedDate)??[];
 if(!daySlots.length){
  const hint=document.createElement("span");hint.textContent=selectedDate?"На этот день свободных окон нет.":"После выбора здесь появятся свободные часы.";
  times.replaceChildren(hint);return;
 }
 times.replaceChildren(...daySlots.map(x=>{
  const fits=x.minutes>=q.minutes;
  const b=button(x.time,{label:x.time+(fits?"":", мало времени на выбранные работы"),pressed:x.id===state.wanted,disabled:busy||!fits});
  b.addEventListener("click",()=>void pickSlot(x));return b;
 }));
}
function renderRequest(){
 const q=quote(state), s=state.wanted?slots.find(x=>x.id===state.wanted):null;
 $("request").hidden=!state.loaded&&!s;
 safeText($("request-time"),s?.label??"Время ещё не выбрано");
 $("request-jobs").replaceChildren(...q.active.map(j=>{
   const li=document.createElement("li"), name=document.createElement("span"), price=document.createElement("span");
   name.textContent=j.name;price.textContent=rub(j.price);li.append(name,price);return li;
 }));
 const total=$("request-total");
 total.replaceChildren();
 if(q.active.length){
   const label=document.createElement("span"), value=document.createElement("strong");
   label.textContent=q.minutes+" мин · предварительная стоимость";value.textContent=rub(q.price);total.append(label,value);
 }
 $("copy").disabled=!s||!q.active.length||busy;
}
function render(){renderCalendar();renderRequest();}
function goDate(date){if(!sameRange(date))return;selectedDate=date;month=date.slice(0,7);}
function merge(d){
 state=d.state;
 if(d.calendarDate)goDate(d.calendarDate);
 if(!answered){answered=true;suggestions.hidden=true;}
 safeText($("request-note"),"Календарь показывает пример расписания. Время не бронируется.");
 add(d.reply);render();
}
function setBusy(next,message=defaultNote){
 busy=next;send.disabled=next;$("reset").disabled=next;
 suggestions.querySelectorAll("button").forEach(b=>b.disabled=next);
 safeText($("chat-note"),message);render();
}
async function process(text){
 const message=text.trim();if(!message||busy)return;
 const recent=history.slice(-6);
 add(message,"you");setBusy(true,"Подбираю ответ…");
 try{merge(await api("/api/chat",{message,history:recent,state}));}
 catch(e){add(e.message,"system",false);}
 finally{setBusy(false);$("message").focus({preventScroll:true});}
}
async function pickSlot(slot){
 if(busy)return;
 const selected="Выбираю "+slot.label;
 add(selected,"you");
 setBusy(true,"Проверяю время…");
 try{merge(await api("/api/slot",{slot:slot.id,state}));}
 catch(e){add(e.message,"system",false);await readCalendar();}
 finally{setBusy(false);}
}
async function readCalendar(){
 try{const a=await api("/api/calendar");today=a.today;slots=a.slots;
 if(!sameRange(selectedDate))goDate(slots[0]?.date??today);
 render();}
 catch{safeText($("date-label"),"Не удалось загрузить календарь.");}
}
function setMonth(next){
 if(next<today.slice(0,7)||next>plusDays(today,30).slice(0,7))return;
 month=next;selectedDate=slots.find(x=>x.date.startsWith(month)&&x.minutes>=quote(state).minutes)?.date??null;renderCalendar();
}
$("previous").addEventListener("click",()=>setMonth(monthShift(month,-1)));
$("next").addEventListener("click",()=>setMonth(monthShift(month,1)));
$("form").addEventListener("submit",e=>{
 e.preventDefault();const input=$("message"),value=input.value;
 if(!busy&&value.trim()){input.value="";void process(value);}
});
suggestions.querySelectorAll("button").forEach(b=>b.addEventListener("click",()=>void process(b.dataset.prompt)));
$("copy").addEventListener("click",async()=>{
 const q=quote(state),s=slots.find(x=>x.id===state.wanted);
 if(!s||!q.active.length)return;
 const summary=["B-55 · Заявка",s.label,...q.active.map(j=>j.name+" — "+rub(j.price)),"Предварительно: "+rub(q.price)+" · "+q.minutes+" мин","Визит не забронирован."].join("\n");
 try{await navigator.clipboard.writeText(summary);safeText($("request-note"),"Заявка скопирована. Визит не забронирован.");}
 catch{safeText($("request-note"),summary);$("request-note").classList.add("copy-text");}
});
function reset(){
 if(busy)return;
 state=start();history=[];answered=false;suggestions.hidden=false;messages.replaceChildren();
 $("message").value="";goDate(slots[0]?.date??today);
 add("Здравствуйте! Подскажу стоимость работ или помогу выбрать время. Что нужно сделать с машиной?","agent",false);
 render();
}
$("reset").addEventListener("click",()=>{reset();$("message").focus({preventScroll:true});});
for(const title of new Set(Object.values(jobs).map(j=>j.group))){
 const section=document.createElement("section"), h=document.createElement("h3");section.className="category";h.textContent=title;section.append(h);
 for(const j of Object.values(jobs).filter(x=>x.group===title)){
  const b=document.createElement("button");b.type="button";b.className="service-row";
  const name=document.createElement("span"),price=document.createElement("b"),mark=document.createElement("span");
  name.textContent=j.name;price.textContent=rub(j.price);mark.textContent="›";mark.setAttribute("aria-hidden","true");b.append(name,price,mark);
  b.addEventListener("click",()=>{$("message").value="Хочу записаться: "+j.name.toLowerCase();$("appointment").scrollIntoView();$("message").focus({preventScroll:true});});
  section.append(b);
 }
 $("catalog").append(section);
}
reset();void readCalendar();
