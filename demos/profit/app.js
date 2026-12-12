const $ = (s) => document.querySelector(s),
  menu = $("#menu"),
  nav = $("nav");
menu.onclick = () =>
  menu.setAttribute("aria-expanded", nav.classList.toggle("open"));
nav.onclick = () => {
  nav.classList.remove("open");
  menu.setAttribute("aria-expanded", "false");
};
const slides = [
  [
    "Держи<br>свой темп",
    "Фитнес и бассейн от 3 490 ₽ в месяц",
    "Смотреть тарифы",
    "#plans",
    "",
  ],
  [
    "Свободные<br>веса",
    "Безлимитный зал от 2 490 ₽ в месяц",
    "Посмотреть зал",
    "#pool",
    "lift",
  ],
  [
    "Вместе<br>в ритме",
    "Пилатес, сайкл и ещё 40 направлений",
    "Расписание",
    "#week",
    "group",
  ],
];
let slide = 0;
function show(n) {
  slide = (n + 3) % 3;
  const [title, sub, label, url, img] = slides[slide],
    photo = $("#photo");
  photo.className = img ? "" : "swim";
  photo.style.backgroundImage = img
    ? "linear-gradient(#0003,#0003),url(" + img + ".webp)"
    : "";
  $("h1").innerHTML = title;
  $(".copy p").textContent = sub;
  $(".copy a").textContent = label;
  $(".copy a").href = url;
  $(".controls span").textContent = "0" + (slide + 1) + " / 03";

  document.querySelectorAll(".controls button").forEach((btn, i) => {
    btn.setAttribute("aria-pressed", i === slide);
    btn.onclick = () => show(i);
  });
  fade(photo);
  fade($(".copy"));
}
function fade(node) {
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
    node.animate(
      [
        { opacity: 0.4, translate: "0 6px" },
        { opacity: 1, translate: "0 0" },
      ],
      { duration: 380, easing: "ease-out" },
    );
}
let start;
$(".hero").ontouchstart = (e) => (start = e.touches[0].clientX);
$(".hero").ontouchend = (e) => {
  let d = start - e.changedTouches[0].clientX;
  if (Math.abs(d) > 65) show(slide + Math.sign(d));
};
show(0);
function tabs(id, items, render, first = 0) {
  let box = $(id);
  box.innerHTML = items.map((x) => "<button>" + x + "</button>").join("");
  Array.from(box.children).forEach(
    (b, i) =>
      (b.onclick = () => {
        for (const t of box.children) {
          t.classList.toggle("active", t === b);
          t.setAttribute("aria-pressed", t === b);
        }
        render(i);
      }),
  );
  box.children[first].click();
}
const areas = [
  "Тренажёрный зал",
  "Бассейн",
  "SPA",
  "Кардио",
  "Групповые занятия",
];
const descriptions = [
  "Силовые рамы, платформы для тяги и свободные веса. На первой тренировке покажем, как настроить оборудование.",
  "Шесть дорожек по 25 метров. Вода 28 °C. Две дорожки оставляем для свободного плавания даже во время групповых занятий.",
  "Финская сауна, хаммам и гидромассажная ванна рядом с бассейном. Возьми с собой тапочки и полотенце.",
  "Беговые дорожки, эллипсы и гребные тренажёры у панорамных окон.",
  "От спокойной растяжки до интервального сайкла. Выбирай занятие по времени и уровню нагрузки.",
];
tabs(
  "#tour",
  areas,
  (i) => {
    fade($("#scene"));
    $("#scene").className = "p" + i;
    $(".feature h3").textContent = areas[i];
    $(".feature p").textContent = descriptions[i];
  },
  1,
);
$("#zones").innerHTML = areas
  .slice(0, 3)
  .map(
    (a, i) =>
      '<a class="zone" href="#pool"><span class="pic p' +
      i +
      '"></span><strong>' +
      a +
      "</strong><small>" +
      (i ? "FLOW и MAX" : "На всех тарифах") +
      "</small></a>",
  )
  .join("");
document
  .querySelectorAll('.zone, .copy a, a[href="#pool"]')
  .forEach(
    (a, i) =>
      (a.onclick = () =>
        $("#tour").children[
          a.matches(".zone")
            ? Array.from($("#zones").children).indexOf(a)
            : a.closest(".hero")
              ? 0
              : 1
        ].click()),
  );
const plans = [
  [
    "START",
    "2 490",
    "Безлимитный зал и кардио",
    "Вводная тренировка",
    "Анализ состава тела",
    "7 дней заморозки в год",
  ],
  [
    "FLOW",
    "3 490",
    "Всё из START",
    "Бассейн и SPA без лимита",
    "Групповые программы",
    "1 гость в месяц",
    "30 дней заморозки в год",
  ],
  [
    "MAX",
    "4 990",
    "Всё из FLOW во всех клубах",
    "2 личные тренировки в месяц",
    "Полотенце и халат",
    "4 гостя в месяц",
    "60 дней заморозки в год",
  ],
];
$("#prices").innerHTML = plans
  .map(
    ([name, price, ...list], i) =>
      '<article class="' +
      (i === 1 ? "red" : "") +
      '"><h3>' +
      name +
      "</h3><b>" +
      price +
      " ₽ / мес.</b><ul>" +
      list.map((x) => "<li>" + x + "</li>").join("") +
      '</ul><button class="btn" data-book="' +
      name +
      " · " +
      price +
      ' ₽ в месяц">Выбрать ' +
      name +
      "</button></article>",
  )
  .join("");
