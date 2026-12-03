"use strict";
const services=[
 ["Первичная консультация","Осмотр, обсуждение жалоб и план следующих шагов.","от 1 800 ₽"],
 ["Профессиональная гигиена","Удаление налёта и зубного камня, рекомендации по уходу.","от 5 400 ₽"],
 ["Лечение кариеса","Восстановление формы зуба композитным материалом.","от 6 900 ₽"],
 ["Ортодонтия","Консультация по прикусу, брекетам и элайнерам.","от 2 400 ₽"],
 ["Имплантация и протезирование","Консультация, диагностика и обсуждение вариантов восстановления.","от 2 800 ₽"],
 ["Отбеливание","Консультация и подбор подходящего метода.","от 16 900 ₽"],
 ["Детский приём","Осмотр и знакомство ребёнка с кабинетом и врачом.","от 1 600 ₽"]
];
window.filinServices=services.map(([name])=>name);
const tech=[
 ["3D-диагностика","Врач оценивает анатомию зубов и челюсти по объёмному снимку, если он необходим для планирования."],
 ["Цифровые слепки","Внутриротовой сканер создаёт модель зубного ряда на экране."],
 ["Планирование протезирования","По цифровой модели можно обсудить форму будущей коронки или протеза."]
];
const offers=[
 ["Ортодонтия","Консультация по прикусу","Обсудить брекеты и элайнеры","Ортодонтия","Врач осматривает зубы и прикус, объясняет возможные варианты и говорит, какие снимки нужны для плана лечения."],
 ["Гигиена","Профессиональная чистка","Запланировать визит к гигиенисту","Профессиональная гигиена","Врач осматривает зубы, удаляет налёт и камень, а затем подсказывает, какой уход подойдёт вам дома."],
 ["Детский приём","Первый визит ребёнка","Познакомиться с врачом","Детский приём","Первый приём включает знакомство с кабинетом и осмотр. Если нужно лечение, врач обсудит его с родителями."]
];
const doctors=[
 ["Стоматолог-ортопед","Консультации по восстановлению зубов","Имплантация и протезирование","6812464"],
 ["Стоматолог-терапевт","Лечение кариеса и реставрация","Лечение кариеса","5355860"],
 ["Стоматолог-ортодонт","Консультации по прикусу","Ортодонтия","40436465"]
];
const $=s=>document.querySelector(s);
const mount=(selector,items,markup)=>{$(selector).innerHTML=items.map(markup).join("");};
mount("#service-list",services,([name,desc,price])=>`<article class="service-row"><h3>${name}</h3><p>${desc}</p><button class="price" type="button" data-book="${name}" aria-label="Записаться: ${name}, ${price}">${price}</button></article>`);
mount("#tech-list",tech,([name,desc],i)=>`<article class="tech-item">${i===0?'<img src="tech-0.webp" alt="Аппарат для объёмного снимка зубов" loading="lazy">':''}<div><h3>${name}</h3><p>${desc}</p></div></article>`);
mount("#offer-list",offers,([tag,name,detail],i)=>`<button type="button" class="visit-button" data-offer="${i}"><span class="visit-tag">${tag}</span><strong>${name}</strong><span>${detail}</span><span class="visit-details">Подробнее</span></button>`);
mount("#doctor-list",doctors,([title,desc,service,id])=>`<article class="doctor"><img src="doctor-${id}.webp" alt="" loading="lazy"><div><h3>${title}</h3><p>${desc}</p><button type="button" class="doc-link" data-book="${service}">Выбрать время</button></div></article>`);
const offerDialog=$("#offer-dialog");
let activeOffer=0;
document.addEventListener("click",event=>{
 const button=event.target.closest("button");if(!button)return;
 if(button.hasAttribute("data-book"))openBooking(button.dataset.book);
 if(button.hasAttribute("data-offer")){
  activeOffer=Number(button.dataset.offer);
  $("#offer-title").textContent=offers[activeOffer][1];$("#offer-description").textContent=offers[activeOffer][4];offerDialog.showModal();
 }
 if(button.hasAttribute("data-close"))button.closest("dialog").close();
});
$("#offer-book").addEventListener("click",()=>{offerDialog.close();openBooking(offers[activeOffer][3]);});
offerDialog.addEventListener("click",event=>{if(event.target===offerDialog)offerDialog.close();});
const menu=$("#menu-btn"), nav=$("#navlinks");
const setMenu=open=>{nav.classList.toggle("open",open);menu.setAttribute("aria-expanded",String(open));};
menu.addEventListener("click",()=>setMenu(menu.getAttribute("aria-expanded")!=="true"));
nav.addEventListener("click",event=>{if(event.target.closest("a"))setMenu(false);});
document.addEventListener("keydown",event=>{if(event.key==="Escape"&&nav.classList.contains("open")){setMenu(false);menu.focus();}});
