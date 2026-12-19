"""복습 교과서 UI 검사 — 실제 Chromium(390×844, 1280×900)에서 주요 기능을 눌러 본다.

    python3 projects/textbook/tests/run_ui_test.py
"""
import json
import os
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
SHOTS = os.path.abspath(os.path.join(ROOT, "..", "..", "downloads", "textbook"))
TMP = os.path.abspath(os.path.join(ROOT, "..", "..", "tmp"))
os.makedirs(SHOTS, exist_ok=True)
os.makedirs(TMP, exist_ok=True)
PORT = 8781


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def make_photo():
    path = os.path.join(TMP, "test_exam_paper.jpg")
    img = Image.new("RGB", (900, 1200), (252, 250, 244))
    d = ImageDraw.Draw(img)
    d.rectangle([40, 40, 860, 1160], outline=(60, 90, 110), width=4)
    d.text((70, 70), "4-2 Math Test  (sample)", fill=(30, 40, 50))
    for i in range(12):
        y = 140 + i * 80
        d.line([(70, y), (830, y)], fill=(200, 205, 210), width=2)
        d.text((80, y - 34), f"{i+1}. 3/7 + 2/7 = ?", fill=(40, 50, 60))
    d.text((70, 1100), "score: 65 / 100", fill=(160, 60, 50))
    img.save(path, "JPEG", quality=90)
    return path