const today = new Date(
  new Date().toLocaleString("en-US", { timeZone: "Europe/Moscow" }),
);
const dates = Array.from(
  { length: 7 },
  (_, i) =>
    new Date(today.getFullYear(), today.getMonth(), today.getDate() + i),
);
const iso = (d) =>
  [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
const lessons = [
  "Йога",
  "Сайкл",
  "Аквааэробика",
  "Пилатес",
  "Бокс",
  "Стретчинг",
  "Функционал",
];
tabs(
  "#days",
  dates.map((d) =>
    d.toLocaleDateString("ru", {
      weekday: "short",
      day: "numeric",
      month: "short",
    }),
  ),
  (i) => {
    $("#classes").innerHTML = ["08:00", "12:30", "18:30", "20:00"]
      .map((t, j) => {
        let name = lessons[(i * 3 + j) % 7],
          past = !i && t <= today.toTimeString().slice(0, 5);
        return (
          '<div class="row"><strong>' +
          t +
          "</strong><b>" +
          name +
          "</b><small>" +
          (j % 2 ? "45 мин · Средний" : "55 мин · Любой уровень") +
          "</small>" +
          (past
            ? "<span>Прошло</span>"
            : '<button data-day="' +
              i +
              '" data-book="' +
              name +
              " · " +
              t +
              '">Запись</button>') +
          "</div>"
        );
      })
      .join("");
  },
  today.getHours() >= 20 ? 1 : 0,
);
const clubs = [
  "Петроградская",
  "Московская",
  "Приморская",
  "Парнас",
  "Ладожская",
];
$("#club").innerHTML = clubs.map((c) => "<option>" + c + "</option>").join("");
tabs("#stations", clubs, (i) => {
  $("#club").selectedIndex = i;
  $("#place").style.setProperty(
    "--club",
    "url(" + (i ? "club" + i : "gym") + ".webp)",
  );
  fade($("#place"));
  $("#place").innerHTML =
    "<h3>ProFit<br>" +
    clubs[i] +
    "</h3><p>Санкт-Петербург · " +
    [4, 6, 3, 7, 5][i] +
    ' мин от метро<br>Ежедневно с 06:00 до 00:00<br>Бассейн до 23:00</p><p><a target="_blank" rel="noopener" href="https://yandex.ru/maps/2/saint-petersburg/search/' +
    encodeURIComponent("метро " + clubs[i] + " Санкт-Петербург") +
    '/">Станция на карте</a></p><button class="btn red" data-book="Гостевой визит">Попробовать бесплатно</button>';
});
$("#faq").innerHTML = [
  [
    "Как оплачивать абонемент?",
    "Месяц оплачивается в клубе перед активацией. Вступительного взноса нет. Акции не суммируются.",
  ],
  [
    "Можно ли ходить в разные клубы?",
    "START и FLOW действуют в одном выбранном клубе. С MAX доступны все пять клубов.",
  ],
  [
    "Что взять в бассейн?",
    "Купальник или плавки, шапочку, сменную обувь и полотенце. Очки пригодятся для плавания по дорожкам.",
  ],
  [
    "Как приостановить подписку?",
    "Выбери даты в приложении до начала перерыва. Лимит на год зависит от тарифа.",
  ],
  [
    "Как попасть на пробное занятие?",
    "Выбери занятие в расписании. Первый визит по FLOW бесплатный для новых гостей. Приходи за 15 минут до начала.",
  ],
]
  .map(
    ([q, a]) =>
      "<details><summary>" + q + "</summary><p>" + a + "</p></details>",
  )
  .join("");
const modal = $("dialog"),
  form = $("form"),
  date = $("#date"),
  phone = $("[type=tel]");
document.addEventListener("click", (e) => {
  let b = e.target.closest("[data-book]");
  if (!b) return;
  $("#choice").textContent = b.dataset.book;
  form.hidden = false;
  $("#result").textContent = "";
  date.min = iso(today);
  date.readOnly = b.hasAttribute("data-day");
  date.value = iso(dates[b.dataset.day || 0]);
  modal.showModal();
});
phone.oninput = () =>
  phone.setCustomValidity(
    /^[78]\d{10}$/.test(phone.value.replace(/\D/g, ""))
      ? ""
      : "Введи номер с +7 или 8 и десять цифр",
  );
form.onsubmit = (e) => {
  e.preventDefault();
  form.hidden = true;
  $("#result").textContent =
    "ProFit " +
    $("#club").value +
    " · " +
    date.value.split("-").reverse().join(".") +
    ". Заявка проверена. Это демоверсия, бронирование не создано.";
};
$("#close").onclick = () => modal.close();
modal.onclose = () => {
  phone.value = "";
  phone.setCustomValidity("");
  $('input[placeholder="Алексей"]').value = "";
};

if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver((entries) =>
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        fade(entry.target);
        observer.unobserve(entry.target);
      }
    }),
  );
  document
    .querySelectorAll("main section,footer")
    .forEach((section) => observer.observe(section));
}
