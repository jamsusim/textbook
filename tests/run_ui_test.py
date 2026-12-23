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
        ok("기본 학기 5-1 · 학기 선택 12개(초등 6 + 중등 6)", page.locator("#semesterTabs .sem-btn").count() == 12 and "5-1" in page.inner_text("#semesterTabs .sem-btn.is-on"))
        ok("학기 탭 초등·중등 두 묶음", page.locator("#semesterTabs .sem-group").count() == 2 and page.locator('#semesterTabs .sem-group[data-group="elem"] .sem-btn').count() == 6 and page.locator('#semesterTabs .sem-group[data-group="mid"] .sem-btn').count() == 6)
        ok("5-1 단원 카드 27개", page.locator(".unit-card").count() == 27, f"count={page.locator('.unit-card').count()}")
        ok("5-1 과목 탭 6개(전체+5과목)", page.locator("#subjectTabs .subj-btn").count() == 6)
        ok("5-1 상단 진행 표시", "/27" in page.inner_text("#headStatus"))
        ok("학기 이름 표시", "5학년 1학기" in page.inner_text("#brandSub") and "5학년 1학기" in page.title())
        page.screenshot(path=os.path.join(SHOTS, "01_units_390.png"), full_page=True)

        # 학기 탭 배치(390px: 초등 3열×2줄, 중등 3열×2줄, 화면 밖으로 넘치지 않음)
        tab_layout = page.evaluate("""() => {
          const grp = sel => {
            const bs = [...document.querySelectorAll(sel + ' .sem-btn')];
            const r = bs.map(b => b.getBoundingClientRect());
            return { n: bs.length, rows: new Set(r.map(x => Math.round(x.top))).size,
                     maxRight: Math.max(...r.map(x => x.right)), minLeft: Math.min(...r.map(x => x.left)),
                     over: bs.every(b => b.scrollWidth <= b.clientWidth + 1) };
          };
          const all = [...document.querySelectorAll('#semesterTabs .sem-btn')];
          return { n: all.length, elem: grp('.sem-group[data-group="elem"]'), mid: grp('.sem-group[data-group="mid"]'),
                   maxRight: Math.max(...all.map(b => b.getBoundingClientRect().right)),
                   minLeft: Math.min(...all.map(b => b.getBoundingClientRect().left)),
                   over: all.every(b => b.scrollWidth <= b.clientWidth + 1) };
        }""")
        ok("학기 탭 390px 초등·중등 각 3열×2줄 그리드", tab_layout["n"] == 12 and tab_layout["elem"]["rows"] == 2 and tab_layout["mid"]["rows"] == 2 and tab_layout["elem"]["n"] == 6 and tab_layout["mid"]["n"] == 6 and tab_layout["maxRight"] <= 390 and tab_layout["minLeft"] >= 0, str(tab_layout))
        ok("학기 탭 라벨 넘침 없음", tab_layout["over"] and tab_layout["elem"]["over"] and tab_layout["mid"]["over"], str(tab_layout))
        sem_order = page.evaluate("[...document.querySelectorAll('#semesterTabs .sem-btn')].map(b => b.getAttribute('data-semester'))")
        ok("학기 순서 초등 4-1→6-2, 중등 중1-1→중3-2", sem_order == ["4-1", "4-2", "5-1", "5-2", "6-1", "6-2", "m1-1", "m1-2", "m2-1", "m2-2", "m3-1", "m3-2"], str(sem_order))

        # 데이터 점검(전 학기): 단원 수·빈칸·용어·연계도서·id 고유·개인정보 없음·e북 직통 링크
        stats = page.evaluate("""() => {
          const sems = [{ id: '4-2', label: '4학년 2학기', subjects: window.CURRICULUM.subjects }].concat(window.CURRICULUM_MORE || []);
          return sems.map(sem => {
            const subs = {}; const ids = [];
            let blanks = 0, terms = 0, books = 0, linkedUnits = 0, badBook = 0, emptyField = 0;
            sem.subjects.forEach(s => {
              let u = 0, b = 0, l = 0;
              s.units.forEach(x => {
                ids.push(x.id); u++;
                terms += (x.terms || []).length;
                (x.concepts || []).forEach(c => { const m = c.match(/\\{\\{/g); b += m ? m.length : 0; });
                if (!x.title || !x.subs || !x.subs.length || !x.goals || x.goals.length !== 2 || !x.concepts || !x.concepts.length || !x.terms || !x.terms.length) emptyField++;
                (x.linkedBooks || []).forEach(k => { l++; if (!k.t || !k.tag || !k.why) badBook++; });
              });
              blanks += b; books += l;
              linkedUnits += s.units.filter(x => (x.linkedBooks || []).length).length;
              subs[s.id] = { units: u, blanks: b, books: l, ebook: s.ebook ? s.ebook.url : '' };
            });
            return { id: sem.id, label: sem.label, units: ids.length, ids, blanks, terms, books, linkedUnits, badBook, emptyField, subs };
          });
        }""")
        by_id = {s["id"]: s for s in stats}
        ok("데이터 학기 12개", sorted(by_id) == ["4-1", "4-2", "5-1", "5-2", "6-1", "6-2", "m1-1", "m1-2", "m2-1", "m2-2", "m3-1", "m3-2"], str(sorted(by_id)))
        expect_units = {"4-1": 27, "4-2": 41, "5-1": 27, "5-2": 27, "6-1": 27, "6-2": 27,
                        "m1-1": 22, "m1-2": 21, "m2-1": 18, "m2-2": 18, "m3-1": 25, "m3-2": 24}
        ok("학기별 단원 수", all(by_id[k]["units"] == v for k, v in expect_units.items()), str({k: by_id[k]["units"] for k in by_id}))
        all_ids = [i for s in stats for i in s["ids"]]
        ok("단원 id 중복 없음", len(all_ids) == len(set(all_ids)), f"{len(all_ids)} vs {len(set(all_ids))}")
        ok("4-1 id 접두어 41-", all(i.startswith("41-") for i in by_id["4-1"]["ids"]))
        ok("6-1 id 접두어 61-", all(i.startswith("61-") for i in by_id["6-1"]["ids"]))
        ok("6-2 id 접두어 62-", all(i.startswith("62-") for i in by_id["6-2"]["ids"]))
        mid_prefix = {"m1-1": "m11-", "m1-2": "m12-", "m2-1": "m21-", "m2-2": "m22-", "m3-1": "m31-", "m3-2": "m32-"}
        ok("중등 id 학기 접두어", all(all(i.startswith(p) for i in by_id[sid]["ids"]) for sid, p in mid_prefix.items()), str({k: by_id[k]["ids"][:1] for k in mid_prefix}))
        ok("신규 학기 과목별 단원 수(8/6/3/4/6)", all(
            [by_id[k]["subs"][x]["units"] for x in ("korean", "math", "social", "science", "english")] == [8, 6, 3, 4, 6]
            for k in ("4-1", "6-1", "6-2")))
        ok("신규 학기 빈칸 충분", all(by_id[k]["blanks"] >= 120 for k in ("4-1", "6-1", "6-2")), str({k: by_id[k]["blanks"] for k in by_id}))
        ok("전 학기 단원 필수 항목(목표 2개·용어·연계도서 형식)", all(s["emptyField"] == 0 and s["badBook"] == 0 for s in stats), str({s["id"]: (s["emptyField"], s["badBook"]) for s in stats}))
        ok("4-1·6-1·6-2 국·사·과 연계도서", all(
            by_id[k]["subs"][x]["books"] >= 1 for k in ("4-1", "6-1", "6-2") for x in ("korean", "social", "science")))
        ok("4-2 연계도서 35권", by_id["4-2"]["books"] == 35, str(by_id["4-2"]["books"]))
        ok("5-1·5-2 연계도서 유지", by_id["5-1"]["books"] == 33 and by_id["5-2"]["books"] == 27, f'{by_id["5-1"]["books"]}/{by_id["5-2"]["books"]}')
        direct = {
            "4-1": {"math": "math-pa-03", "social": "society-kj-03", "science": "science-le-03", "english": "english-ha-02"},
            "4-2": {"math": "math-pa-04", "social": "society-kj-04", "science": "science-le-04", "english": "english-ha-02"},
            "5-1": {"math": "math-pa-05", "social": "society-kj-05", "science": "science-jy-05", "english": "english-kt-03"},
            "5-2": {"math": "math-pa-06", "social": "society-kj-06", "science": "science-jy-06", "english": "english-kt-03"},
            "6-1": {"math": "math-pa-07", "social": "society-kj-07", "science": "science-jy-07", "english": "english-kt-04"},
            "6-2": {"math": "math-pa-08", "social": "society-kj-08", "science": "science-jy-08", "english": "english-kt-04"},
        }
        bad_ebook = []
        for sid, mp in direct.items():
            for sub, code in mp.items():
                url = by_id[sid]["subs"][sub]["ebook"]
                if url != f"https://text.tsherpa.co.kr/ele/book.html?bookcode=text-ele-{code}":
                    bad_ebook.append((sid, sub, url))
        ok("과목별 e북 직통 링크(24과목)", not bad_ebook, str(bad_ebook[:3]))
        ok("국어 6학기 e북은 에듀넷", all(by_id[k]["subs"]["korean"]["ebook"] == "https://webdt.edunet.net/" for k in ("4-1", "4-2", "5-1", "5-2", "6-1", "6-2")))
        data_txt = page.evaluate("JSON.stringify([window.CURRICULUM, window.CURRICULUM_MORE])")
        priv = ["".join(map(chr, x)) for x in ((0xC2DC, 0xC628), (0xD654, 0xC815, 0xCD08), (0xD654, 0xC815, 0xC911), (0xD654, 0xBA85), (0xACBD, 0xB3D9), (0xAE40, 0xB3C4, 0xC5F0))]
        ok("공개 데이터에 개인 식별 정보 없음", all(w not in data_txt for w in priv))
        ok("공개 저장소에 학교명·이름 없음(index·sw·앱 포함)", all(w not in page.content() for w in priv))

        # ── 국어 빈칸 강화 점검(전 학기): 개념마다 빈칸 ≥1, 짧은 낱말이 아닌 핵심 구절 ──
        korean_blanks = page.evaluate("""() => {
          const sems = [{id:'4-2', subjects: window.CURRICULUM.subjects}].concat(window.CURRICULUM_MORE || []);
          const out = {};
          sems.forEach(sem => {
            let blanks = 0, concepts = 0, zero = 0, short = 0, tooLong = 0; const lens = [];
            (sem.subjects || []).filter(s => s.id === 'korean').forEach(s => s.units.forEach(u => (u.concepts || []).forEach(c => {
              concepts++;
              const m = [...c.matchAll(/\\{\\{(.+?)\\}\\}/g)];
              if (!m.length) zero++;
              m.forEach(x => { const n = x[1].trim().length; blanks++; lens.push(n); if (n < 6) short++; if (n > 60) tooLong++; });
            })));
            out[sem.id] = { blanks, concepts, zero, short, tooLong, avg: lens.length ? Math.round(lens.reduce((a, b) => a + b, 0) / lens.length * 10) / 10 : 0 };
          });
          return out;
        }""")
        ok("국어 전 학기 개념마다 빈칸 있음", all(v["zero"] == 0 for v in korean_blanks.values()), str({k: v["zero"] for k, v in korean_blanks.items()}))
        ok("국어 빈칸은 짧은 낱말이 아니라 핵심 구절(6~60자)", all(v["short"] == 0 and v["tooLong"] == 0 for v in korean_blanks.values()), str({k: (v["short"], v["tooLong"]) for k, v in korean_blanks.items()}))
        ok("국어 빈칸 평균 길이 15자 이상(전 학기)", all(v["avg"] >= 15 for v in korean_blanks.values()), str({k: v["avg"] for k, v in korean_blanks.items()}))
        ok("4-2 국어 빈칸 80개 이상·평균 15자 이상", korean_blanks["4-2"]["blanks"] >= 80 and korean_blanks["4-2"]["avg"] >= 15, str(korean_blanks["4-2"]))
        ok("국어 빈칸 총 700개 이상", sum(v["blanks"] for v in korean_blanks.values()) >= 700, str(sum(v["blanks"] for v in korean_blanks.values())))

        # ── 영어 빈칸 점검(전 학기): 개념마다 빈칸 ≥1, 빈칸 안은 영어 표현·문법형식 ──
        english_blanks = page.evaluate("""() => {
          const sems = [{id:'4-2', subjects: window.CURRICULUM.subjects}].concat(window.CURRICULUM_MORE || []);
          const out = {};
          sems.forEach(sem => {
            let concepts = 0, noBlank = 0, blanks = 0, engBlanks = 0, krBlanks = 0; const sample = {};
            (sem.subjects || []).filter(s => s.id === 'english').forEach(s => s.units.forEach(u => (u.concepts || []).forEach(c => {
              concepts++;
              const m = [...c.matchAll(/\\{\\{(.+?)\\}\\}/g)];
              if (!m.length) noBlank++;
              m.forEach(x => { blanks++; if (/[A-Za-z]/.test(x[1])) engBlanks++; else krBlanks++; });
              if (u.id === 'english-7' && c.indexOf('{{What day is it?}}') === 0) sample.english7 = c;
              if (u.id === 'english-11' && c.indexOf('{{be동사 + -ing}}') >= 0) sample.english11 = c;
            })));
            out[sem.id] = { concepts, noBlank, blanks, engBlanks, krBlanks, sample };
          });
          return out;
        }""")
        ok("영어 전 학기 개념마다 빈칸 있음", all(v["noBlank"] == 0 for v in english_blanks.values()), str({k: v["noBlank"] for k, v in english_blanks.items()}))
        ok("영어 빈칸 안은 모두 영어(번역·한국어 힌트 가리기 없음)", all(v["krBlanks"] == 0 and v["engBlanks"] == v["blanks"] for v in english_blanks.values()), str({k: v["krBlanks"] for k, v in english_blanks.items()}))
        ok("영어 개념 547개·빈칸 1000개 이상", sum(v["concepts"] for v in english_blanks.values()) == 547 and sum(v["blanks"] for v in english_blanks.values()) >= 1000, str({k: (v["concepts"], v["blanks"]) for k, v in english_blanks.items()}))
        ok("4-2 영어: 질문·표현·문법형식이 영어로 가려짐", english_blanks["4-2"]["sample"].get("english7", "").startswith("{{What day is it?}} = 무슨 요일이니?") and "{{be동사 + -ing}}" in english_blanks["4-2"]["sample"].get("english11", ""), str(english_blanks["4-2"]["sample"])[:160])

        sw_txt = page.evaluate("fetch('sw.js').then(r => r.text())")
        ok("sw.js 캐시 버전 textbook-v11", "var CACHE = 'textbook-v11'" in sw_txt, sw_txt[:80])
        ok("sw.js에 diagrams.js 포함·v11", "'./assets/diagrams.js' + V" in sw_txt and "var V = '?v=11'" in sw_txt, sw_txt[:240])
        ok("index.html 자산 ?v=11·diagrams.js 포함", "assets/diagrams.js?v=11" in page.content() and "assets/app.js?v=11" in page.content() and "assets/styles.css?v=11" in page.content())

        all_blank_stats = page.evaluate("""() => {
          const sems = [{id:'4-2', subjects: window.CURRICULUM.subjects}].concat(window.CURRICULUM_MORE || []);
          return sems.map(sem => {
            let concepts = 0, noBlank = 0, blanks = 0;
            sem.subjects.forEach(s => s.units.forEach(u => (u.concepts || []).forEach(c => {
              concepts++;
              const m = [...c.matchAll(/\\{\\{(.+?)\\}\\}/g)];
              if (!m.length) noBlank++;
              blanks += m.length;
            })));
            return { id: sem.id, concepts, noBlank, blanks };
          });
        }""")
        ok("전 학기(12개 파일) 모든 핵심 개념에 빈칸 있음(빈칸 0개인 개념 = 0)", len(all_blank_stats) == 12 and all(v["noBlank"] == 0 for v in all_blank_stats), str({v["id"]: v["noBlank"] for v in all_blank_stats}))
        ok("전 학기 핵심 개념 2831개·빈칸 3400개 이상", sum(v["concepts"] for v in all_blank_stats) == 2831 and sum(v["blanks"] for v in all_blank_stats) >= 3400, f"{sum(v['concepts'] for v in all_blank_stats)}/{sum(v['blanks'] for v in all_blank_stats)}")

        # ── 중등 데이터 점검: 성취기준·수행평가·빈칸·용어·문항 ──
        mid_stats = page.evaluate("""() => {
          const sems = (window.CURRICULUM_MORE || []).filter(s => (s.grade || 0) >= 7);
          return sems.map(sem => {
            const subs = {}; const ids = [];
            let blanks = 0, terms = 0, units = 0, noStd = 0, badStd = 0, badAssess = 0, fewConcepts = 0, fewTerms = 0, noBlank = 0, badFields = 0, codes = 0;
            sem.subjects.forEach(s => {
              let u = 0, b = 0, su = 0;
              s.units.forEach(x => {
                ids.push(x.id); u++; terms += (x.terms || []).length;
                (x.concepts || []).forEach(c => { const m = c.match(/\\{\\{/g); b += m ? m.length : 0; });
                if (!x.title || !x.subs || !x.subs.length || !x.goals || x.goals.length !== 2 || !x.concepts || x.concepts.length < 6 || !x.terms || x.terms.length < 5) badFields++;
                if (x.concepts.length < 6) fewConcepts++;
                if (x.terms.length < 5) fewTerms++;
                if (!(x.concepts || []).some(c => c.indexOf('{{') >= 0)) noBlank++;
                if (!x.standards || !x.standards.length) noStd++;
                (x.standards || []).forEach(st => { codes++; su++; if (!/^(9|10)[국수영사과역]/.test(st.code) || !st.text || st.text.length < 8 || /[\[\]]/.test(st.text)) badStd++; });
                const a = x.assessment;
                if (!a || !a.types || a.types.length < 2 || !a.focus || a.focus.length < 12 || !a.tips || a.tips.length < 2 || !a.ratio) badAssess++;
              });
              blanks += b;
              subs[s.id] = { units: u, blanks: b, standards: su, publisher: s.publisher, author: s.author || '' };
            });
            return { id: sem.id, short: sem.short, label: sem.label, grade: sem.grade, term: sem.term, units: ids.length, ids, blanks, terms, codes, noStd, badStd, badAssess, fewConcepts, fewTerms, noBlank, badFields, subs };
          });
        }""")
        mid_by = {m["id"]: m for m in mid_stats}
        ok("중등 학기 6개(m1-1~m3-2) · grade 7~9", [m["id"] for m in mid_stats] == ["m1-1", "m1-2", "m2-1", "m2-2", "m3-1", "m3-2"] and [m["grade"] for m in mid_stats] == [7, 7, 8, 8, 9, 9])
        ok("중등 라벨 中1-1~中3-2 형식", [m["short"] for m in mid_stats] == ["중1-1", "중1-2", "중2-1", "중2-2", "중3-1", "중3-2"], str([m["short"] for m in mid_stats]))
        ok("중등 전 단원 성취기준 있음", all(m["noStd"] == 0 and m["codes"] >= m["units"] * 1 for m in mid_stats), str({m["id"]: (m["units"], m["codes"]) for m in mid_stats}))
        ok("중등 성취기준 코드·원문 형식", all(m["badStd"] == 0 for m in mid_stats), str({m["id"]: m["badStd"] for m in mid_stats}))
        ok("중등 전 단원 수행평가 포인트(유형·채점 핵심·팁·비중)", all(m["badAssess"] == 0 for m in mid_stats), str({m["id"]: m["badAssess"] for m in mid_stats}))
        ok("중등 전 단원 개념 6개 이상·용어 5개 이상·빈칸 있음", all(m["fewConcepts"] == 0 and m["fewTerms"] == 0 and m["noBlank"] == 0 and m["badFields"] == 0 for m in mid_stats), str({m["id"]: (m["fewConcepts"], m["fewTerms"], m["noBlank"], m["badFields"]) for m in mid_stats}))
        ok("중등 6학기 과목 구성", [sorted(mid_by[k]["subs"]) for k in mid_by] == [
            ["english", "korean", "math", "science", "social"], ["english", "korean", "math", "science", "social"],
            ["english", "history", "korean", "math", "science"], ["english", "history", "korean", "math", "science"],
            ["english", "history", "korean", "math", "science", "social"], ["english", "history", "korean", "math", "science", "social"]], str([sorted(mid_by[k]["subs"]) for k in mid_by]))
        ok("중등 과목 표시 검정·학교별 채택", all(v["publisher"] == "검정" and v["author"] == "학교별 채택" for m in mid_stats for v in m["subs"].values()))
        ok("중등 빈칸 충분", all(m["blanks"] >= 60 for m in mid_stats), str({m["id"]: m["blanks"] for m in mid_stats}))
        ok("중등 성취기준 총 300개 이상", sum(m["codes"] for m in mid_stats) >= 300, str(sum(m["codes"] for m in mid_stats)))

        # 과목 e-book 링크 (국어=국정→에듀넷, 수학=천재교과서→T셀파)
        page.click('[data-subject="korean"]')
        page.wait_for_timeout(150)
        ok("5-1 국어 8단원", page.locator(".unit-card").count() == 8)
        ok("국어 교과서 e북 링크(에듀넷)", page.locator("#subjectInfo .ebook-btn").get_attribute("href") == "https://webdt.edunet.net/")
        page.click('[data-subject="math"]')
        page.wait_for_timeout(150)
        ok("5-1 수학 e북 직통 링크", page.locator("#subjectInfo .ebook-btn").get_attribute("href") == "https://text.tsherpa.co.kr/ele/book.html?bookcode=text-ele-math-pa-05")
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
        uni = page.evaluate("""() => {
          const bs = [...document.querySelectorAll('#sheet .blank.masked')];
          const rs = bs.map(b => b.getBoundingClientRect());
          return { n: bs.length, wMin: Math.min(...rs.map(r => r.width)), wMax: Math.max(...rs.map(r => r.width)),
                   hMin: Math.min(...rs.map(r => r.height)), hMax: Math.max(...rs.map(r => r.height)),
                   shadow: bs.length ? getComputedStyle(bs[0]).textShadow : '' };
        }""")
        ok("가려진 빈칸은 정답 길이와 상관없이 모두 같은 너비", uni["n"] >= 5 and abs(uni["wMax"] - uni["wMin"]) < 0.5 and uni["wMin"] >= 55, str(uni))
        ok("가려진 빈칸 높이·그림자 없음(글자 모양 힌트 차단)", abs(uni["hMax"] - uni["hMin"]) < 0.5 and uni["hMin"] >= 20 and uni["shadow"] in ("none", ""), str(uni))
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
        ok("5-2 영어 상세 e북 직통", page.locator("#sheet .ebook-btn").get_attribute("href") == "https://text.tsherpa.co.kr/ele/book.html?bookcode=text-ele-english-kt-03")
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

        # 4-2 보강: 연계도서·e북 직통
        page.click('[data-subject="korean"]')
        page.wait_for_timeout(150)
        page.click('.unit-card[data-unit="korean-1"] .unit-name')
        page.wait_for_selector("#sheet:not([hidden])")
        page.wait_for_timeout(350)
        lb42 = page.inner_text("#linkedBooks") if page.locator("#linkedBooks").count() else ""
        ok("4-2 국어 연계도서 3권", page.locator("#linkedBooks .book-item").count() == 3 and "악플 숲을 탈출하라" in lb42)
        ok("4-2 연계도서 태그(교과서 수록)", "교과서 수록" in lb42)
        page.screenshot(path=os.path.join(SHOTS, "04d_detail_42_390.png"))
        page.click("button[data-close-sheet]")
        page.wait_for_timeout(180)
        page.click('[data-subject="english"]')
        page.wait_for_timeout(150)
        ok("4-2 영어 e북 직통(영어 4)", page.locator("#subjectInfo .ebook-btn").get_attribute("href") == "https://text.tsherpa.co.kr/ele/book.html?bookcode=text-ele-english-ha-02")
        page.click('[data-subject="science"]')
        page.wait_for_timeout(150)
        ok("4-2 과학 e북 직통", page.locator("#subjectInfo .ebook-btn").get_attribute("href") == "https://text.tsherpa.co.kr/ele/book.html?bookcode=text-ele-science-le-04")
        page.click('[data-subject="math"]')
        page.wait_for_timeout(150)

        # 과목 필터
        page.click('[data-subject="math"]')
        page.wait_for_timeout(200)
        n_math = page.locator(".unit-card").count()
        ok("수학 필터 6단원", n_math == 6, f"count={n_math}")
        badge = page.inner_text("#subjectInfo")
        ok("수학 출판사 배지", "천재교과서" in badge and "박만구" in badge, badge[:120])
        page.screenshot(path=os.path.join(SHOTS, "02_math_390.png"))

        # 신규 학기(4-1·6-1·6-2) 화면·상세·e북 확인
        new_sems = {
            "4-1": ("math-pa-03", "society-kj-03", "science-le-03", "english-ha-02", "41-korean-1", "신통방통 홈 쇼핑"),
            "6-1": ("math-pa-07", "society-kj-07", "science-jy-07", "english-kt-04", "61-korean-1", "의병장 윤희순"),
            "6-2": ("math-pa-08", "society-kj-08", "science-jy-08", "english-kt-04", "62-korean-1", "대추 한 알"),
        }
        for sid, (mth, soc, sci, eng, uid, book_title) in new_sems.items():
            page.click(f'[data-semester="{sid}"]')
            page.wait_for_timeout(400)
            ok(f"{sid} 단원 카드 27개", page.locator(".unit-card").count() == 27, f"count={page.locator('.unit-card').count()}")
            ok(f"{sid} 상단 진행 표시", "/27" in page.inner_text("#headStatus"))
            page.screenshot(path=os.path.join(SHOTS, f"01d_units_{sid}_390.png"), full_page=True)
            page.click('[data-subject="korean"]')
            page.wait_for_timeout(150)
            ok(f"{sid} 국어 8단원", page.locator(".unit-card").count() == 8)
            page.click(f'.unit-card[data-unit="{uid}"] .unit-name')
            page.wait_for_selector("#sheet:not([hidden])")
            page.wait_for_timeout(350)
            sheet_txt = page.inner_text("#sheet")
            ok(f"{sid} 국어 상세 연계도서", page.locator("#linkedBooks .book-item").count() >= 1 and book_title in sheet_txt)
            ok(f"{sid} 국어 상세 e북(에듀넷)", page.locator("#sheet .ebook-btn").get_attribute("href") == "https://webdt.edunet.net/")
            page.check("#blankMode")
            page.wait_for_timeout(200)
            ok(f"{sid} 빈칸 가리기", page.locator(".blank.masked").count() >= 5, f"masked={page.locator('.blank.masked').count()}")
            if sid == "4-1":
                page.screenshot(path=os.path.join(SHOTS, f"04c_detail_{sid}_390.png"))
            page.uncheck("#blankMode")
            page.wait_for_timeout(120)
            page.click("button[data-close-sheet]")
            page.wait_for_timeout(180)
            page.click('[data-subject="math"]')
            page.wait_for_timeout(150)
            ok(f"{sid} 수학 6단원", page.locator(".unit-card").count() == 6)
            ok(f"{sid} 수학 e북 직통", page.locator("#subjectInfo .ebook-btn").get_attribute("href") == f"https://text.tsherpa.co.kr/ele/book.html?bookcode=text-ele-{mth}")
            page.click('[data-subject="social"]')
            page.wait_for_timeout(120)
            ok(f"{sid} 사회 3단원", page.locator(".unit-card").count() == 3)
            ok(f"{sid} 사회 e북 직통", page.locator("#subjectInfo .ebook-btn").get_attribute("href") == f"https://text.tsherpa.co.kr/ele/book.html?bookcode=text-ele-{soc}")
            page.click('[data-subject="science"]')
            page.wait_for_timeout(120)
            ok(f"{sid} 과학 4단원", page.locator(".unit-card").count() == 4)
            ok(f"{sid} 과학 e북 직통", page.locator("#subjectInfo .ebook-btn").get_attribute("href") == f"https://text.tsherpa.co.kr/ele/book.html?bookcode=text-ele-{sci}")
            page.click('[data-subject="english"]')
            page.wait_for_timeout(120)
            ok(f"{sid} 영어 6단원", page.locator(".unit-card").count() == 6)
            ok(f"{sid} 영어 e북 직통", page.locator("#subjectInfo .ebook-btn").get_attribute("href") == f"https://text.tsherpa.co.kr/ele/book.html?bookcode=text-ele-{eng}")
            page.click('[data-subject="all"]')
            page.wait_for_timeout(120)
        # ── 중등: 중1-1 화면·상세·성취기준·수행평가·빈칸·검색 ──
        page.click('[data-semester="m1-1"]')
        page.wait_for_timeout(420)
        ok("m1-1 단원 카드 22개", page.locator(".unit-card").count() == 22, f"count={page.locator('.unit-card').count()}")
        ok("m1-1 학기 이름·제목", "중1 1학기" in page.inner_text("#brandSub") and "중1 1학기" in page.title() and "복습 교과서" in page.title())
        ok("m1-1 과목 탭 6개(전체+국·수·영·사·과)", page.locator("#subjectTabs .subj-btn").count() == 6 and "사회" in page.inner_text("#subjectTabs"))
        ok("중등 카드에 성취기준·수행평가 표시", "성취기준" in page.inner_text('.unit-card[data-unit="m11-korean-1"]') and "수행평가" in page.inner_text('.unit-card[data-unit="m11-korean-1"]'))
        page.screenshot(path=os.path.join(SHOTS, "13_units_m1-1_390.png"), full_page=True)
        page.click('[data-subject="math"]')
        page.wait_for_timeout(150)
        ok("m1-1 수학 4단원", page.locator(".unit-card").count() == 4)
        info_txt = page.inner_text("#subjectInfo")
        ok("m1-1 수학 배지 검정·학교별 채택 + 출판사 안내", "검정" in info_txt and "학교별 채택" in info_txt and "채택 예" in info_txt, info_txt[:160])
        ok("중등 과목은 e북 직통 버튼 없음", page.locator("#subjectInfo .ebook-btn").count() == 0)
        page.click('.unit-card[data-unit="m11-math-1"] .unit-name')
        page.wait_for_selector("#sheet:not([hidden])")
        page.wait_for_timeout(350)
        ok("m1-1 수학 상세 제목", "소인수분해" in page.inner_text("#sheetTitle"))
        ok("시트 머리: 중1-1 · 수학 · 검정 · 학교별 채택", "중1-1" in page.inner_text("#sheetKicker") and "학교별 채택" in page.inner_text("#sheetKicker"), page.inner_text("#sheetKicker"))
        std_txt = page.inner_text("#standards") if page.locator("#standards").count() else ""
        ok("성취기준 블록 2개 · 코드·원문", page.locator("#standards .std-list li").count() == 2 and "[9수01-01]" in std_txt and "소인수분해의 뜻을 알고" in std_txt and "[9수01-02]" in std_txt, std_txt[:160])
        ok("성취기준 코드 강조", page.locator("#standards .std-code").count() == 2)
        order = page.evaluate("""() => {
          const secs = [...document.querySelectorAll('#sheetBody > section')];
          const i = el => el ? secs.indexOf(el) : -1;
          return { std: i(document.querySelector('#standards')), concept: i([...secs].find(s => s.textContent.includes('핵심 개념'))),
                   terms: i([...secs].find(s => s.textContent.includes('중요 용어'))), assess: i(document.querySelector('#assessment')) };
        }""")
        ok("상세 순서: 성취기준 → 핵심 개념 → 중요 용어 → 수행평가", order["std"] >= 0 and order["std"] < order["concept"] < order["terms"] < order["assess"], str(order))
        page.locator("#standards").scroll_into_view_if_needed()
        page.wait_for_timeout(200)
        page.screenshot(path=os.path.join(SHOTS, "14_detail_m1-1_standards_390.png"))
        as_txt = page.inner_text("#assessment") if page.locator("#assessment").count() else ""
        ok("수행평가 블록: 유형·채점의 핵심·준비 팁·비중", page.locator("#assessment .as-type").count() >= 2 and "채점의 핵심" in as_txt and "준비 팁" in as_txt and page.locator("#assessment .as-tips li").count() >= 2 and "수행평가" in as_txt, as_txt[:160])
        page.locator("#assessment").scroll_into_view_if_needed()
        page.wait_for_timeout(200)
        page.screenshot(path=os.path.join(SHOTS, "14b_detail_m1-1_assess_390.png"))
        page.check("#blankMode")
        page.wait_for_timeout(200)
        ok("m1-1 빈칸 가리기", page.locator(".blank.masked").count() >= 5, f"masked={page.locator('.blank.masked').count()}")
        page.uncheck("#blankMode")
        page.wait_for_timeout(120)
        page.click("button[data-close-sheet]")
        page.wait_for_timeout(180)
        # 성취기준 코드·수행평가 내용으로 검색
        page.click('[data-subject="all"]')
        page.wait_for_timeout(120)
        page.fill("#searchInput", "9수01-02")
        page.wait_for_timeout(350)
        ok("성취기준 코드로 검색", page.locator(".unit-card").count() == 1 and "소인수분해" in page.inner_text("#unitList"), f"n={page.locator('.unit-card').count()}")
        page.fill("#searchInput", "매체 비교 분석")
        page.wait_for_timeout(350)
        ok("수행평가 유형으로 검색", page.locator(".unit-card").count() >= 1 and "성장하고 변화하고" in page.inner_text("#unitList"), f"n={page.locator('.unit-card').count()}")
        page.fill("#searchInput", "")
        page.wait_for_timeout(250)
        # m1-1 영어 L1
        page.click('[data-subject="english"]')
        page.wait_for_timeout(150)
        ok("m1-1 영어 4단원", page.locator(".unit-card").count() == 4)
        page.click('.unit-card[data-unit="m11-english-1"] .unit-name')
        page.wait_for_selector("#sheet:not([hidden])")
        page.wait_for_timeout(300)
        ok("m1-1 영어 L1 상세·성취기준·수행평가", "Happy Together" in page.inner_text("#sheetTitle") and page.locator("#standards .std-list li").count() == 3 and page.locator("#assessment").count() == 1)
        ok("m1-1 영어 상세 연계도서 없음(중등)", page.locator("#linkedBooks").count() == 0)
        page.click("button[data-close-sheet]")
        page.wait_for_timeout(150)
        page.click('[data-subject="social"]')
        page.wait_for_timeout(120)
        ok("m1-1 사회 6단원", page.locator(".unit-card").count() == 6)

        # m3-1: 사회②+역사② (과목 6개 + 전체)
        page.click('[data-semester="m3-1"]')
        page.wait_for_timeout(420)
        ok("m3-1 단원 카드 25개", page.locator(".unit-card").count() == 25, f"count={page.locator('.unit-card').count()}")
        ok("m3-1 과목 탭 7개(전체+6과목: 사회·역사)", page.locator("#subjectTabs .subj-btn").count() == 7 and "역사" in page.inner_text("#subjectTabs"))
        page.screenshot(path=os.path.join(SHOTS, "13b_units_m3-1_390.png"), full_page=True)
        page.click('[data-subject="history"]')
        page.wait_for_timeout(150)
        ok("m3-1 역사 3단원", page.locator(".unit-card").count() == 3)
        page.click('.unit-card[data-unit="m31-history-1"] .unit-name')
        page.wait_for_selector("#sheet:not([hidden])")
        page.wait_for_timeout(300)
        h_txt = page.inner_text("#standards") if page.locator("#standards").count() else ""
        ok("m3-1 역사 성취기준 3개(9역08)", page.locator("#standards .std-list li").count() == 3 and "[9역08-01]" in h_txt and "고조선" in h_txt, h_txt[:140])
        page.click("button[data-close-sheet]")
        page.wait_for_timeout(150)
        # 중등 바로가기·안내
        page.click('[data-tab="more"]')
        page.wait_for_timeout(300)
        ok("중등 교과서 자료 사이트 6곳", page.locator("#ebookLinks .ebook-card").count() == 6 and "미래엔 엠티처" in page.inner_text("#ebookLinks") and "비상교육 교과서" in page.inner_text("#ebookLinks"))
        gtxt = page.inner_text("#guideInfo")
        ok("중등 교과서 안내: 2022 개정 기준·적용 연도·검정", "2022 개정 교육과정 기준" in gtxt and "2025년 중1" in gtxt and "검정 (학교별 채택)" in gtxt, gtxt[:200])
        page.screenshot(path=os.path.join(SHOTS, "15_more_m3-1_390.png"), full_page=True)
        page.click('[data-tab="units"]')
        page.wait_for_timeout(150)
        # 중등 화면에서도 사용법 시트가 열린다
        page.click("#btnGuide")
        page.wait_for_timeout(300)
        gs = page.inner_text("#guideSheet")
        ok("사용법에 중등·성취기준·수행평가 안내", "중1-1" in gs and "성취기준" in gs and "수행평가" in gs)
        page.click("button[data-close-guide]")
        page.wait_for_timeout(200)
        # m3-2 단원 수
        page.click('[data-semester="m3-2"]')
        page.wait_for_timeout(400)
        ok("m3-2 단원 카드 24개", page.locator(".unit-card").count() == 24, f"count={page.locator('.unit-card').count()}")
        page.click('[data-semester="m2-2"]')
        page.wait_for_timeout(400)
        ok("m2-2 단원 카드 18개 · 역사 과목", page.locator(".unit-card").count() == 18 and "역사" in page.inner_text("#subjectTabs"))
        page.click('[data-semester="m1-2"]')
        page.wait_for_timeout(400)
        ok("m1-2 단원 카드 21개", page.locator(".unit-card").count() == 21)
        page.click('[data-semester="m2-1"]')
        page.wait_for_timeout(400)
        ok("m2-1 단원 카드 18개", page.locator(".unit-card").count() == 18)

        # 4-1→4-2로 돌아와 과목 필터 상태 초기화 확인
        page.click('[data-semester="4-2"]')
        page.wait_for_timeout(350)
        ok("신규 학기 확인 뒤 4-2 복귀", page.locator(".unit-card").count() == 41)
        page.click('[data-subject="math"]')
        page.wait_for_timeout(150)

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

        # ── ⏱ 학습 시간 타이머 + 메인 학습기록 카드 (390×844) ──
        tctx = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True, locale="ko-KR")
        tpage = tctx.new_page()
        terr = []
        tpage.on("console", lambda m: terr.append(f"console.{m.type}: {m.text}") if m.type == "error" else None)
        tpage.on("pageerror", lambda e: terr.append(f"pageerror: {e}"))
        tpage.goto(base + "#units", wait_until="networkidle")
        tpage.wait_for_selector(".unit-card")
        tpage.wait_for_timeout(300)
        ok("메인 화면 학습기록 카드", tpage.locator("#studyCard").is_visible() and tpage.locator("#studyCard #scSave").is_visible())
        ok("헤더 ⏱ 타이머 표시", tpage.locator("#headStatus #timerClock").count() == 1 and tpage.locator("#scClock").inner_text() == "00:00")
        t0 = tpage.inner_text("#timerClock")
        tpage.wait_for_timeout(2600)
        t1 = tpage.inner_text("#timerClock")
        ok("타이머가 초를 센다", t1 != t0 and t1 != "00:00", f"{t0} -> {t1}")
        st_timer = tpage.evaluate("localStorage.getItem('textbook.studyTimer.v1')")
        ok("타이머 누적 초가 localStorage에 저장", st_timer is not None and json.loads(st_timer).get("sec", 0) >= 2, str(st_timer))
        tpage.reload(wait_until="networkidle")
        tpage.wait_for_selector(".unit-card")
        tpage.wait_for_timeout(200)
        t2 = tpage.inner_text("#timerClock")
        ok("새로고침해도 누적 시간 유지", t2 >= t1 and t2 != "00:00", f"{t1} -> {t2}")
        tpage.click("#timerToggle")
        p0 = tpage.inner_text("#timerClock")
        tpage.wait_for_timeout(2200)
        ok("일시정지 중에는 시간이 멈춤", tpage.inner_text("#timerClock") == p0 and tpage.inner_text("#timerToggle") == "▶", f"{p0} -> {tpage.inner_text('#timerClock')}")
        tpage.click("#timerToggle")
        tpage.click('[data-semester="4-2"]')
        tpage.wait_for_timeout(400)
        tpage.click('[data-subject="english"]')
        tpage.wait_for_timeout(200)
        ok("과목 탭을 고르면 과목·단원 칸 자동 채움", "영어" in tpage.input_value("#scTitle"), tpage.input_value("#scTitle"))
        tpage.click('.unit-card[data-unit="english-7"] .unit-name')
        tpage.wait_for_selector("#sheet:not([hidden])")
        tpage.wait_for_timeout(250)
        ok("단원을 열면 과목·단원 칸 자동 채움", "It's Wednesday" in tpage.input_value("#scTitle") and "영어" in tpage.input_value("#scTitle"), tpage.input_value("#scTitle"))
        tpage.click("button[data-close-sheet]")
        tpage.wait_for_timeout(200)
        tpage.fill("#scMinutes", "2")
        tpage.fill("#scMemo", "영어 빈칸 복습")
        tpage.select_option("#scScore", "4")
        tpage.click("#scSave")
        tpage.wait_for_timeout(350)
        inbox = tpage.evaluate("JSON.parse(localStorage.getItem('readingPortfolio.externalInbox.v1') || '[]')")
        last = inbox[-1] if inbox else {}
        ok("포트폴리오 인박스에 기록 추가(교과·textbook)", len(inbox) == 1 and last.get("category") == "교과" and last.get("sourceApp") == "textbook", str(last)[:220])
        ok("인박스 기록 형식", str(last.get("id", "")).startswith("tb-") and len(str(last.get("date", ""))) == 10 and "It's Wednesday" in str(last.get("title", "")) and last.get("minutes") == 2 and last.get("score") == 4 and last.get("memo") == "영어 빈칸 복습" and "T" in str(last.get("createdAt", "")), str(last)[:260])
        ownlog = tpage.evaluate("JSON.parse(localStorage.getItem('textbook.studyLog.v1') || '[]')")
        ok("앱 자체 학습기록 저장", len(ownlog) == 1 and ownlog[0].get("sourceApp") == "textbook" and ownlog[0].get("minutes") == 2)
        ok("저장 후 타이머 00:00 초기화", tpage.inner_text("#timerClock") == "00:00" and tpage.inner_text("#scClock") == "00:00" and json.loads(tpage.evaluate("localStorage.getItem('textbook.studyTimer.v1')")).get("sec") == 0, tpage.inner_text("#timerClock"))
        ok("저장 후 포트폴리오 확인 링크", "포트폴리오에서 확인하기" in tpage.inner_text("#scDone") and tpage.locator("#scDone a").get_attribute("href") == "https://jamsusim.github.io/reading-portfolio/?importStudy=1#portfolio")
        ok("오늘 학습기록 집계 표시", "1건" in tpage.inner_text("#scTotal") and "2분" in tpage.inner_text("#scTotal"), tpage.inner_text("#scTotal"))
        gov = tpage.evaluate("document.documentElement.scrollWidth - document.documentElement.clientWidth")
        ok("타이머·기록 카드 390px 가로 넘침 없음", gov <= 0, f"overflow={gov}")
        tpage.evaluate("window.scrollTo(0, 0)")
        tpage.wait_for_timeout(200)
        tpage.screenshot(path=os.path.join(SHOTS, "18_timer_record_390.png"))
        ok("타이머·기록 흐름 오류 없음", not terr, "; ".join(terr))
        errors.extend(f"timer: {e}" for e in terr)
        tctx.close()

        # 누적된 시간으로 분 자동 채움(150초 → 3분)
        actx = browser.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True, locale="ko-KR")
        actx.add_init_script("localStorage.setItem('textbook.studyTimer.v1', JSON.stringify({sec: 150, paused: false}));")
        apage = actx.new_page()
        apage.goto(base + "#units", wait_until="networkidle")
        apage.wait_for_selector(".unit-card")
        apage.wait_for_timeout(200)
        ok("누적 시간으로 분 자동 채움(150초 → 3분)", apage.input_value("#scMinutes") == "3" and apage.inner_text("#scClock") == "02:30", f"{apage.input_value('#scMinutes')} / {apage.inner_text('#scClock')}")
        actx.close()

        # ── iPad 768×1024: 타이머·카드 넘침 없음 + 4-2 영어 빈칸 가리기/펼치기 ──
        ictx = browser.new_context(viewport={"width": 768, "height": 1024}, device_scale_factor=2, is_mobile=True, has_touch=True, locale="ko-KR")
        ipage = ictx.new_page()
        ierr = []
        ipage.on("console", lambda m: ierr.append(f"console.{m.type}: {m.text}") if m.type == "error" else None)
        ipage.on("pageerror", lambda e: ierr.append(f"pageerror: {e}"))
        ipage.goto(base + "#units", wait_until="networkidle")
        ipage.wait_for_selector(".unit-card")
        ipage.wait_for_timeout(250)
        ok("iPad 768 가로 넘침 없음", ipage.evaluate("document.documentElement.scrollWidth - document.documentElement.clientWidth") <= 0)
        i0 = ipage.inner_text("#timerClock")
        ipage.wait_for_timeout(2300)
        ok("iPad 768 타이머 동작", ipage.inner_text("#timerClock") != i0, f"{i0} -> {ipage.inner_text('#timerClock')}")
        ipage.screenshot(path=os.path.join(SHOTS, "19_main_timer_ipad.png"))
        ipage.click('[data-semester="4-2"]')
        ipage.wait_for_timeout(400)
        ipage.click('[data-subject="english"]')
        ipage.wait_for_timeout(200)
        ipage.click('.unit-card[data-unit="english-11"] .unit-name')
        ipage.wait_for_selector("#sheet:not([hidden])")
        ipage.wait_for_timeout(350)
        ipage.check("#blankMode")
        ipage.wait_for_timeout(250)
        iuni = ipage.evaluate("""() => {
          const bs = [...document.querySelectorAll('#sheet .blank.masked')];
          const rs = bs.map(b => b.getBoundingClientRect());
          return { n: bs.length, wMin: Math.min(...rs.map(r => r.width)), wMax: Math.max(...rs.map(r => r.width)), over: document.documentElement.scrollWidth - document.documentElement.clientWidth };
        }""")
        ok("iPad 영어 빈칸 균일 너비·가로 넘침 없음", iuni["n"] >= 15 and abs(iuni["wMax"] - iuni["wMin"]) < 0.5 and iuni["over"] <= 0, str(iuni))
        ipage.locator(".concept-list").scroll_into_view_if_needed()
        ipage.wait_for_timeout(200)
        ipage.screenshot(path=os.path.join(SHOTS, "20_en42_masked_ipad.png"))
        ipage.click('[data-blank-all="show"]')
        ipage.wait_for_timeout(250)
        irev = ipage.evaluate("""() => {
          const body = document.querySelector('#sheetBody');
          const bs = [...document.querySelectorAll('#sheet .blank')];
          const br = body.getBoundingClientRect();
          return { n: bs.length, maxRight: Math.max(...bs.map(b => b.getBoundingClientRect().right)), bodyRight: br.right, over: body.scrollWidth - body.clientWidth,
                   longOk: bs.filter(b => b.textContent.length > 14).every(b => b.getBoundingClientRect().right <= br.right + 0.5) };
        }""")
        ok("iPad 영어 긴 표현 펼침 시 넘침 없음", irev["n"] >= 15 and irev["maxRight"] <= irev["bodyRight"] + 0.5 and irev["over"] <= 0 and irev["longOk"], str(irev))
        ipage.screenshot(path=os.path.join(SHOTS, "21_en42_revealed_ipad.png"))
        ok("iPad 오류 없음", not ierr, "; ".join(ierr))
        errors.extend(f"ipad: {e}" for e in ierr)
        ictx.close()

        # ── v11: SVG 핵심 개념 도해 · ❓ 질문 노트(390×844) ──
        vctx = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True, locale="ko-KR")
        vctx.grant_permissions(["clipboard-read", "clipboard-write"])
        vpage = vctx.new_page()
        verr = []
        vpage.on("console", lambda m: verr.append(f"console.{m.type}: {m.text}") if m.type == "error" else None)
        vpage.on("pageerror", lambda e: verr.append(f"pageerror: {e}"))
        vpage.goto(base + "#units", wait_until="networkidle")
        vpage.wait_for_selector(".unit-card")
        vpage.wait_for_timeout(250)

        overlap_js = """() => {
          const out = [];
          document.querySelectorAll('#sheet .concept-diagram').forEach(fig => {
            const svg = fig.querySelector('svg');
            const sr = svg.getBoundingClientRect();
            const ts = [...svg.querySelectorAll('text')].map(t => { const r = t.getBoundingClientRect(); return { t: t.textContent, x: r.left, y: r.top, r: r.right, b: r.bottom }; });
            let overlaps = 0;
            for (let i = 0; i < ts.length; i++) for (let j = i + 1; j < ts.length; j++) {
              const a = ts[i], c = ts[j];
              if (Math.min(a.r, c.r) - Math.max(a.x, c.x) > 1 && Math.min(a.b, c.b) - Math.max(a.y, c.y) > 1) overlaps++;
            }
            const clipped = ts.filter(t => t.x < sr.left - 1 || t.r > sr.right + 1 || t.y < sr.top - 1 || t.b > sr.bottom + 1).length;
            out.push({ id: fig.getAttribute('data-diagram'), texts: ts.length, overlaps, clipped });
          });
          return { n: out.length, diagrams: out, overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth };
        }"""

        dmeta = vpage.evaluate("""() => { const D = window.DIAGRAMS || {}; let units = 0, count = 0; for (const k in D) { if (D[k] && D[k].length) { units++; count += D[k].length; } } return { units, count, keys: Object.keys(D).filter(k => D[k] && D[k].length) }; }""")
        ok("SVG 도해 16단원·17개 로드", dmeta["units"] == 16 and dmeta["count"] == 17, str(dmeta))
        need_units = ["math-2", "math-4", "51-math-4", "51-math-6", "61-math-4", "62-math-5", "51-science-1", "62-science-3", "61-science-3", "62-science-1", "m22-math-2", "m22-science-3", "m21-math-3", "m12-science-1", "m32-math-2", "m32-math-1"]
        ok("요청 도해 단원 모두 포함(원의 성질·삼각형·화석·회로·광합성·계절·피타고라스·옴의 법칙 등)", all(k in dmeta["keys"] for k in need_units), str([k for k in need_units if k not in dmeta["keys"]]))

        # 중3-2 원의 성질: 도해 2개(원주각 = 중심각 ÷ 2, 반원 → 90°)
        vpage.click('[data-semester="m3-2"]'); vpage.wait_for_timeout(350)
        vpage.click('[data-subject="math"]'); vpage.wait_for_timeout(150)
        vpage.click('.unit-card[data-unit="m32-math-2"] .unit-name')
        vpage.wait_for_selector("#sheet:not([hidden])"); vpage.wait_for_timeout(400)
        ok("중3-2 원의 성질: 도해 2개(원주각·반원)", vpage.locator("#sheet .concept-diagram").count() == 2 and vpage.locator("#sheet .concept-diagram svg").count() == 2)
        dtxt = vpage.inner_text("#sheet .diagram-list")
        ok("원의 성질 도해 문구: 원주각=중심각÷2·100°·50°·반원 180°→90°", all(t in dtxt for t in ["원주각 = 중심각 ÷ 2", "100°", "50°", "반원 = 180°", "90°"]), dtxt[:180])
        ov1 = vpage.evaluate(overlap_js)
        ok("중3-2 도해 390px 글자 겹침·잘림·가로 넘침 없음", ov1["n"] == 2 and ov1["overflow"] <= 0 and all(d["overlaps"] == 0 and d["clipped"] == 0 and d["texts"] >= 8 for d in ov1["diagrams"]), str(ov1))
        vpage.wait_for_timeout(2700)
        vpage.locator("#sheet .concept-diagram").nth(0).screenshot(path=os.path.join(SHOTS, "v11_m32_math2_inscribed_390.png"))
        vpage.locator("#sheet .concept-diagram").nth(1).screenshot(path=os.path.join(SHOTS, "v11_m32_math2_semicircle_390.png"))
        vpage.click("button[data-close-sheet]"); vpage.wait_for_timeout(200)

        # 초등 수학 도해(4-2 삼각형)·초등 과학 도해(5-1 지층과 화석)
        vpage.click('[data-semester="4-2"]'); vpage.wait_for_timeout(320)
        vpage.click('[data-subject="math"]'); vpage.wait_for_timeout(150)
        vpage.click('.unit-card[data-unit="math-2"] .unit-name')
        vpage.wait_for_selector("#sheet:not([hidden])"); vpage.wait_for_timeout(350)
        ok("4-2 삼각형 도해(세 각의 합 180°)", vpage.locator("#sheet .concept-diagram").count() == 1 and "세 각의 합 = 180°" in vpage.inner_text("#sheet .diagram-list"))
        ov2 = vpage.evaluate(overlap_js)
        ok("4-2 삼각형 도해 겹침·잘림 없음", ov2["n"] == 1 and ov2["overflow"] <= 0 and ov2["diagrams"][0]["overlaps"] == 0 and ov2["diagrams"][0]["clipped"] == 0, str(ov2))
        vpage.wait_for_timeout(2700)
        vpage.locator("#sheet .concept-diagram").first.screenshot(path=os.path.join(SHOTS, "v11_elem_math2_390.png"))
        vpage.click("button[data-close-sheet]"); vpage.wait_for_timeout(200)

        vpage.click('[data-semester="5-1"]'); vpage.wait_for_timeout(320)
        vpage.click('[data-subject="science"]'); vpage.wait_for_timeout(150)
        vpage.click('.unit-card[data-unit="51-science-1"] .unit-name')
        vpage.wait_for_selector("#sheet:not([hidden])"); vpage.wait_for_timeout(350)
        ok("5-1 지층과 화석 도해(아래=오래됨·위=최근)", vpage.locator("#sheet .concept-diagram").count() == 1 and "지층과 화석" in vpage.inner_text("#sheet .diagram-list") and "화석" in vpage.inner_text("#sheet .diagram-list"))
        ov3 = vpage.evaluate(overlap_js)
        ok("5-1 지층 도해 겹침·잘림 없음", ov3["n"] == 1 and ov3["overflow"] <= 0 and ov3["diagrams"][0]["overlaps"] == 0 and ov3["diagrams"][0]["clipped"] == 0, str(ov3))
        vpage.wait_for_timeout(2700)
        vpage.locator("#sheet .concept-diagram").first.screenshot(path=os.path.join(SHOTS, "v11_elem_51science1_390.png"))
        vpage.click("button[data-close-sheet]"); vpage.wait_for_timeout(200)

        # ❓ 궁금한 점 · 질문 노트 (4-2 수학 3단원 소수의 덧셈과 뺄셈)
        vpage.click('[data-semester="4-2"]'); vpage.wait_for_timeout(320)
        vpage.click('[data-subject="math"]'); vpage.wait_for_timeout(150)
        vpage.click('.unit-card[data-unit="math-3"] .unit-name')
        vpage.wait_for_selector("#sheet:not([hidden])"); vpage.wait_for_timeout(350)
        ok("❓ 궁금한 점 · 질문 노트 카드", vpage.locator("#qaCard").is_visible() and "궁금한 점" in vpage.inner_text("#qaCard .qa-head") and vpage.get_attribute("#questionArea", "placeholder") == "이해 안 되는 부분을 적어 두세요" and vpage.get_attribute("#answerArea", "placeholder") == "설명 들은 내용이나 타카틴 답변을 붙여넣어 보관하세요")
        vpage.fill("#questionArea", "받아내림할 때 자연수 1을 분수로 어떻게 바꾸나요?")
        vpage.fill("#answerArea", "자연수 1은 분모와 분자가 같은 분수로 바꿔요.")
        vpage.wait_for_timeout(750)
        ok("질문·답변 자동 저장 표시", "저장됨" in vpage.inner_text("#qaStatus"), vpage.inner_text("#qaStatus"))
        qstate = vpage.evaluate("JSON.parse(localStorage.getItem('textbook42.state.v1')).units['math-3']")
        ok("질문·답변이 textbook42.state.v1에 저장(기존 필드 유지)", qstate.get("question", "").startswith("받아내림") and "분모와 분자가 같은" in qstate.get("answer", "") and isinstance(qstate.get("attempts"), list), str(qstate)[:160])
        vpage.click("#btnCopyQuestion"); vpage.wait_for_timeout(350)
        clip = vpage.evaluate("navigator.clipboard.readText()")
        ok("질문 복사 형식: [4-2 수학 · 3단원 소수의 덧셈과 뺄셈] 질문:", clip == "[4-2 수학 · 3단원 소수의 덧셈과 뺄셈] 질문: 받아내림할 때 자연수 1을 분수로 어떻게 바꾸나요?", clip)
        ok("질문 복사 토스트", "질문이 복사됐어요! 채팅에 붙여넣어 보세요" in vpage.inner_text("#toast"), vpage.inner_text("#toast"))
        vpage.locator("#qaCard").scroll_into_view_if_needed(); vpage.wait_for_timeout(2700)
        vpage.locator("#noteBlock").screenshot(path=os.path.join(SHOTS, "v11_qa_note_390.png"))
        vpage.screenshot(path=os.path.join(SHOTS, "v11_qa_sheet_390.png"))
        vpage.click("button[data-close-sheet]"); vpage.wait_for_timeout(200)
        vpage.click('.unit-card[data-unit="math-3"] .unit-name')
        vpage.wait_for_selector("#sheet:not([hidden])"); vpage.wait_for_timeout(300)
        ok("질문·답변 다시 열어도 유지", vpage.input_value("#questionArea").startswith("받아내림") and "분모와 분자가 같은" in vpage.input_value("#answerArea"))
        vpage.click("button[data-close-sheet]"); vpage.wait_for_timeout(200)
        ok("v11 흐름 390px 가로 넘침 없음", vpage.evaluate("document.documentElement.scrollWidth - document.documentElement.clientWidth") <= 0)
        ok("v11 흐름 오류 없음", not verr, "; ".join(verr))
        errors.extend(f"v11: {e}" for e in verr)
        vctx.close()

        # ── v11 iPad 768×1024: 원의 성질 도해 겹침·잘림 없음 + 스크린샷 ──
        idctx = browser.new_context(viewport={"width": 768, "height": 1024}, device_scale_factor=2, is_mobile=True, has_touch=True, locale="ko-KR")
        idpage = idctx.new_page()
        iderr = []
        idpage.on("console", lambda m: iderr.append(f"console.{m.type}: {m.text}") if m.type == "error" else None)
        idpage.on("pageerror", lambda e: iderr.append(f"pageerror: {e}"))
        idpage.goto(base + "#units", wait_until="networkidle")
        idpage.wait_for_selector(".unit-card"); idpage.wait_for_timeout(250)
        idpage.click('[data-semester="m3-2"]'); idpage.wait_for_timeout(350)
        idpage.click('[data-subject="math"]'); idpage.wait_for_timeout(150)
        idpage.click('.unit-card[data-unit="m32-math-2"] .unit-name')
        idpage.wait_for_selector("#sheet:not([hidden])"); idpage.wait_for_timeout(400)
        ovip = idpage.evaluate(overlap_js)
        ok("iPad 원의 성질 도해 2개 겹침·잘림·넘침 없음", ovip["n"] == 2 and ovip["overflow"] <= 0 and all(d["overlaps"] == 0 and d["clipped"] == 0 for d in ovip["diagrams"]), str(ovip))
        idpage.wait_for_timeout(2700)
        idpage.locator("#sheet .concept-diagram").nth(0).screenshot(path=os.path.join(SHOTS, "v11_m32_math2_ipad768.png"))
        ok("iPad v11 오류 없음", not iderr, "; ".join(iderr))
        errors.extend(f"v11-ipad: {e}" for e in iderr)
        idctx.close()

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
        dtab = dpage.evaluate("""() => {
          const all = [...document.querySelectorAll('#semesterTabs .sem-btn')];
          const grp = sel => {
            const bs = [...document.querySelectorAll(sel + ' .sem-btn')];
            const r = bs.map(b => b.getBoundingClientRect());
            return { n: bs.length, rows: new Set(r.map(x => Math.round(x.top))).size, maxRight: Math.max(...r.map(x => x.right)) };
          };
          return { n: all.length, maxRight: Math.max(...all.map(b => b.getBoundingClientRect().right)),
                   elem: grp('.sem-group[data-group="elem"]'), mid: grp('.sem-group[data-group="mid"]') };
        }""")
        ok("데스크톱 학기 탭 12개 · 초등·중등 각 한 줄", dtab["n"] == 12 and dtab["elem"]["rows"] == 1 and dtab["mid"]["rows"] == 1 and dtab["maxRight"] <= 1280, str(dtab))
        dpage.click('[data-semester="m3-1"]')
        dpage.wait_for_timeout(400)
        ok("데스크톱 m3-1 25단원", dpage.locator(".unit-card").count() == 25, dpage.locator(".unit-card").count())
        dpage.screenshot(path=os.path.join(SHOTS, "16_units_m3-1_desktop.png"), full_page=True)
        dpage.click('.unit-card[data-unit="m31-science-1"] .unit-name')
        dpage.wait_for_selector("#sheet:not([hidden])")
        dpage.wait_for_timeout(400)
        ok("데스크톱 m3-1 과학 상세 성취기준·수행평가", dpage.locator("#standards .std-list li").count() == 6 and dpage.locator("#assessment").count() == 1)
        dpage.locator("#standards").scroll_into_view_if_needed()
        dpage.wait_for_timeout(200)
        dpage.screenshot(path=os.path.join(SHOTS, "17_detail_m3-1_desktop.png"))
        dpage.click("button[data-close-sheet]")
        dpage.wait_for_timeout(150)
        dpage.click('[data-semester="6-2"]')
        dpage.wait_for_timeout(350)
        ok("데스크톱 6-2 27단원", dpage.locator(".unit-card").count() == 27)
        dpage.screenshot(path=os.path.join(SHOTS, "11b_units_62_desktop.png"), full_page=True)
        dpage.click('[data-semester="4-2"]')
        dpage.wait_for_timeout(350)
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
