// GVT sw.js — 1097 THE OPEN DOOR (FM-GVT-OPEN-DOOR-01; Wyatt 9/18/2026 by phone: "Even if there's no internet connection, they should still be able
// to go in there"): AN OFFLINE COPY OF THE GAME. NETWORK FIRST, ALWAYS — a live network answers every page request exactly as it did before this
// file existed (and the fresh copy goes into the cache); the cache answers ONLY when the network fails (no signal, a torn line) or says nothing for
// SW_NET_MS. Never a stale client while online. Only the page itself (a navigation, or index.html, with NO query) is handled here: the ?nb= / ?cb=
// probes are the page's own truth tests and pass straight through, so does every other file (the media, the manifest, the icons) and every HEAD.
const SW_K = 'gvt-open-door-v1';   // the cache; a new name here = every old cache dropped at activate
const SW_NET_MS = 20000;           // the network's silence (headers not yet in) before the cache answers — ⚑ PT-C
const SW_PAGE = new URL('./index.html', self.location.href).href;
// CARD-HOS HOLD ON, SOLDIER (jumpr 2461, built on Maker 1; design/hold-on-soldier-1021/00-CARD-HOS.md): THE NEW BUILD downloads the new page first and streams it into
// THIS cache under SW_PAGE with an X-GVT-NB stamp (the page's own Cache API hand: index.html nbFetch), then navigates to <page>?nbr=<stamp>. A ?nbr= navigation is
// answered FROM THAT COPY while it is under SW_NBR_MS old (the copy IS the live build, seconds old: never a stale client), the page road below otherwise (no copy,
// an old one, a page that got here by a stale address); every other query still passes straight through. The HTTP cache was measured and declined the page's size.
const SW_NBR_MS = 600000;          // a ?nbr= navigation takes the copy only this young (index.html NB_READY_MS 540 s stays inside it)
// CARD-ODV-SHIP THE MUSIC KEEPS (Wyatt 10/10/2026 19:00 EDT on Maker 1: "Do it. Plan it out. Execute to the best of your ability."; his plan's point 2: "The music and
// pictures would then download once and stay saved on the device."): the served page carries its music as files, m/<sha256/12>.<m4a|mp3|wav> (tools/gvt-dist).
// A name is its content's hash, so a file in this cache is never stale: CACHE FIRST, filled from the network on the first fetch; a new track is a new name.
const SW_M = 'gvt-media-v1';
const SW_MDIR = new URL('./m/', self.location.href).pathname;
self.addEventListener('install', e => {
  self.skipWaiting();
  // the first copy: the browser's HTTP cache answers this when the page just loaded (max-age on Pages) — no second download
  e.waitUntil(caches.open(SW_K).then(c => c.add(new Request(SW_PAGE, { cache: 'default' }))).catch(() => {}));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== SW_K && k !== SW_M).map(k => caches.delete(k)))).then(() => self.clients.claim()).catch(() => {}));
});
function isPage(rq) {
  if (rq.method !== 'GET') return false;
  const u = new URL(rq.url);
  if (u.origin !== self.location.origin || u.search) return false;
  if (rq.mode === 'navigate') return true;
  return u.href === SW_PAGE || u.pathname === new URL('./', self.location.href).pathname;
}
function isMedia(rq) {
  if (rq.method !== 'GET') return false;
  const u = new URL(rq.url);
  return u.origin === self.location.origin && u.pathname.indexOf(SW_MDIR) === 0 && /^[0-9a-f]{12}\.(m4a|mp3|wav)$/.test(u.pathname.slice(SW_MDIR.length));
}
const SW_DEAD = () => new Response('', { status: 504, statusText: 'offline' });
function mediaFetch(e, rq) {
  const key = new URL(rq.url).origin + new URL(rq.url).pathname;   // the query (a cache-buster) never makes a second copy
  return caches.open(SW_M).then(c => c.match(key).catch(() => null).then(hit => hit || fetch(rq).then(r => {
    if (r && r.status === 200 && (r.type === 'basic' || r.type === 'default')) { const cl = r.clone(); e.waitUntil(c.put(key, cl).catch(() => {})); }
    return r;
  }, () => SW_DEAD())),   // a dead line and no copy: a plain 504 (the page's odvBytes reads !ok and takes its failure road; a rejected or error reply makes WebKit log a page error)
  () => fetch(rq).catch(() => SW_DEAD()));   // no cache to open: the network's own answer, as before
}
function nbrOf(rq) {   // CARD-HOS: a navigation to this page carrying ?nbr=<stamp> (THE NEW BUILD's hand-off) → the stamp, else 0
  if (rq.method !== 'GET' || rq.mode !== 'navigate') return 0;
  const u = new URL(rq.url); if (u.origin !== self.location.origin) return 0;
  const base = new URL('./', self.location.href).pathname; if (u.pathname !== base && u.pathname !== base + 'index.html') return 0;
  return +(u.searchParams.get('nbr') || 0);
}
async function nbrFetch(e, rq) {   // CARD-HOS: the young copy first, the page road otherwise
  let hit = null; try { hit = await caches.match(SW_PAGE); } catch (err) { hit = null; }
  const stamp = hit ? +(hit.headers.get('X-GVT-NB') || 0) : 0;
  if (hit && stamp && Date.now() - stamp >= 0 && Date.now() - stamp < SW_NBR_MS) return hit;
  return pageFetch(e, rq);
}
self.addEventListener('fetch', e => {
  const rq = e.request;
  if (isMedia(rq)) { e.respondWith(mediaFetch(e, rq)); return; }   // CARD-ODV-SHIP: m/ cache first
  if (nbrOf(rq)) { e.respondWith(nbrFetch(e, rq)); return; }   // CARD-HOS: the new build's hand-off, from the copy the page just stored
  if (!isPage(rq)) return;   // everything else: the browser's own road, untouched
  e.respondWith(pageFetch(e, rq));
});
// CARD-SCH THE SCHOOL DOOR (design/school-door-1028/00-DESIGN-SCH.md; Wyatt 10/28/2026 13:56 EDT by phone on Discord: "There must be something we can do to make playgvt.net not blockable for school filters. She has my approval here."):
// a school filter's block page and a captive portal's notice (a hotel, an airport) answer a navigation with HTTP 200 exactly like the game, and the page road below kept whatever came back as the offline copy.
// From here the copy takes only the game: its first bytes carry the house mark (the notice at the top of index.html). The page a filter sends still reaches the browser (network first, as before); it just never becomes the offline copy.
const SW_MARK = /GVT \u2014 GREEN VS\. TAN/;
async function swIsGame(r) { try { const rd = r.body.getReader(), td = new TextDecoder(); let got = '', n = 0; while (n < 8192) { const { value, done } = await rd.read(); if (done) break; got += td.decode(value, { stream: true }); n += value.length; if (SW_MARK.test(got)) { rd.cancel().catch(() => {}); return true; } } rd.cancel().catch(() => {}); return SW_MARK.test(got); } catch (e) { return false; } }   // the first 8 KB at most, then the stream is let go
function pageFetch(e, rq) {   // 1097's page road, byte-what-it-was inside: NETWORK FIRST, the copy when the line fails or says nothing for SW_NET_MS
  return (async () => {
    const net = fetch(rq).then(r => {
      if (r && r.ok && (r.type === 'basic' || r.type === 'default')) {   // a whole, good reply refreshes the copy; a torn body fails the put and the last good copy stands
        const c = r.clone(), probe = r.clone(); e.waitUntil(swIsGame(probe).then(yes => yes ? caches.open(SW_K).then(k => k.put(SW_PAGE, c)) : (c.body ? c.body.cancel().catch(() => {}) : null)).catch(() => {}));   // CARD-SCH: only the game itself goes into the copy
      }
      return r;
    });
    let r = null;
    try { r = await Promise.race([net, new Promise(res => setTimeout(() => res(null), SW_NET_MS))]); } catch (err) { r = null; }
    if (r) return r;
    const hit = await caches.match(SW_PAGE).catch(() => null);
    if (hit) return hit;
    return net.catch(() => Response.error());   // no copy yet: the network's own answer (or its error page), as before
  })();
}

