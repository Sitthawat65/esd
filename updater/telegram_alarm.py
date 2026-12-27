#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
แจ้งเตือนอุณหภูมิเข้า Telegram แบบเดียวกับหน้า Dashboard
--------------------------------------------------------
เลียนแบบพฤติกรรมของ temp-alert.js บนหน้าเว็บให้มากที่สุดเท่าที่ Telegram ทำได้:

  * มีจุด >= 80 C  -> ส่งข้อความพร้อมปุ่ม "รับทราบ (Acknowledge)"
  * ยังไม่กดรับทราบ -> ส่งซ้ำทุก nag_minutes นาที (แทนเสียงที่ดังไม่หยุดบนหน้าเว็บ
                       เพราะบอทสั่งให้มือถือส่งเสียงยาวไม่ได้ ได้แค่ 1 เสียงต่อ 1 ข้อความ)
  * กดรับทราบแล้ว   -> เงียบ แล้วถ้ายังร้อนอยู่จะเตือนใหม่อีกครั้งใน repeat_minutes นาที
  * เย็นลงต่ำกว่าเกณฑ์ -> ส่งข้อความ "กลับสู่ปกติ" แล้วล้างสถานะ (ร้อนอีกจะเตือนทันที)

ใครกดรับทราบ ระบบจะแก้ข้อความเดิมให้เห็นว่าใครกดตอนกี่โมง — เหมือนหน้าเว็บที่กดแล้วป๊อปอัปหาย

การรับ "ปุ่มถูกกด" ทำได้ 2 ทาง:
  1. ตัวอัปเดตทุก 5 นาทีจะเช็คให้เอง  (ไม่ต้องติดตั้งอะไรเพิ่ม แต่กดแล้วรอถึง 5 นาที)
  2. เปิด telegram_listener.py ค้างไว้ -> กดแล้วตอบสนองทันที (แนะนำ)

