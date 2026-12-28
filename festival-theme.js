/* ============================================================
   ธีมเทศกาล — ใช้ร่วมกันทุกหน้าของ Dashboard
   ------------------------------------------------------------
   - เปลี่ยนธีมเองตามวันที่ (เวลาไทย) นอกช่วงเทศกาลหน้าเว็บจะเป็นแบบปกติ
   - ปุ่มกลมมุมซ้ายล่าง: เลือกธีมเอง / กลับเป็นอัตโนมัติ / ปิด (จำค่าไว้เฉพาะเครื่องนั้น)
   - ของตกแต่งอยู่ "หลัง" การ์ดและตัวหนังสือทั้งหมด ไม่บังค่าอุณหภูมิ และกดทะลุได้
   - ไม่แสดงตอนพิมพ์ / หยุดเคลื่อนไหวเมื่อสลับแท็บ หรือเครื่องตั้งค่า "ลดการเคลื่อนไหว"
   - ดูตัวอย่าง: ต่อท้าย URL ด้วย ?festival=xmas | newyear | cny | songkran | halloween | off
   รูปตกแต่ง 3 มิติอยู่ในโฟลเดอร์ festival/
   แก้ช่วงวันที่ได้ที่ autoTheme() ด้านล่าง
   ============================================================ */