// CARD-G90 THE PUSH (jumpr 1348; Wyatt 9/29/2026 by phone: "if your country gets attacked, it's one of the only times we'll give a push notification to players. If one of your countries is
// under attack, you need to respond within 90 seconds."): HQ v88 sends the FACTS, sealed for this phone alone ({k:'gl', by, a2, nm, secs, until, lang}); the WORDS are written here, in the
// holder's own language (the game's own rows, copied at the build), the country's name by the phone (Intl.DisplayNames). ONE standing notification (tag gl: a newer knock replaces it); its tap
// brings the game to the front, where the game's own beat shows the knock card with what is left of the clock. The offline copy above is byte-what-it-was.
const GL_WORDS = {"en":["%1 WANTS %2!","COME DEFEND IT","YOU HAVE %1 SECONDS","YOUR ARMY IS DEFENDING %1"],"ar":["%1 يريد %2!","تعال ودافع عنها","أمامك %1 ثانية","جيشك يدافع عن %1"],"ja":["%1が %2を ねらってる！","まもりに いこう","のこり %1びょう","キミの ぐんたいが %1を まもっている"],"ko":["%1이(가) %2 노린다!","지키러 와!","남은 시간 %1초","네 군대가 %1 지키는 중"],"zh-Hans":["%1 想要 %2！","快来保卫它","你有 %1 秒","你的军队正在保卫 %1"],"de":["%1 WILL %2!","KOMM UND VERTEIDIGE ES","DU HAST %1 SEKUNDEN","DEINE ARMEE VERTEIDIGT %1"],"ru":["%1 ХОЧЕТ ЗАБРАТЬ %2!","ИДИ НА ЗАЩИТУ","У ТЕБЯ %1 СЕКУНД","ТВОЯ АРМИЯ ЗАЩИЩАЕТ %1"],"es":["¡%1 QUIERE %2!","VEN A DEFENDERLO","TIENES %1 SEGUNDOS","TU EJÉRCITO DEFIENDE %1"]};
function glLine(s, a, b) { return String(s).split('%1').join(a).split('%2').join(b == null ? '' : b); }
function glLand(d) {
  let nm = String(d.nm || '');
  try { if (d.a2 && d.lang && d.lang !== 'en') { const x = new Intl.DisplayNames([d.lang], { type: 'region' }).of(d.a2); if (x && x !== d.a2) nm = String(x).toUpperCase(); } } catch (e) {}
  return nm;
}
function glNote(d) {
  d = (d && d.k === 'gl') ? d : {};
  const w = GL_WORDS[d.lang] || GL_WORDS.en, by = String(d.by || '').toUpperCase().slice(0, 12), land = glLand(d);
  const left = Math.min(d.secs | 0, Math.round((+d.until || 0) - Date.now() / 1000));
  if (!by || !land) return { title: 'GREEN VS TAN', body: w[1], dir: 'auto', lang: 'en', id: '' };
  return { title: glLine(w[0], by, land), body: left > 3 ? w[1] + ' · ' + glLine(w[2], String(left)) : glLine(w[3], land), dir: d.lang === 'ar' ? 'rtl' : 'auto', lang: d.lang || 'en', id: String(d.id || '') };
}
// CARD-RKC THE LEADERBOARD CHALLENGE RINGS THE COMMANDER (design/rank-challenge-ring-1101/00-CARD-RKC.md; Wyatt by phone 11/1/2026: "the player who gets challenged will receive a push notification … They get 90 seconds
// to respond"): HQ v159 sends a leaderboard knock's FACTS sealed for this phone ({k:'rk', id, by, secs, until, lang}); the words are written here in the commander's tongue (the game's own rows), ONE standing
// notification under its own tag (rk: a newer knock replaces it; the globe's gl stands beside it); its tap brings the game to the front (the listener below, unchanged), where the game's own beat shows the knock card.
const RK_WORDS = {"en":["⚔ %1 CALLS YOU OUT!","COME DEFEND YOUR RANK","YOU HAVE %1 SECONDS","YOUR ARMY IS DEFENDING YOUR RANK"],"ar":["⚔ %1 يتحداك!","تعال ودافع عن مرتبتك","أمامك %1 ثانية","جيشك يدافع عن مرتبتك"],"ja":["⚔ %1 が しょうぶを かけてきた！","じゅんいを まもりに いこう","のこり %1びょう","キミの ぐんたいが じゅんいを まもっている"],"ko":["⚔ %1 님이 대결을 신청했어요!","네 순위를 지키러 와!","남은 시간 %1초","네 군대가 순위를 지키는 중"],"zh":["⚔ %1 向你发起对战！","快来保卫你的排名","你有 %1 秒","你的军队正在保卫你的排名"],"de":["⚔ %1 FORDERT DICH HERAUS!","KOMM UND VERTEIDIGE DEINEN RANG","DU HAST %1 SEKUNDEN","DEINE ARMEE VERTEIDIGT DEINEN RANG"],"ru":["⚔ %1 ВЫЗЫВАЕТ ТЕБЯ НА БОЙ!","ИДИ ЗАЩИЩАТЬ СВОЙ РАНГ","У ТЕБЯ %1 СЕКУНД","ТВОЯ АРМИЯ ЗАЩИЩАЕТ ТВОЙ РАНГ"],"es":["⚔ ¡%1 TE RETA!","VEN A DEFENDER TU PUESTO","TIENES %1 SEGUNDOS","TU EJÉRCITO DEFIENDE TU PUESTO"]};
// CARD-WSI THE WORKSHOP, SHIP 4 (jumpr 6205, 12/15/2026; design/workshop-builder-1213/build-6205): the challenge is fought on MY OWN room's map (the bag's rm, server v232): ROOM for RANK in the second line and the fourth, HQ's own words (WSI_PUSH_WORDS).
const RK_ROOM = {"en":["COME DEFEND YOUR ROOM","YOUR ARMY IS DEFENDING YOUR ROOM"],"ar":["تعال ودافع عن غرفتك","جيشك يدافع عن غرفتك"],"ja":["へやを まもりに いこう","キミの ぐんたいが へやを まもっている"],"ko":["네 방을 지키러 와!","네 군대가 방을 지키는 중"],"zh":["快来保卫你的房间","你的军队正在保卫你的房间"],"de":["KOMM UND VERTEIDIGE DEIN ZIMMER","DEINE ARMEE VERTEIDIGT DEIN ZIMMER"],"ru":["ИДИ ЗАЩИЩАТЬ СВОЮ КОМНАТУ","ТВОЯ АРМИЯ ЗАЩИЩАЕТ ТВОЮ КОМНАТУ"],"es":["VEN A DEFENDER TU CUARTO","TU EJÉRCITO DEFIENDE TU CUARTO"]};
function rkNote(d) {
  const k = RK_WORDS[d.lang] ? d.lang : 'en', w = d.rm && RK_ROOM[k] ? [RK_WORDS[k][0], RK_ROOM[k][0], RK_WORDS[k][2], RK_ROOM[k][1]] : RK_WORDS[k], by = String(d.by || '').toUpperCase().slice(0, 12);
  const left = Math.min(d.secs | 0, Math.round((+d.until || 0) - Date.now() / 1000));
  if (!by) return { title: 'GREEN VS TAN', body: w[1], dir: 'auto', lang: 'en', id: '' };
  return { title: glLine(w[0], by), body: left > 3 ? w[1] + ' · ' + glLine(w[2], String(left)) : w[3], dir: d.lang === 'ar' ? 'rtl' : 'auto', lang: d.lang || 'en', id: String(d.id || '') };
}
// CARD-CH26B THE 2026 WORLD CHAMPIONSHIPS (jumpr 6375, 12/19/2026; design/championships-2026-1219/build-ch26b; FROM WYATT: "They just have to show up to their matches"): HQ v240 sends a match's knock's FACTS sealed for
// this phone ({k:'ch', id, w, vs, mins, secs, until, lang}: w soon = five minutes before, call = JOIN is open, inv = the invitation); the words are written here in the commander's tongue, HQ's own rows
// (CH_PUSH_WORDS). ONE standing notification under its own tag (ch: the call replaces the five minutes); its tap brings the game to the front (the listener below), where the game's own strip says the call.
const CH_WORDS = {"en":["YOUR MATCH STARTS IN %1 MIN · VS %2","YOU'RE CALLED! JOIN NOW · YOUR SEAT LOCKS IN %1 SECONDS","YOU'RE INVITED! OPEN THE GAME TO TAKE YOUR SEAT"],"ar":["مباراتك تبدأ بعد %1 دقيقة · ضد %2","حان دورك! انضم الآن · مقعدك يُقفل بعد %1 ثانية","أنت مدعو! افتح اللعبة لتأخذ مقعدك"],"ja":["キミの しあいは あと%1ぷん · あいては %2","よばれたよ！いますぐ さんかしよう · あと%1びょうで せきが しまる","しょうたいされたよ！ゲームを ひらいて せきを とろう"],"ko":["네 경기가 %1분 뒤에 시작해 · 상대 %2","네 차례야! 지금 참가해 · %1초 뒤에 자리가 잠겨","초대받았어! 게임을 열고 자리를 받아"],"zh":["你的比赛 %1 分钟后开始 · 对手 %2","轮到你了！马上加入 · %1 秒后锁定座位","你被邀请了！打开游戏领取你的座位"],"de":["DEIN MATCH STARTET IN %1 MIN · GEGEN %2","DU BIST DRAN! JETZT BEITRETEN · DEIN PLATZ SCHLIESST IN %1 SEKUNDEN","DU BIST EINGELADEN! ÖFFNE DAS SPIEL UND NIMM DEINEN PLATZ"],"ru":["ТВОЙ МАТЧ НАЧНЁТСЯ ЧЕРЕЗ %1 МИН · ПРОТИВ %2","ТЕБЯ ВЫЗЫВАЮТ! ЗАХОДИ СЕЙЧАС · МЕСТО ЗАКРОЕТСЯ ЧЕРЕЗ %1 СЕК","ТЫ ПРИГЛАШЁН! ОТКРОЙ ИГРУ И ЗАЙМИ СВОЁ МЕСТО"],"es":["TU PARTIDA EMPIEZA EN %1 MIN · CONTRA %2","¡TE LLAMAN! ÚNETE YA · TU ASIENTO SE CIERRA EN %1 SEGUNDOS","¡ESTÁS INVITADO! ABRE EL JUEGO Y TOMA TU ASIENTO"],"zh-Hans":["你的比赛 %1 分钟后开始 · 对手 %2","轮到你了！马上加入 · %1 秒后锁定座位","你被邀请了！打开游戏领取你的座位"]};
function chNote(d) {
  const w = CH_WORDS[d.lang] || CH_WORDS.en, left = Math.round((+d.until || 0) - Date.now() / 1000), has = (+d.until || 0) > 0;
  const body = d.w === 'soon' ? glLine(w[0], String(Math.max(1, has ? Math.ceil(left / 60) : (d.mins | 0))), String(d.vs || '').toUpperCase().slice(0, 40))
    : d.w === 'call' ? ((has ? left : (d.secs | 0)) > 3 ? glLine(w[1], String(has ? left : (d.secs | 0))) : String(w[1]).split(' · ')[0]) : w[2];   // a call read late says the call alone, never a clock that ran out
  return { title: "🏆 2026 WORLD CHAMPIONSHIPS", body: body, dir: d.lang === 'ar' ? 'rtl' : 'auto', lang: d.lang || 'en', id: String(d.id || '') };
}
self.addEventListener('push', e => {
  let d = null; try { d = e.data ? e.data.json() : null; } catch (err) { d = null; }
  const rk = !!(d && d.k === 'rk'), ch = !!(d && d.k === 'ch'), n = ch ? chNote(d) : rk ? rkNote(d) : glNote(d);   // CARD-RKC: the leaderboard knock by its bag · CARD-CH26B: a championship match's
  e.waitUntil(self.registration.showNotification(n.title, { body: n.body, tag: ch ? 'ch' : rk ? 'rk' : 'gl', renotify: true, dir: n.dir, lang: n.lang,
    icon: new URL('./icon-192.png', self.location.href).href, data: { k: ch ? 'ch' : rk ? 'rk' : 'gl', id: n.id } }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const home = new URL('./', self.location.href).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
    for (const c of cs) if (c.url.indexOf(home) === 0 && 'focus' in c) return c.focus();
    return self.clients.openWindow(home);
  }).catch(() => {}));
});
