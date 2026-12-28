"""
Uses the finished page the way a person would, with real typing, clicks and drags.

    npm run build && npm run preview
    python3 check/like_a_user.py http://localhost:4173

Needs Python Playwright and Chrome. "Today" is fixed at 27 December 2026.
"""
import re
import sys

from playwright.sync_api import sync_playwright

BASE = sys.argv[1].rstrip("/")
AXE = sys.argv[2] if len(sys.argv) > 2 else None
Q = "/?today=2026-12-27"
passed = failed = 0


def check(name, ok, got=""):
    global passed, failed
    passed, failed = passed + bool(ok), failed + (not ok)
    print(("ok    " if ok else "FAIL  ") + name + ("" if ok else f"  -> {got}"))


def says(pg):
    return pg.inner_text("#answer").replace("\u00a0", " ").replace("\n", " ")


def todo(pg):
    return pg.inner_text(".todo").replace("\u00a0", " ")


def run(p, size, name):
    print(f"\n{name}, {size[0]} by {size[1]}")
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome")
    c = b.new_context(viewport={"width": size[0], "height": size[1]}, has_touch=size[0] < 700, accept_downloads=True)
    pg = c.new_page()
    errors, asked = [], []
    pg.on("pageerror", lambda e: errors.append(str(e)))
    pg.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    pg.on("request", lambda r: asked.append(r.url + (r.post_data or "")))
    pg.goto(BASE + Q)
    pg.wait_for_function("window.ready === true")
    check("opens on a made-up card with the answer first", "7 days too soon" in says(pg), says(pg))

    pg.click(".sample .main")
    check("starts an empty card and puts the cursor in the birthday box", pg.evaluate("document.activeElement.id") == "born")
    check("asks the question when empty", says(pg) == "Is it too soon?", says(pg))
    pg.keyboard.type("140926", delay=20)
    pg.keyboard.press("Enter")
    check("reads six digits as a date", pg.input_value("#born") == "14/09/26", pg.input_value("#born"))
    check("says it back with the weekday", pg.inner_text("#echo-born") == "Mon 14 Sep 2026", pg.inner_text("#echo-born"))
    check("Enter moves to the next box", pg.evaluate("document.activeElement.id") == "date-birth")
    seen = []
    pg.expose_function("noteAnswer", lambda t: seen.append(t))
    pg.evaluate("new MutationObserver(()=>noteAnswer(document.getElementById('answer').textContent)).observe(document.getElementById('answer'),{childList:true,subtree:true,characterData:true})")
    for text in ("14.9.26", "19/10/2026", "5-12-26"):
        pg.keyboard.type(text, delay=20)
        pg.keyboard.press("Enter")
    check("a four-digit year never flashes a wrong answer", not any("one date first" in t for t in seen), seen)
    check("finds the early visit", "The 6-week visit was 7 days too soon." in says(pg), says(pg))
    check("gives the first allowed day before anything is planned", "Saturday 2 January" in says(pg), says(pg))
    pg.keyboard.type("281226")
    check("checks the planned day", "Tomorrow is too soon as well." in says(pg), says(pg))
    check("names the one day that works for all of it", "Saturday 2 January or later: all 5 vaccines" in todo(pg), todo(pg))
    check("writes two questions for the nurse", pg.locator(".slip li").count() == 2)
    check("quotes the page each rule came from", "page 284" in pg.inner_text(".slip") and "page 280" in pg.inner_text(".slip"))

    ring = pg.locator(".dot.plan-soon")
    ring.scroll_into_view_if_needed()
    pg.wait_for_timeout(900)
    box = ring.bounding_box()
    line = pg.evaluate("document.querySelector('.row[data-state=planned] .pins').getBoundingClientRect().left")
    y = box["y"] + box["height"] / 2
    pg.mouse.move(box["x"] + box["width"] / 2, y)
    pg.mouse.down()
    pg.mouse.move(line - 30, y, steps=6)
    pg.mouse.move(line + 2, y, steps=8)
    pg.mouse.up()
    check("dragging the ring to the line says yes", "Saturday 2 January is fine." in says(pg), says(pg))
    check("the date box follows the ring", pg.input_value("#date-w14") == "02/01/27", pg.input_value("#date-w14"))
    pg.locator(".dot[role=slider]").first.focus()
    pg.keyboard.press("ArrowLeft")
    check("one arrow key back is too soon again", "Friday 1 January is too soon as well." in says(pg), says(pg))

    edit = pg.locator(".row", has=pg.locator("#date-w6")).locator(".edit")
    edit.click()
    pg.fill("#date-PCV1", "26/10/26")
    pg.keyboard.press("Tab")
    check("one vaccine can have its own date", "OPV 1, Penta 1, Rota 1 and fIPV 1 were 7 days too soon." in says(pg).replace("\u00a0", " "), says(pg))
    edit.click()

    pg.fill("#date-w10", "31/06/26")
    pg.keyboard.press("Tab")
    check("refuses a date that does not exist", "Type day, month, year" in pg.inner_text("#echo-w10"), pg.inner_text("#echo-w10"))
    pg.fill("#date-w10", "05/10/26")
    pg.keyboard.press("Tab")
    check("asks for a second look at an impossible order", says(pg) == "Check one date first.", says(pg))
    pg.fill("#date-w10", "05/12/26")
    pg.keyboard.press("Tab")

    pg.click('.langs [lang="hi"]')
    check("Hindi keeps the dates", pg.input_value("#date-w6") == "19/10/26" and "दिन जल्दी" in says(pg), says(pg))
    check("Hindi slip carries the English too", pg.locator(".q-en").count() >= 1)
    pg.click('.langs [lang="kn"]')
    check("Kannada keeps the dates", pg.input_value("#date-w6") == "19/10/26" and "ಬೇಗ" in says(pg), says(pg))
    pg.click('.langs [lang="en"]')

    with pg.expect_download() as d:
        pg.get_by_role("button", name="Save as a picture").click()
    path = d.value.path()
    check("saves the slip as a picture", open(path, "rb").read(8) == b"\x89PNG\r\n\x1a\n")
    with pg.expect_file_chooser() as f:
        pg.click(".photo button")
    f.value.set_files(path)
    pg.wait_for_selector(".pane img")
    check("shows a photo beside the card", pg.evaluate("new Promise(r=>{const i=document.querySelector('.pane img');i.complete?r(i.naturalWidth):i.onload=()=>r(i.naturalWidth)})") > 0)
    pg.get_by_role("button", name="Remove").click()
    check("removes it again", pg.locator(".pane").count() == 0)

    pg.emulate_media(media="print")
    check("prints only the slip", not pg.is_visible(".check") and not pg.is_visible(".why") and pg.is_visible(".slip-paper"))
    pg.emulate_media(media="screen")

    host = re.sub(r"^https?://", "", BASE)
    away = [u for u in asked if host not in u and not u.startswith(("blob:", "data:"))]
    check("asks no other website for anything", not away, away[:3])
    leaked = [u for u in asked if any(x in u for x in ("191026", "19/10/26", "2026-10-19", "140926"))]
    check("sends no typed date anywhere", not leaked, leaked[:3])

    if AXE:
        pg.add_script_tag(path=AXE)
        bad = pg.evaluate("axe.run(document,{runOnly:['wcag2a','wcag2aa','wcag21aa','best-practice']}).then(r=>r.violations.map(v=>v.id+': '+v.nodes.slice(0,2).map(n=>n.target+' '+(n.any[0]?.message||'')).join(' | ')))")
        check("no accessibility faults found by axe", not bad, bad)

    try:
        pg.evaluate("navigator.serviceWorker.ready.then(()=>1)")
        pg.reload()
        pg.wait_for_function("window.ready === true")
        c.set_offline(True)
        pg.goto(BASE + Q)
        pg.wait_for_function("window.ready === true", timeout=8000)
        pg.click('.langs [lang="hi"]')
        fonts = pg.evaluate("document.fonts.load(\"700 20px 'Anek Deva'\",'क').then(f=>f.length)")
        check("opens without internet, Hindi letters included", "7 दिन" in says(pg) and fonts == 1, says(pg))
        c.set_offline(False)
    except Exception as e:  # noqa: BLE001
        check("opens without internet", False, str(e)[:200])

    check("no errors on the page", not [e for e in errors if "ERR_INTERNET" not in e], errors[:3])
    b.close()


def widths(p):
    print("\nNothing sticks out sideways")
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome")
    for w in (320, 360, 390, 600, 768, 1024, 1081, 1280, 1440, 1920):
        for lang in ("en", "hi", "kn"):
            pg = b.new_page(viewport={"width": w, "height": 800})
            pg.goto(f"{BASE}{Q}&lang={lang}")
            pg.wait_for_function("window.ready === true")
            over = pg.evaluate("document.documentElement.scrollWidth - innerWidth")
            if over > 0:
                check(f"{w} {lang}", False, over)
            pg.close()
    check("30 widths and languages", True)
    b.close()


with sync_playwright() as p:
    run(p, (1440, 900), "Laptop")
    run(p, (390, 844), "Phone")
    widths(p)
print(f"\n{passed} passed, {failed} failed")
sys.exit(1 if failed else 0)