(function () {
  'use strict';
  if (window.ITHFEST) return;

  var KEY = 'ith_festival', DIR = 'festival/';
  var NAMES = {
    newyear:   ['🎆', 'ปีใหม่'],
    xmas:      ['🎄', 'คริสต์มาส'],
    cny:       ['🧧', 'ตรุษจีน'],
    songkran:  ['💦', 'สงกรานต์ / ปีใหม่ลาว'],
    halloween: ['🎃', 'ฮาโลวีน']
  };
  var ORDER = ['newyear', 'xmas', 'cny', 'songkran', 'halloween'];
  // วันตรุษจีน (วันที่ 1 เดือน 1 จีน) — เปลี่ยนทุกปี ต้องเติมปีถัดไปเมื่อหมดตาราง
  var CNY = { 2027: '02-06', 2028: '01-26', 2029: '02-13', 2030: '02-03', 2031: '01-23',
              2032: '02-11', 2033: '01-31', 2034: '02-19', 2035: '02-08', 2036: '01-28' };

  function bkk() { return new Date(Date.now() + 7 * 3600e3); }      // อ่านด้วย getUTC* = เวลาไทย
  function autoTheme() {
    var d = bkk(), y = d.getUTCFullYear(), md = (d.getUTCMonth() + 1) * 100 + d.getUTCDate();
    if (md >= 1210 && md <= 1227) return 'xmas';                    // 10–27 ธ.ค.
    if (md >= 1228 || md <= 107) return 'newyear';                  // 28 ธ.ค. – 7 ม.ค.
    if (CNY[y]) {                                                   // ก่อนตรุษจีน 7 วัน ถึงหลัง 3 วัน
      var diff = (Date.UTC(y, d.getUTCMonth(), d.getUTCDate()) - Date.parse(y + '-' + CNY[y] + 'T00:00:00Z')) / 864e5;
      if (diff >= -7 && diff <= 3) return 'cny';
    }
    if (md >= 410 && md <= 417) return 'songkran';                  // 10–17 เม.ย.
    if (md >= 1025 && md <= 1031) return 'halloween';               // 25–31 ต.ค.
    return 'off';
  }

  var urlPick = (/[?&]festival=(\w+)/.exec(location.search) || [])[1];
  var pick = 'auto';
  try { pick = localStorage.getItem(KEY) || 'auto'; } catch (e) {}
  if (urlPick) pick = urlPick;
  function valid(p) { return p === 'off' || !!NAMES[p]; }
  function resolve() { return valid(pick) ? pick : autoTheme(); }

  var still = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  var cur = null, W = 0, H = 0, gut = 0;
  var bg, fg, ui, cvB, cvF, cxB, cxF;

  /* ---------------- สไตล์ ---------------- */
  var CSS = ''
    + 'body.fst-on{isolation:isolate}body.fst-on::before{display:none!important}body.fst-on>.stage{border-radius:14px;overflow:hidden}'
    + '.fst-bg,.fst-fg{position:fixed;left:0;top:0;overflow:hidden;pointer-events:none;margin:0;padding:0}'
    + '.fst-bg{z-index:-1}.fst-fg{z-index:40}'
    + '.fst-bg canvas,.fst-fg canvas,.fst-tint{position:absolute;left:0;top:0;width:100%;height:100%}'
    + '.fst-bg svg{position:absolute;display:block;overflow:visible}.fst-bg img{position:absolute;display:block;max-width:none;border:0}'
    + '.fst-bg .hg{animation:fst-sw 7s ease-in-out infinite;transform-origin:50% 0}.fst-bg .h2{animation-delay:-3s}'
    + '.fst-msg{position:absolute;left:0;text-align:center;font-family:"Segoe UI",Tahoma,"Sarabun",sans-serif;line-height:1.35}'
    + '.fst-msg b{display:block;font-size:1.25em;letter-spacing:.02em}.fst-msg span{display:block;font-size:.86em;opacity:.85}'
    + '.fst-msg i{display:block;font-style:normal;font-weight:700;font-size:1.3em;font-variant-numeric:tabular-nums}'
    /* ปุ่มเลือกธีม */
    + '.fst-ui{position:fixed;left:10px;bottom:10px;z-index:900;display:flex;gap:6px;font-family:"Segoe UI",Tahoma,"Sarabun",sans-serif}'
    + '.fst-ui>button{width:36px;height:36px;border-radius:50%;border:1px solid rgba(140,160,190,.45);background:rgba(22,33,46,.82);'
    +   'color:#fff;font-size:17px;line-height:1;padding:0;cursor:pointer;opacity:.8}'
    + '.fst-ui>button:hover,.fst-ui>button:focus-visible{opacity:1}'
    + '.fst-menu{position:absolute;left:0;bottom:44px;width:216px;background:#16212e;color:#e7eef6;border:1px solid #31465c;border-radius:12px;'
    +   'box-shadow:0 14px 34px rgba(0,0,0,.45);padding:6px}'
    + '.fst-menu[hidden]{display:none}'
    + '.fst-menu p{margin:4px 8px 6px;font-size:11.5px;color:#8aa0b6}'
    + '.fst-menu button{display:block;width:100%;text-align:left;font:600 13px/1.3 "Segoe UI",Tahoma,"Sarabun",sans-serif;color:inherit;'
    +   'background:none;border:0;border-radius:8px;padding:8px 10px;cursor:pointer}'
    + '.fst-menu button:hover{background:rgba(127,160,200,.18)}.fst-menu button[aria-pressed=true]{background:#1f6feb;color:#fff}'
    + ':root[data-theme="light"] .fst-ui>button{background:rgba(255,255,255,.9);color:#16212e}'
    + ':root[data-theme="light"] .fst-menu{background:#fff;color:#16212e;border-color:#d5dde8}'
    + ':root[data-theme="light"] .fst-menu p{color:#5a6a7e}'
    /* ซองอั่งเปา */
    + '.fst-luck{position:absolute;left:0;bottom:46px;width:216px;box-sizing:border-box;padding:16px 14px;border-radius:12px;text-align:center;'
    +   'background:linear-gradient(160deg,#d7261e,#9c0f12);border:2px solid #f3c552;color:#ffe9b0;box-shadow:0 14px 34px rgba(0,0,0,.45);cursor:pointer;'
    +   'font-size:14px;line-height:1.5}.fst-luck b{display:block;font-size:24px;letter-spacing:.12em;color:#ffd667}.fst-luck[hidden]{display:none}'
    /* การเคลื่อนไหว */
    + '@keyframes fst-tw{0%,100%{opacity:1}50%{opacity:.25}}'
    + '@keyframes fst-sw{0%,100%{transform:rotate(-1.6deg)}50%{transform:rotate(1.6deg)}}'
    + '@keyframes fst-bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}'
    + '.fst-bg .tw{animation:fst-tw 2.4s ease-in-out infinite}.fst-bg .t2{animation-delay:-.8s}.fst-bg .t3{animation-delay:-1.6s}'
    + '.fst-bg .bob{animation:fst-bob 4s ease-in-out infinite}'
    + '@keyframes fst-fly{0%{transform:translate(var(--x0),0)}28%,100%{transform:translate(var(--x1),-60px)}}'
    + '.fst-fly{animation:fst-fly 46s linear infinite}'
    + '.fst-still *{animation:none!important}.fst-still .fst-fly{display:none!important}'
    + '@media (max-width:899px){.fst-ui>button{opacity:.6}}'
    + '@media print{.fst-bg,.fst-fg,.fst-ui{display:none!important}}';

  /* ---------------- ชิ้นส่วนภาพ (SVG) — ภาพหลักเป็นไฟล์ .webp ---------------- */
  function star(x, y, r, c, cls) {
    var p = '';
    for (var i = 0; i < 10; i++) {
      var a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .42 : r;
      p += (i ? 'L' : 'M') + (x + q * Math.cos(a)).toFixed(1) + ' ' + (y + q * Math.sin(a)).toFixed(1);
    }
    return '<path d="' + p + 'z" fill="' + c + '" class="' + (cls || '') + '"/>';
  }
  function year() {
    var d = bkk(), y = d.getUTCFullYear();
    return d.getUTCMonth() > 5 ? y + 1 : y;
  }
  function pumpkin(x, y, k, face) {          // y = พื้น
    var s = '<g transform="translate(' + x + ' ' + y + ') scale(' + k + ')"><ellipse cx="0" cy="0" rx="58" ry="7" fill="#000" opacity=".25"/><path d="M-4-76q-2-16 10-24l8 5q-8 8-7 20z" fill="#5a7a34"/>'
      + '<ellipse cx="-34" cy="-38" rx="26" ry="36" fill="#d9660f"/><ellipse cx="34" cy="-38" rx="26" ry="36" fill="#c65a0b"/><ellipse cx="-16" cy="-38" rx="26" ry="40" fill="#ee7a18"/><ellipse cx="17" cy="-38" rx="26" ry="40" fill="#e06d12"/><ellipse cx="0" cy="-38" rx="20" ry="41" fill="#f98a24"/>';
    if (face) s += '<g fill="#3a1604"><path d="M-32-42l12-18 12 18zM8-42l12-18 12 18zM-5-34l5-9 5 9z"/><path d="M-38-28l12 6 7-6 8 8 11-7 11 7 8-8 7 6 12-6Q28 2 0 2T-38-28z"/></g>'
      + '<g fill="#ffd24a" class="tw"><path d="M-29-44l9-13 9 13zM11-44l9-13 9 13z"/><path d="M-31-22l6 2 7-5 7 7 11-6 11 6 7-7 7 5 6-2Q22-2 0-2T-31-22z"/></g>';
    return s + '</g>';
  }
  function web() {
    var s = '<g fill="none" stroke="#b9b4cc" stroke-width="1.3" opacity=".7">', i, k, A = [0, 18, 36, 54, 72, 90];
    A.forEach(function (a) { var r = a * Math.PI / 180; s += '<path d="M0 0L' + (190 * Math.cos(r)).toFixed(1) + ' ' + (190 * Math.sin(r)).toFixed(1) + '"/>'; });
    for (k = 34; k <= 178; k += 29) for (i = 0; i < 5; i++) {
      var a = A[i] * Math.PI / 180, b = A[i + 1] * Math.PI / 180, m = (a + b) / 2;
      s += '<path d="M' + (k * Math.cos(a)).toFixed(1) + ' ' + (k * Math.sin(a)).toFixed(1) + 'Q' + (k * .86 * Math.cos(m)).toFixed(1) + ' ' + (k * .86 * Math.sin(m)).toFixed(1) + ' ' + (k * Math.cos(b)).toFixed(1) + ' ' + (k * Math.sin(b)).toFixed(1) + '"/>';
    }
    return s + '</g>';
  }
  /* ---------------- ข้อมูลแต่ละธีม ---------------- */
  var T = {
    xmas:      { tint: ['#b3202a', '#14693e'], ink: ['#ffe2a0', '#a11d24'], msg: function () { return '<b>Merry Christmas</b><span>สุขสันต์วันคริสต์มาส</span>'; } },
    newyear:   { bk: ['#ffcf6b', '#6fa0ff', '#ffe9b8'], tint: ['#2348a8', '#b98a24'], ink: ['#ffe2a0', '#1d3f8f'], msg: nyMsg },
    cny:       { bk: ['#ff6a3c', '#ffc24a', '#ff3b30'], tint: ['#c4201c', '#c4201c'], ink: ['#ffd667', '#b01518'], msg: function () { return '<b>新年快乐</b><span>สุขสันต์วันตรุษจีน เฮง เฮง เฮง</span>'; } },
    songkran:  { bk: ['#6fd0ff', '#ffe27a', '#ffffff'], tint: ['#1c8fd6', '#d9a80f'], ink: ['#bfe9ff', '#0f5f96'], msg: function () { return '<b>สุขสันต์วันสงกรานต์</b><span>สบายดีปีใหม่ลาว</span><span>หยุดสงกรานต์ 13–15 เม.ย.<br>ปีใหม่ลาว 14–16 เม.ย.</span>'; } },
    halloween: { bk: ['#a45cff', '#ff8a2a', '#6a3bd0'], tint: ['#5b2a91', '#c4570c'], ink: ['#ffb45c', '#5b2a91'], msg: function () { return '<b>Happy Halloween</b>'; } }
  };
  function nyMsg() {
    var y = year(), left = Date.UTC(y, 0, 1) - 7 * 3600e3 - Date.now();
    if (left <= 0) return '<b>Happy New Year</b><span>สวัสดีปีใหม่ ' + y + '</span>';
    var s = Math.floor(left / 1000), d = Math.floor(s / 86400), p = function (n) { return ('0' + n).slice(-2); };
    return '<span>นับถอยหลังสู่ปี ' + y + '</span><i>' + (d ? d + ' วัน ' : '') + p(Math.floor(s / 3600) % 24) + ':' + p(Math.floor(s / 60) % 60) + ':' + p(s % 60) + '</i>';
  }

  function isLight() { return document.documentElement.getAttribute('data-theme') === 'light'; }
  function svg(inner, vb, st) { return '<svg aria-hidden="true" viewBox="' + vb + '" style="' + st + '">' + inner + '</svg>'; }

  function bokeh(C) {                        // ดวงไฟเบลอด้านหลังสองข้าง
    var d = '', s = '', g = Math.max(gut, W * .14), i;
    C.forEach(function (c, k) { d += '<radialGradient id="fstB' + k + '"><stop offset="0" stop-color="' + c + '" stop-opacity=".55"/><stop offset=".72" stop-color="' + c + '" stop-opacity=".34"/><stop offset="1" stop-color="' + c + '" stop-opacity="0"/></radialGradient>'; });
    for (i = 0; i < 44; i++) {
      var a = i * .618 % 1, b = i * .7549 % 1, x = a * a * g * 1.15, y = H * (.12 + b * .86), r = (.05 + .11 * (i * .37 % 1)) * Math.min(g, 260);
      s += '<circle cx="' + (i % 2 ? W - x : x).toFixed(0) + '" cy="' + y.toFixed(0) + '" r="' + r.toFixed(1) + '" fill="url(#fstB' + i % C.length + ')" opacity="' + (.22 + .4 * (i * .43 % 1)).toFixed(2) + '"/>';
    }
    return svg('<defs>' + d + '</defs>' + s, '0 0 ' + W + ' ' + H, 'left:0;top:0;width:100%;height:100%');
  }

  // สายประดับด้านบน: ช่วงกลางตื้น (ไม่ชนเมนู) สองข้างห้อยลึกกว่า
  function strand(kind) {
    var pts = [], x = 0, side = Math.max(gut, 60), inner = W - 2 * side, n = Math.max(2, Math.round(inner / 150)), i, s = '', k = 0;
    pts.push([0, side, W < 900 ? 9 : 40]);
    for (i = 0; i < n; i++) pts.push([side + inner * i / n, inner / n, 7]);
    pts.push([W - side, side, W < 900 ? 9 : 40]);
    var bulbs = '', C = kind === 'xmas' ? ['#ff5147', '#ffd24a', '#46cf7f', '#58bdff'] : kind === 'newyear' ? ['#ffd24a', '#dfe7f5', '#6fa8ff'] : ['#ff6f91', '#ffc61a', '#35b3e8', '#5cc27a', '#b07be0'];
    pts.forEach(function (g) {
      var dep = g[2] * 2;
      s += '<path d="M' + g[0].toFixed(1) + ' 0Q' + (g[0] + g[1] / 2).toFixed(1) + ' ' + dep + ' ' + (g[0] + g[1]).toFixed(1) + ' 0" stroke="' + (kind === 'xmas' ? '#2e6b47' : '#8d9ab0') + '" stroke-width="2" fill="none"/>';
      var m = Math.max(3, Math.round(g[1] / 30));
      for (var j = 1; j < m; j++) {
        var q = j / m, px = g[0] + g[1] * q, py = 2 * q * (1 - q) * dep, c = C[k % C.length], cl = 'tw t' + (1 + k % 3), z = g[2] > 20 ? 1.25 : .72;
        k++;
        bulbs += '<g transform="translate(' + px.toFixed(1) + ' ' + py.toFixed(1) + ') scale(' + z + ')">' + (kind === 'xmas'
          ? '<circle cy="8" r="10" fill="' + c + '" opacity=".2"/><rect x="-2" y="-1" width="4" height="4" fill="#2e6b47"/><path class="' + cl + '" d="M0 2q5 5 0 13q-5-8 0-13z" stroke="' + c + '" stroke-width="3" stroke-linejoin="round" fill="' + c + '"/>'
          : kind === 'newyear' ? star(0, 7, 7, c, cl) : '<path d="M-8 0H8V11L0 17L-8 11z" fill="' + c + '"/>') + '</g>';
      }
    });
    return svg(s + bulbs, '0 0 ' + W + ' 60', 'left:0;top:0;width:' + W + 'px;height:60px');
  }

  /* ---------------- วาดฉาก ---------------- */
  function img(name, w, h, st, cls) {
    return '<img alt="" src="' + DIR + name + '.webp" class="' + (cls || '') + '" style="width:' + Math.round(w) + 'px;height:' + Math.round(h) + 'px;' + st + '">';
  }
  function both(html) { return html + '<div style="position:absolute;left:0;top:0;width:100%;height:100%;transform:scaleX(-1)">' + html + '</div>'; }   // ซ้าย + ขวาแบบกลับด้าน
  function mask(mid) {                       // เต็มที่สองข้าง จางลงช่วงกลางที่มีตัวหนังสือ
    if (W < 900) return '';
    var a = Math.round(gut) + 'px', b = Math.round(W - gut) + 'px',
        m = 'linear-gradient(90deg,#000 0,#000 calc(' + a + ' * .7),rgba(0,0,0,' + mid + ') calc(' + a + ' + 60px),rgba(0,0,0,' + mid + ') calc(' + b + ' - 60px),#000 calc(' + b + ' + ' + a + ' * .3),#000)';
    return '-webkit-mask-image:' + m + ';mask-image:' + m + ';';
  }
  function layer(st, html) { return '<div style="position:absolute;left:0;top:0;width:100%;height:100%;' + st + '">' + html + '</div>'; }

  function buildScene() {
    var z = W < 900 ? 1 : Math.max(.6, Math.min(2, W / 1920)), small = W < 900, t = T[cur], light = isLight();
    gut = Math.max(0, (W - 1352 * z) / 2);
    var sw = small ? Math.min(150, W * .36) : Math.max(100, Math.min(420, gut + 6)), sh = sw * 1.25;
    if (sh > H * .52) { sh = H * .52; sw = sh / 1.25; }
    var x = small ? 0 : Math.max(0, (gut - sw) / 2), pos = 'bottom:0;', h = '', hw = small ? 96 : Math.min(400, Math.max(110, gut * 1.1));
    if (cur === 'xmas') {                    // ท้องฟ้าฤดูหนาว ป่าสน พื้นหิมะ กิ่งสนล้อมกรอบ
      h += '<div class="fst-tint" style="background:' + (light ? 'linear-gradient(180deg,#a9cde2 0,#cfe5f0 55%,#eaf4fa 100%)' : (small ? 'linear-gradient(180deg,rgba(7,17,27,.62) 0,rgba(7,17,27,.55) 60%,transparent 85%),' : 'linear-gradient(90deg,transparent ' + gut * .6 + 'px,rgba(7,17,27,.62) ' + (gut + 90) + 'px,rgba(7,17,27,.62) ' + (W - gut - 90) + 'px,transparent ' + (W - gut * .6) + 'px),') + 'linear-gradient(180deg,rgba(9,32,48,.55) 0,rgba(16,58,80,.72) 55%,rgba(44,104,132,.85) 100%)') + '"></div>';
      var fh = Math.max(110, Math.min(230, H * .2)), fw = fh * 2400 / 430, gh = Math.max(34, H * .062);
      h += layer(mask(light ? .22 : .2), '<div style="position:absolute;left:0;right:0;bottom:' + Math.round(gh * .55) + 'px;height:' + Math.round(fh) + 'px;background:url(' + DIR + 'xmas-forest.webp) 50% 100%/' + Math.round(fw) + 'px 100% repeat-x;filter:brightness(' + (light ? 1.12 : .74) + ')"></div>'
        + svg('<defs><linearGradient id="fstS" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + (light ? '#fff' : '#cfe3ef') + '"/><stop offset="1" stop-color="' + (light ? '#dcebf5' : '#86adc4') + '"/></linearGradient></defs><path d="M0 34Q160 4 340 22T700 20T1040 14T1440 26V100H0z" fill="url(#fstS)"/>', '0 0 1440 100" preserveAspectRatio="none', 'left:0;bottom:0;width:100%;height:' + Math.round(gh * 1.25) + 'px'));
      if (!small) h += layer(mask(.14), '<div class="fst-fly" style="position:absolute;left:0;top:' + Math.round(H * .3) + 'px;--x0:-420px;--x1:' + (W + 60) + 'px">' + img('xmas-sleigh', Math.max(230, sw * 1.15), Math.max(230, sw * 1.15) * .35, 'left:0;top:0') + '</div>');
      var bw = small ? 130 : Math.min(620, gut * 1.6);
      h += both(img('xmas-branch', bw, bw, 'left:0;top:0'));
      if (!small && gut > 110) {
        var pw = Math.min(250, gut * .74), ph = pw * 616 / 480, free = H - sh, top = Math.max(bw * .3, (free - ph) * .72);
        if (top + ph < free + sh * .12) h += img('xmas-plaque', pw, ph, 'left:' + Math.round((gut - pw) / 2) + 'px;top:' + Math.round(top) + 'px', 'hg');
      }
    } else {
      h += '<div class="fst-tint" style="opacity:' + (light ? .5 : 1) + ';background:radial-gradient(' + W * .45 + 'px ' + H * .7 + 'px at 0 100%,' + t.tint[0] + '4d,transparent),radial-gradient(' + W * .45 + 'px ' + H * .7 + 'px at 100% 100%,' + t.tint[1] + '4d,transparent),radial-gradient(' + W * .7 + 'px ' + H * .35 + 'px at 50% 0,' + t.tint[0] + '2e,transparent)"></div>' + bokeh(t.bk);
    }
    if (cur === 'xmas' || cur === 'newyear' || cur === 'songkran') h += strand(cur);
    if (cur === 'cny') h += img('cny-hang', hw, hw * 1.25, 'left:0;top:0', 'hg') + img('cny-hang', hw, hw * 1.25, 'right:0;top:0', 'hg h2');   // ไม่กลับด้าน เพราะมีตัวอักษร
    if (cur === 'songkran') {
      h += both(img('songkran-hang', hw * 1.1, hw * 1.375, 'left:0;top:0', 'hg'));
      var wv = function (y, a, c, o) { var p = 'M0 ' + y, i; for (i = 0; i < W + 240; i += 120) p += 'q30 -' + a + ' 60 0t60 0'; return '<path d="' + p + 'V60H0z" fill="' + c + '" opacity="' + o + '"/>'; };
      h += svg(wv(22, 16, '#2a97da', .35) + wv(34, 12, '#56bdf0', .4), '0 0 ' + W + ' 50', 'left:0;bottom:0;width:' + W + 'px;height:50px');
    }
    if (cur === 'halloween') {
      h += both(svg(web(), '0 0 200 200', 'left:0;top:0;width:' + hw + 'px;height:' + hw + 'px'))
        + img('halloween-spider', hw * .42, hw * .525, 'left:' + Math.round(hw * .42) + 'px;top:' + (small ? 0 : Math.round(hw * .28)) + 'px', 'bob');
    }
    if (cur === 'newyear') {                 // ลูกโป่งตัวเลขปีสีทอง
      var y = String(year()), dw = sw * .41, dh = dw * 1.253;
      for (var i = 0; i < 4; i++) h += img('ny-' + y.charAt(i), dw, dh, 'left:' + Math.round(x + (i % 2 ? sw * .9 - dw : sw * .06)) + 'px;bottom:' + Math.round(i < 2 ? dh * 1.04 + 8 : 8) + 'px', 'bob');
      h += img('newyear-right', sw, sh, 'right:' + x + 'px;' + pos);
      sh = dh * 2.04 + 12;
    } else h += img(cur + '-left', sw, sh, 'left:' + x + 'px;' + pos) + img(cur + '-right', sw, sh, 'right:' + x + 'px;' + pos);
    if (cur !== 'xmas' && !small && gut > 130) h += '<div class="fst-msg" id="fstMsg" style="width:' + gut + 'px;bottom:' + Math.round((cur === 'halloween' ? sh * .82 : cur === 'songkran' ? sh * .9 : sh) + 10) + 'px;font-size:' + Math.max(12, Math.min(20, gut / 15.5)).toFixed(1) + 'px;color:' + t.ink[light ? 1 : 0] + '">' + t.msg() + '</div>';
    bg.innerHTML = h;
    bg.appendChild(cvB);
  }

  /* ---------------- ละอองที่ลอย (หิมะ กลีบดอก พลุ ค้างคาว) ---------------- */
  var P = [], F = [], R = Math.random;
  function seed() {
    P = []; F = [];
    var den = Math.min(1.4, W * H / 1.4e6);
    var n = Math.round({ xmas: W < 900 ? 520 : 430, newyear: 36, cny: 34, songkran: 34, halloween: 0 }[cur] * den);
    for (var i = 0; i < n; i++) P.push({ x: R() * W, y: R() * H, k: R(), s: R() * 6.28, r: R() * 6.28, front: cur === 'xmas' ? i % 3 === 0 : i % 5 === 0 });
    if (cur === 'xmas') sprites();
    if (cur === 'halloween') for (i = 0; i < (W < 900 ? 4 : 8); i++) P.push({ x: R() * W, y: H * (.08 + R() * .5), k: R(), s: R() * 6.28, bat: 1, front: false });
  }
  var SP = [];
  function sprites() {                       // วาดเกล็ดหิมะเก็บไว้ก่อน แล้วค่อยแปะซ้ำ — ตกหนาได้โดยไม่กินเครื่อง
    var light = isLight(), i; SP = [];
    for (i = 0; i < 3; i++) {
      var c = document.createElement('canvas'); c.width = c.height = 48; var g = c.getContext('2d'); g.translate(24, 24);
      g.shadowColor = light ? 'rgba(40,95,140,.75)' : 'rgba(120,175,215,.55)'; g.shadowBlur = light ? 5 : 4; g.fillStyle = g.strokeStyle = '#fff';
      if (i === 0) {
        var q = g.createRadialGradient(0, 0, 0, 0, 0, 18); q.addColorStop(0, '#fff'); q.addColorStop(.55, 'rgba(255,255,255,.95)'); q.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = q; g.beginPath(); g.arc(0, 0, 18, 0, 6.3); g.fill();
      } else {
        g.lineWidth = i === 1 ? 2.4 : 2; g.lineCap = 'round'; g.beginPath();
        for (var k = 0; k < 6; k++) {
          g.save(); g.rotate(k * Math.PI / 3); g.moveTo(0, 0); g.lineTo(19, 0);
          (i === 1 ? [[8, 5], [13, 5]] : [[6, 4], [11, 6], [16, 3]]).forEach(function (b) { g.moveTo(b[0], 0); g.lineTo(b[0] + b[1] * .8, b[1]); g.moveTo(b[0], 0); g.lineTo(b[0] + b[1] * .8, -b[1]); });
          g.stroke(); g.restore(); g.beginPath();
        }
      }
      SP.push(c);
    }
  }
  function bat(c, r, f) {
    c.beginPath(); c.moveTo(0, -r * .2);
    [1, -1].forEach(function (s) {
      c.moveTo(0, -r * .25); c.quadraticCurveTo(s * r * .5, -r * (.5 + f), s * r * 1.5, -r * f);
      c.quadraticCurveTo(s * r * 1.15, r * .05, s * r * .95, r * .3); c.quadraticCurveTo(s * r * .7, r * .05, s * r * .5, r * .35); c.quadraticCurveTo(s * r * .3, r * .15, 0, r * .55);
    });
    c.fill(); c.beginPath(); c.ellipse(0, 0, r * .2, r * .42, 0, 0, 6.3); c.moveTo(-r * .2, -r * .25); c.lineTo(-r * .14, -r * .62); c.lineTo(0, -r * .35); c.lineTo(r * .14, -r * .62); c.lineTo(r * .2, -r * .25); c.fill();
  }
  function frame(dt, now) {
    var light = isLight(), i, p, c, z;
    cxB.clearRect(0, 0, W, H); cxF.clearRect(0, 0, W, H);
    for (i = 0; i < P.length; i++) {
      p = P[i]; c = p.front ? cxF : cxB;
      c.save();
      if (p.bat) {
        p.x += (38 + p.k * 40) * dt; if (p.x > W + 60) { p.x = -60; p.y = H * (.08 + R() * .5); }
        c.translate(p.x, p.y + Math.sin(now * 1.1 + p.s) * 22); c.fillStyle = light ? '#4a3a66' : '#8468b8'; c.globalAlpha = .85;
        bat(c, 12 + p.k * 12, .35 + .4 * Math.sin(now * 9 + p.s)); c.restore(); continue;
      }
      var sp = cur === 'xmas' ? 26 + p.k * 52 : 14 + p.k * 24;
      p.y += sp * dt; p.x += Math.sin(now * .6 + p.s) * 11 * dt + 4 * dt; p.r += (p.k - .5) * dt;
      if (p.y > H + 14) { p.y = -14; p.x = R() * W; } if (p.x > W + 14) p.x = -14;
      c.translate(p.x, p.y);
      var mid = p.x > gut && p.x < W - gut;   // ช่วงที่มีตัวหนังสือ: หิมะด้านหน้าจางลงและเม็ดเล็กลง
      c.globalAlpha = cur === 'xmas' ? (p.front ? (mid ? .5 : .95) : .55 + p.k * .45) : p.front ? .28 : (.4 + p.k * .5) * (mid ? .55 : 1);
      if (cur === 'xmas') {
        var big = p.k > .8 && !(p.front && mid), d = big ? 15 + (p.k - .8) * 60 : p.front && mid ? 4 + p.k * 5 : 5 + p.k * 9;
        if (big) c.rotate(p.r);
        c.drawImage(SP[big ? 1 + i % 2 : 0], -d / 2, -d / 2, d, d);
      } else if (cur === 'newyear') {
        c.globalAlpha *= .5 + .5 * Math.sin(now * 2 + p.s * 3); c.fillStyle = light ? '#c8962a' : p.k > .5 ? '#ffe08a' : '#e4ebf8';
        z = 1.5 + p.k * 3; c.beginPath(); c.moveTo(0, -z * 1.6); c.quadraticCurveTo(0, 0, z * 1.6, 0); c.quadraticCurveTo(0, 0, 0, z * 1.6); c.quadraticCurveTo(0, 0, -z * 1.6, 0); c.quadraticCurveTo(0, 0, 0, -z * 1.6); c.fill();
      } else {
        c.rotate(p.r + now * .4 * (p.k > .5 ? 1 : -1)); c.fillStyle = cur === 'cny' ? (p.k > .55 ? '#ff9fb2' : '#f3c552') : (p.k > .3 ? '#ffcf24' : '#66c6f7');
        c.beginPath(); c.ellipse(0, 0, 3 + p.k * 4, (3 + p.k * 4) * Math.max(.25, Math.abs(Math.sin(now + p.s))) * .7, 0, 0, 6.3); c.fill();
      }
      c.restore();
    }
    if (cur === 'newyear') works(dt, light);
  }
  var nextFw = 0;
  function burst(x, y, rad) {
    var pal = [[44, 48], [205, 215], [350, 20], [44, 0], [280, 320], [160, 190]][Math.floor(R() * 6)], n = 64, q = [], i;
    for (i = 0; i < n; i++) q.push({ a: i * 2.39996 + R() * .2, v: rad * (i % 3 ? .82 + R() * .22 : .4 + R() * .25), h: pal[i % 3 ? 0 : 1], s: R() * 6.28 });
    F.push({ x: x, y: y, t: 0, q: q });
  }
  function works(dt, light) {                // พลุ — แตกในพื้นที่ว่างสองข้าง ไม่ทับข้อมูล
    var g = Math.max(gut, W * .16), i, j;
    nextFw -= dt;
    if (nextFw <= 0 || (still && !F.length)) {
      nextFw = .8 + R() * 1.1;
      var x = g * (.2 + R() * .62); burst(R() < .5 ? x : W - x, H * (.13 + R() * .36), Math.min(190, g * .62) * (.65 + R() * .45));
      if (still) F[0].t = .8;
    }
    cxB.save(); cxB.lineCap = 'round'; if (!light) cxB.globalCompositeOperation = 'lighter';
    for (i = F.length - 1; i >= 0; i--) {
      var o = F[i]; if (!still) o.t += dt;
      if (o.t > 2.8) { F.splice(i, 1); continue; }
      var fade = Math.max(0, 1 - Math.pow(o.t / 2.8, 2.2));
      if (o.t < .25) {                       // แสงวาบตอนแตก
        var fl = cxB.createRadialGradient(o.x, o.y, 0, o.x, o.y, 70); fl.addColorStop(0, 'rgba(255,240,205,' + (.8 - o.t * 3.2) + ')'); fl.addColorStop(1, 'rgba(255,240,205,0)');
        cxB.globalAlpha = 1; cxB.fillStyle = fl; cxB.fillRect(o.x - 70, o.y - 70, 140, 140);
      }
      for (j = 0; j < o.q.length; j++) {
        var p = o.q[j], e1 = 1 - Math.exp(-2.6 * o.t), e0 = 1 - Math.exp(-2.6 * Math.max(0, o.t - .16 - o.t * .1)), c = Math.cos(p.a), s = Math.sin(p.a),
            x1 = o.x + p.v * e1 * c, y1 = o.y + p.v * e1 * s + 13 * o.t * o.t, x0 = o.x + p.v * e0 * c, y0 = o.y + p.v * e0 * s + 13 * Math.pow(Math.max(0, o.t - .16), 2),
            tw = o.t > 1.1 ? .55 + .45 * Math.sin(o.t * 22 + p.s) : 1, col = p.h ? 'hsl(' + p.h + ',95%,' : 'hsl(45,30%,';
        cxB.globalAlpha = fade * tw * .35; cxB.strokeStyle = col + (light ? 50 : 60) + '%)'; cxB.lineWidth = 3.6; cxB.beginPath(); cxB.moveTo(x0, y0); cxB.lineTo(x1, y1); cxB.stroke();
        cxB.globalAlpha = fade * tw; cxB.strokeStyle = col + (light ? 46 : 78) + '%)'; cxB.lineWidth = 1.4; cxB.beginPath(); cxB.moveTo((x0 + x1) / 2, (y0 + y1) / 2); cxB.lineTo(x1, y1); cxB.stroke();
      }
    }
    cxB.restore();
  }

  /* ---------------- วนรอบ / ขนาดจอ ---------------- */
  var raf = 0, last = 0, raw = 0;
  function loop(ts) {
    raf = requestAnimationFrame(loop);
    if (ts - raw < 31) return;               // ~30 เฟรม/วินาที พอสำหรับหิมะ และเบาเครื่อง
    raw = ts; var now = ts / 1000, dt = Math.min(.1, now - last); last = now;
    frame(dt, now);
  }
  function run() {
    cancelAnimationFrame(raf); raf = 0;
    if (cur === 'off' || document.hidden) return;
    if (still) frame(0, 1); else raf = requestAnimationFrame(loop);
  }
  function unzoom() {                        // ทุกหน้าใช้ html{zoom} — หักล้างให้ฉากเท่าจอจริงเสมอ
    var z = parseFloat(document.documentElement.style.zoom) || 1;
    [bg, fg, ui].forEach(function (e) { if (e) e.style.zoom = 1 / z; });
  }
  function size() {
    W = window.innerWidth; H = window.innerHeight; unzoom();
    if (cur === 'off') return;
    [bg, fg].forEach(function (e) { e.style.width = W + 'px'; e.style.height = H + 'px'; });
    [cvB, cvF].forEach(function (c) { c.width = W; c.height = H; });
    buildScene(); seed(); if (still) frame(0, 1);
  }

  /* ---------------- ปุ่มเลือกธีม ---------------- */
  var LUCK = [['恭喜发财', 'ขอให้ร่ำรวยเงินทอง'], ['身体健康', 'ขอให้สุขภาพแข็งแรง'], ['万事如意', 'ขอให้สมหวังทุกประการ'], ['出入平安', 'ขอให้เดินทางเข้าออกปลอดภัย'],
              ['工作顺利', 'ขอให้การงานราบรื่น'], ['大吉大利', 'ขอให้มีโชคลาภ เฮง เฮง เฮง'], ['年年有余', 'ขอให้เหลือกินเหลือใช้ทุกปี']];
  function drawUI() {
    var ic = cur === 'off' ? '🎨' : NAMES[cur][0], a = autoTheme();
    var b = function (v, l) { return '<button type="button" data-f="' + v + '" aria-pressed="' + ((valid(pick) ? pick : 'auto') === v) + '">' + l + '</button>'; };
    ui.innerHTML = '<button type="button" id="fstBtn" title="ธีมเทศกาล" aria-label="ธีมเทศกาล" aria-expanded="false">' + ic + '</button>'
      + (cur === 'cny' ? '<button type="button" id="fstLuckBtn" title="เปิดซองอั่งเปา" aria-label="เปิดซองอั่งเปา สุ่มคำอวยพร">🎁</button>' : '')
      + '<div class="fst-menu" id="fstMenu" hidden><p>ธีมเทศกาล (เฉพาะเครื่องนี้)</p>'
      + b('auto', '📅 อัตโนมัติ · ตอนนี้: ' + (a === 'off' ? 'ปกติ' : NAMES[a][1]))
      + ORDER.map(function (k) { return b(k, NAMES[k][0] + ' ' + NAMES[k][1]); }).join('') + b('off', '✖ ปิดธีม') + '</div>'
      + '<div class="fst-luck" id="fstLuck" hidden></div>';
  }
  function menu(open) {
    var m = document.getElementById('fstMenu'), k = document.getElementById('fstBtn'); if (!m) return;
    m.hidden = !open; k.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open) document.getElementById('fstLuck').hidden = true;
  }
  function onClick(e) {
    var t = e.target.closest ? e.target : null; if (!t) return;
    if (t.closest('#fstBtn')) return menu(document.getElementById('fstMenu').hidden);
    if (t.closest('#fstLuckBtn')) {
      menu(false); var l = document.getElementById('fstLuck'), w = LUCK[Math.floor(R() * LUCK.length)];
      l.innerHTML = '<b>' + w[0] + '</b>' + w[1]; l.hidden = false; return;
    }
    var f = t.closest('.fst-menu [data-f]');
    if (f) {
      pick = f.getAttribute('data-f');
      try { if (pick === 'auto') localStorage.removeItem(KEY); else localStorage.setItem(KEY, pick); } catch (x) {}
      apply(); return;
    }
    if (!t.closest('.fst-menu')) { menu(false); var q = document.getElementById('fstLuck'); if (q) q.hidden = true; }
  }

  function apply() {
    cur = resolve();
    var on = cur !== 'off';
    document.body.classList.toggle('fst-on', on);
    bg.style.display = fg.style.display = on ? '' : 'none';
    document.documentElement.setAttribute('data-festival', cur);
    document.documentElement.style.cursor = cur === 'halloween'
      ? 'url("data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="-60 -104 120 120">' + pumpkin(0, 0, 1, true) + '</svg>') + '") 4 6, auto' : '';
    F = []; size(); drawUI(); run();
  }

  function init() {
    var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    bg = document.createElement('div'); bg.className = 'fst-bg' + (still ? ' fst-still' : ''); bg.setAttribute('aria-hidden', 'true');
    fg = document.createElement('div'); fg.className = 'fst-fg'; fg.setAttribute('aria-hidden', 'true');
    ui = document.createElement('div'); ui.className = 'fst-ui';
    cvB = document.createElement('canvas'); cvF = document.createElement('canvas'); cxB = cvB.getContext('2d'); cxF = cvF.getContext('2d');
    fg.appendChild(cvF); document.body.appendChild(bg); document.body.appendChild(fg); document.body.appendChild(ui);
    apply();
    document.addEventListener('click', onClick);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') menu(false); });
    document.addEventListener('visibilitychange', run);
    var tm = 0; window.addEventListener('resize', function () { clearTimeout(tm); tm = setTimeout(size, 150); });
    new MutationObserver(function (ms) {
      unzoom();
      if (cur !== 'off' && ms.some(function (m) { return m.attributeName === 'data-theme'; })) { buildScene(); if (cur === 'xmas') sprites(); }
      if (still && cur !== 'off') frame(0, 1);
    }).observe(document.documentElement, { attributes: true, attributeFilter: ['style', 'data-theme'] });
    // นับถอยหลัง + เปลี่ยนธีมเองเมื่อข้ามวัน (จอที่เปิดค้างไว้)
    setInterval(function () {
      if (resolve() !== cur) return apply();
      var m = cur === 'newyear' && document.getElementById('fstMsg'); if (m) m.innerHTML = nyMsg();
    }, 1000);
  }
  window.ITHFEST = { autoTheme: autoTheme };
  if (document.body) init(); else document.addEventListener('DOMContentLoaded', init);
})();