def main():
    handler = partial(Quiet, directory=ROOT)
    httpd = ThreadingHTTPServer(("127.0.0.1", PORT), handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    base = f"http://127.0.0.1:{PORT}/"
    photo = make_photo()
    errors = []
    checks = []

    def ok(name, cond, extra=""):
        checks.append((name, bool(cond), extra))
        print(("PASS " if cond else "FAIL ") + name + ((" — " + extra) if extra and not cond else ""))

    with sync_playwright() as p:
        browser = p.chromium.launch()
        ctx = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2,
                                  is_mobile=True, has_touch=True, accept_downloads=True, locale="ko-KR")
        page = ctx.new_page()
        page.on("console", lambda m: errors.append(f"console.{m.type}: {m.text}") if m.type == "error" else None)
        page.on("pageerror", lambda e: errors.append(f"pageerror: {e}"))

        page.goto(base, wait_until="networkidle")
        page.wait_for_selector(".unit-card")

        # ── 5-1 (기본 학기) ─────────────────────────────
        ok("기본 학기 5-1 · 학기 선택 3개", page.locator("#semesterTabs .sem-btn").count() == 3 and "5-1" in page.inner_text("#semesterTabs .sem-btn.is-on"))
        ok("5-1 단원 카드 27개", page.locator(".unit-card").count() == 27, f"count={page.locator('.unit-card').count()}")
        ok("5-1 과목 탭 6개(전체+5과목)", page.locator("#subjectTabs .subj-btn").count() == 6)
        ok("5-1 상단 진행 표시", "/27" in page.inner_text("#headStatus"))
        ok("학기 이름 표시", "5학년 1학기" in page.inner_text("#brandSub") and "5학년 1학기" in page.title())
        page.screenshot(path=os.path.join(SHOTS, "01_units_390.png"), full_page=True)

        # 과목 e-book 링크 (국어=국정→에듀넷, 수학=천재교과서→T셀파)
        page.click('[data-subject="korean"]')
        page.wait_for_timeout(150)
        ok("5-1 국어 8단원", page.locator(".unit-card").count() == 8)
        ok("국어 교과서 e북 링크(에듀넷)", page.locator("#subjectInfo .ebook-btn").get_attribute("href") == "https://webdt.edunet.net/")
        page.click('[data-subject="math"]')
        page.wait_for_timeout(150)
        ok("수학 교과서 e북 링크(천재교과서)", page.locator("#subjectInfo .ebook-btn").get_attribute("href") == "https://text.tsherpa.co.kr/")
        ok("수학 6단원", page.locator(".unit-card").count() == 6)

        # 5-1 상세: 연계도서 + 빈칸 가리기 + 용어 풀기
        page.click('[data-subject="korean"]')
        page.wait_for_timeout(150)
        page.click('.unit-card[data-unit="51-korean-1"] .unit-name')
        page.wait_for_selector("#sheet:not([hidden])")
        page.wait_for_timeout(350)
        ok("5-1 상세 제목", page.inner_text("#sheetTitle") == "대화를 나누어요")
        ok("5-1 상세 연계도서 1권(교과서 수록)", page.locator("#linkedBooks .book-item").count() == 1 and "교과서 수록" in page.inner_text("#linkedBooks"))
        ok("5-1 상세 교과서 e북 링크", page.locator("#sheet .ebook-btn").get_attribute("href") == "https://webdt.edunet.net/")
        page.check("#blankMode")
        page.wait_for_timeout(200)
        ok("5-1 빈칸 가리기", page.locator(".blank.masked").count() >= 5, f"masked={page.locator('.blank.masked').count()}")
        term_btn = page.locator(".term-reveal").first
        ok("5-1 용어 정답 보기 버튼", term_btn.count() == 1)
        term_btn.click()
        page.wait_for_timeout(100)
        ok("5-1 용어 뜻 펼침", page.locator(".term-reveal").count() >= 0 and page.locator(".masked-term").count() < page.locator(".term-item").count())
        page.screenshot(path=os.path.join(SHOTS, "04b_detail_51_390.png"))
        page.uncheck("#blankMode")
        page.wait_for_timeout(150)
        page.click("button[data-close-sheet]")
        page.wait_for_timeout(200)

        # 연계도서 검색
        page.fill("#searchInput", "수선된 아이")
        page.wait_for_timeout(350)
        ok("연계도서 제목으로 검색", page.locator(".unit-card").count() == 1 and "대화를 나누어요" in page.inner_text("#unitList"))
        page.fill("#searchInput", "")
        page.wait_for_timeout(300)

        # 5-2 확인
        page.click('[data-semester="5-2"]')
        page.wait_for_timeout(400)
        ok("5-2 단원 카드 27개", page.locator(".unit-card").count() == 27, f"count={page.locator('.unit-card').count()}")
        ok("5-2 전환 후 과목 전체로", page.locator("#subjectTabs .subj-btn.is-on").inner_text().find("전체") >= 0)
        page.click('[data-subject="english"]')
        page.wait_for_timeout(150)
        ok("5-2 영어 6단원", page.locator(".unit-card").count() == 6)
        page.click('.unit-card[data-unit="52-english-7"] .unit-name')
        page.wait_for_selector("#sheet:not([hidden])")
        page.wait_for_timeout(300)
        ok("5-2 영어 상세", "I Went to the Beach" in page.inner_text("#sheetTitle"))
        page.click("button[data-close-sheet]")
        page.wait_for_timeout(150)
        page.click('[data-tab="more"]')
        page.wait_for_timeout(300)
        ok("5-2 교과서 e북 과목 카드 5개", page.locator("#ebookLinks .ebook-card").count() == 5)
        more_txt = page.inner_text("#page-more")
        ok("최신 e북 바로가기 링크 반영", all(t in more_txt for t in ["에듀넷 디지털교과서", "천재교과서 e북", "아이스크림 e북", "동아출판 e북"]))
        ok("5-2 교과서 안내 천재(정용재)", "정용재" in page.inner_text("#guideInfo") and "김태은" in page.inner_text("#guideInfo"))
        page.screenshot(path=os.path.join(SHOTS, "10c_more_52_390.png"), full_page=True)
        page.click('[data-tab="units"]')
        page.wait_for_timeout(150)

        # 4-2로 바꿔 기존 저장·진도 호환 확인
        page.click('[data-semester="4-2"]')
        page.wait_for_timeout(400)
        cards = page.locator(".unit-card").count()
        ok("4-2 단원 카드 41개 표시", cards == 41, f"count={cards}")
        ok("4-2 상단 진행 표시", "41" in page.inner_text("#headStatus"))
        page.screenshot(path=os.path.join(SHOTS, "01c_units_42_390.png"), full_page=True)

        # 과목 필터
        page.click('[data-subject="math"]')
        page.wait_for_timeout(200)
        n_math = page.locator(".unit-card").count()
        ok("수학 필터 6단원", n_math == 6, f"count={n_math}")
        badge = page.inner_text("#subjectInfo")
        ok("수학 출판사 배지", "천재교과서" in badge and "박만구" in badge, badge[:120])
        page.screenshot(path=os.path.join(SHOTS, "02_math_390.png"))

        # 사용법 시트
        page.click("#btnGuide")
        page.wait_for_timeout(350)
        ok("사용법 시트 열림", page.locator("#guideSheet").is_visible())
        page.screenshot(path=os.path.join(SHOTS, "02b_guide_390.png"))
        page.click("button[data-close-guide]")
        page.wait_for_timeout(250)
        ok("사용법 시트 닫힘", page.locator("#guideSheet").is_hidden())

        # 상태 바꾸기 (select) — 카드가 열리지 않아야 함
        page.select_option('select[data-status-for="math-1"]', "today")
        page.wait_for_timeout(300)
        ok("select로 오늘 진도 표시", page.locator('.unit-card.s-today[data-unit="math-1"]').count() == 1)
        ok("select 클릭은 상세를 열지 않음", page.locator("#sheet").is_hidden())
        page.select_option('select[data-status-for="math-2"]', "review")
        page.wait_for_timeout(250)

        # 오늘 진도 탭
        page.click('[data-tab="today"]')
        page.wait_for_timeout(300)
        today_txt = page.inner_text("#todayBody")
        ok("오늘 탭에 수학 1단원", "분수의 덧셈과 뺄셈" in today_txt, today_txt[:120])
        ok("복습 중 목록에 2단원", "삼각형" in today_txt)
        page.screenshot(path=os.path.join(SHOTS, "03_today_390.png"))

        # 새로고침 후 유지
        page.reload(wait_until="networkidle")
        page.click('[data-tab="units"]')
        page.wait_for_selector(".unit-card")
        ok("새로고침 후 선택한 학기(4-2) 유지", page.locator("#semesterTabs .sem-btn.is-on").inner_text().find("4-2") >= 0)
        ok("새로고침 후 오늘 진도 유지", page.locator('.unit-card.s-today[data-unit="math-1"]').count() == 1)

        # 상세 열기
        page.click('.unit-card[data-unit="math-1"] .unit-name')
        page.wait_for_selector("#sheet:not([hidden])")
        page.wait_for_timeout(450)
        ok("상세 제목", page.inner_text("#sheetTitle") == "분수의 덧셈과 뺄셈")
        page.screenshot(path=os.path.join(SHOTS, "04_detail_390.png"), full_page=False)

        # 빈칸 가리기
        page.check("#blankMode")
        page.wait_for_timeout(250)
        masked = page.locator(".blank.masked").count()
        ok("빈칸 가리기 켜면 가려진 칸 있음", masked > 0, f"masked={masked}")
        page.screenshot(path=os.path.join(SHOTS, "05_blanks_390.png"))
        page.locator(".blank.masked").first.click()
        page.wait_for_timeout(150)
        ok("가려진 칸 하나 눌러 펼침", page.locator(".blank.masked").count() == masked - 1)
        page.click('[data-blank-all="show"]')
        ok("모두 보기", page.locator(".blank.masked").count() == 0)

        # 학습노트
        page.fill("#noteArea", "받아내림에서 자연수 1을 분수로 바꾸는 것을 자꾸 잊음.")
        page.wait_for_timeout(900)
        note_status = page.inner_text("#noteStatus")
        ok("노트 저장 표시", "저장됨" in note_status, note_status)

        # 단원평가 + 사진
        page.click("#btnAddAttempt")
        page.fill("#afScore", "65")
        page.fill("#afMemo", "3번 받아내림 문제 틀림. 다시 풀기.")
        page.set_input_files("#afPhoto", photo)
        page.wait_for_selector("#afThumbs .thumb img", timeout=10000)
        page.wait_for_timeout(400)
        shot_len = page.evaluate("document.querySelector('#afThumbs img').src.length")
        ok("사진이 줄어 저장됨", shot_len > 1000 and shot_len < 300000, f"dataURL chars={shot_len}")
        page.screenshot(path=os.path.join(SHOTS, "06_attempt_form_390.png"))
        page.click("#afSave")
        page.wait_for_timeout(500)
        atxt = page.inner_text("#attemptList")
        ok("평가 기록 저장", "65점" in atxt and "받아내림" in atxt, atxt[:120])
        ok("사진 썸네일 표시", page.locator("#attemptList .thumb img").count() == 1)
        page.screenshot(path=os.path.join(SHOTS, "07_attempt_saved_390.png"))

        # 사진 확대
        page.click("#attemptList .thumb-open")
        page.wait_for_timeout(200)
        ok("사진 확대 열림", page.locator("#lightbox").is_visible())
        page.screenshot(path=os.path.join(SHOTS, "08_lightbox_390.png"))
        page.keyboard.press("Escape")
        page.wait_for_timeout(150)
        ok("확대 닫힘", page.locator("#lightbox").is_hidden())

        # 닫고 노트 유지 확인
        page.click("button[data-close-sheet]")
        page.wait_for_timeout(250)
        page.click('.unit-card[data-unit="math-1"] .unit-name')
        page.wait_for_selector("#sheet:not([hidden])")
        page.wait_for_timeout(400)
        ok("노트 유지", "받아내림" in page.input_value("#noteArea"))
        page.click("button[data-close-sheet]")
        page.wait_for_timeout(200)

        # 별표
        page.click('[data-star="science-2"]')
        page.wait_for_timeout(250)
        ok("별표 켜짐", page.locator('[data-star="science-2"].on').count() >= 1)

        # 약한 단원
        page.click('[data-tab="weak"]')
        page.wait_for_timeout(300)
        wtxt = page.inner_text("#weakBody")
        ok("약한 단원에 65점 단원", "분수의 덧셈과 뺄셈" in wtxt, wtxt[:160])
        ok("약한 단원에 별표 단원", "생물과 환경" in wtxt)
        page.screenshot(path=os.path.join(SHOTS, "09_weak_390.png"))
        page.click('[data-wfilter="star"]')
        page.wait_for_timeout(200)
        ok("별표 필터", "생물과 환경" in page.inner_text("#weakBody") and "분수의 덧셈과 뺄셈" not in page.inner_text("#weakBody"))

        # 바로가기·백업
        page.click('[data-tab="more"]')
        page.wait_for_timeout(300)
        more = page.inner_text("#page-more")
        ok("바로가기 링크 3곳", all(t in more for t in ["에듀넷", "EBS AI 단추", "천재교과서 e북"]))
        ok("통계 숫자", page.inner_text("#statScore") == "1" and page.inner_text("#statPhoto") == "1")
        page.screenshot(path=os.path.join(SHOTS, "10_more_390.png"))
        page.locator("#statDone").scroll_into_view_if_needed()
        page.wait_for_timeout(300)
        page.screenshot(path=os.path.join(SHOTS, "10b_more_stats_390.png"))

        with page.expect_download() as dl:
            page.click("#btnExport")
        download = dl.value
        out = os.path.join(TMP, "backup_test.json")
        download.save_as(out)
        data = json.load(open(out, encoding="utf-8"))
        ok("백업 JSON 앱 태그", data.get("app") == "textbook")
        ok("백업에 학기 선택 저장", data["state"]["prefs"].get("semester") == "4-2")
        ok("백업에 평가 기록", data["state"]["units"]["math-1"]["attempts"][0]["score"] == 65)
        ok("백업에 사진", len(data["state"]["units"]["math-1"]["attempts"][0]["photos"]) == 1)
        ok("백업에 노트", "받아내림" in data["state"]["units"]["math-1"]["note"])

        # 사진 없는 백업
        page.uncheck("#exportPhotos")
        with page.expect_download() as dl2:
            page.click("#btnExport")
        out2 = os.path.join(TMP, "backup_nophoto.json")
        dl2.value.save_as(out2)
        data2 = json.load(open(out2, encoding="utf-8"))
        ok("사진 제외 백업", data2["state"]["units"]["math-1"]["attempts"][0]["photos"] == [])

        # 기록 지우기 → 백업 가져오기
        page.click("#btnReset")
        page.wait_for_timeout(250)
        ok("지우기 확인창", page.locator("#confirmBox").is_visible())
        page.click("#confirmOk")
        page.wait_for_timeout(350)
        ok("지운 뒤 평가 0건", page.inner_text("#statScore") == "0")
        page.set_input_files("#importFile", out)
        page.wait_for_timeout(350)
        ok("가져오기 확인창", page.locator("#confirmBox").is_visible())
        page.click("#confirmOk")
        page.wait_for_timeout(500)
        ok("가져온 뒤 평가 1건", page.inner_text("#statScore") == "1", page.inner_text("#statScore"))
        ok("가져온 뒤 사진 1장", page.inner_text("#statPhoto") == "1", page.inner_text("#statPhoto"))
        page.click('[data-tab="units"]')
        page.wait_for_timeout(250)
        ok("가져온 상태 반영", page.locator('.unit-card.s-today[data-unit="math-1"]').count() == 1)

        # 검색
        page.click('[data-tab="units"]')
        page.wait_for_timeout(200)
        page.fill("#searchInput", "대각선")
        page.wait_for_timeout(350)
        n_search = page.locator(".unit-card").count()
        ok("개념 검색으로 단원 찾기", n_search >= 1 and "다각형" in page.inner_text("#unitList"), f"n={n_search}")
        page.fill("#searchInput", "")
        page.wait_for_timeout(300)

        # 학기별 진도 분리 저장 (5-1에 표시 → 4-2 갔다가 돌아와도 유지)
        page.click('[data-tab="units"]')
        page.wait_for_timeout(150)
        page.click('[data-semester="5-1"]')
        page.wait_for_timeout(300)
        page.select_option('select[data-status-for="51-math-1"]', "done")
        page.wait_for_timeout(250)
        page.click('[data-semester="4-2"]')
        page.wait_for_timeout(300)
        hs42 = page.inner_text("#headStatus").replace("\n", "").replace(" ", "")
        ok("4-2에는 5-1 완료가 안 섞임", "1/41" not in hs42 and "/41" in hs42, hs42)
        page.click('[data-semester="5-1"]')
        page.wait_for_timeout(300)
        hs51 = page.inner_text("#headStatus").replace("\n", "").replace(" ", "")
        ok("5-1 학기별 진도 유지", page.locator('.unit-card.s-done[data-unit="51-math-1"]').count() == 1 and "1/27" in hs51, hs51)
        page.select_option('select[data-status-for="51-math-1"]', "todo")
        page.wait_for_timeout(200)

        # 예전 버전(textbook-4-2)이 저장해 둔 localStorage와 그대로 호환되는지
        octx = browser.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True, locale="ko-KR")
        old_state = {
            "app": "textbook-4-2", "version": 1, "updatedAt": "2026-12-18T12:00:00.000Z",
            "prefs": {"blankMode": False},
            "units": {"math-1": {"status": "done", "star": True, "note": "예전 4-2 메모",
                                 "attempts": [{"id": "a1", "score": 92, "date": "2026-12-17", "memo": "예전 오답", "photos": [], "addedAt": "2026-12-17T10:00:00.000Z"}]}}
        }
        octx.add_init_script("localStorage.setItem('textbook42.state.v1', %s);" % json.dumps(json.dumps(old_state, ensure_ascii=False)))
        opage = octx.new_page()
        oerr = []
        opage.on("console", lambda m: oerr.append(m.text) if m.type == "error" else None)
        opage.on("pageerror", lambda e: oerr.append(str(e)))
        opage.goto(base + "#units", wait_until="networkidle")
        opage.wait_for_selector(".unit-card")
        opage.wait_for_timeout(300)
        ok("예전 저장소: 기본 5-1 표시", "5-1" in opage.inner_text("#semesterTabs .sem-btn.is-on"))
        opage.click('[data-semester="4-2"]')
        opage.wait_for_timeout(350)
        ok("예전 4-2 진도·점수 그대로", opage.locator('.unit-card.s-done[data-unit="math-1"]').count() == 1 and "92점" in opage.inner_text('.unit-card[data-unit="math-1"]'))
        ok("예전 4-2 진행 숫자", "1/41" in opage.inner_text("#headStatus").replace("\n", "").replace(" ", ""))
        opage.click('.unit-card[data-unit="math-1"] .unit-name')
        opage.wait_for_selector("#sheet:not([hidden])")
        opage.wait_for_timeout(300)
        ok("예전 4-2 노트·오답 메모 유지", "예전 4-2 메모" in opage.input_value("#noteArea") and "예전 오답" in opage.inner_text("#attemptList"))
        ok("예전 저장소 오류 없음", not oerr, "; ".join(oerr))
        octx.close()

        # 데스크톱
        dctx = browser.new_context(viewport={"width": 1280, "height": 900}, accept_downloads=True)
        dpage = dctx.new_page()
        dpage.on("console", lambda m: errors.append(f"desktop console.{m.type}: {m.text}") if m.type == "error" else None)
        dpage.on("pageerror", lambda e: errors.append(f"desktop pageerror: {e}"))
        dpage.goto(base, wait_until="networkidle")
        dpage.wait_for_selector(".unit-card")
        dpage.click('[data-semester="4-2"]')
        dpage.wait_for_timeout(350)
        dpage.screenshot(path=os.path.join(SHOTS, "11_units_desktop.png"), full_page=True)
        ok("데스크톱 4-2 41단원", dpage.locator(".unit-card").count() == 41, dpage.locator(".unit-card").count())
        cols = dpage.evaluate("getComputedStyle(document.querySelector('.unit-grid')).gridTemplateColumns")
        ok("데스크톱 다단 그리드", len(cols.split()) >= 2, cols)
        dpage.click('.unit-card[data-unit="korean-1"] .unit-name')
        dpage.wait_for_selector("#sheet:not([hidden])")
        dpage.wait_for_timeout(450)
        dpage.screenshot(path=os.path.join(SHOTS, "12_detail_desktop.png"))
        dpage.click("button[data-close-sheet]")

        browser.close()

    # 결과
    failed = [c for c in checks if not c[1]]
    print(f"\n{len(checks) - len(failed)}/{len(checks)} checks passed")
    print("screenshots:", SHOTS)
    if errors:
        print("\nCONSOLE ERRORS:")
        for e in errors:
            print(" -", e)
    else:
        print("console errors: 0")
    httpd.shutdown()
    if failed or errors:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
