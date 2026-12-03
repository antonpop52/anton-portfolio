import {jobs,keys,availability,clockParts,plusDays,weekday,quote,rub} from "./engine.mjs";
function safeState(s){
 const active=Array.isArray(s?.active)?[...new Set(s.active.filter(x=>keys.includes(x)))].slice(0,5):[];
 const wanted=availability().find(x=>x.id===s?.wanted)?.id??null;
 return {loaded:Boolean(s?.loaded),active,wanted,confirmed:Boolean(s?.confirmed&&wanted&&active.length)};
}
function apply(state,c){
 const s=safeState(state);
 let requested=c.services.length?c.services:[...s.active];
 const reply=(text,calendarDate=null)=>({state:s,reply:text,calendarDate,steps:[]});
 if(c.intent==="faq"){
  const map={duration:requested.length?"На эти работы закладываем "+requested.reduce((n,k)=>n+jobs[k].minutes,0)+" мин.":"Время зависит от работ: ТО занимает около часа, диагностика подвески — около 30 минут. Что нужно сделать?",unknown_price:"Этой услуги нет в нашем прайсе. Могу подсказать по работам из списка на странице.",contacts:"На этой странице можно посмотреть услуги и подготовить заявку. Контакты автосервиса здесь не опубликованы.",diagnosis:"По переписке причину неисправности не определить. Могу подобрать время на осмотр.","payment":"Оплата в чате не проводится. Могу подсказать ориентир по стоимости работ.",none:"Подскажу по работам, ценам и времени. С чем помочь?"};
  return reply(map[c.topic]??map.none);
 }
 if(c.intent==="price"){
  if(!requested.length)return reply("На какую работу нужна цена? Например, на ТО, шиномонтаж или диагностику.");
  s.active=requested;s.confirmed=false;if(!quote(s).chosen)s.wanted=null;
  return reply(requested.map(k=>jobs[k].name+" — "+rub(jobs[k].price)).join("; ")+". Посмотреть свободное время?");
 }
 if(!["schedule","book","change"].includes(c.intent))return reply("Подскажу цену, подберу окно или соберу заявку. Какая работа нужна?");
 if(c.intent==="change"){
  if(!c.services.length)return reply("Какие работы оставить, добавить или убрать?");
  if(c.change==="remove")requested=s.active.filter(x=>!c.services.includes(x));
  if(c.change==="add")requested=[...new Set([...s.active,...c.services])].slice(0,5);
 }
 const all=availability(), today=clockParts().date;
 const dow=["sun","mon","tue","wed","thu","fri","sat"].indexOf(c.day);
 const target=c.day==="today"?today:c.day==="tomorrow"?plusDays(today,1):dow>=0?plusDays(today,(dow-weekday(today)+7)%7):/^\d{4}-\d{2}-\d{2}$/.test(c.day)?c.day:null;
 const bySat=c.day==="before_sat"?plusDays(today,(6-weekday(today)+7)%7):null;
 if(!requested.length&&c.intent!=="change")return reply("На какую работу вас записать? Даты и время можно посмотреть в календаре.",target);
 const minutes=requested.reduce((n,k)=>n+jobs[k].minutes,0);
 const fits=all.filter(x=>x.minutes>=minutes);
 const hasConstraint=!!(target||bySat||c.time);
 const matches=fits.filter(x=>(!target||x.date===target)&&(!bySat||x.date<=bySat)&&(!c.time||x.time===c.time));
 const chosen=(hasConstraint?matches[0]:fits.find(x=>x.id===s.wanted))??(!hasConstraint?fits[0]:null);
 s.active=requested;s.confirmed=false;
 if(c.intent!=="schedule")s.loaded=requested.length>0;
 s.wanted=chosen?.id??null;
 if(!requested.length)return reply("Убрал работы из заявки. Что хотите добавить?");
 if(!chosen){
  const next=fits[0];
  return reply(next?"В выбранное время подходящего окна нет. Ближайшее свободное: "+next.label+".":"В календаре нет окна такой длины. Попробуйте выбрать меньше работ.",next?.date??target);
 }
 if(c.intent==="schedule")return reply("Есть свободное окно: "+chosen.label+". Подготовить заявку на это время?",chosen.date);
 return reply("Добавил в заявку: "+requested.map(k=>jobs[k].name.toLowerCase()).join(", ")+". Окно: "+chosen.label+".",chosen.date);
}
const services=[
 ["discs",/тормозн\S* диск|диск[аит]? тормоз|замен\S* диск/u],
 ["brakes",/колод|тормоз(ы|ов)(?:\s|$)/u],
 ["fluids",/тормозн\S* жидкост|тормозух/u],
 ["alignment",/развал|схожден/u],
 ["tires",/шиномонтаж|переобу|замен\S* шин|поменя\S* кол[её]с/u],
 ["ac",/кондиционер|климат/u],
 ["noise",/подвеск|ходов|стук/u],
 ["diag",/компьютерн\S* диагност|сканер|чек энджин/u],
 ["oil",/масл|фильтр/u],
 ["service",/(?:^|[^а-яa-z])то(?:[^а-яa-z]|$)|техобслуж|планов\S* обслуж/u]
];
const weekdays=[["fri",/пятниц/u],["sat",/суббот/u],["sun",/воскресень/u],["mon",/понедель/u],["tue",/вторник/u],["wed",/сред[ауые]/u],["thu",/четверг/u]];
export function localIntent(text,state,history=[]){
 const s=text.toLowerCase().replace(/ё/g,"е");
 let selected=services.filter(([,re])=>re.test(s)).map(([k])=>k);
 if(!selected.length&&!state?.active?.length&&/(?:эту|нее|это|эти|такое) (?:работ|услуг)|на (?:это|нее)/u.test(s)){
  const past=history.filter(x=>x.role==="you").at(-1)?.text?.toLowerCase()??"";
  selected=services.filter(([,re])=>re.test(past)).map(([k])=>k);
 }
 if(/диагностик/u.test(s)&&!selected.some(k=>k==="noise"||k==="diag"))selected.push("diag");
 const day=s.match(/\b\d{4}-\d{2}-\d{2}\b/u)?.[0]??(/до суббот/u.test(s)?"before_sat":/послезавтра/u.test(s)?plusDays(clockParts().date,2):/завтра/u.test(s)?"tomorrow":/сегодня/u.test(s)?"today":weekdays.find(([,re])=>re.test(s))?.[0]??"any");
 const rawTime=s.match(/(?:^|\D)([01]?\d|2[0-3]):([0-5]\d)(?:\D|$)/u);
 const time=rawTime?rawTime[1].padStart(2,"0")+":"+rawTime[2]:null;
 const change=/убер|без |исключ/u.test(s)?"remove":/добав/u.test(s)?"add":/только|остав/u.test(s)?"only":"none";
 const c={services:selected.slice(0,5),day,time,change,topic:"none",intent:"general"};
 if(/сколько времени|сколько.*длит|длительност|как долго|сколько по времени/u.test(s))return {...c,intent:"faq",topic:"duration"};
 if(/адрес|телефон|контакт|позвон/u.test(s))return {...c,intent:"faq",topic:"contacts"};
 if(/оплат|безнал|картой/u.test(s))return {...c,intent:"faq",topic:"payment"};
 if(change!=="none"&&selected.length)return {...c,intent:"change"};
 if(/цен[ауы]|стоим|сколько стоит|почем|прайс|ценник|обойд/u.test(s)){
  if(!selected.length&&!state?.active?.length)return {...c,intent:"price"};
  return {...c,intent:"price"};
 }
 if(/запис|заброни|беру|подходит|выбира|давайте|на это время/u.test(s))return {...c,intent:"book"};
 if(day!=="any"||time||/свобод|время|когда|окно|расписан/u.test(s))return {...c,intent:"schedule"};
 if(/стук|причин|не заводи|глох/u.test(s))return {...c,intent:"faq",topic:"diagnosis"};
 if(selected.length)return {...c,intent:"price"};
 return c;
}
export async function localRequest(path,data){
 if(path==="/api/calendar")return {today:clockParts().date,slots:availability()};
 const s=safeState(data?.state);
 if(path==="/api/slot"){
  const t=availability().find(x=>x.id===data?.slot);
  if(!t)throw Error("Это окно уже недоступно. Выберите другое время.");
  if(quote(s).minutes>t.minutes)throw Error("Для выбранных работ нужно больше времени.");
  s.wanted=t.id;s.loaded=true;s.confirmed=false;
  return {state:s,calendarDate:t.date,reply:s.active.length?"Добавил в заявку: "+t.label+".":"Выбрано "+t.label+". Что нужно сделать с машиной?"};
 }
 if(path==="/api/chat"&&typeof data?.message==="string")return apply(s,localIntent(data.message,s,data.history));
 throw Error("Не удалось выполнить запрос.");
}
