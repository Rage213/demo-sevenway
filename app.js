'use strict';
/* Демо кабинета клиента и экрана менеджера для Seven Way.
   Всё состояние живёт в localStorage этого браузера, сервер не нужен. */
(function () {
  const KEY = 'sevenway-demo';
  const BUILD = 3;
  const DAY = 864e5;
  const NB = ' ';
  const TODAY = new Date();
  TODAY.setHours(12, 0, 0, 0);

  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // Неразрывный пробел после коротких слов, чтобы «в», «до», «из» не висели в конце строки
  const nb = (s) => String(s).replace(/(^|[\s(«])(в|во|к|с|со|у|а|и|о|на|по|до|из|за|от|об|не|ни|ее|её)\s/gi, `$1$2${NB}`);
  const money = (n) => Math.round(n).toLocaleString('ru-RU').replace(/\s/g, NB) + NB + '₽';
  const MONTHS = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
  const dateAt = (o, day) => new Date(TODAY.getTime() + (day - o.day) * DAY);
  const dm = (d) => d.getDate() + NB + MONTHS[d.getMonth()];
  const two = (n) => String(n).padStart(2, '0');
  const plural = (n, one, few, many) => {
    const a = n % 10, b = n % 100;
    if (a === 1 && b !== 11) return one;
    if (a >= 2 && a <= 4 && (b < 12 || b > 14)) return few;
    return many;
  };
  const days = (n) => n + NB + plural(n, 'день', 'дня', 'дней');

  /* Точки маршрута, после которых менеджер пишет клиенту: дни 9, 14, 19, 26, как на странице «Сроки». */
  const POINTS = {
    harbin: { day: 9, label: 'Фото из сервиса', files: [] },
    border: { day: 14, label: 'Граница пройдена', files: ['declaration'] },
    docs: { day: 19, label: 'ЭПТС и СБКТС готовы', files: ['epts', 'sbkts'] },
    keys: { day: 26, label: 'Машина во Владивостоке', files: [] },
    truck: { day: 26, label: 'Машина на автовозе', files: [] },
  };
  const ORDER = ['harbin', 'border', 'docs', 'keys', 'truck'];

  const MSG = {
    harbin: (o) => `${o.client}, машина доехала до нашего сервиса в Харбине. Фото уже в кабинете. Граница ${dm(dateAt(o, 14))}.`,
    border: (o) => `${o.client}, машина прошла границу. День 14 из 26, таможенная декларация уже в кабинете. Дальше Уссурийск: таможня, ЭПТС и СБКТС.`,
    docs: (o) => `${o.client}, ЭПТС и СБКТС готовы, файлы уже в кабинете. Дальше Владивосток, ждём машину ${dm(dateAt(o, 26))}.`,
    keys: (o) => `${o.client}, машина во Владивостоке, в логистическом офисе на Выселковой, 12А. Дальше автовоз до ${o.cityGen}.`,
    truck: (o) => `${o.client}, машина на автовозе до ${o.cityGen}. В пути до ${days(o.truckDays)}, напишем, когда приедет.`,
  };

  const FILES = {
    contract: { name: 'Договор', day: 4 },
    inspection: { name: 'Отчёт об осмотре', day: 5 },
    invoice: { name: 'Инвойс на VIN', day: 6 },
    bank: { name: 'Платёжка ВТБ', day: 6 },
    declaration: { name: 'Таможенная декларация', day: 14 },
    epts: { name: 'ЭПТС', day: 19 },
    sbkts: { name: 'СБКТС', day: 19 },
  };

  /* Фото GAC GS4 из поста Seven Way в Telegram от 2 декабря. */
  const PHOTOS = [
    ['front', 'спереди'], ['front-left', 'спереди слева'], ['side-left', 'сбоку'], ['rear-left', 'сзади слева'],
    ['rear', 'сзади'], ['rear-right', 'сзади справа'], ['dash', 'салон, приборная панель'], ['driver', 'место водителя'],
    ['rear-seats', 'задний ряд сидений'], ['trunk', 'багажник'],
  ].map(([n, alt]) => ({ s: `img/gs4-${n}-s.jpg`, b: `img/gs4-${n}.jpg`, alt }));

  function seed() {
    const orders = [
      { id: 'gs4', car: 'GAC GS4', year: 2022, client: 'Марина', clientDat: 'Марине', city: 'Москва', cityGen: 'Москвы', cityLoc: 'Москве', code: 'MOW', truckDays: 18, day: 19, done: ['harbin', 'border'], channel: 'Telegram', manager: 'Вы' },
      { id: 'coolray', car: 'Geely Coolray', year: 2022, client: 'Алексей', clientDat: 'Алексею', city: 'Казань', cityGen: 'Казани', cityLoc: 'Казани', code: 'KZN', truckDays: 18, day: 14, done: ['harbin'], channel: 'MAX', manager: 'Вы' },
      { id: 'h6', car: 'Haval H6', year: 2024, client: 'Сергей', clientDat: 'Сергею', city: 'Пермь', cityGen: 'Перми', cityLoc: 'Перми', code: 'PEE', truckDays: 16, day: 26, done: ['harbin', 'border', 'docs', 'keys'], channel: 'Telegram', manager: 'Ольга' },
      { id: 'm6', car: 'Haval M6 Plus', year: 2022, client: 'Павел', clientDat: 'Павлу', city: 'Тюмень', cityGen: 'Тюмени', cityLoc: 'Тюмени', code: 'TJM', truckDays: 13, day: 5, done: [], channel: 'MAX', manager: 'Вы' },
    ];
    const at = (o, day, h, m) => { const d = dateAt(o, day); d.setHours(h, m, 0, 0); return Math.min(d.getTime(), Date.now() - 36e5); };
    const [gs4, coolray, h6] = orders;
    const log = [
      { t: at(h6, 26, 9, 40), who: 'Ольга', id: 'h6', k: 'keys', ch: 'Telegram' },
      { t: at(gs4, 14, 15, 5), who: 'Вы', id: 'gs4', k: 'border', ch: 'Telegram' },
      { t: at(coolray, 9, 12, 20), who: 'Вы', id: 'coolray', k: 'harbin', ch: 'MAX' },
      { t: at(gs4, 9, 11, 35), who: 'Вы', id: 'gs4', k: 'harbin', ch: 'Telegram' },
    ];
    return { v: BUILD, date: TODAY.toDateString(), orders, log, fresh: [], seenFiles: true, view: 'client', tab: 'route', filter: 'mine', flash: null };
  }

  let S = null;
  try { S = JSON.parse(localStorage.getItem(KEY)); } catch (e) { S = null; }
  if (!S || S.v !== BUILD || S.date !== TODAY.toDateString()) S = seed();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* приватный режим: демо работает без сохранения */ } };
  const order = (id) => S.orders.find((o) => o.id === id);
  const client = () => order('gs4');
  const has = (o, k) => o.done.includes(k);
  const nextPoint = (o) => ORDER.find((k) => !has(o, k));

  function whereNow(o) {
    if (has(o, 'truck')) return `Автовоз до ${o.cityGen}`;
    if (has(o, 'keys')) return 'Владивосток';
    if (has(o, 'border')) return 'Уссурийск';
    if (o.day <= 6) return 'Осмотр в Китае';
    return 'Харбин';
  }

  function statusLine(o) {
    const k = nextPoint(o);
    if (k === 'harbin') return 'Машину выкупают и везут в сервис в Харбине.';
    if (k === 'border') return `Машина в Харбине, в нашем сервисе. Граница ${dm(dateAt(o, 14))}.`;
    if (k === 'docs') return 'Машина в Уссурийске. Ждём ЭПТС и СБКТС, менеджер загрузит их сюда.';
    if (k === 'keys') return `ЭПТС и СБКТС готовы. Дальше Владивосток, ждём машину ${dm(dateAt(o, 26))}.`;
    if (k === 'truck') return `Машина во Владивостоке. Дальше автовоз до ${o.cityGen}.`;
    return `Машина на автовозе до ${o.cityGen}, в пути до ${days(o.truckDays)}.`;
  }

  /* ---------- Кабинет клиента ---------- */

  const STAGES = [
    { key: 'start', a: 1, b: 6, title: () => 'Договор и оплата', done: (o) => o.day > 6,
      text: () => 'Подписали договор, осмотрели машину в Китае, оплатили через ВТБ.', files: ['contract', 'inspection', 'invoice', 'bank'] },
    { key: 'harbin', a: 7, b: 13, title: () => 'Харбин', done: (o) => has(o, 'harbin'), photos: true,
      text: (o, st) => st === 'done' ? 'Выкупили машину и привезли в наш сервис.' : 'Выкупаем машину и везём в наш сервис.' },
    { key: 'border', a: 14, b: 14, title: () => 'Граница', done: (o) => has(o, 'border'), files: ['declaration'],
      text: (o, st) => st === 'done' ? 'Дунин: машина пересекла границу на автовозе.' : 'Пограничный переход Дунин, машина едет на автовозе.' },
    { key: 'ussuriysk', a: 15, b: 23, title: () => 'Уссурийск', done: (o) => has(o, 'docs'), files: ['epts', 'sbkts'],
      text: (o, st) => st === 'done' ? 'Таможня пройдена, ЭПТС и СБКТС готовы.' : st === 'now' ? 'Таможня и лаборатория, оформляем ЭПТС и СБКТС.' : 'Таможня, лаборатория, ЭПТС и СБКТС.' },
    { key: 'keys', a: 26, b: 26, title: () => 'Владивосток', done: (o) => has(o, 'keys'),
      text: (o, st) => st === 'done' ? 'Машина приехала в логистический офис на Выселковой, 12А.' : 'Машину примем в логистическом офисе на Выселковой, 12А.' },
    { key: 'truck', a: 27, b: (o) => 26 + o.truckDays, title: (o) => `Автовоз до ${o.cityGen}`, done: (o) => has(o, 'truck'),
      text: (o, st) => st === 'done' ? `Машина в пути, до ${days(o.truckDays)}.` : `До ${days(o.truckDays)} в пути.` },
  ];

  function stageDates(o, s) {
    const a = s.a, b = typeof s.b === 'function' ? s.b(o) : s.b;
    if (s.key === 'truck') return `до ${dm(dateAt(o, b))}`;
    if (a === b) return `${dm(dateAt(o, a))}, день ${a}`;
    const x = dateAt(o, a), y = dateAt(o, b);
    const from = x.getMonth() === y.getMonth() ? String(x.getDate()) : dm(x);
    return `${from}–${dm(y)}, дни ${a}–${b}`;
  }

  const photo = (p, extra = '') => `<span class="ph"><img src="${p.s}" alt="GAC GS4, ${p.alt}" width="480" height="360" loading="lazy" decoding="async"></span>${extra}`;

  function fileChip(f) {
    const fresh = S.fresh.includes(f);
    return `<button type="button" class="chip" data-act="doc" data-f="${f}">${FILES[f].name}${fresh ? ' <em>новое</em>' : ''}</button>`;
  }

  function tabRoute(o) {
    const firstOpen = STAGES.findIndex((s) => !s.done(o));
    const items = STAGES.map((s, i) => {
      const st = s.done(o) ? 'done' : i === firstOpen ? 'now' : 'later';
      let extra = '';
      if (st === 'done' && s.files) extra = `<div class="chips">${s.files.map(fileChip).join('')}</div>`;
      if (st === 'done' && s.photos) {
        extra = `<div class="thumbs">${PHOTOS.slice(0, 4).map((p, j) => `<button type="button" data-act="photo" data-i="${j}" aria-label="${j === 3 ? `Все фото, ${PHOTOS.length}` : `Фото: ${p.alt}`}">${photo(p, j === 3 ? `<b aria-hidden="true">+${PHOTOS.length - 3}</b>` : '')}</button>`).join('')}</div>`;
      }
      const label = st === 'now' ? ' <span class="tl__now">сейчас</span>' : '';
      return `<li class="${st}"><span class="tl__dot" aria-hidden="true"></span>
        <p class="tl__h">${s.title(o)}${label}</p>
        <p class="tl__d">${stageDates(o, s)}</p>
        <p class="tl__p">${nb(s.text(o, st))}</p>${extra}</li>`;
    }).join('');

    const total = 26 + o.truckDays;
    const pct = Math.max(4, Math.min(100, Math.round((o.day / total) * 100)));
    return `
      <section class="pass" aria-label="Заказ: ${o.car}, ${o.year}">
        <div class="pass__main">
          <p class="pass__top"><span><img src="icons/mark.png" alt="" width="20" height="21"><b>Seven Way</b></span><small>Посадочный талон</small></p>
          <div class="pass__route">
            <div><b class="pass__code">HRB</b><small>Харбин, Китай</small></div>
            <div class="pass__line" aria-hidden="true"><i style="width:${pct}%"></i><b style="left:${pct}%"></b></div>
            <div class="r"><b class="pass__code pass__code--to">${o.code}</b><small>${o.city}</small></div>
          </div>
          <dl class="pass__meta">
            <div><dt>Пассажир</dt><dd>${o.car}, ${o.year}</dd></div>
            <div><dt>Через</dt><dd>Дунин, Уссурийск</dd></div>
            <div><dt>Сейчас</dt><dd>${whereNow(o)}</dd></div>
            <div><dt>Ключи в ${o.cityLoc}</dt><dd>до ${dm(dateAt(o, total))}</dd></div>
          </dl>
        </div>
        <div class="pass__stub">
          <p class="pass__day"><small>день</small><b>${o.day}</b><small>из 26 до Владивостока</small></p>
          <p class="pass__st">${nb(statusLine(o))}</p>
          <i class="pass__bar" aria-hidden="true"></i>
        </div>
      </section>
      ${installCard()}
      <h2 class="sec">Путь машины</h2>
      <ol class="tl">${items}</ol>
      <p class="demo-note">${nb('Демо: клиенты, даты и документы вымышлены. Подробнее во вкладке «Контакты».')}</p>`;
  }

  function payments(o) {
    // Под ключ до Москвы 1 890 000 ₽ из поста от 2 декабря; Москва дороже Владивостока на 200 000 ₽ (автовоз).
    // Услуги и оформление как на сайте, пошлина как в их примере расчёта для Haval Jolion.
    return [
      { title: 'Услуги Seven Way', to: 'на расчётный счёт компании', sum: 50000, files: ['contract'], day: 4, paid: true },
      { title: 'Машина', to: 'банку ВТБ, он переводит в Китай', sum: 1303316, files: ['invoice', 'bank'], day: 6, paid: true },
      { title: 'Пошлина и сборы', to: 'в таможню', sum: 276684, files: ['declaration'], day: 14, paid: has(o, 'border') },
      { title: 'Оформление', to: 'брокеру', sum: 60000, files: ['sbkts', 'epts'], day: 19, paid: has(o, 'docs') },
      { title: `Автовоз до ${o.cityGen}`, to: 'перевозчику', sum: 200000, files: [], doc: 'Акт приёма-передачи', day: null, paid: false },
    ];
  }

  function tabPay(o) {
    const list = payments(o);
    const total = list.reduce((s, p) => s + p.sum, 0);
    const paid = list.filter((p) => p.paid).reduce((s, p) => s + p.sum, 0);
    const next = list.find((p) => !p.paid);
    const docLine = (p) => p.paid && p.files.length
      ? `<span class="pay__docs">${p.files.map((f) => `<button type="button" class="pay__doc" data-act="doc" data-f="${f}">${FILES[f].name}</button>`).join('')}</span>`
      : `<span class="pay__docx">${p.doc || p.files.map((f) => FILES[f].name).join(' и ')}: появится здесь</span>`;
    return `
      <section class="card paysum">
        <small>Под ключ до ${o.cityGen}, всего</small>
        <strong>${money(total)}</strong>
        <p>Оплачено ${money(paid)}, осталось ${money(total - paid)}</p>
      </section>
      <ol class="pays">${list.map((p, i) => `
        <li class="pay${p.paid ? ' pay--paid' : ''}">
          <span class="pay__n">${i + 1}</span>
          <div class="pay__b"><b>${p.title}</b><small>${p.to}</small>${docLine(p)}</div>
          <div class="pay__r"><b>${money(p.sum)}</b><span>${p.paid ? 'оплачено ' + dm(dateAt(o, p.day)) : 'впереди'}</span></div>
        </li>`).join('')}
      </ol>
      ${next ? `<section class="card"><b>Следующий платёж</b><p>${nb(`${next.title}, ${money(next.sum)}, ${next.to}. Реквизиты пришлёт менеджер, документы появятся здесь.`)}</p></section>` : ''}
      <p class="muted">${nb('По договору Seven Way получает только оплату своих услуг. За машину платите банку ВТБ, пошлину перечисляете в таможню.')}</p>`;
  }

  function docsFor(o) {
    const list = ['contract', 'inspection', 'invoice', 'bank'];
    if (has(o, 'border')) list.push('declaration');
    if (has(o, 'docs')) list.push('epts', 'sbkts');
    return list.sort((a, b) => FILES[b].day - FILES[a].day);
  }

  function tabFiles(o) {
    const photos = has(o, 'harbin') ? `
      <h2 class="sec">Фото из сервиса</h2>
      <p class="sec__sub">Харбин, ${dm(dateAt(o, 9))}, ${PHOTOS.length} фото</p>
      <div class="gal">${PHOTOS.map((p, i) => `<button type="button" data-act="photo" data-i="${i}" aria-label="Фото: ${p.alt}">${photo(p)}</button>`).join('')}</div>` : '';
    return `${photos}
      <h2 class="sec">Документы</h2>
      <p class="sec__sub">Менеджер добавляет их по ходу маршрута</p>
      <ul class="docs">${docsFor(o).map((f) => `
        <li><button type="button" data-act="doc" data-f="${f}">
          <span class="docs__ic" aria-hidden="true">PDF</span>
          <span><b>${FILES[f].name}</b><small>${dm(dateAt(o, FILES[f].day))}${S.fresh.includes(f) ? ', <em>новое</em>' : ''}</small></span>
        </button></li>`).join('')}
      </ul>
      <p class="muted">Любой файл можно скачать или переслать.</p>`;
  }

  function tabContact(o) {
    const perm = 'Notification' in window ? Notification.permission : 'unsupported';
    const notify = perm === 'granted' ? '<p>Включены. Сообщение о новой точке маршрута придёт и сюда.</p>'
      : perm === 'denied' ? '<p>Браузер запретил уведомления. Их можно разрешить в настройках сайта.</p>'
      : perm === 'unsupported' ? `<p>${nb('Этот браузер не показывает уведомления. На iPhone они работают, когда кабинет добавлен на экран Домой.')}</p>`
      : `<p>${nb('Покажем на этом телефоне то же, что придёт в мессенджер.')}</p><div class="btns"><button type="button" class="btn btn--dark" data-act="notify">Включить</button></div>`;
    return `
      <section class="card">
        <b>Ваш менеджер</b>
        <p>${nb('Ведёт вашу машину и видит тот же заказ. Напишите там, где удобно.')}</p>
        <div class="btns"><button type="button" class="btn btn--tg" data-act="chat" data-ch="Telegram">Telegram</button><button type="button" class="btn btn--max" data-act="chat" data-ch="MAX">MAX</button></div>
      </section>
      <section class="card">
        <b>Куда присылать новости о машине</b>
        <p>${nb('Пишем после каждой точки: Харбин, граница, Уссурийск, Владивосток.')}</p>
        <div class="btns"><div class="seg" role="group" aria-label="Мессенджер для новостей">
          ${['Telegram', 'MAX'].map((c) => `<button type="button" data-act="channel" data-ch="${c}" aria-pressed="${o.channel === c}">${c}</button>`).join('')}
        </div></div>
      </section>
      <section class="card"><b>Уведомления на этом телефоне</b>${notify}</section>
      ${standalone() ? '<section class="card"><b>Кабинет на экране</b><p>Открыт как приложение.</p></section>' : `<section class="card"><b>Кабинет на экране телефона</b><p>Откроется как приложение, без адресной строки.</p><div class="btns"><button type="button" class="btn btn--dark" data-act="install">Добавить на экран</button></div></section>`}
      <section class="card offices">
        <b>Офисы</b>
        <p><b>Москва.</b> Волоколамское шоссе, 73, офис 639</p>
        <p><b>Владивосток.</b> ул. Выселковая, 12А, офис 10</p>
        <p><a href="tel:+74958186071">+7${NB}(495)${NB}818-60-71</a></p>
      </section>
      <p class="demo-note">${nb('Это демо. Клиенты, даты и документы вымышлены. Машина, фото и цена под ключ взяты из поста Seven Way от 2 декабря. Раскладка по платежам примерная, пошлина взята из вашего примера расчёта для Haval Jolion. Демо не собирает данные, в нём нет аналитики и cookie. Всё, что вы нажимаете, остаётся в этом браузере.')}</p>`;
  }

  function installCard() {
    if (standalone()) return '';
    return `<section class="inst"><div><b>Поставьте кабинет на экран</b><p>Откроется как приложение, без магазина.</p></div><button type="button" class="btn btn--dark" data-act="install">Добавить</button></section>`;
  }

  const TABS = [['route', 'Маршрут'], ['pay', 'Оплаты'], ['files', 'Файлы'], ['contact', 'Контакты']];

  function renderApp(keepScroll) {
    const o = client();
    const main = $('#appMain');
    const top = main.scrollTop, winTop = window.scrollY;
    if (S.tab === 'files') S.seenFiles = true;
    $('#appWho').textContent = o.client;
    main.innerHTML = S.tab === 'pay' ? tabPay(o) : S.tab === 'files' ? tabFiles(o) : S.tab === 'contact' ? tabContact(o) : tabRoute(o);
    $('#tabbar').innerHTML = TABS.map(([k, l]) => `<button type="button" data-act="tab" data-tab="${k}"${S.tab === k ? ' aria-current="page"' : ''}>${l}${k === 'files' && !S.seenFiles ? '<i aria-hidden="true"></i><span class="vh">, новые файлы</span>' : ''}</button>`).join('');
    if (keepScroll) { main.scrollTop = top; window.scrollTo(0, winTop); }
    watchImages(main);
  }

  /* ---------- Экран менеджера ---------- */

  function row(o) {
    const k = nextPoint(o);
    const p = k && POINTS[k];
    const due = p && o.day >= p.day;
    let action;
    if (!k) action = `<span class="row__wait">В пути до ${o.cityGen}</span>`;
    else if (due) action = `<button type="button" class="btn btn--green" data-act="mark" data-id="${o.id}">${p.label}</button>`;
    else action = `<span class="row__wait">${p.label}: через ${days(p.day - o.day)}</span>`;
    const dayText = has(o, 'truck') ? 'в пути' : `день ${o.day}`;
    return `<div class="row${S.flash === o.id ? ' row--flash' : ''}" role="row">
      <div role="cell"><b>${o.car}</b>${o.id === 'gs4' ? '<span class="tag">кабинет в демо</span>' : ''}<small>${o.client}, ${o.city}${S.filter === 'all' ? `. Менеджер: ${o.manager === 'Вы' ? 'вы' : o.manager}` : ''}</small></div>
      <div role="cell"><b>${whereNow(o)}</b><small>${due ? '<span class="row__due" aria-hidden="true"></span>' : ''}${dayText}${due ? ', <em>пора отметить</em>' : ''}</small></div>
      <div role="cell">${action}</div>
    </div>`;
  }

  function logText(e) {
    const o = order(e.id);
    const who = e.who === 'Вы' ? 'Вы отметили' : `${e.who} отметила`;
    return `<b>${who} «${POINTS[e.k].label}»</b>, ${o.car}, ${o.client}. Сообщение ушло в${NB}${e.ch}.`;
  }

  function logTime(t) {
    const d = new Date(t);
    const sameDay = d.toDateString() === new Date().toDateString();
    return `${sameDay ? 'сегодня' : dm(d)}, ${two(d.getHours())}:${two(d.getMinutes())}`;
  }

  function renderMgr() {
    const mine = S.orders.filter((o) => o.manager === 'Вы');
    const list = S.filter === 'all' ? S.orders : mine;
    const gs4done = has(client(), 'docs');
    const hint = gs4done
      ? nb('Точка у GAC GS4 отмечена. Можно отметить машины других клиентов или нажать «Сбросить» вверху и пройти всё заново.')
      : `<span class="only-desk">${nb('Нажмите «ЭПТС и СБКТС готовы» у GAC GS4. В телефоне Марины справа этап станет зелёным, документы появятся в «Файлах», придёт сообщение.')}</span><span class="only-mob">${nb('Нажмите «ЭПТС и СБКТС готовы» у GAC GS4, потом откройте «Клиент» вверху: этап станет зелёным, документы появятся в «Файлах», придёт сообщение.')}</span>`;
    $('#mgr').innerHTML = `
      <h1>Машины в пути</h1>
      <p class="mgr__lead">${hint}</p>
      <section class="mgr__box">
        <div class="mgr__hd">
          <h2>${S.filter === 'all' ? 'Все машины' : 'Мои машины'}</h2>
          <div class="seg" role="group" aria-label="Чьи машины показать">
            <button type="button" data-act="filter" data-f="mine" aria-pressed="${S.filter !== 'all'}">Мои, ${mine.length}</button>
            <button type="button" data-act="filter" data-f="all" aria-pressed="${S.filter === 'all'}">Все, ${S.orders.length}</button>
          </div>
        </div>
        <p class="mgr__sub">${S.filter === 'all' ? 'Так видит руководитель: машины всех менеджеров.' : 'Менеджер видит свои машины, руководитель видит все.'}</p>
        <div class="rows" role="table" aria-label="Машины в пути">
          <div class="row row--head" role="row"><span role="columnheader">Машина и клиент</span><span role="columnheader">Где сейчас</span><span role="columnheader">Следующая точка</span></div>
          ${list.map(row).join('')}
        </div>
      </section>
      <section class="mgr__box">
        <div class="mgr__hd"><h2>Журнал</h2></div>
        <p class="mgr__sub">Кто и когда отметил точку.</p>
        <ol class="log">${S.log.slice().sort((a, b) => b.t - a.t).map((e) => `<li><time>${logTime(e.t)}</time>${logText(e)}</li>`).join('')}</ol>
      </section>
      <p class="mgr__note">${nb('Демо экрана менеджера, клиенты вымышлены. В рабочей версии менеджер прикладывает файлы с телефона или компьютера, а сообщение клиенту уходит через бота Seven Way в Telegram или MAX.')}</p>
      <p class="mgr__note">Сделал Матвей, Telegram <a href="https://t.me/knrcharge" target="_blank" rel="noopener">@knrcharge</a>. Пример работающего проекта: <a href="https://torabera.ru" target="_blank" rel="noopener">torabera.ru</a>.</p>`;
  }

  function renderAll(keepScroll) {
    document.body.dataset.view = S.view;
    document.querySelectorAll('.seg--bar button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === S.view)));
    renderMgr();
    renderApp(keepScroll);
    measureBar();
  }

  // Высота полосы демо меняется на узком экране: от неё считаются высота кабинета и место сообщения
  function measureBar() {
    document.documentElement.style.setProperty('--bar', $('.demobar').offsetHeight + 'px');
  }

  /* После перерисовки вернуть фокус на ту же кнопку, чтобы клавиатура и экранный диктор не теряли место */
  function refocus(el) {
    if (!el || !el.dataset) return;
    const keys = ['act', 'tab', 'f', 'ch', 'id', 'view', 'i'].filter((k) => el.dataset[k] !== undefined);
    const sel = keys.map((k) => `[data-${k}="${el.dataset[k]}"]`).join('');
    const again = sel && document.querySelector(sel);
    if (again) again.focus({ preventScroll: true });
  }

  /* ---------- Окна, фото, уведомления ---------- */

  let lastFocus = null;
  const sheet = $('#sheet');
  const lockPage = (on) => {
    document.documentElement.classList.toggle('locked', on);
    ['.demobar', '.desk', '#snack'].forEach((s) => { const el = $(s); if (on) el.setAttribute('inert', ''); else el.removeAttribute('inert'); });
  };
  function openSheet(html) {
    lastFocus = document.activeElement;
    sheet.innerHTML = `<div class="sheet__bg" data-act="close-sheet"></div><div class="sheet__card" role="dialog" aria-modal="true" aria-labelledby="sheetT"><button type="button" class="sheet__x" data-act="close-sheet" aria-label="Закрыть">×</button>${html}</div>`;
    sheet.hidden = false;
    lockPage(true);
    const first = sheet.querySelector('.sheet__card .btn') || sheet.querySelector('.sheet__x');
    first.focus();
  }
  function closeSheet(restore = true) {
    sheet.hidden = true;
    sheet.innerHTML = '';
    lockPage(false);
    if (restore && lastFocus && document.contains(lastFocus)) lastFocus.focus();
  }

  function openMark(id) {
    const o = order(id);
    const k = nextPoint(o);
    if (!k) return;
    const p = POINTS[k];
    const files = k === 'harbin' ? [['JPG', `${PHOTOS.length} фото из сервиса`]] : p.files.map((f) => ['PDF', `${FILES[f].name}.pdf`]);
    openSheet(`
      <h2 id="sheetT">${p.label}</h2>
      <p class="sheet__sub">${o.car}, ${o.year}. ${o.client}, ${o.city}</p>
      ${files.length ? `<p class="sheet__l">Файлы для клиента</p><ul class="att">${files.map(([t, f]) => `<li><span>${t}</span>${f}</li>`).join('')}</ul>` : ''}
      <p class="sheet__l">Сообщение уйдёт в ${o.channel}</p>
      <div class="bubble">${nb(esc(MSG[k](o)))}</div>
      <div class="sheet__btns">
        <button type="button" class="btn btn--green" data-act="confirm" data-id="${o.id}">Отметить и отправить</button>
        <button type="button" class="btn btn--ghost" data-act="close-sheet">Отмена</button>
      </div>
      <p class="muted">${nb('В демо файлы уже приложены. В рабочем кабинете менеджер выбирает их с телефона или компьютера.')}</p>`);
  }

  let pendingTg = null;
  function confirmMark(id) {
    const o = order(id);
    const k = nextPoint(o);
    if (!k) return;
    o.done.push(k);
    const text = MSG[k](o);
    S.log.push({ t: Date.now(), who: 'Вы', id: o.id, k, ch: o.channel });
    S.flash = o.id;
    if (o.id === 'gs4') {
      POINTS[k].files.forEach((f) => { if (!S.fresh.includes(f)) S.fresh.push(f); });
      S.seenFiles = false;
    }
    save();
    closeSheet(false);
    renderAll(true);
    const rowEl = $('#mgr .row--flash');
    if (rowEl) { rowEl.setAttribute('tabindex', '-1'); rowEl.focus({ preventScroll: true }); }
    if (o.id === 'gs4') {
      systemNotify(text);
      if (narrow() && S.view === 'mgr') {
        // На телефоне сообщение покажем, когда человек откроет экран клиента
        pendingTg = { text, ts: Date.now() };
        snack(`Сообщение ушло ${o.clientDat} в ${o.channel}.`, 'Открыть как клиент', 'see-client');
      } else showTg(o, text);
    } else {
      snack(`Сообщение ушло ${o.clientDat} в ${o.channel}.`);
    }
  }

  function openDoc(f) {
    const o = client();
    openSheet(`
      <h2 id="sheetT">${FILES[f].name}</h2>
      <p class="sheet__sub">PDF, ${dm(dateAt(o, FILES[f].day))}</p>
      <p class="sheet__p">${nb('В рабочем кабинете здесь откроется файл, который приложил менеджер. Его можно скачать или переслать. В демо самих файлов нет.')}</p>
      <div class="sheet__btns"><button type="button" class="btn btn--dark" data-act="close-sheet">Понятно</button></div>`);
  }

  function openChat(ch) {
    openSheet(`
      <h2 id="sheetT">Чат с менеджером в ${ch}</h2>
      <p class="sheet__p">${nb(`В рабочем кабинете кнопка откроет ${ch} сразу в переписке с менеджером, который ведёт машину. В демо она никуда не ведёт, чтобы случайное сообщение не попало в ваш рабочий чат.`)}</p>
      <div class="sheet__btns"><button type="button" class="btn btn--dark" data-act="close-sheet">Понятно</button></div>`);
  }

  const narrow = () => !matchMedia('(min-width:1100px)').matches;
  const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  let deferredInstall = null;

  function install() {
    if (deferredInstall) {
      deferredInstall.prompt();
      deferredInstall.userChoice.finally(() => { deferredInstall = null; renderApp(true); });
      return;
    }
    const steps = isIOS
      ? '<ol><li>Нажмите «Поделиться» внизу Safari (или ⋯ в другом браузере).</li><li>Выберите «На экран Домой».</li><li>Нажмите «Добавить».</li></ol>'
      : '<ol><li>Нажмите меню ⋮ справа вверху Chrome или Яндекс Браузера.</li><li>Выберите «Установить приложение» или «Добавить на главный экран».</li></ol>';
    openSheet(`
      <h2 id="sheetT">Как поставить кабинет на экран</h2>
      <p class="sheet__sub">${nb('Если ссылка открылась внутри Telegram, сначала нажмите ⋯ вверху и выберите «Открыть в браузере».')}</p>
      ${steps}
      <p class="muted">На экране появится значок Seven Way.</p>
      <div class="sheet__btns"><button type="button" class="btn btn--dark" data-act="close-sheet">Понятно</button></div>`);
  }

  async function enableNotify() {
    if (!('Notification' in window)) return;
    let result = Notification.permission;
    try { result = await Notification.requestPermission(); } catch (e) { /* старые Safari: колбэк вместо промиса */ }
    if (result === 'default') snack('Браузер не показал запрос. Откройте кабинет в Chrome или Safari.');
    renderApp(true);
  }

  function systemNotify(text) {
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    const opts = { body: text, icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', tag: 'sevenway-demo' };
    const fallback = () => { try { new Notification('Seven Way', opts); } catch (e) { /* Android показывает уведомления только через service worker */ } };
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.getRegistration().then((r) => (r ? r.showNotification('Seven Way', opts) : fallback())).catch(fallback);
    } else fallback();
  }

  let tgTimer = 0;
  function showTg(o, text) {
    pendingTg = null;
    const tg = $('#tg');
    const isMax = o.channel === 'MAX';
    tg.innerHTML = `<div class="tg__hd"><span class="tg__ic tg__ic--${isMax ? 'max' : 'tg'}" aria-hidden="true">${isMax ? 'M' : 'T'}</span><b>Seven Way</b><small>${o.channel}, сейчас</small><button type="button" class="tg__x" data-act="tg-close" aria-label="Скрыть сообщение">×</button></div><p>${nb(esc(text))}</p><button type="button" class="tg__open" data-act="tg-open">Открыть кабинет</button>`;
    tg.hidden = false;
    tg.classList.remove('tg--in');
    void tg.offsetWidth;
    tg.classList.add('tg--in');
    clearTimeout(tgTimer);
    tgTimer = setTimeout(() => { tg.hidden = true; }, 20000);
  }
  function showPendingTg() {
    if (pendingTg && Date.now() - pendingTg.ts < 5 * 60e3) showTg(client(), pendingTg.text);
    pendingTg = null;
  }

  let snackTimer = 0;
  function snack(text, btn, act) {
    const el = $('#snack');
    el.innerHTML = `<p>${esc(text)}</p>${btn ? `<button type="button" data-act="${act}">${btn}</button>` : ''}`;
    el.hidden = false;
    clearTimeout(snackTimer);
    snackTimer = setTimeout(() => { el.hidden = true; }, btn ? 12000 : 6000);
  }
  const hideSnack = () => { $('#snack').hidden = true; };

  /* Просмотр фото: кнопки, стрелки, свайп, Esc */
  const viewer = $('#viewer');
  let vi = 0;
  function openViewer(i) {
    lastFocus = document.activeElement;
    vi = i;
    viewer.innerHTML = `
      <div class="viewer__bar"><span class="viewer__n" aria-live="polite"></span><button type="button" class="viewer__x" data-act="viewer-close" aria-label="Закрыть фото">×</button></div>
      <div class="viewer__img"><img alt=""></div>
      <p class="viewer__cap"></p>
      <div class="viewer__nav"><button type="button" data-act="viewer-prev">Назад</button><button type="button" data-act="viewer-next">Дальше</button></div>`;
    viewer.hidden = false;
    lockPage(true);
    drawViewer();
    viewer.querySelector('.viewer__x').focus();
  }
  function drawViewer() {
    const p = PHOTOS[vi];
    const img = viewer.querySelector('.viewer__img img');
    img.src = p.b;
    img.alt = `GAC GS4, ${p.alt}`;
    viewer.querySelector('.viewer__n').textContent = `${vi + 1} из ${PHOTOS.length}`;
    viewer.querySelector('.viewer__cap').textContent = `GAC GS4, ${p.alt}. Харбин, ${dm(dateAt(client(), 9))}`;
  }
  function closeViewer() {
    viewer.hidden = true;
    viewer.innerHTML = '';
    lockPage(false);
    if (lastFocus && document.contains(lastFocus)) lastFocus.focus();
  }
  const step = (d) => { vi = (vi + d + PHOTOS.length) % PHOTOS.length; drawViewer(); };
  let sx = null;
  viewer.addEventListener('pointerdown', (e) => { sx = e.clientX; });
  viewer.addEventListener('pointerup', (e) => {
    if (sx === null) return;
    const dx = e.clientX - sx;
    sx = null;
    if (Math.abs(dx) > 50 && !e.target.closest('button')) step(dx < 0 ? 1 : -1);
  });

  /* Скелетон снимается, когда фото пришло. Не пришло: пробуем ещё раз, потом пишем об этом */
  function watchImages(root) {
    root.querySelectorAll('.ph img').forEach((img) => {
      const done = () => img.parentElement.classList.add('ok');
      if (img.complete && img.naturalWidth) done();
      else img.addEventListener('load', done, { once: true });
    });
  }
  document.addEventListener('error', (e) => {
    const img = e.target;
    if (!(img instanceof HTMLImageElement)) return;
    if (img.dataset.retry) { if (img.parentElement.classList.contains('ph')) img.parentElement.classList.add('bad'); return; }
    img.dataset.retry = '1';
    setTimeout(() => { img.src = img.src.split('?')[0] + '?r=' + Date.now(); }, 1500);
  }, true);

  /* ---------- События ---------- */

  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-act]');
    if (!el) return;
    const act = el.dataset.act;
    const hadFocus = document.activeElement === el;
    if (act === 'tab') {
      S.tab = el.dataset.tab; save(); hideSnack(); renderApp();
      $('#appMain').scrollTop = 0;
      if (narrow()) window.scrollTo(0, 0);
      if (hadFocus) refocus(el);
    } else if (act === 'view') {
      S.view = el.dataset.view; save(); hideSnack(); renderAll(); window.scrollTo(0, 0);
      if (S.view === 'client') showPendingTg();
      if (hadFocus) refocus(el);
    } else if (act === 'reset') {
      S = seed(); save(); pendingTg = null; $('#tg').hidden = true; hideSnack(); renderAll(); window.scrollTo(0, 0);
    } else if (act === 'mark') openMark(el.dataset.id);
    else if (act === 'confirm') confirmMark(el.dataset.id);
    else if (act === 'close-sheet') closeSheet();
    else if (act === 'doc') openDoc(el.dataset.f);
    else if (act === 'chat') openChat(el.dataset.ch);
    else if (act === 'photo') openViewer(Number(el.dataset.i));
    else if (act === 'viewer-close') closeViewer();
    else if (act === 'viewer-prev') step(-1);
    else if (act === 'viewer-next') step(1);
    else if (act === 'channel') { client().channel = el.dataset.ch; save(); renderAll(true); refocus(el); }
    else if (act === 'filter') { S.filter = el.dataset.f; save(); renderMgr(); refocus(el); }
    else if (act === 'notify') enableNotify();
    else if (act === 'install') install();
    else if (act === 'tg-close') $('#tg').hidden = true;
    else if (act === 'tg-open') { $('#tg').hidden = true; S.tab = 'route'; save(); renderApp(); $('#appMain').scrollTop = 0; if (narrow()) window.scrollTo(0, 0); }
    else if (act === 'see-client') { hideSnack(); S.view = 'client'; S.tab = 'route'; save(); renderAll(); window.scrollTo(0, 0); showPendingTg(); }
  });

  function trapTab(e, box) {
    const f = [...box.querySelectorAll('button, a[href]')];
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  document.addEventListener('keydown', (e) => {
    if (!viewer.hidden) {
      if (e.key === 'Escape') closeViewer();
      else if (e.key === 'ArrowRight') step(1);
      else if (e.key === 'ArrowLeft') step(-1);
      else if (e.key === 'Tab') trapTab(e, viewer);
      return;
    }
    if (!sheet.hidden) {
      if (e.key === 'Escape') closeSheet();
      else if (e.key === 'Tab') trapTab(e, sheet);
    }
  });

  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferredInstall = e; });
  window.addEventListener('appinstalled', () => { deferredInstall = null; renderApp(true); });
  window.addEventListener('resize', measureBar);
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('sw.js').catch(() => { /* без офлайна демо тоже работает */ });
  }

  try {
    renderAll();
  } catch (err) {
    // Сохранённое состояние не подошло к новой версии: начинаем демо заново
    S = seed();
    save();
    renderAll();
  }
})();
