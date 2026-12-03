export const jobs={
 service:{name:"Плановое ТО",price:6900,minutes:60,group:"Обслуживание"},
 oil:{name:"Замена масла и фильтра",price:1900,minutes:45,group:"Обслуживание"},
 fluids:{name:"Замена тормозной жидкости",price:2200,minutes:45,group:"Обслуживание"},
 brakes:{name:"Замена передних колодок",price:4800,minutes:75,group:"Тормоза и ходовая"},
 discs:{name:"Замена тормозных дисков",price:5500,minutes:90,group:"Тормоза и ходовая"},
 noise:{name:"Диагностика подвески",price:1600,minutes:30,group:"Тормоза и ходовая"},
 diag:{name:"Компьютерная диагностика",price:1800,minutes:45,group:"Диагностика и климат"},
 ac:{name:"Проверка кондиционера",price:2200,minutes:45,group:"Диагностика и климат"},
 alignment:{name:"Сход-развал",price:3200,minutes:60,group:"Шины и колёса"},
 tires:{name:"Шиномонтаж",price:3000,minutes:60,group:"Шины и колёса"}
};
export const keys=Object.keys(jobs);
const tz="Europe/Moscow";
const dateFormatter=new Intl.DateTimeFormat("en-CA",{timeZone:tz,year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"});
const dayFormatter=new Intl.DateTimeFormat("ru-RU",{timeZone:"UTC",weekday:"long",day:"numeric",month:"long"});
export function clockParts(now=new Date()){
 const p=Object.fromEntries(dateFormatter.formatToParts(now).map(x=>[x.type,x.value]));
 return {date:p.year+"-"+p.month+"-"+p.day,time:p.hour+":"+p.minute};
}
export function plusDays(date,days){
 const d=new Date(date+"T12:00:00Z");d.setUTCDate(d.getUTCDate()+days);return d.toISOString().slice(0,10);
}
export const weekday=date=>new Date(date+"T12:00:00Z").getUTCDay();
export const dayLabel=date=>dayFormatter.format(new Date(date+"T12:00:00Z"));
export function availability(now=new Date()){
 const {date,time}=clockParts(now);
 return Array.from({length:31},(_,i)=>plusDays(date,i)).flatMap((dateKey,i)=>{
   const w=weekday(dateKey), d=Number(dateKey.slice(-2));
   const times=w===0?[]:w===6?[["10:00",120],["12:30",120],["15:00",90]]:[["09:30",180],["13:00",150],["17:00",120]];
   return times.filter(([t],j)=>(i>0||t>time)&&(d+w+j)%5!==0).map(([time,minutes])=>({id:dateKey+"T"+time,date:dateKey,time,minutes,label:dayLabel(dateKey)+", "+time}));
 });
}
export const rub=n=>new Intl.NumberFormat("ru-RU").format(n)+" ₽";
export const start=()=>({loaded:false,active:[],wanted:null,confirmed:false});
export function quote(state){
 const active=state.active.map(k=>jobs[k]).filter(Boolean);
 const price=active.reduce((a,j)=>a+j.price,0),minutes=active.reduce((a,j)=>a+j.minutes,0);
 const chosen=availability().find(s=>s.id===state.wanted&&s.minutes>=minutes)??null;
 return {active,price,minutes,chosen};
}
