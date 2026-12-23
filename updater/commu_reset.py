#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
ปุ่ม "Reset Commu" แยกเครื่องจักร — ส่วนที่ใช้ร่วมกันระหว่างบอทกับ prisoft_guard.py
----------------------------------------------------------------------------------
เส้นทางคำสั่ง:
  ปุ่มบนเว็บ -> เปิดบอท (t.me/<bot>?start=rc_SPD) หรือพิมพ์ /reset SPD ในกลุ่ม
  -> บอทเช็คสิทธิ์ + ให้กดยืนยัน -> .prisoft_request.json -> prisoft_guard.py รีเซต Prisoft
  -> เฝ้าดูว่าค่าของ "เครื่องนั้น" กลับมาจริงไหม แล้วแจ้งผล

ทำไมไม่ให้เว็บสั่งตรง: เว็บเป็น public ใครเปิดก็ได้ สิทธิ์จึงต้องเช็คที่ฝั่ง Telegram

ข้อจำกัด: ตอนนี้รีเซตได้แค่โปรแกรม Prisoft ซึ่งใช้ร่วมกันทุกเครื่อง
ถ้าตัวแปลง RS485 ที่หน้างานค้าง ต้องตัดไฟที่ตู้ (หรือติดรีเลย์สั่งผ่านเครือข่ายเพิ่ม)
"""
import datetime
import telegram_alert as TA

# key ต้องตรงกับ MACHINES ใน ith-hub.js
MACHINES = {
    "SPD":     ("Spreader (SPD)", ("RCV_DE_", "RCV_NDE_", "DCV_DE_", "DCV_NDE_")),
    "TRIPPER": ("Tripper car", ("DCV_TC_", "BEND_", "TAKE_UP_")),
    "BWE2":    ("BWE2", ("BWE2_",)),
    "CR1":     ("Crusher 1 (CR1)", ("CR1_",)),
}
STALE_SEC    = 20 * 60      # เกณฑ์ COMMU ERROR เดียวกับหน้าเว็บ
COOLDOWN_SEC = 10 * 60      # เพิ่งรีเซตไปไม่เกินเท่านี้ -> ไม่รีเซตซ้ำ รอผลก่อน
WATCH_SEC    = 15 * 60      # รอค่ากลับมานานเท่านี้ก่อนสรุปว่าไม่สำเร็จ
CONFIRM_SEC  = 10 * 60      # ปุ่มยืนยันใช้ได้นานเท่านี้


def name(key):
    return MACHINES[key][0]


def last_seen(key, data):
    """เวลา (epoch) ของค่าล่าสุดที่อ่านได้จริงของเครื่องนี้ / 0 ถ้าไม่มี"""
    newest = 0.0
    for cards in ((data or {}).get("groups") or {}).values():
        for it in cards:
            if it.get("value") is None or not str(it.get("tag", "")).startswith(MACHINES[key][1]):
                continue
            try:
                newest = max(newest, datetime.datetime.fromisoformat(it["seen"]).timestamp())
            except Exception:
                pass
    return newest


def allowed(cfg, chat, user):
    """สั่งได้เมื่อ: แชทลงทะเบียนไว้ / ผู้ใช้ลงทะเบียนไว้ / ผู้ใช้เป็นสมาชิกกลุ่มที่ลงทะเบียนไว้"""
    ids = [int(c) for c in (cfg.get("chat_ids") or [])]
    if chat is not None and int(chat) in ids:
        return True
    if user is None:
        return False
    if int(user) in ids:
        return True
    for gid in ids:
        if gid >= 0:
            continue
        r = TA.call(cfg, "getChatMember", {"chat_id": gid, "user_id": int(user)})
        m = (r or {}).get("result") or {}
        if m.get("status") in ("creator", "administrator", "member") \
                or (m.get("status") == "restricted" and m.get("is_member")):
            return True
    return False
