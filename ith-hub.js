/* ITH hub — shared top bar for the Bearing Temp pages
 * - same navbar (links + theme + Visitor/Developer Mode) as the other hub dashboards
 * - remembers theme across all dashboards (localStorage "ith_theme")
 * - Developer Mode uses the same login/session as Overhaul & Fiber (sessionStorage "fo_auth")
 * - opened from disk (file://) -> temperature data is read from the live GitHub Pages site
 * - machine drawings are scaled so the whole page fits one screen
 * Usage: <script src="ith-hub.js"></script> in <head>, then <script>ITHHUB.nav()</script> right after <body>.
 */
(function () {
  var LIVE_BASE = 'https://sitthawat65.github.io/esd/';
  var AUTH_HASH = '5d5cde11a3ee1966f86d8abbabd795a8f77d7129e21f7c329f337db471ff244c';

  // ---- scale whole page (layout designed for 1920px; same on every hub dashboard) ----
  (function(){var d=document.documentElement;function z(){var w=window.innerWidth,v=w<900?1:Math.max(.6,Math.min(2,w/1920));d.style.zoom=v;d.setAttribute('data-basez',v);d.style.setProperty('--ithz',v);}z();window.addEventListener('resize',z);})();

  // ---- theme before first paint ----
  try {
    var t = localStorage.getItem('ith_theme');
    if (t === 'light' || t === 'dark') document.documentElement.setAttribute('data-theme', t);
  } catch (e) {}

  // ---- local files cannot fetch JSON next to them; use the live copy instead ----
  if (location.protocol === 'file:' && window.fetch) {
    var nativeFetch = window.fetch.bind(window);
    window.fetch = function (url, opts) {
      if (typeof url === 'string' && /^(\.\/)?temps(_history)?\.json/.test(url)) {
        url = LIVE_BASE + url.replace(/^\.\//, '');
      }
      return nativeFetch(url, opts);
    };
  }

  function sha256(ascii){function r(v,a){return (v>>>a)|(v<<(32-a));}var mp=Math.pow,mw=mp(2,32),out="";var words=[],bitLen=ascii.length*8;var h=sha256.h=sha256.h||[],k=sha256.k=sha256.k||[],pc=k.length,comp={};for(var cand=2;pc<64;cand++){if(!comp[cand]){for(var i=0;i<313;i+=cand){comp[i]=cand;}h[pc]=(mp(cand,.5)*mw)|0;k[pc++]=(mp(cand,1/3)*mw)|0;}}ascii+="\x80";while(ascii.length%64-56)ascii+="\x00";for(var i=0;i<ascii.length;i++){var j=ascii.charCodeAt(i);if(j>>8)return;words[i>>2]|=j<<((3-i)%4)*8;}words[words.length]=((bitLen/mw)|0);words[words.length]=(bitLen);for(var j=0;j<words.length;){var w=words.slice(j,j+=16),oh=h;h=h.slice(0,8);for(var i=0;i<64;i++){var w15=w[i-15],w2=w[i-2],a=h[0],e=h[4];var t1=h[7]+(r(e,6)^r(e,11)^r(e,25))+((e&h[5])^((~e)&h[6]))+k[i]+(w[i]=i<16?w[i]:(w[i-16]+(r(w15,7)^r(w15,18)^(w15>>>3))+w[i-7]+(r(w2,17)^r(w2,19)^(w2>>>10)))|0);var t2=(r(a,2)^r(a,13)^r(a,22))+((a&h[1])^(a&h[2])^(h[1]&h[2]));h=[(t1+t2)|0].concat(h);h[4]=(h[4]+t1)|0;}for(var i=0;i<8;i++){h[i]=(h[i]+oh[i])|0;}}for(var i=0;i<8;i++){for(var j=3;j+1;j--){var b=(h[i]>>(j*8))&255;out+=((b<16)?0:"")+b.toString(16);}}return out;}

  var editMode = false;
  try { editMode = sessionStorage.getItem('fo_auth') === '1' || localStorage.getItem('ith_dev') === '1'; } catch (e) {}

  function $(id) { return document.getElementById(id); }

  function applyMode() {
    var b = $('ithBadge'), e = $('ithDev');
    if (!b || !e) return;
    if (editMode) { b.className = 'mbadge on'; b.textContent = '✔ Developer Mode'; e.className = 'mEditBtn out'; e.textContent = '🔓 Exit Developer Mode'; }
    else { b.className = 'mbadge'; b.textContent = '👁 Visitor Mode'; e.className = 'mEditBtn'; e.textContent = '🔒 Developer Mode'; }
    document.documentElement.setAttribute('data-medit', editMode ? '1' : '0');
  }

  function openLogin() {
    var o = $('ithLogin'); if (!o) return;
    $('ithErr').textContent = ''; $('ithPw').value = '';
    o.classList.add('show'); $('ithId').focus();
  }
  function closeLogin() { var o = $('ithLogin'); if (o) o.classList.remove('show'); }

  function nav() {
    var html =
      '<nav class="ithnav">' +
        '<a href="index.html">← หน้าหลัก</a>' +
        '<a href="Dashboard.html">⚙️ Overhaul Motor</a>' +
        '<a href="FiberOptic_Report.html">🔬 Fiber Optic</a>' +
        '<a href="iso-ee.html">📋 ISO EE</a>' +
        '<a href="home.html" class="on">🌡️ BEARING TEMP PL</a>' +
        '<span class="navsp"></span>' +
        '<button type="button" id="ithTheme" title="สลับธีม สว่าง / มืด">◐ สลับธีม</button>' +
        '<span class="mbadge" id="ithBadge">👁 Visitor Mode</span>' +
        '<button type="button" class="mEditBtn" id="ithDev">🔒 Developer Mode</button>' +
      '</nav>';
    var s = document.currentScript;
    if (s && s.parentNode) s.insertAdjacentHTML('afterend', html);
    else document.body.insertAdjacentHTML('afterbegin', html);
    applyMode();
  }

  // ---- everything on one screen ----
  // machine pages: shrink the drawing so nav + header + drawing + footer fit the viewport height
  // chart / table pages: scale the whole page down until it fits
  var fitting = false;
  function fit() {
    if (fitting) return; fitting = true;
    try {
      var stages = document.querySelectorAll('.stage'), hasStage = false;
      var REF = 1305 / 743;                       // Tripper Car drawing = card shape on every machine page
      for (var i = 0; i < stages.length; i++) {
        var st = stages[i], img = st.querySelector('img');
        if (!img) continue;
        hasStage = true;
        if (!img.naturalWidth) continue;
        var machine = !!st.querySelector('.tv');
        var box = st;
        if (machine) {
          box = st.parentElement;
          if (!box.classList.contains('stagecard')) {
            box = document.createElement('div'); box.className = 'stagecard';
            st.parentNode.insertBefore(box, st); box.appendChild(st);
          }
        }
        if (!box.offsetWidth) continue;
        if (!box.dataset.baseMax) box.dataset.baseMax = machine ? 1100 : (parseFloat(getComputedStyle(st).maxWidth) || 1100);
        var r = box.getBoundingClientRect();
        var z = r.width / box.offsetWidth || 1;                // visual px per CSS px
        var below = 0, ft = document.querySelector('body > footer');
        if (ft && ft.offsetHeight) below = (ft.offsetHeight + parseFloat(getComputedStyle(ft).marginTop || 0)) * z;
        var avail = window.innerHeight - (r.top + window.scrollY) - below - 14 * z;
        var ratio = machine ? REF : img.naturalWidth / img.naturalHeight;
        var scale = parseFloat(st.getAttribute('data-card-scale')) || 1;   // page can ask for a smaller card (BELT 1/2)
        var w = Math.max(220, Math.min(+box.dataset.baseMax, (avail * ratio) / z) * scale);
        if (Math.abs(box.offsetWidth - w) > 2 || !box.style.maxWidth) box.style.maxWidth = Math.round(w) + 'px';
        if (machine) {
          var cw = box.clientWidth, ch = Math.round(cw / REF);
          box.style.height = ch + 'px';
          var iw = Math.min(cw, ch * img.naturalWidth / img.naturalHeight);
          st.style.maxWidth = Math.floor(iw) + 'px';
          // logo row + footer line up with the card edge, like Tripper Car
          var hd = document.querySelector('body > header');
          if (hd) hd.style.maxWidth = box.style.maxWidth;
          if (ft) ft.style.maxWidth = box.style.maxWidth;
        }
      }
      if (!hasStage) {
        var d = document.documentElement, base = +d.getAttribute('data-basez') || 1;
        d.style.zoom = base;
        var b = document.body.getBoundingClientRect();
        var need = b.bottom + window.scrollY + 2;
        var sw = d.scrollWidth;
        var k = Math.min(1, window.innerHeight / need, window.innerWidth / sw);
        // wide tables (phones): shrink until the whole table is inside its box
        var tbs = document.querySelectorAll('table');
        for (var t = 0; t < tbs.length; t++) {
          var par = tbs[t].parentElement, have = par ? par.clientWidth : 0, want = tbs[t].scrollWidth;
          if (have && want > have + 1) k = Math.min(k, have / want);
        }
        if (k < 0.995) d.style.zoom = Math.max(0.4, base * k);
      }
    } finally { fitting = false; }
  }

  // machines still in development: grey + wrench; machines with live data: tinted
  var DEV_MACHINES = ['BWE1', 'BW1', 'BW2', 'CR2'];
  var LIVE_PAGES = { 'spreader.html': 1, 'tripper.html': 1, 'BWE2.html': 1, 'CR1.html': 1 };
  function markMachines() {
    var links = document.querySelectorAll('.topnav .navlinks a');
    for (var i = 0; i < links.length; i++) {
      var a = links[i], g = a.getAttribute('data-grp'), href = (a.getAttribute('href') || '').split('?')[0];
      var dev = g && DEV_MACHINES.indexOf(g) > -1;
      a.classList.toggle('ith-dev', !!dev);
      a.classList.toggle('ith-live', !dev && !!LIVE_PAGES[href]);
      if (dev) a.title = g + ' · In development — อยู่ในขั้นตอนการพัฒนา';
    }
  }


  // ---- machine status: RUNNING / COMMU ERROR / IN DEVELOPMENT ----
  var STATUS_STALE_MS = 20 * 60 * 1000;
  var MACHINES = {
    SPD:     { page: 'spreader.html', tags: ['RCV_DE_L','RCV_DE_R','RCV_NDE_L','RCV_NDE_R','DCV_DE_L','DCV_DE_R','DCV_NDE_L','DCV_NDE_R'] },
    TRIPPER: { page: 'tripper.html',  tags: ['DCV_TC_L','DCV_TC_R','BEND_L','BEND_R','TAKE_UP_L','TAKE_UP_R'] },
    BWE1:    { page: 'BWE1.html', prefix: 'BWE1_' },
    BWE2:    { page: 'BWE2.html', prefix: 'BWE2_' },
    BW1:     { page: 'BELT1.html', prefix: 'BW1_' },
    BW2:     { page: 'BELT2.html', prefix: 'BW2_' },
    CR1:     { page: 'CR1.html',  prefix: 'CR1_' },
    CR2:     { page: 'CR2.html',  prefix: 'CR2_' }
  };
  var STATUS_TEXT = { run: 'RUNNING', err: 'COMMU ERROR', dev: 'IN DEVELOPMENT' };
  var STATUS_TIP = { run: 'รับข้อมูลจาก Primus ปกติ', err: 'ระบบสื่อสารผิดปกติ — ไม่มีค่าใหม่เกิน 20 นาที (แสดงค่าล่าสุดที่ดึงได้)', dev: 'อยู่ในขั้นตอนการพัฒนา' };
  var tempsData = null;

  function allItems() {
    var out = [], g = (tempsData && tempsData.groups) || {};
    for (var k in g) for (var i = 0; i < g[k].length; i++) out.push(g[k][i]);
    return out;
  }
  function statusOfItems(items, dev) {
    if (dev) return 'dev';
    var newest = 0, any = false;
    for (var i = 0; i < items.length; i++) {
      var it = items[i]; if (it.value == null || isNaN(Number(it.value))) continue;
      any = true;
      var t = Date.parse(it.seen || (tempsData && tempsData.updated));
      if (!isNaN(t) && t > newest) newest = t;
    }
    if (!any) return 'dev';
    return (Date.now() - newest) <= STATUS_STALE_MS ? 'run' : 'err';
  }
  function statusOfMachine(key) {
    var m = MACHINES[key]; if (!m) return 'dev';
    var items = allItems().filter(function (it) {
      return m.tags ? m.tags.indexOf(it.tag) > -1 : it.tag.indexOf(m.prefix) === 0;
    });
    return statusOfItems(items, DEV_MACHINES.indexOf(key) > -1);
  }
  function statusOfGroup(g) {
    var items = ((tempsData && tempsData.groups) || {})[g] || [];
    return statusOfItems(items, DEV_MACHINES.indexOf(g) > -1);
  }
  function pill(st, extra) {
    var el = document.createElement('span');
    el.className = 'ithstat st-' + st + (extra ? ' ' + extra : '');
    el.title = STATUS_TIP[st];
    el.innerHTML = '<i></i>' + STATUS_TEXT[st];
    return el;
  }
  function setPill(host, st, extra) {
    if (!host) return;
    var old = host.querySelector(':scope > .ithstat');
    if (old && old.classList.contains('st-' + st)) return;
    if (old) old.remove();
    host.appendChild(pill(st, extra));
  }
  function keyOfHref(href) {
    href = (href || '').split('?')[0].split('/').pop();
    for (var k in MACHINES) if (MACHINES[k].page === href) return k;
    return null;
  }
  function paintStatus() {
    if (!tempsData) return;
    var here = keyOfHref(location.pathname);
    // machine drawing page: top-left of the white card
    if (here) { var card = document.querySelector('.stagecard'); if (card) setPill(card, statusOfMachine(here), 'on-card'); }
    // home: bottom-right of every machine tile
    var tiles = document.querySelectorAll('.stage a.tile');
    for (var i = 0; i < tiles.length; i++) {
      var k = keyOfHref(tiles[i].getAttribute('href'));
      if (k) setPill(tiles[i], statusOfMachine(k), 'on-tile');
    }
    // table page: pill for the selected machine at the end of the tab row
    var tabs = document.getElementById('tabs');
    if (tabs && document.querySelector('table.temps')) {
      var act = tabs.querySelector('.tab.active');
      if (act) {
        var g = (act.firstChild && act.firstChild.nodeType === 3 ? act.firstChild.nodeValue : act.textContent).trim();
        setPill(document.querySelector('table.temps thead th'), statusOfGroup(g), 'on-tabs');
      }
    }
  }
  // ---- Reset Commu: one button per machine ----
  // The site is public, so it never sends the command itself: it opens the Telegram bot,
  // which checks who is asking and asks for confirmation (updater/commu_reset.py).
  var RC = { SPD: 'SPD', TRIPPER: 'Tripper car', BWE2: 'BWE2', CR1: 'CR1' };   // machines with live data
  function lastSeen(key) {
    var m = MACHINES[key], newest = 0;
    allItems().forEach(function (it) {
      if (it.value == null || !(m.tags ? m.tags.indexOf(it.tag) > -1 : it.tag.indexOf(m.prefix) === 0)) return;
      var t = Date.parse(it.seen); if (t > newest) newest = t;
    });
    return newest;
  }
  function rcButton(key, label) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'rcbtn';
    if (key) b.setAttribute('data-rc', key); else b.className += ' rcall';
    b.innerHTML = (key ? '<i></i>' : '') + label;
    b.addEventListener('click', function () { openReset(key); });
    return b;
  }
  function paintReset() {
    var here = keyOfHref(location.pathname), isHome = !!document.querySelector('.stage a.tile');
    if (!document.querySelector('.rcbtn')) {
      if (isHome) {
        var bar = document.createElement('div'); bar.id = 'rcbar';
        bar.appendChild(rcButton(null, '🔄 Reset Commu'));
        for (var k in RC) bar.appendChild(rcButton(k, RC[k]));
        // Server maintenance notices (stop / finished): same route as Reset Commu, the bot checks who is asking and
        // posts one message to the registered chats (server_notice in updater/telegram_alarm.py)
        [['sv_stop', '🛠️ แจ้งหยุดปรับปรุง Server'], ['sv_done', '✅ แจ้งปรับปรุง Server เสร็จแล้ว']].forEach(function (n) {
          var sv = document.createElement('a');
          sv.className = 'rcsrv ' + n[0]; sv.target = '_blank'; sv.rel = 'noopener'; sv.hidden = true;
          sv.setAttribute('data-start', n[0]);
          sv.textContent = n[1];
          sv.title = 'เปิด Telegram แล้วกด Start — บอทจะแจ้งทุกแชท 1 ครั้ง แล้ว' +
            (n[0] === 'sv_stop' ? 'หยุดส่งทุกอย่างจนกว่าจะกดปุ่มสีเขียว' : 'กลับมาส่งแจ้งเตือนตามปกติ');
          bar.appendChild(sv);
        });
        var st = document.querySelector('.stage'); st.parentNode.insertBefore(bar, st);
      } else if (here && RC[here]) {
        var nv = document.querySelector('body > header .nav');
        if (nv) nv.insertBefore(rcButton(here, '🔄 Reset Commu'), nv.firstChild);
      }
      fit();
    }
    var bot = (tempsData && tempsData.bot) || '';
    document.querySelectorAll('.rcsrv').forEach(function (a) {
      a.hidden = !/^\w+$/.test(bot);
      if (!a.hidden) a.href = 'https://t.me/' + bot + '?start=' + a.getAttribute('data-start');
    });
    document.querySelectorAll('.rcbtn').forEach(function (b) {
      var err = statusOfMachine(b.getAttribute('data-rc')) === 'err';
      b.classList.toggle('err', err);
      b.title = err ? 'COMMU ERROR — กดเพื่อรีเซ็ตการสื่อสาร' : 'รับข้อมูลปกติ (กดได้ถ้าต้องการรีเซ็ต)';
    });
  }
  // key = null -> "Reset Commu" header button: choose the machine inside the dialog
  function openReset(key) {
    var o = $('ithReset'), bot = (tempsData && tempsData.bot) || '', pick = $('rcPick');
    $('rcName').textContent = key ? RC[key] : 'เลือกเครื่องจักร';
    $('rcInfo').hidden = !key;
    pick.hidden = !!key; pick.innerHTML = '';
    if (key) {
      var seen = lastSeen(key), err = statusOfMachine(key) === 'err';
      $('rcSeen').textContent = seen ? new Date(seen).toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' }) + ' น.' : '—';
      $('rcState').textContent = err ? '🔴 COMMU ERROR' : '🟢 รับข้อมูลปกติ — ไม่จำเป็นต้องรีเซ็ต';
    } else {
      for (var k in RC) {
        var b = rcButton(k, RC[k]);
        b.classList.toggle('err', statusOfMachine(k) === 'err');
        pick.appendChild(b);
      }
    }
    $('rcCmd').textContent = '/reset' + (key ? ' ' + key : '');
    var go = $('rcGo'); go.hidden = !/^\w+$/.test(bot);
    if (!go.hidden) go.href = 'https://t.me/' + bot + '?start=rc_' + (key || '');
    o.classList.add('show');
  }

  function loadStatus() {
    if (location.pathname.split('/').pop().indexOf('chart') === 0) return;
    fetch('temps.json?_=' + Date.now(), { cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (d) { tempsData = d; paintStatus(); paintReset(); })
      ['catch'](function () {});
  }

  function init() {
    // login dialog (overlay — never affects layout)
    document.body.insertAdjacentHTML('beforeend',
      '<div class="ithlogin" id="ithLogin"><form id="ithForm" autocomplete="off">' +
      '<h3>🔒 Developer Mode</h3><p>เฉพาะผู้มีรหัสเท่านั้น — กรอก ID และรหัสผ่าน</p>' +
      '<label for="ithId">ID</label><input id="ithId" type="text" autocomplete="off" autocapitalize="characters" spellcheck="false">' +
      '<label for="ithPw">Password</label><input id="ithPw" type="password" autocomplete="new-password">' +
      '<div class="err" id="ithErr"></div>' +
      '<div class="acts"><button type="button" id="ithCancel">ยกเลิก</button><button type="submit" class="pri">เข้าสู่ระบบ</button></div>' +
      '</form></div>' +
      '<div class="ithlogin" id="ithReset"><form>' +
      '<h3>🔄 Reset Commu · <span id="rcName"></span></h3>' +
      '<div id="rcInfo"><p>สถานะ: <b id="rcState"></b></p><p>ค่าล่าสุด: <b id="rcSeen"></b></p></div>' +
      '<div id="rcPick"></div>' +
      '<p>ระบบจะปิด/เปิดโปรแกรม Prisoft ใหม่ ค่าของทุกเครื่องจะหยุดชั่วครู่ ไม่มีผลกับการเดินเครื่องจักร</p>' +
      '<p>สั่งในกลุ่ม Telegram โดยพิมพ์ <code id="rcCmd"></code> แล้วกดยืนยัน</p>' +
      '<div class="acts"><button type="button" id="rcClose">ปิด</button>' +
      '<a class="rcgo" id="rcGo" target="_blank" rel="noopener">เปิด Telegram</a></div></form></div>');
    $('rcClose').addEventListener('click', function () { $('ithReset').classList.remove('show'); });
    $('ithReset').addEventListener('click', function (ev) { if (ev.target === this) this.classList.remove('show'); });

    var dev = $('ithDev'), th = $('ithTheme');
    if (dev) dev.addEventListener('click', function () {
      if (editMode) { try { sessionStorage.removeItem('fo_auth'); localStorage.removeItem('ith_dev'); localStorage.setItem('iso_ee_editmode_v1', '0'); } catch (e) {} editMode = false; applyMode(); }
      else openLogin();
    });
    if (th) th.addEventListener('click', function () {
      var light = document.documentElement.getAttribute('data-theme') !== 'light';
      document.documentElement.setAttribute('data-theme', light ? 'light' : 'dark');
      try { localStorage.setItem('ith_theme', light ? 'light' : 'dark'); } catch (e) {}
    });
    $('ithCancel').addEventListener('click', closeLogin);
    $('ithLogin').addEventListener('click', function (ev) { if (ev.target === this) closeLogin(); });
    $('ithForm').addEventListener('submit', function (ev) {
      ev.preventDefault();
      var id = $('ithId').value.trim().toUpperCase(), pw = $('ithPw').value.trim();
      if (sha256(id + ':' + pw) === AUTH_HASH) {
        try { sessionStorage.setItem('fo_auth', '1'); localStorage.setItem('ith_dev', '1'); localStorage.setItem('iso_ee_editmode_v1', '1'); } catch (e) {}
        editMode = true; closeLogin(); applyMode();
      } else $('ithErr').textContent = 'ID หรือรหัสผ่านไม่ถูกต้อง';
    });

    var qm = new URLSearchParams(location.search).get('mode');
    if (qm === 'view' && editMode) { try { sessionStorage.removeItem('fo_auth'); localStorage.removeItem('ith_dev'); localStorage.setItem('iso_ee_editmode_v1', '0'); } catch (e) {} editMode = false; }
    applyMode();
    if (qm === 'edit' && !editMode) openLogin();

    var imgs = document.querySelectorAll('.stage img');
    for (var i = 0; i < imgs.length; i++) {
      if (imgs[i].complete) fit(); else imgs[i].addEventListener('load', fit);
    }
    markMachines();
    loadStatus(); setInterval(loadStatus, 60 * 1000);
    var tabsEl = document.getElementById('tabs');
    if (tabsEl && window.MutationObserver) new MutationObserver(function () { paintStatus(); }).observe(tabsEl, { childList: true });
    window.addEventListener('resize', fit);
    window.addEventListener('load', fit);
    // weather widget / fonts load later and push the drawing down -> fit again
    if (window.ResizeObserver) {
      var ro = new ResizeObserver(function () { fit(); });
      ['.ithnav', '.topnav', '#rcbar', 'body > header', 'body > footer', '#chartwrap', 'table.temps', '#wx'].forEach(function (q) { var el = document.querySelector(q); if (el) ro.observe(el); });
      setTimeout(fit, 1500); setTimeout(fit, 4000);
    }
    fit();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.ITHHUB = { nav: nav, fit: fit };
})();
