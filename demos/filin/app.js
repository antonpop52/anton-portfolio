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
 ["3D-диагностика","Объёмный снимок помогает врачу оценить анатомию и объяснить свой план."],
 ["Цифровые слепки","Внутриротовой сканер создаёт модель зубного ряда на экране."],
 ["Планирование протезирования","Цифровая модель помогает обсудить форму будущей коронки или протеза."],
 ["Всё в одном плане","Снимки и сканы помогают специалистам согласовать этапы лечения."]
];
const offers=[
 ["Ортодонтия","Консультация по прикусу","−20%","Ортодонтия","Скидка 20% на первичную консультацию ортодонта. Диагностика и лечение в предложение не входят."],
 ["Эстетика","Отбеливание зубов","−15%","Отбеливание","Скидка 15% на процедуру после консультации врача. Возможность отбеливания оценивает врач."],
 ["Детям","Первый визит ребёнка","1 200 ₽","Детский приём","Знакомство с врачом и осмотр. Лечение не входит в стоимость."],
 ["Профилактика","Семейная гигиена","−20%","Профессиональная гигиена","Скидка 20% на второй сеанс гигиены при записи двух членов семьи."]
];
const doctors=[
 ["Стоматолог-ортопед","Консультации по восстановлению зубов","Имплантация и протезирование","6812464"],
 ["Стоматолог-терапевт","Лечение кариеса и реставрация","Лечение кариеса","5355860"],
 ["Стоматолог-ортодонт","Консультации по прикусу","Ортодонтия","40436465"]
];
const $=s=>document.querySelector(s);
const mount=(selector,items,markup)=>{$(selector).innerHTML=items.map(markup).join("");};
mount("#service-list",services,([name,desc,price])=>`<article class="service-row"><h3>${name}</h3><p>${desc}</p><button class="price" type="button" data-book="${name}" aria-label="Записаться: ${name}, ${price}">${price}</button></article>`);
mount("#tech-list",tech,([name,desc],i)=>`<article class="card"><img src="tech-${i}.webp" alt="" loading="lazy"><div class="card-body"><h3>${name}</h3><p>${desc}</p></div></article>`);
mount("#offer-list",offers,([tag,name,discount],i)=>`<button type="button" class="card offer-btn" data-offer="${i}"><img src="offer-${i}.webp" alt="" loading="lazy"><span class="card-body"><span class="offer-tag">${tag}</span><strong style="font-size:1.24rem;line-height:1.18;letter-spacing:-.03em">${name}</strong><span class="offer-footer"><span>${discount}</span><span>Условия</span></span></span></button>`);
mount("#doctor-list",doctors,([title,desc,service,id])=>`<article class="doctor"><div class="doc-photo"><img src="doctor-${id}.webp" alt="" loading="lazy"></div><h3>${title}</h3><p>${desc}</p><button type="button" class="doc-link" data-book="${service}">Выбрать время</button></article>`);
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
