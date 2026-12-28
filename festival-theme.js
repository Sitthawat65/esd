/* ============================================================
   ธีมเทศกาล — ใช้ร่วมกันทุกหน้าของ Dashboard
   ------------------------------------------------------------
   - เปลี่ยนธีมเองตามวันที่ (เวลาไทย) นอกช่วงเทศกาลหน้าเว็บจะเป็นแบบปกติ
   - ปุ่มกลมมุมซ้ายล่าง: เลือกธีมเอง / กลับเป็นอัตโนมัติ / ปิด (จำค่าไว้เฉพาะเครื่องนั้น)
   - ของตกแต่งอยู่ "หลัง" การ์ดและตัวหนังสือทั้งหมด ไม่บังค่าอุณหภูมิ และกดทะลุได้
   - ไม่แสดงตอนพิมพ์ / หยุดเคลื่อนไหวเมื่อสลับแท็บ หรือเครื่องตั้งค่า "ลดการเคลื่อนไหว"
   - ดูตัวอย่าง: ต่อท้าย URL ด้วย ?festival=xmas | newyear | cny | songkran | halloween | off
   แก้ช่วงวันที่ได้ที่ autoTheme() ด้านล่าง
   ============================================================ */
(function () {
  'use strict';
  if (window.ITHFEST) return;

  var KEY = 'ith_festival';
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
    + 'body.fst-on{isolation:isolate}body.fst-on::before{display:none!important}'
    + '.fst-bg,.fst-fg{position:fixed;left:0;top:0;overflow:hidden;pointer-events:none;margin:0;padding:0}'
    + '.fst-bg{z-index:-1}.fst-fg{z-index:40}'
    + '.fst-bg canvas,.fst-fg canvas,.fst-tint{position:absolute;left:0;top:0;width:100%;height:100%}'
    + '.fst-bg svg{position:absolute;display:block;overflow:visible}'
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
    + '@keyframes fst-sw{0%,100%{transform:rotate(-3.5deg)}50%{transform:rotate(3.5deg)}}'
    + '@keyframes fst-bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}'
    + '@keyframes fst-wave{0%,100%{transform:rotate(-7deg)}50%{transform:rotate(13deg)}}'
    + '.fst-bg .tw{animation:fst-tw 2.4s ease-in-out infinite}.fst-bg .t2{animation-delay:-.8s}.fst-bg .t3{animation-delay:-1.6s}'
    + '.fst-bg .sw{animation:fst-sw 5s ease-in-out infinite;transform-box:fill-box;transform-origin:50% 0}.fst-bg .s2{animation-delay:-2.2s}'
    + '.fst-bg .bob{animation:fst-bob 4s ease-in-out infinite}'
    + '.fst-bg .wv{animation:fst-wave 1.8s ease-in-out infinite;transform-box:fill-box;transform-origin:0 100%}'
    + '@keyframes fst-fly{0%{transform:translate(var(--x0),0)}28%,100%{transform:translate(var(--x1),-60px)}}'
    + '.fst-fly{animation:fst-fly 46s linear infinite}'
    + '.fst-still *{animation:none!important}.fst-still .fst-fly{display:none!important}'
    + '@media (max-width:899px){.fst-ui>button{opacity:.6}}'
    + '@media print{.fst-bg,.fst-fg,.fst-ui{display:none!important}}';

  /* ---------------- ชิ้นส่วนภาพ (SVG) ---------------- */
  function gift(x, y, w, h, c, r) {          // กล่องของขวัญ (x,y = มุมซ้ายล่าง)
    var t = y - h, m = x + w / 2, k = w * .1;
    return '<rect x="' + x + '" y="' + t + '" width="' + w + '" height="' + h + '" rx="2" fill="' + c + '"/>'
      + '<rect x="' + (m + k) + '" y="' + t + '" width="' + (w / 2 - k) + '" height="' + h + '" fill="#000" opacity=".12"/>'
      + '<rect x="' + (m - k) + '" y="' + t + '" width="' + 2 * k + '" height="' + h + '" fill="' + r + '"/>'
      + '<rect x="' + (x - 2) + '" y="' + (t - 1) + '" width="' + (w + 4) + '" height="' + h * .22 + '" rx="2" fill="' + c + '"/>'
      + '<rect x="' + (x - 2) + '" y="' + (t - 1) + '" width="' + (w + 4) + '" height="' + h * .22 + '" rx="2" fill="#fff" opacity=".14"/>'
      + '<rect x="' + (m - k) + '" y="' + (t - 1) + '" width="' + 2 * k + '" height="' + h * .22 + '" fill="' + r + '"/>'
      + '<path d="M' + m + ' ' + t + 'q-' + w * .34 + ' -' + w * .06 + ' -' + w * .3 + ' -' + w * .24 + 'q' + w * .16 + ' -' + w * .12 + ' ' + w * .3 + ' ' + w * .24
      + 'q' + w * .14 + ' -' + w * .36 + ' ' + w * .3 + ' -' + w * .24 + 'q' + w * .04 + ' ' + w * .18 + ' -' + w * .3 + ' ' + w * .24 + 'z" fill="' + r + '"/>';
  }
  function star(x, y, r, c, cls) {
    var p = '';
    for (var i = 0; i < 10; i++) {
      var a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .42 : r;
      p += (i ? 'L' : 'M') + (x + q * Math.cos(a)).toFixed(1) + ' ' + (y + q * Math.sin(a)).toFixed(1);
    }
    return '<path d="' + p + 'z" fill="' + c + '" class="' + (cls || '') + '"/>';
  }
  var SNOW = '<path d="M-34 302Q10 262 104 268T274 302z" fill="#dfeaf6"/><path d="M-26 302Q50 274 140 282T266 302z" fill="#f7fbff"/>';

  function tree() {
    var s = SNOW + '<rect x="108" y="244" width="24" height="34" rx="3" fill="#6b4226"/>', i;
    var tiers = [[254, 88, 172], [206, 72, 128], [160, 54, 88], [116, 36, 48]];   // ฐาน, ครึ่งกว้าง, ยอด
    for (i = 0; i < 4; i++) {
      var b = tiers[i][0], w = tiers[i][1], t = tiers[i][2], c = ['#0f5a35', '#13693e', '#187a48', '#1f8b53'][i];
      s += '<path d="M120 ' + t + 'Q' + (120 + w * .42) + ' ' + (b - 26) + ' ' + (120 + w) + ' ' + b
        + 'q-' + w * .2 + ' 9 -' + w * .4 + ' 1t-' + w * .4 + ' 3t-' + w * .4 + ' 0t-' + w * .4 + ' -3t-' + w * .4 + ' -1Q'
        + (120 - w * .42) + ' ' + (b - 26) + ' 120 ' + t + 'z" fill="' + c + '"/>'
        + '<path d="M120 ' + t + 'Q' + (120 + w * .42) + ' ' + (b - 26) + ' ' + (120 + w) + ' ' + b + 'q-' + w * .2 + ' 9 -' + w * .4 + ' 1Q' + (120 + w * .3) + ' ' + (b - 30) + ' 120 ' + t + 'z" fill="#fff" opacity=".10"/>'
        + '<path d="M' + (120 - w) + ' ' + b + 'q' + w * .2 + ' -14 ' + w * .32 + ' -22q-' + w * .02 + ' 14 -' + w * .32 + ' 22z" fill="#f4faff" opacity=".9"/>'
        + '<path d="M' + (120 + w) + ' ' + b + 'q-' + w * .2 + ' -14 -' + w * .32 + ' -22q' + w * .02 + ' 14 ' + w * .32 + ' 22z" fill="#f4faff" opacity=".9"/>';
    }
    // สายไฟกับลูกบอล
    [[88, 104, 150], [70, 148, 172], [54, 194, 188], [40, 240, 202]].forEach(function (g, k) {
      s += '<path d="M' + g[0] + ' ' + g[1] + 'Q120 ' + (g[1] + 20) + ' ' + g[2] + ' ' + (g[1] - 8) + '" fill="none" stroke="#f3d27a" stroke-width="1.6" opacity=".7"/>';
      var n = 3 + k;
      for (var j = 0; j <= n; j++) {
        var q = j / n, x = (1 - q) * (1 - q) * g[0] + 2 * q * (1 - q) * 120 + q * q * g[2],
            y = (1 - q) * (1 - q) * g[1] + 2 * q * (1 - q) * (g[1] + 20) + q * q * (g[1] - 8),
            col = ['#ffd24a', '#ff5a4f', '#5cc8ff', '#ff9ad5'][(j + k) % 4], cl = 'tw t' + (1 + (j + k) % 3);
        s += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="7" fill="' + col + '" opacity=".22"/><circle class="' + cl + '" cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="3.2" fill="' + col + '"/>';
      }
    });
    [[104, 134, '#d8322b'], [138, 178, '#e9b53a'], [90, 176, '#d8322b'], [112, 224, '#e9b53a'], [160, 226, '#d8322b'], [72, 226, '#3d8fe0']].forEach(function (o) {
      s += '<circle cx="' + o[0] + '" cy="' + o[1] + '" r="6.5" fill="' + o[2] + '"/><circle cx="' + (o[0] - 2) + '" cy="' + (o[1] - 2.4) + '" r="1.8" fill="#fff" opacity=".75"/>';
    });
    s += '<circle cx="120" cy="44" r="22" fill="#ffd95e" opacity=".22" class="tw"/>' + star(120, 44, 15, '#ffd23f');
    return s + gift(18, 288, 42, 32, '#c62828', '#f3cf63') + gift(150, 290, 50, 38, '#1c6fb8', '#fff') + gift(188, 292, 34, 26, '#e0a82e', '#b3202a') + gift(64, 294, 32, 24, '#f1ede2', '#c62828');
  }

  function santa() {
    return SNOW
      // ถุงของขวัญ
      + gift(176, 178, 24, 22, '#2f9e5b', '#ffe08a') + gift(198, 184, 20, 24, '#2b7fd0', '#fff')
      + '<path d="M164 280Q150 224 176 184Q198 172 218 184Q246 230 232 280z" fill="#9a6a3c"/><path d="M204 180Q236 226 218 280H232Q246 230 218 184z" fill="#000" opacity=".14"/>'
      + '<path d="M172 188Q196 200 221 187" stroke="#e8c987" stroke-width="5" fill="none" stroke-linecap="round"/>'
      // ขาและรองเท้า
      + '<path d="M84 238h30v36H84zM120 238h30v36h-30z" fill="#b51f24"/><path d="M80 266h36v20H70q0-14 10-16zM118 266h36q10 4 10 20h-46z" fill="#23211f"/>'
      + '<rect x="80" y="260" width="36" height="9" rx="4.5" fill="#fff"/><rect x="118" y="260" width="36" height="9" rx="4.5" fill="#fff"/>'
      // แขนโบก (ซ้ายของภาพ)
      + '<g class="wv" style="transform-origin:100% 100%"><path d="M76 186Q52 172 40 140l18-9Q70 154 94 164z" fill="#cf2a2a"/><path d="M36 142l24-13-5-10-25 13z" fill="#fff"/><circle cx="40" cy="116" r="11.5" fill="#2c7a4b"/><path d="M49 118q9-1 8 6-5 5-11 1z" fill="#2c7a4b"/></g>'
      // ตัวเสื้อ
      + '<path d="M72 250Q60 192 86 156H150Q176 192 164 250z" fill="#d42d2d"/><path d="M130 156h20q26 36 14 94h-20q10-50-14-94z" fill="#000" opacity=".1"/>'
      + '<rect x="110" y="156" width="15" height="94" fill="#fff"/><rect x="66" y="240" width="104" height="13" rx="6.5" fill="#fff"/>'
      + '<rect x="68" y="212" width="100" height="14" fill="#23211f"/><rect x="104" y="208" width="27" height="22" rx="3" fill="#f2c14b"/><rect x="110" y="213" width="15" height="12" fill="#23211f"/>'
      // แขนจับถุง
      + '<path d="M146 164Q176 172 186 196l-16 12Q158 190 140 188z" fill="#c02626"/><path d="M190 192l-20 16 6 8 21-16z" fill="#fff"/><circle cx="190" cy="209" r="10" fill="#2c7a4b"/>'
      // หน้า หนวด หมวก
      + '<circle cx="118" cy="122" r="31" fill="#ffd9bf"/>'
      + '<path d="M84 120Q80 186 118 194Q156 186 152 120Q146 138 134 136Q118 128 102 136Q90 138 84 120z" fill="#fff"/><path d="M118 137q-16-9-27 5 13 9 27 1 14 8 27-1-11-14-27-5z" fill="#eef3f8"/>'
      + '<path d="M111 150q7 6 14 0z" fill="#b5413c"/><circle cx="118" cy="131" r="5.5" fill="#f0a58c"/><circle cx="106" cy="119" r="3" fill="#2b2420"/><circle cx="130" cy="119" r="3" fill="#2b2420"/>'
      + '<circle cx="98" cy="128" r="5" fill="#f58d7d" opacity=".5"/><circle cx="138" cy="128" r="5" fill="#f58d7d" opacity=".5"/>'
      + '<path d="M84 106Q92 58 130 60Q160 64 172 98Q160 92 152 94L152 106z" fill="#d42d2d"/><path d="M130 60q30 4 42 38-12-6-20-4-4-22-22-34z" fill="#000" opacity=".12"/>'
      + '<circle cx="172" cy="102" r="10" fill="#fff"/><rect x="79" y="98" width="78" height="16" rx="8" fill="#fff"/>'
      + gift(10, 290, 40, 30, '#2f9e5b', '#ffe08a') + gift(48, 294, 28, 22, '#c62828', '#fff');
  }

  function sleigh() {
    function deer(x, y) {
      return '<g transform="translate(' + x + ' ' + y + ')"><path d="M4 16Q18 8 34 12L42 0Q50-2 54 5L46 9L40 24Q26 28 12 25z" fill="#9a6a42"/>'
        + '<path d="M10 23L0 34M14 24L10 36M34 23L46 32M31 24L38 37" stroke="#7a5030" stroke-width="3" stroke-linecap="round"/>'
        + '<path d="M43 0Q38-8 32-9M40-5l-1-7M46-1Q46-9 42-14M46-7l5-5" stroke="#d9b98e" stroke-width="1.8" fill="none" stroke-linecap="round"/><circle cx="54" cy="4" r="2.4" fill="#ff4238"/></g>';
    }
    return '<path d="M74 34Q130 22 262 14" stroke="#c9a24a" stroke-width="1.4" fill="none"/>' + deer(110, 16) + deer(164, 10) + deer(218, 4)
      + '<path d="M4 20Q0 48 22 50H66Q82 48 84 28L72 34Q66 38 56 36H30Q16 34 14 18z" fill="#c62828"/><path d="M4 20l10-2q2 16 16 18h26" stroke="#f3cf63" stroke-width="2" fill="none"/>'
      + '<path d="M6 58H76Q92 58 92 44M24 50v8M60 50v8" stroke="#f3cf63" stroke-width="2.6" fill="none" stroke-linecap="round"/>'
      + '<path d="M12 34Q8 12 24 10Q38 12 32 36z" fill="#8a5c33"/><path d="M38 36Q36 18 48 16Q60 18 60 36z" fill="#d42d2d"/><circle cx="49" cy="11" r="6" fill="#ffd9bf"/><path d="M43 12q6 12 12 0 0 11-6 12-6-1-6-12z" fill="#fff"/><path d="M42 9Q46-2 54 2L58 10z" fill="#d42d2d"/><circle cx="59" cy="10" r="2.4" fill="#fff"/>';
  }

  function year() {
    var d = bkk(), y = d.getUTCFullYear();
    return d.getUTCMonth() > 5 ? y + 1 : y;
  }
  var GOLD = '<defs><linearGradient id="fstG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff0b8"/><stop offset=".45" stop-color="#f0be45"/><stop offset="1" stop-color="#b57a16"/></linearGradient></defs>';
  function balloon(x, y, r, c, len) {
    return '<path d="M' + x + ' ' + (y + r * 1.2) + 'q8 ' + len / 2 + ' 0 ' + len + '" stroke="#a9b7cc" stroke-width="1.2" fill="none"/><path d="M' + (x - 4) + ' ' + (y + r * 1.3) + 'l4-6 4 6z" fill="' + c + '"/>'
      + '<ellipse cx="' + x + '" cy="' + y + '" rx="' + r + '" ry="' + r * 1.2 + '" fill="' + c + '"/><ellipse cx="' + (x - r * .35) + '" cy="' + (y - r * .5) + '" rx="' + r * .18 + '" ry="' + r * .32 + '" fill="#fff" opacity=".6"/>';
  }
  function nyLeft() {
    var y = String(year());
    return GOLD + '<g font-family="Georgia,\'Times New Roman\',serif" font-weight="700" font-size="132" text-anchor="middle" fill="url(#fstG)" stroke="#8a5a10" stroke-width="1.5">'
      + '<text x="120" y="176">' + y.slice(0, 2) + '</text><text x="120" y="284">' + y.slice(2) + '</text></g>'
      + star(30, 88, 11, '#ffe08a', 'tw') + star(214, 70, 8, '#e8eefb', 'tw t2') + star(222, 196, 10, '#ffe08a', 'tw t3') + star(18, 206, 7, '#e8eefb', 'tw t2') + star(120, 62, 7, '#ffe08a', 'tw t3');
  }
  function nyRight() {
    var c = ['#ffd24a', '#7fc4ff', '#ffffff', '#c9d3e6', '#ff8f6b'], s = '', i;
    for (i = 0; i < 46; i++) {                                    // กระดาษสีพุ่งจากกระบอก
      var a = -2.5 + (i * 0.618 % 1) * 1.5, r = 60 + (i * 37 % 120), x = 176 + r * Math.cos(a), y = 222 + r * Math.sin(a);
      s += '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="7" height="4" rx="1" fill="' + c[i % 5] + '" transform="rotate(' + i * 47 % 180 + ' ' + x.toFixed(1) + ' ' + y.toFixed(1) + ')" class="' + (i % 3 ? '' : 'tw t' + (1 + i % 2)) + '"/>';
    }
    return GOLD + '<g class="bob">' + balloon(52, 128, 27, '#2f63c9', 130) + balloon(94, 96, 30, '#e3b23c', 170) + balloon(26, 182, 21, '#cfd8e8', 84) + '</g>' + s
      + '<path d="M146 212L186 188L228 290Q222 300 214 296z" fill="#1d3f8f"/><path d="M153 220l37-22 8 20-31 18zM176 249l28-16 9 21-20 12z" fill="url(#fstG)"/><ellipse cx="166" cy="200" rx="23.5" ry="8" transform="rotate(-31 166 200)" fill="#0f2560" stroke="#f0be45" stroke-width="3"/>';
  }

  function lantern(x, y, k, cls) {          // y = ปลายเชือก
    return '<g class="sw ' + (cls || '') + '"><path d="M' + x + ' -10V' + y + '" stroke="#e2ad3b" stroke-width="2"/><g transform="translate(' + x + ' ' + y + ') scale(' + k + ')">'
      + '<ellipse cx="0" cy="36" rx="58" ry="50" fill="#ff5a36" opacity=".13"/><rect x="-16" y="0" width="32" height="8" rx="2" fill="#e9b53a"/><ellipse cx="0" cy="36" rx="40" ry="30" fill="#d3211d"/>'
      + '<ellipse cx="0" cy="36" rx="25" ry="30" fill="#e8372c"/><ellipse cx="0" cy="36" rx="10" ry="30" fill="#f4573f"/><path d="M-40 36Q0 44 40 36" stroke="#f3c552" stroke-width="1.6" fill="none"/>'
      + '<rect x="-16" y="64" width="32" height="8" rx="2" fill="#e9b53a"/><path d="M-9 72v26M-3 72v32M3 72v32M9 72v26" stroke="#e9b53a" stroke-width="2.4"/><text x="0" y="47" font-size="30" font-weight="700" text-anchor="middle" fill="#ffdf86" font-family="KaiTi,SimSun,\'Noto Serif CJK SC\',serif">福</text></g></g>';
  }
  function cloud(x, y, k, c) {              // ลายเมฆจีน
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + k + ')" fill="none" stroke="' + c + '" stroke-width="4" stroke-linecap="round"><path d="M0 40H104Q122 38 118 22Q112 8 96 14Q92-8 68-4Q50-2 48 14Q30 4 20 20Q2 20 0 40"/>'
      + '<path d="M68 26Q58 24 60 14Q66 4 76 12Q80 24 70 32M28 32Q22 26 30 22Q38 22 37 30M96 32Q90 28 95 22Q103 20 105 28"/></g>';
  }
  function envelope(x, y, rot, w) {
    return '<g transform="translate(' + x + ' ' + y + ') rotate(' + rot + ')"><rect width="' + w + '" height="' + w * 1.45 + '" rx="4" fill="#cf1f1f" stroke="#f0c050" stroke-width="1.6"/><path d="M0 4Q' + w / 2 + ' ' + w * .8 + ' ' + w + ' 4" fill="#b01518" stroke="#f0c050" stroke-width="1.6"/>'
      + '<circle cx="' + w / 2 + '" cy="' + w * .46 + '" r="' + w * .17 + '" fill="#f3c552"/><text x="' + w / 2 + '" y="' + w * 1.2 + '" font-size="' + w * .42 + '" text-anchor="middle" fill="#ffd667" font-family="KaiTi,SimSun,serif" font-weight="700">吉</text></g>';
  }
  function ingot(x, y, k) {
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + k + ')"><path d="M0 0Q6 34 20 36H70Q84 34 90 0Q74 14 45 14T0 0z" fill="#e0a22a"/><ellipse cx="45" cy="8" rx="24" ry="14" fill="#ffd566"/><path d="M10 14Q14 32 24 33" stroke="#fff2b8" stroke-width="3" fill="none" opacity=".7"/></g>';
  }
  function cnyLeft() {
    var s = cloud(4, 246, 1, '#e2ad3b') + cloud(120, 256, .85, '#c7462f')
      + '<path d="M22 300Q46 236 92 206T168 128M92 206Q84 164 104 136M128 180Q170 182 196 160M58 240Q40 220 36 192" stroke="#6b4030" stroke-width="7" fill="none" stroke-linecap="round"/>';
    [[168, 126, 1], [104, 134, .9], [196, 158, .95], [36, 190, .85], [92, 204, .8], [140, 156, 1], [62, 236, .75], [150, 180, .7], [94, 168, .7], [182, 138, .6]].forEach(function (f) {
      s += '<g transform="translate(' + f[0] + ' ' + f[1] + ') scale(' + f[2] + ')">';
      for (var i = 0; i < 5; i++) s += '<circle cx="' + (9 * Math.sin(i * 1.2566)).toFixed(1) + '" cy="' + (-9 * Math.cos(i * 1.2566)).toFixed(1) + '" r="7.5" fill="' + (i % 2 ? '#ff9fb2' : '#ff86a0') + '"/>';
      s += '<circle r="4.5" fill="#ffe08a"/></g>';
    });
    return s;
  }
  function cnyRight() {
    var s = cloud(0, 250, .9, '#c7462f') + envelope(52, 176, -14, 58) + envelope(150, 158, 12, 62) + envelope(102, 162, -1, 62) + ingot(20, 254, 1) + ingot(134, 254, 1) + ingot(78, 262, 1.05);
    [[46, 292], [122, 296], [206, 293], [178, 297]].forEach(function (c) { s += '<ellipse cx="' + c[0] + '" cy="' + c[1] + '" rx="13" ry="6" fill="#f3c552" stroke="#b57a16"/><rect x="' + (c[0] - 3) + '" y="' + (c[1] - 2) + '" width="6" height="4" fill="#b57a16"/>'; });
    return s;
  }

  function khun(x, n, len, cls) {           // ช่อดอกคูน (ราชพฤกษ์) ห้อยลงมา
    var s = '<g class="sw ' + cls + '"><path d="M' + x + ' -12V' + len + '" stroke="#7c9a3c" stroke-width="2"/>';
    for (var i = 0; i < n; i++) {
      var q = i / n, y = 4 + q * len, r = 15 * (1 - q * .72), side = i % 2 ? 1 : -1, cx = x + side * r * (.75 + (i * 7 % 5) / 12);
      s += '<path d="M' + x + ' ' + (y - 5) + 'L' + cx.toFixed(1) + ' ' + y.toFixed(1) + '" stroke="#9bb04a" stroke-width="1"/>';
      for (var j = 0; j < 5; j++) s += '<ellipse cx="' + (cx + r * .42 * Math.cos(j * 1.2566 + i)).toFixed(1) + '" cy="' + (y + r * .42 * Math.sin(j * 1.2566 + i)).toFixed(1) + '" rx="' + (r * .42).toFixed(1) + '" ry="' + (r * .36).toFixed(1) + '" fill="' + ['#ffd52e', '#ffc61a', '#ffe15c'][(i + j) % 3] + '"/>';
      s += '<circle cx="' + cx.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + (r * .14).toFixed(1) + '" fill="#c98a12"/>';
    }
    return s + '</g>';
  }
  function skLeft() {                        // ขันน้ำลอยดอกไม้
    var s = '<ellipse cx="120" cy="282" rx="58" ry="9" fill="#000" opacity=".16"/><path d="M78 258H162L172 280H68z" fill="#b9862a"/><path d="M78 258H162l3 7H75z" fill="#e2b44d"/>'
      + '<path d="M28 176Q34 262 120 262T212 176z" fill="#d9a63c"/><path d="M150 176H212Q206 262 120 262Q152 246 150 176z" fill="#a87420" opacity=".55"/><path d="M42 192Q54 240 88 252" stroke="#fff3c4" stroke-width="5" fill="none" stroke-linecap="round" opacity=".75"/>'
      + '<path d="M36 206Q120 236 204 206" stroke="#8a5d16" stroke-width="2" fill="none"/><path d="M46 218l12 12 12-6 12 14 12-8 14 12 12-10 14 10 12-12 14 6 10-14 14 6 10-14" stroke="#8a5d16" stroke-width="2" fill="none" opacity=".7"/>'
      + '<ellipse cx="120" cy="176" rx="94" ry="21" fill="#f0c865"/><ellipse cx="120" cy="177" rx="84" ry="16.5" fill="#3aa6e6"/><path d="M52 176q18-7 34 0t34 0 34 0 32-2" stroke="#d6f1ff" stroke-width="2" fill="none"/>';
    [[86, 172, '#ff8fb5'], [122, 180, '#fff'], [156, 171, '#ffd52e'], [106, 166, '#fff'], [140, 166, '#ff8fb5']].forEach(function (f) {
      for (var i = 0; i < 5; i++) s += '<ellipse cx="' + (f[0] + 8 * Math.cos(i * 1.2566)).toFixed(1) + '" cy="' + (f[1] + 4.6 * Math.sin(i * 1.2566)).toFixed(1) + '" rx="6.4" ry="4.2" fill="' + f[2] + '"/>';
      s += '<ellipse cx="' + f[0] + '" cy="' + f[1] + '" rx="3" ry="2.2" fill="#f2a81d"/>';
    });
    [[60, 138, 7], [96, 112, 9], [138, 126, 6], [172, 104, 8], [194, 140, 6], [120, 86, 6]].forEach(function (d, i) {
      s += '<path class="tw t' + (1 + i % 3) + '" d="M' + d[0] + ' ' + (d[1] - d[2] * 1.7) + 'q' + d[2] * 1.5 + ' ' + d[2] * 1.9 + ' 0 ' + d[2] * 2.7 + 'q-' + d[2] * 1.5 + ' -' + d[2] * .8 + ' 0 -' + d[2] * 2.7 + 'z" fill="#66c6f7"/>';
    });
    return s;
  }
  function skRight() {                       // เจดีย์ทรายกับธงกระดาษ
    function flag(x, y, h, c) { return '<path d="M' + x + ' ' + y + 'v-' + h + '" stroke="#8b6a45" stroke-width="2.4"/><path d="M' + x + ' ' + (y - h) + 'l28 9-28 11z" fill="' + c + '"/>'; }
    var s = flag(120, 120, 62, '#ff6f91') + flag(70, 210, 56, '#35b3e8') + flag(172, 210, 58, '#ffc61a') + flag(34, 262, 44, '#5cc27a') + flag(202, 262, 46, '#b07be0')
      + '<path d="M2 288Q30 256 62 246H178Q212 256 238 288z" fill="#d9b277"/><path d="M42 252Q52 214 80 202H160Q188 214 198 252z" fill="#e4c08a"/><path d="M74 206Q82 172 98 160H142Q158 172 166 206z" fill="#edcd9b"/><path d="M96 164Q112 144 120 112Q128 144 144 164z" fill="#f4d9ad"/>'
      + '<path d="M128 140q6 14 16 24-2-4 22 42 28 14 32 46 28 12 40 36H170q-6-30-18-40-4-26-14-42-4-14-10-66z" fill="#8a5f2c" opacity=".16"/>';
    for (var i = 0; i < 7; i++) s += '<circle cx="' + (62 + i * 19.5) + '" cy="250" r="5" fill="' + ['#fff', '#ffd52e', '#ff8fb5'][i % 3] + '"/>';
    for (i = 0; i < 5; i++) s += '<circle cx="' + (86 + i * 17) + '" cy="205" r="4.4" fill="' + ['#ffd52e', '#fff', '#ff8fb5'][i % 3] + '"/>';
    return s;
  }

  function pumpkin(x, y, k, face) {          // y = พื้น
    var s = '<g transform="translate(' + x + ' ' + y + ') scale(' + k + ')"><ellipse cx="0" cy="0" rx="58" ry="7" fill="#000" opacity=".25"/><path d="M-4-76q-2-16 10-24l8 5q-8 8-7 20z" fill="#5a7a34"/>'
      + '<ellipse cx="-34" cy="-38" rx="26" ry="36" fill="#d9660f"/><ellipse cx="34" cy="-38" rx="26" ry="36" fill="#c65a0b"/><ellipse cx="-16" cy="-38" rx="26" ry="40" fill="#ee7a18"/><ellipse cx="17" cy="-38" rx="26" ry="40" fill="#e06d12"/><ellipse cx="0" cy="-38" rx="20" ry="41" fill="#f98a24"/>';
    if (face) s += '<g fill="#3a1604"><path d="M-32-42l12-18 12 18zM8-42l12-18 12 18zM-5-34l5-9 5 9z"/><path d="M-38-28l12 6 7-6 8 8 11-7 11 7 8-8 7 6 12-6Q28 2 0 2T-38-28z"/></g>'
      + '<g fill="#ffd24a" class="tw"><path d="M-29-44l9-13 9 13zM11-44l9-13 9 13z"/><path d="M-31-22l6 2 7-5 7 7 11-6 11 6 7-7 7 5 6-2Q22-2 0-2T-31-22z"/></g>';
    return s + '</g>';
  }
  function hwLeft() { return '<ellipse cx="110" cy="290" rx="120" ry="14" fill="#2b2140"/>' + pumpkin(178, 284, .72, false) + pumpkin(84, 290, 1.25, true) + pumpkin(190, 294, .5, true); }
  function hwRight() {
    return '<ellipse cx="130" cy="290" rx="120" ry="14" fill="#2b2140"/><path d="M196 288V214Q194 190 214 168M196 224Q180 200 160 192M200 206Q224 200 234 182M176 200q-4-12-16-18" stroke="#3a2c4e" stroke-width="8" fill="none" stroke-linecap="round"/>'
      + '<path d="M20 290V212Q20 176 58 176T96 212V290z" fill="#6f7686"/><path d="M80 184q16 10 16 28v78H84v-78q0-18-4-28z" fill="#000" opacity=".2"/><text x="57" y="232" font-size="26" font-weight="700" font-family="Georgia,serif" text-anchor="middle" fill="#353a47">RIP</text><path d="M36 246l10 8-4 10 12 8" stroke="#353a47" stroke-width="2" fill="none"/>'
      + '<g class="bob"><path d="M104 258V170Q106 128 142 128T180 170V258l-13-11-12 12-13-12-13 12-12-12z" fill="#eef0fb"/><path d="M160 134q20 10 20 36v88l-13-11V170q0-24-7-36z" fill="#9aa0c8" opacity=".4"/><ellipse cx="131" cy="166" rx="5.5" ry="8" fill="#241b36"/><ellipse cx="154" cy="166" rx="5.5" ry="8" fill="#241b36"/><ellipse cx="142" cy="186" rx="6" ry="8.5" fill="#241b36"/></g>' + pumpkin(120, 294, .5, true);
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
  function spider() {
    return '<g class="bob"><path d="M96 60V178" stroke="#b9b4cc" stroke-width="1.2"/><g stroke="#6d5a8c" stroke-width="2.4" fill="none" stroke-linecap="round"><path d="M88 186q-14-12-20 2M86 191q-16-4-20 10M88 196q-10 2-12 14M104 186q14-12 20 2M106 191q16-4 20 10M104 196q10 2 12 14"/></g><circle cx="96" cy="194" r="12" fill="#4a3a66"/><circle cx="96" cy="181" r="7" fill="#5b487c"/><circle cx="93.5" cy="180" r="1.6" fill="#ffb020"/><circle cx="98.5" cy="180" r="1.6" fill="#ffb020"/></g>';
  }

  /* ---------------- ข้อมูลแต่ละธีม ---------------- */
  var T = {
    xmas:      { l: tree, r: santa, tint: ['#b3202a', '#14693e'], ink: ['#ffe2a0', '#a11d24'], msg: function () { return '<b>Merry Christmas</b><span>สุขสันต์วันคริสต์มาส</span>'; } },
    newyear:   { l: nyLeft, r: nyRight, tint: ['#2348a8', '#b98a24'], ink: ['#ffe2a0', '#1d3f8f'], msg: nyMsg },
    cny:       { l: cnyLeft, r: cnyRight, tint: ['#c4201c', '#c4201c'], ink: ['#ffd667', '#b01518'], msg: function () { return '<b>新年快乐</b><span>สุขสันต์วันตรุษจีน เฮง เฮง เฮง</span>'; } },
    songkran:  { l: skLeft, r: skRight, tint: ['#1c8fd6', '#d9a80f'], ink: ['#bfe9ff', '#0f5f96'], msg: function () { return '<b>สุขสันต์วันสงกรานต์</b><span>สบายดีปีใหม่ลาว</span><span>หยุดสงกรานต์ 13–15 เม.ย.<br>ปีใหม่ลาว 14–16 เม.ย.</span>'; } },
    halloween: { l: hwLeft, r: hwRight, tint: ['#5b2a91', '#c4570c'], ink: ['#ffb45c', '#5b2a91'], msg: function () { return '<b>Happy Halloween</b>'; } }
  };
  function nyMsg() {
    var y = year(), left = Date.UTC(y, 0, 1) - 7 * 3600e3 - Date.now();
    if (left <= 0) return '<b>Happy New Year</b><span>สวัสดีปีใหม่ ' + y + '</span>';
    var s = Math.floor(left / 1000), d = Math.floor(s / 86400), p = function (n) { return ('0' + n).slice(-2); };
    return '<span>นับถอยหลังสู่ปี ' + y + '</span><i>' + (d ? d + ' วัน ' : '') + p(Math.floor(s / 3600) % 24) + ':' + p(Math.floor(s / 60) % 60) + ':' + p(s % 60) + '</i>';
  }

  function isLight() { return document.documentElement.getAttribute('data-theme') === 'light'; }
  function svg(inner, vb, st) { return '<svg aria-hidden="true" viewBox="' + vb + '" style="' + st + '">' + inner + '</svg>'; }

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
  function buildScene() {
    var z = W < 900 ? 1 : Math.max(.6, Math.min(2, W / 1920)), small = W < 900, t = T[cur];
    gut = Math.max(0, (W - 1352 * z) / 2);
    var sw = small ? Math.min(120, W * .28) : Math.max(90, Math.min(340, gut - 12)), sh = sw * 1.25;
    if (sh > H * .5) { sh = H * .5; sw = sh / 1.25; }
    var x = small ? 0 : Math.max(4, (gut - sw) / 2), pos = 'bottom:0;width:' + sw + 'px;height:' + sh + 'px;';
    var h = '<div class="fst-tint" style="opacity:' + (isLight() ? .5 : 1) + ';background:radial-gradient(' + W * .45 + 'px ' + H * .7 + 'px at 0 100%,' + t.tint[0] + '3d,transparent),radial-gradient(' + W * .45 + 'px ' + H * .7 + 'px at 100% 100%,' + t.tint[1] + '3d,transparent),radial-gradient(' + W * .7 + 'px ' + H * .35 + 'px at 50% 0,' + t.tint[0] + '24,transparent)"></div>';
    if (cur === 'xmas' || cur === 'newyear' || cur === 'songkran') h += strand(cur);
    var hw = small ? 56 : Math.min(200, Math.max(70, gut)), hang = 'top:0;width:' + hw + 'px;height:' + hw * 1.4 + 'px;';
    if (cur === 'cny') {
      var lan = lantern(56, 26, .95) + lantern(150, 92, .8, 's2');
      h += svg(lan, '0 0 200 280', 'left:0;' + hang) + svg(lan, '0 0 200 280', 'right:0;transform:scaleX(1);' + hang);
    } else if (cur === 'songkran') {
      var kh = khun(30, 14, 150, '') + khun(82, 17, 200, 's2') + khun(136, 12, 120, '');
      h += svg(kh, '0 0 200 280', 'left:0;' + hang) + svg(kh, '0 0 200 280', 'right:0;transform:scaleX(-1);' + hang);
    } else if (cur === 'halloween') {
      h += svg(web() + spider(), '0 0 200 280', 'left:0;' + hang) + svg(web(), '0 0 200 280', 'right:0;transform:scaleX(-1);' + hang);
    }
    if (cur === 'xmas' && !small) {
      var g0 = gut + 'px', g1 = (W - gut) + 'px', mk = 'linear-gradient(90deg,#000 0,#000 calc(' + g0 + ' - 30px),rgba(0,0,0,.16) ' + g0 + ',rgba(0,0,0,.16) ' + g1 + ',#000 calc(' + g1 + ' + 30px),#000)';
      h += '<div style="position:absolute;left:0;top:0;width:100%;height:100%;-webkit-mask-image:' + mk + ';mask-image:' + mk + '">'   // ผ่านช่วงตัวหนังสือแบบจาง ๆ
        + '<div class="fst-fly" style="position:absolute;left:0;top:' + Math.round(H * .24) + 'px;--x0:-320px;--x1:' + (W + 60) + 'px">' + svg(sleigh(), '0 -16 280 80', 'left:0;top:0;width:' + Math.round(sw * 1.1) + 'px;height:' + Math.round(sw * .32) + 'px') + '</div></div>';
    }
    if (cur === 'songkran') {
      var wv = function (y, a, c, o) { var p = 'M0 ' + y, i; for (i = 0; i < W + 240; i += 120) p += 'q30 -' + a + ' 60 0t60 0'; return '<path d="' + p + 'V60H0z" fill="' + c + '" opacity="' + o + '"/>'; };
      h += svg(wv(22, 16, '#2a97da', .35) + wv(34, 12, '#56bdf0', .4), '0 0 ' + W + ' 50', 'left:0;bottom:0;width:' + W + 'px;height:50px');
    }
    h += svg(t.l(), '0 0 240 300', 'left:' + x + 'px;' + pos) + svg(t.r(), '0 0 240 300', 'right:' + x + 'px;' + pos);
    if (!small && gut > 130) h += '<div class="fst-msg" id="fstMsg" style="width:' + gut + 'px;bottom:' + (sh + 8) + 'px;font-size:' + Math.max(12, Math.min(20, gut / 13)).toFixed(1) + 'px;color:' + t.ink[isLight() ? 1 : 0] + '">' + t.msg() + '</div>';
    bg.innerHTML = h;
    bg.appendChild(cvB);
  }

  /* ---------------- ละอองที่ลอย (หิมะ กลีบดอก พลุ ค้างคาว) ---------------- */
  var P = [], F = [], R = Math.random;
  function seed() {
    P = []; F = [];
    var den = Math.min(1.4, W * H / 1.4e6);
    var n = Math.round({ xmas: 130, newyear: 36, cny: 34, songkran: 34, halloween: 0 }[cur] * den);
    for (var i = 0; i < n; i++) P.push({ x: R() * W, y: R() * H, k: R(), s: R() * 6.28, r: R() * 6.28, front: i % 5 === 0 });
    if (cur === 'halloween') for (i = 0; i < (W < 900 ? 4 : 8); i++) P.push({ x: R() * W, y: H * (.08 + R() * .5), k: R(), s: R() * 6.28, bat: 1, front: false });
  }
  function flake(c, r) {                     // เกล็ดหิมะ 6 แฉก
    c.beginPath();
    for (var i = 0; i < 6; i++) {
      var a = i * Math.PI / 3, x = Math.cos(a), y = Math.sin(a), b = a + .5, d = a - .5;
      c.moveTo(0, 0); c.lineTo(r * x, r * y);
      c.moveTo(r * .55 * x, r * .55 * y); c.lineTo(r * .55 * x + r * .34 * Math.cos(b), r * .55 * y + r * .34 * Math.sin(b));
      c.moveTo(r * .55 * x, r * .55 * y); c.lineTo(r * .55 * x + r * .34 * Math.cos(d), r * .55 * y + r * .34 * Math.sin(d));
    }
    c.stroke();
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
      var sp = cur === 'xmas' ? 16 + p.k * 34 : 14 + p.k * 24;
      p.y += sp * dt; p.x += Math.sin(now * .6 + p.s) * 11 * dt + 4 * dt; p.r += (p.k - .5) * dt;
      if (p.y > H + 14) { p.y = -14; p.x = R() * W; } if (p.x > W + 14) p.x = -14;
      c.translate(p.x, p.y);
      c.globalAlpha = p.front ? .28 : (.4 + p.k * .5) * (p.x > gut && p.x < W - gut ? .55 : 1);   // จางลงในช่วงที่มีตัวหนังสือ
      if (cur === 'xmas') {
        c.fillStyle = c.strokeStyle = light ? '#7fa9d6' : '#f3f8ff';
        if (p.k > .62) { c.rotate(p.r); c.lineWidth = 1.1; flake(c, 4 + (p.k - .62) * 13); }
        else { c.beginPath(); c.arc(0, 0, 1 + p.k * 2.8, 0, 6.3); c.fill(); }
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
  function works(dt, light) {                // พลุ — เบา ๆ ในพื้นที่ว่างสองข้าง
    nextFw -= dt;
    if (nextFw <= 0 || (still && !F.length)) {
      nextFw = 1.3 + R() * 1.6;
      var side = R() < .5, g = Math.max(gut, W * .12), hue = [44, 212, 0, 30, 195][Math.floor(R() * 5)];
      var f = { x: side ? R() * g : W - R() * g, y: H * (.1 + R() * .34), t: 0, hue: hue, w: hue === 0, n: 26, r: Math.min(95, g * .5) * (.6 + R() * .5) };
      F.push(f); if (still) f.t = .7;
    }
    for (var i = F.length - 1; i >= 0; i--) {
      var o = F[i]; if (!still) o.t += dt;
      if (o.t > 2.2) { F.splice(i, 1); continue; }
      var e = 1 - Math.pow(1 - Math.min(1, o.t / 1.4), 3), a = Math.max(0, 1 - o.t / 2.2), g2 = 14 * o.t * o.t;
      cxB.lineWidth = 1.8; cxB.lineCap = 'round';
      for (var ring = 1; ring >= .5; ring -= .5) for (var j = 0; j < o.n; j++) {
        var an = j * 6.2832 / o.n + ring, q = o.r * ring * e, q0 = q * .8, cs = Math.cos(an), sn = Math.sin(an);
        cxB.globalAlpha = a * .85; cxB.strokeStyle = 'hsl(' + o.hue + ',' + (o.w ? 0 : 92) + '%,' + (light ? 48 : o.w ? 92 : 68) + '%)';
        cxB.beginPath(); cxB.moveTo(o.x + q0 * cs, o.y + q0 * sn + g2 * .7); cxB.lineTo(o.x + q * cs, o.y + q * sn + g2); cxB.stroke();
      }
    }
    cxB.globalAlpha = 1;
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
      if (cur !== 'off' && ms.some(function (m) { return m.attributeName === 'data-theme'; })) buildScene();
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