สถานะเก็บใน .telegram_alarm_state.json (gitignore ไว้)
"""
import json, sys, time, pathlib, datetime

try:
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    sys.stderr.reconfigure(encoding="utf-8", errors="replace")
except Exception:
    pass

HERE  = pathlib.Path(__file__).resolve().parent
STATE = HERE / ".telegram_alarm_state.json"
TZ = datetime.timezone(datetime.timedelta(hours=7))

import commu_reset as CR
import telegram_alert as TA          # ใช้ config / label / read_temps / call ร่วมกัน

FAULTY = TA.FAULTY
LISTENER_FRESH = 120                 # ถ้า listener หายใจภายในกี่วินาที ให้ถือว่ายังทำงานอยู่


# ------------------------------------------------------------------ สถานะ
def load():
    try:
        return json.loads(STATE.read_text(encoding="utf-8"))
    except Exception:
        return {}


def save(st):
    try:
        STATE.write_text(json.dumps(st, ensure_ascii=False, indent=2), encoding="utf-8")
    except Exception as e:
        print(f"(alarm) เขียนสถานะไม่ได้: {e}")


def listener_alive(st):
    return (time.time() - st.get("listener_seen", 0)) < LISTENER_FRESH


# ------------------------------------------------------------------ ข้อความ
def hhmm(ts=None):
    return datetime.datetime.fromtimestamp(ts or time.time(), TZ).strftime("%H:%M")


def dmyhm(ts):
    return datetime.datetime.fromtimestamp(ts, TZ).strftime("%d/%m/%Y %H:%M")


def lr(tag):
    """ชื่อจุดสำหรับข้อความแจ้งเตือน ใช้ L/R ให้ตรงกับตารางบนแผนภาพ"""
    return TA.label(tag).replace("(ซ้าย)", "(L)").replace("(ขวา)", "(R)")


def alarm_text(cfg, hot, st, nag_no):
    thr = cfg["threshold"]
    lines = [f"🚨 อุณหภูมิเกิน {thr}°C — ต้องกดรับทราบ",
             f"เวลา {hhmm()} น. · จุดที่เกิน {len(hot)} จุด"]
    if nag_no > 1:
        since = hhmm(st.get("started"))
        lines.append(f"⏰ เตือนครั้งที่ {nag_no} · ค้างมาตั้งแต่ {since} น.")
    lines.append("")
    for tag, v in sorted(hot, key=lambda x: -x[1]):
        warn = "  ⚠️ ค่าผิดปกติ ตรวจเซนเซอร์" if v >= FAULTY else ""
        lines.append(f"• {lr(tag)}\n   {v:.1f} °C{warn}")
    lines += ["", "🔧 ให้ทีมงานเข้าเช็คระบบ",
              "", f"เตือนซ้ำทุก {cfg.get('nag_minutes', 2)} นาที จนกว่าจะกดรับทราบ",
              cfg["dashboard_url"]]
    return "\n".join(lines)


ACK_MARKUP = {"inline_keyboard": [[{"text": "✅ รับทราบ (Acknowledge)", "callback_data": "ack"}]]}


def save_chat_ids(cfg, ids):
    """บันทึกรายชื่อแชทปลายทางลง config (ทั้งภาพและการแจ้งเตือนอ่านจากที่เดียวกัน)"""
    cfg["chat_ids"] = ids
    try:
        TA.save_config(cfg)
        print(f"(alarm) ปลายทางตอนนี้ {len(ids)} แชท: {ids}")
    except Exception as e:
        print(f"(alarm) บันทึก config ไม่ได้: {type(e).__name__} {e}")


def send_msg(cfg, chat, text, markup=None):
    body = {"chat_id": chat, "text": text[:4000], "disable_web_page_preview": True}
    if markup:
        body["reply_markup"] = markup
    r = TA.call(cfg, "sendMessage", body)
    if r and r.get("ok"):
        return r["result"]["message_id"]
    return None


def broadcast(cfg, text, markup=None):
    out = {}
    for chat in cfg.get("chat_ids") or []:
        mid = send_msg(cfg, chat, text, markup)
        if mid:
            out[str(chat)] = mid
    return out


# ------------------------------------------------------------------ ตรรกะหลัก
def pump(cfg, st, hot, now=None):
    """ตัดสินใจว่าถึงเวลาส่ง/ส่งซ้ำหรือยัง — เรียกได้ทั้งจากตัวอัปเดตและจาก listener"""
    now = now or time.time()
    nag = float(cfg.get("nag_minutes", 2)) * 60
    repeat = float(cfg.get("repeat_minutes", 15)) * 60

    if not hot:
        if st.get("active"):
            names = ", ".join(lr(t) for t, _ in st.get("points", []))
            broadcast(cfg, f"✅ อุณหภูมิกลับสู่ปกติแล้ว (ต่ำกว่า {cfg['threshold']:.0f}°C)\n{names}\n"
                           f"เวลา {hhmm(now)} น.")
            st.clear()
        return st

    st["points"] = [[t, v] for t, v in hot]

    if not st.get("active"):                       # เพิ่งข้ามเกณฑ์ -> เตือนครั้งแรก
        st.update(active=True, acked=False, started=now, nag_no=0, acked_at=0, acked_by="")

    if st.get("acked"):
        # รับทราบแล้ว: เงียบไว้ก่อน ครบ repeat_minutes แล้วยังร้อนอยู่ค่อยปลุกใหม่
        if now - st.get("acked_at", 0) < repeat:
            return st
        st.update(acked=False, nag_no=0, acked_by="")

    if st.get("last_sent") and now - st["last_sent"] < nag:
        return st                                   # ยังไม่ถึงรอบเตือนซ้ำ

    st["nag_no"] = st.get("nag_no", 0) + 1
    msgs = broadcast(cfg, alarm_text(cfg, hot, st, st["nag_no"]), ACK_MARKUP)
    if msgs:
        st["messages"] = msgs                       # จำไว้เพื่อแก้ข้อความตอนกดรับทราบ
        st["last_sent"] = now
    return st


def acknowledge(cfg, st, who, now=None):
    """มีคนกดปุ่มรับทราบ — เงียบเสียง แล้วแก้ข้อความเดิมให้เห็นว่าใครกด"""
    now = now or time.time()
    if not st.get("active"):
        # ไม่มีเหตุการณ์จริงค้างอยู่ — ถ้าเป็นข้อความตัวอย่าง ก็แก้ให้เห็นว่ากดแล้ว
        nag = cfg.get("nag_minutes", 2)
        rpt = int(float(cfg.get("repeat_minutes", 15)))
        for chat, mid in (st.pop("demo_messages", None) or {}).items():
            TA.call(cfg, "editMessageText", {
                "chat_id": int(chat), "message_id": mid,
                "text": ("🧪 ตัวอย่างการแจ้งเตือน — ทดสอบสำเร็จ\n\n"
                         f"✅ รับทราบแล้วโดย {who}\nเวลา {hhmm(now)} น.\n\n"
                         f"ของจริงจะทำงานแบบนี้: เตือนซ้ำทุก {nag} นาทีจนกว่าจะกดปุ่มนี้ "
                         f"แล้วเงียบไป {rpt} นาที ก่อนเตือนอีกครั้งถ้ายังร้อนอยู่"),
                "disable_web_page_preview": True})
        return st
    st.update(acked=True, acked_at=now, acked_by=who)
    repeat = int(float(cfg.get("repeat_minutes", 15)))
    note = (f"\n\n✅ รับทราบแล้วโดย {who}\n"
            f"เวลา {hhmm(now)} น. · ถ้ายังร้อนอยู่จะเตือนอีกครั้งใน {repeat} นาที")
    for chat, mid in (st.get("messages") or {}).items():
        base = alarm_text(cfg, [(t, v) for t, v in st.get("points", [])], st, st.get("nag_no", 1))
        TA.call(cfg, "editMessageText", {
            "chat_id": int(chat), "message_id": mid,
            "text": (base + note)[:4000], "disable_web_page_preview": True,
        })
    return st


def status_text(cfg):
    temps, updated = TA.read_temps()
    if not temps:
        return "ยังไม่มีข้อมูลอุณหภูมิ"
    thr = float(cfg["threshold"])
    hot = sorted([(t, v) for t, v in temps.items() if v >= thr], key=lambda x: -x[1])
    top = sorted(temps.items(), key=lambda kv: -kv[1])[:5]
    try:
        t = datetime.datetime.fromisoformat(updated).strftime("%d/%m/%Y %H:%M")
    except Exception:
        t = updated
    lines = [("🚨 มีจุดเกินเกณฑ์" if hot else "✅ ทุกจุดปกติ") + f" · เกณฑ์ {thr:.0f}°C",
             f"ข้อมูล ณ {t} น. · {len(temps)} จุด", ""]
    lines += [f"{'🔴' if v >= thr else '•'} {lr(tg)}  {v:.1f}°C" for tg, v in top]
    p = TA.paused()
    if p:
        lines += ["", f"🛠 หยุดส่งแจ้งเตือนอัตโนมัติอยู่ ตั้งแต่ {dmyhm(p['since'])} น. โดย {p.get('who')}"]
    lines += ["", cfg["dashboard_url"]]
    return "\n".join(lines)


def handle_update(cfg, st, upd):
    """ประมวลผล 1 อัปเดตจาก Telegram (ปุ่มถูกกด หรือคำสั่ง /status)"""
    cq = upd.get("callback_query")
    if cq:
        who = (cq.get("from") or {}).get("first_name") or "ไม่ทราบชื่อ"
        data = cq.get("data") or ""
        if data == "ack":
            acknowledge(cfg, st, who)
            TA.call(cfg, "answerCallbackQuery",
                    {"callback_query_id": cq["id"], "text": "รับทราบแล้ว ✅"})
        elif data.startswith("pg_"):
            prisoft_request(cfg, cq, who, data)
        elif data.startswith("rc_"):
            commu_callback(cfg, cq, who, data)
        else:
            TA.call(cfg, "answerCallbackQuery", {"callback_query_id": cq["id"]})
        return True

    msg = upd.get("message") or {}
    chat_obj = msg.get("chat") or {}
    chat = chat_obj.get("id")

    # กลุ่มธรรมดาถูกอัปเกรดเป็น supergroup -> chat id เปลี่ยน ต้องย้ายทะเบียนตาม
    moved = msg.get("migrate_to_chat_id")
    if chat and moved:
        ids = [c for c in (cfg.get("chat_ids") or []) if int(c) != int(chat)]
        if int(moved) not in [int(c) for c in ids]:
            ids.append(int(moved))
        save_chat_ids(cfg, ids)
        return True

    # ถูกเชิญเข้ากลุ่มโดยผู้ดูแล -> ลงทะเบียนให้เลย ไม่ต้องพิมพ์ /join
    members = msg.get("new_chat_members") or []
    if chat and any(m.get("is_bot") for m in members):
        who = (msg.get("from") or {}).get("id")
        ids = [int(c) for c in (cfg.get("chat_ids") or [])]
        if (not ids or who in ids) and int(chat) not in ids:
            ids.append(int(chat))
            save_chat_ids(cfg, ids)
            name = chat_obj.get("title") or "แชทนี้"
            send_msg(cfg, chat,
                     f"✅ เพิ่ม “{name}” เข้าระบบแล้ว\n\n"
                     f"จะได้รับภาพอุณหภูมิทุก ~5 นาที และการแจ้งเตือนเมื่อมีจุดใดเกิน "
                     f"{cfg['threshold']}°C\n\nพิมพ์ /status เพื่อดูค่าล่าสุดได้ตลอด")
            return True

    text = (msg.get("text") or "").strip()
    low = text.lower().split("@")[0]          # รองรับ /status@ชื่อบอท ที่พิมพ์ในกลุ่ม
    if not chat or not low.startswith("/"):
        return False

    if low.startswith("/status"):
        send_msg(cfg, chat, status_text(cfg))
        return True

    # ปุ่ม Reset Commu บนเว็บเปิดบอทด้วย "/start rc_SPD" · ในกลุ่มพิมพ์ "/reset SPD"
    words = text.split()
    arg = words[1].upper() if len(words) > 1 else ""
    if low.startswith("/reset") or (low.startswith("/start") and arg.startswith("RC_")):
        commu_ask(cfg, chat, (msg.get("from") or {}).get("id"), arg[3:] if arg.startswith("RC_") else arg)
        return True

    # ปุ่มแจ้งปรับปรุง Server บนเว็บเปิดบอทด้วย "/start sv_stop" หรือ "/start sv_done"
    # ในแชทพิมพ์ "/server" (หยุดปรับปรุง) หรือ "/server done" (เสร็จแล้ว)
    if low.startswith("/server") or (low.startswith("/start") and arg in ("SV_STOP", "SV_DONE")):
        server_notice(cfg, msg, "done" if arg in ("SV_DONE", "DONE") else "stop")
        return True

    if low.startswith("/prisoft"):
        if int(chat) not in [int(c) for c in (cfg.get("chat_ids") or [])]:
            send_msg(cfg, chat, "ขออภัย สั่งงาน Prisoft ได้เฉพาะแชทที่ลงทะเบียนไว้")
            return True
        send_msg(cfg, chat, "⚙️ ควบคุม Prisoft (คอม PRISOFT-SERVER)\n\n"
                            "🔄 รีเซต = ปิดโปรแกรม Prisoft แล้วเปิดใหม่ (OFF → ON)\n"
                            "🔧 PM = แจ้งว่ามีงานซ่อม/ย้ายเครื่องจักร/ดับไฟ หยุดถามจนกว่าค่าจะกลับมา",
                 PRISOFT_BUTTONS)
        return True

    if low.startswith("/join"):
        who = (msg.get("from") or {}).get("id")
        ids = [int(c) for c in (cfg.get("chat_ids") or [])]
        # ให้เฉพาะคนที่ลงทะเบียนไว้แล้วเป็นคนเพิ่มกลุ่ม กันคนอื่นลากบอทไปดูข้อมูลโรงงาน
        if ids and who not in ids:
            send_msg(cfg, chat, "ขออภัย เพิ่มกลุ่มได้เฉพาะผู้ดูแลระบบเท่านั้น")
            return True
        if int(chat) in ids:
            send_msg(cfg, chat, "แชทนี้รับข้อมูลอยู่แล้วครับ")
            return True
        ids.append(int(chat))
        save_chat_ids(cfg, ids)
        name = chat_obj.get("title") or "แชทนี้"
        send_msg(cfg, chat,
                 f"✅ เพิ่ม “{name}” เข้าระบบแล้ว\n\n"
                 f"จากนี้จะได้รับภาพอุณหภูมิทุก ~5 นาที และการแจ้งเตือนเมื่อมีจุดใด "
                 f"เกิน {cfg['threshold']}°C\n\nพิมพ์ /status เพื่อดูค่าล่าสุดได้ตลอด")
        return True

    if low.startswith("/leave"):
        ids = [int(c) for c in (cfg.get("chat_ids") or []) if int(c) != int(chat)]
        save_chat_ids(cfg, ids)
        send_msg(cfg, chat, "เอาแชทนี้ออกจากระบบแล้ว — พิมพ์ /join เพื่อเพิ่มกลับ")
        return True

    if low.startswith("/help") or low.startswith("/start"):
        send_msg(cfg, chat,
                 "คำสั่งที่ใช้ได้\n"
                 "/status — ดูอุณหภูมิล่าสุดเดี๋ยวนี้\n"
                 "/reset — Reset Commu แยกเครื่องจักร เช่น /reset SPD\n"
                 "/prisoft — ปุ่มรีเซต Prisoft / แจ้งงาน PM\n"
                 "/server — แจ้งหยุดปรับปรุง Server และหยุดส่งแจ้งเตือนทั้งหมด\n"
                 "/server done — แจ้งปรับปรุงเสร็จ และกลับมาส่งแจ้งเตือน\n"
                 "/join — ให้แชท/กลุ่มนี้เริ่มรับข้อมูล\n"
                 "/leave — เลิกรับข้อมูลในแชทนี้\n\n"
                 f"ระบบส่งภาพอุณหภูมิทุก ~5 นาที และเตือนเมื่อมีจุดใดเกิน "
                 f"{cfg['threshold']}°C โดยเตือนซ้ำทุก {cfg.get('nag_minutes', 2)} นาที "
                 f"จนกว่าจะกดปุ่มรับทราบ")
        return True
    return False


STOP_EXPIRE_SEC = 10 * 60            # คำสั่งหยุดที่ค้างนานกว่านี้ไม่ทำแล้ว
SERVER_NOTICES = {
    "stop": "🛠 หยุดปรับปรุง/พัฒนา Server ชั่วคราว",
    "done": "✅ ปรับปรุง Server เสร็จแล้ว ใช้งานได้ตามปกติ",
}


def server_notice(cfg, msg, kind, now=None):
    """stop = แจ้ง 1 ครั้งแล้วหยุดทุกข้อความที่บอทส่งเอง · done = แจ้ง 1 ครั้งแล้วกลับมาส่งตามปกติ"""
    now = now or time.time()
    chat = (msg.get("chat") or {}).get("id")
    user = msg.get("from") or {}
    if not CR.allowed(cfg, chat, user.get("id")):
        send_msg(cfg, chat, "ขออภัย คุณยังไม่มีสิทธิ์แจ้งในระบบนี้")
        return
    who = user.get("first_name") or "ไม่ทราบชื่อ"
    p = TA.paused()
    if kind == "stop":
        if p:
            send_msg(cfg, chat, f"หยุดส่งอยู่แล้วตั้งแต่ {dmyhm(p['since'])} น. โดย {p.get('who')} — ไม่แจ้งซ้ำ\n"
                                "ปรับปรุงเสร็จแล้วให้กดปุ่มสีเขียวบนเว็บ หรือพิมพ์ /server done")
            return
        if now - float(msg.get("date") or now) > STOP_EXPIRE_SEC:
            # บอทเพิ่งกลับมาทำงานแล้วเจอคำสั่งหยุดเก่าค้างอยู่ -> ไม่ทำ ไม่งั้นการเตือนจะเงียบไปโดยไม่ตั้งใจ
            send_msg(cfg, chat, "⌛ คำสั่งหยุดปรับปรุง Server หมดอายุแล้ว ถ้ายังต้องการ กรุณากดใหม่")
            return
        if not TA.set_paused({"since": now, "who": who}):
            send_msg(cfg, chat, "❌ หยุดส่งไม่สำเร็จ กรุณากดใหม่")
            return
    else:
        if not p:
            send_msg(cfg, chat, "ระบบส่งแจ้งเตือนตามปกติอยู่แล้ว ไม่ได้หยุดไว้")
            return
        if not TA.set_paused(None):
            send_msg(cfg, chat, "❌ กลับมาส่งไม่สำเร็จ ยังหยุดส่งอยู่ กรุณากดใหม่")
            return
    sent = broadcast(cfg, f"{SERVER_NOTICES[kind]}\nเวลา {hhmm(now)} น. · แจ้งโดย {who}")
    if not sent and kind == "stop":
        TA.set_paused(None)               # ไม่มีใครรู้ว่าหยุด -> ไม่หยุด
        send_msg(cfg, chat, "❌ ส่งแจ้งเตือนไม่สำเร็จ จึงยังไม่หยุดส่ง กรุณากดใหม่")
        return
    if not TA.flag_watchdog(cfg, kind == "stop"):
        send_msg(cfg, chat, "⚠️ แจ้งสถานะไปที่ตัวเฝ้าระบบบน GitHub ไม่สำเร็จ "
                 + ("อาจยังมีข้อความเตือนว่าข้อมูลหยุดอัปเดต" if kind == "stop"
                    else "ตัวเฝ้าระบบอาจยังเงียบอยู่ พิมพ์ /server แล้ว /server done เพื่อลองใหม่"))
    if str(chat) not in sent:             # สั่งจากแชทส่วนตัวที่ไม่ได้รับประกาศ -> บอกผลให้รู้
        send_msg(cfg, chat, f"ส่งแจ้งเตือนแล้ว {len(sent)} แชท · "
                 + ("หยุดส่งอัตโนมัติแล้ว" if kind == "stop" else "กลับมาส่งอัตโนมัติแล้ว"))


PRISOFT_BUTTONS = {"inline_keyboard": [
    [{"text": "🔄 รีเซต Prisoft (OFF → ON)", "callback_data": "pg_reset"}],
    [{"text": "🔧 PM / ย้ายเครื่องจักร / ดับไฟ", "callback_data": "pg_pm"}],
]}
PRISOFT_REQUEST = HERE / ".prisoft_request.json"


def prisoft_request(cfg, cq, who, action):
    """ปุ่มควบคุม Prisoft ถูกกด -> ฝากคำสั่งให้ prisoft_guard.py ทำ แล้วปลุกมันทันที"""
    chat = ((cq.get("message") or {}).get("chat") or {}).get("id")
    if chat is None or int(chat) not in [int(c) for c in (cfg.get("chat_ids") or [])]:
        TA.call(cfg, "answerCallbackQuery", {"callback_query_id": cq["id"],
                                             "text": "แชทนี้ไม่มีสิทธิ์สั่งงาน", "show_alert": True})
        return
    text = {"pg_reset": "กำลังรีเซต Prisoft… ผลจะแจ้งในแชท",
            "pg_pm": "บันทึกโหมด PM แล้ว 🔧",
            "pg_ignore": "รับทราบ ไม่ต้องทำอะไร"}.get(action, "รับคำสั่งแล้ว")
    TA.call(cfg, "answerCallbackQuery", {"callback_query_id": cq["id"], "text": text})
    queue_request(action, who, chat)


def queue_request(action, who, chat):
    """เขียนคำสั่งให้ prisoft_guard.py แล้วปลุกมัน"""
    PRISOFT_REQUEST.write_text(json.dumps({"action": action, "who": who, "ts": time.time(),
                                           "chat": chat}, ensure_ascii=False), encoding="utf-8")
    try:                                   # ไม่ต้องรอรอบ 1 นาทีของ Task Scheduler
        import subprocess, os
        exe = pathlib.Path(sys.executable)
        pyw = exe.with_name("pythonw.exe") if exe.name.lower() == "python.exe" else exe
        subprocess.Popen([str(pyw), str(HERE / "prisoft_guard.py")], cwd=str(HERE),
                         creationflags=0x08000000 if os.name == "nt" else 0, close_fds=True)
    except Exception as e:
        print(f"(alarm) ปลุก prisoft_guard ไม่ได้: {e}")


def commu_ask(cfg, chat, user, key):
    """ขอ Reset Commu -> เช็คสิทธิ์ แล้วให้กดยืนยันก่อนเสมอ"""
    if not CR.allowed(cfg, chat, user):
        send_msg(cfg, chat, "ขออภัย คุณยังไม่มีสิทธิ์สั่งในแชทนี้\n"
                            f"ให้พิมพ์ในกลุ่มที่ลงทะเบียนไว้แทน:  /reset {key or 'SPD'}")
        return
    if key not in CR.MACHINES:
        send_msg(cfg, chat, "🔄 Reset Commu — เลือกเครื่องจักร", {"inline_keyboard": [
            [{"text": CR.name(k), "callback_data": f"rc_ask:{k}"}] for k in CR.MACHINES]})
        return
    try:
        data = json.loads(TA.TEMPS_JSON.read_text(encoding="utf-8"))
    except Exception:
        data = {}
    seen = CR.last_seen(key, data)
    if seen:
        when = datetime.datetime.fromtimestamp(seen, TZ).strftime("%d/%m/%Y %H:%M") + " น."
    else:
        when = "ไม่พบ"
    state = "🟢 ยังรับค่าได้ปกติ — ไม่จำเป็นต้องรีเซต" \
        if time.time() - seen <= CR.STALE_SEC else "🔴 COMMU ERROR"
    send_msg(cfg, chat, f"🔄 Reset Commu: {CR.name(key)}\nสถานะ: {state}\nค่าล่าสุด: {when}\n\n"
                        "ระบบจะปิด/เปิดโปรแกรม Prisoft ใหม่ — ค่าของทุกเครื่องจะหยุดชั่วครู่\n"
                        "ไม่มีผลกับการเดินเครื่องจักร", {"inline_keyboard": [
        [{"text": "✅ ยืนยันรีเซต", "callback_data": f"rc_go:{key}"}],
        [{"text": "✖️ ยกเลิก", "callback_data": "rc_no"}]]})


def commu_callback(cfg, cq, who, data):
    msg = cq.get("message") or {}
    chat = (msg.get("chat") or {}).get("id")
    user = (cq.get("from") or {}).get("id")
    verb, _, key = data.partition(":")

    def answer(text, alert=False):
        TA.call(cfg, "answerCallbackQuery",
                {"callback_query_id": cq["id"], "text": text, "show_alert": alert})

    def edit(text):
        TA.call(cfg, "editMessageText", {"chat_id": chat, "message_id": msg.get("message_id"), "text": text})

    if chat is None or not CR.allowed(cfg, chat, user):
        answer("คุณไม่มีสิทธิ์สั่งงาน", True)
    elif verb == "rc_ask" and key in CR.MACHINES:
        answer("เลือกแล้ว")
        commu_ask(cfg, chat, user, key)
    elif verb == "rc_go" and key in CR.MACHINES:
        if time.time() - float(msg.get("date") or 0) > CR.CONFIRM_SEC:
            answer("ปุ่มนี้หมดอายุแล้ว กรุณาสั่งใหม่", True)
            edit("⌛ คำสั่งหมดอายุ — กดปุ่มบนเว็บหรือพิมพ์ /reset ใหม่")
            return
        answer("รับคำสั่งแล้ว ผลจะแจ้งในแชท")
        edit(f"🔄 Reset Commu {CR.name(key)} · ยืนยันโดย {who} · {hhmm()} น.")
        queue_request(f"rc_{key}", who, chat)
    elif verb == "rc_no":
        answer("ยกเลิกแล้ว")
        edit(f"✖️ ยกเลิก Reset Commu โดย {who}")
    else:
        answer("ไม่รู้จักคำสั่งนี้")


def bot_name(cfg):
    """ชื่อบอท (ไม่ใช่ความลับ) ให้ปุ่มบนเว็บเปิดแชทถูกตัว — จำไว้ ไม่ต้องถามทุกรอบ"""
    n = load().get("bot")
    if not n:
        n = ((TA.call(cfg, "getMe") or {}).get("result") or {}).get("username")
        if n:
            touch(bot=n)
    return n


def touch(**kw):
    """อ่านสถานะสดๆ แก้เฉพาะคีย์ที่ส่งมา แล้วเขียนกลับทันที

    ตัวอัปเดต (ทุก 5 นาที) กับ listener (ค้างไว้) เขียนไฟล์เดียวกัน ถ้าใครถือสถานะเก่า
    ไว้นานแล้วค่อยเขียนทับ ข้อมูลของอีกฝั่งจะหาย จึงต้องอ่าน-แก้-เขียน ให้สั้นที่สุดเสมอ
    """
    st = load()
    st.update(kw)
    save(st)
    return st


def poll_updates(cfg, timeout=0):
    """ดึงอัปเดตค้างท่อมาประมวลผล — โหลดสถานะใหม่ทุกครั้งกันเขียนทับกัน"""
    body = {"timeout": timeout, "limit": 50, "allowed_updates": ["callback_query", "message"]}
    off = load().get("offset")
    if off:
        body["offset"] = off
    r = TA.call(cfg, "getUpdates", body, timeout=timeout + 20)
    if not r or not r.get("ok"):
        return 0
    n = 0
    for upd in r.get("result", []):
        st = load()                       # สดเสมอ เผื่อตัวอัปเดตเพิ่งเขียนอะไรไว้
        st["offset"] = upd["update_id"] + 1
        try:
            if handle_update(cfg, st, upd):
                n += 1
        except Exception as e:
            print(f"(alarm) จัดการอัปเดตไม่ได้: {type(e).__name__} {e}")
        save(st)
    return n


def check_and_notify(data=None):
    """เรียกจาก update_temps.py ทุกรอบ — ออกแบบให้ไม่ทำให้ตัวเรียกพังไม่ว่าเกิดอะไรขึ้น"""
    try:
        cfg = TA.load_config()
        if not cfg or not cfg.get("enabled"):
            return
        temps, _updated = TA.read_temps(data)
        if not temps:
            return
        # ถ้าไม่ได้เปิด listener ไว้ ให้เช็คปุ่มที่ถูกกดเองตรงนี้ (เปิดไว้ = ปล่อยให้ listener ทำ)
        if not listener_alive(load()):
            poll_updates(cfg)
        if TA.paused():                   # เช็คหลังรับปุ่ม เพื่อให้ปุ่มสีเขียวปลดได้แม้ไม่มี listener
            print("(alarm) หยุดส่งชั่วคราว — กำลังปรับปรุง Server")
            return

        thr = float(cfg["threshold"])
        hot = sorted([(t, v) for t, v in temps.items() if v >= thr], key=lambda x: -x[1])
        st = load()                       # โหลดใหม่ เผื่อเพิ่งมีคนกดรับทราบระหว่างนี้
        st = pump(cfg, st, hot)
        save(st)
    except Exception as e:
        print(f"(alarm) ข้ามการแจ้งเตือน: {type(e).__name__} {e}")


if __name__ == "__main__":
    import argparse
    ap = argparse.ArgumentParser()
    ap.add_argument("--check", action="store_true", help="ตรวจ temps.json แล้วแจ้งถ้าเกิน")
    ap.add_argument("--status", action="store_true", help="พิมพ์สรุปสถานะออกจอ")
    ap.add_argument("--demo", action="store_true",
                    help="ส่งการแจ้งเตือนตัวอย่างพร้อมปุ่มรับทราบ (ไม่แตะสถานะจริง)")
    a = ap.parse_args()
    cfg = TA.load_config()
    if not cfg:
        sys.exit(1)
    if a.status:
        print(status_text(cfg))
    elif a.demo:
        temps, _ = TA.read_temps()
        top = sorted(temps.items(), key=lambda kv: -kv[1])[:2]
        fake = [(t, max(v, 81.0)) for t, v in top]
        demo_st = {"started": time.time(), "points": [[t, v] for t, v in fake]}
        send = broadcast(cfg, "🧪 ตัวอย่างการแจ้งเตือน (ไม่ใช่ของจริง)\n\n"
                         + alarm_text(cfg, fake, demo_st, 1), ACK_MARKUP)
        live = load()
        live["demo_messages"] = send          # ให้ปุ่มในข้อความตัวอย่างกดได้จริง
        save(live)
        print("ส่งตัวอย่างแล้ว:", send)
    else:
        check_and_notify()
