/* 초등 복습 교과서 — 화면과 저장 (4-2 · 5-1 · 5-2 … 학기별 데이터) */
(function () {
  'use strict';

  var DATA = window.CURRICULUM;
  var STORE_KEY = 'textbook42.state.v1';
  var APP_TAG = 'textbook';
  var APP_VERSION_BASE = 'v2';

  var STATUS = {
    todo:   { label: '미완료',      short: '미완료',      cls: 'st-todo',   icon: '○' },
    review: { label: '복습 중',     short: '복습 중',     cls: 'st-review', icon: '◐' },
    today:  { label: '오늘 진도 🚩', short: '오늘 진도',   cls: 'st-today',  icon: '🚩' },
    done:   { label: '완료 ✅',     short: '완료',        cls: 'st-done',   icon: '✅' }
  };

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function uid() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }
  function todayStr(d) {
    var t = d || new Date();
    var p = function (n) { return (n < 10 ? '0' : '') + n; };
    return t.getFullYear() + '-' + p(t.getMonth() + 1) + '-' + p(t.getDate());
  }
  function prettyDate(s) {
    if (!s) return '';
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
    if (!m) return s;
    return Number(m[1]) + '. ' + Number(m[2]) + '. ' + Number(m[3]) + '.';
  }
  var WEEK = ['일', '월', '화', '수', '목', '금', '토'];
  function longToday() {
    var t = new Date();
    return t.getFullYear() + '년 ' + (t.getMonth() + 1) + '월 ' + t.getDate() + '일 (' + WEEK[t.getDay()] + ')';
  }
  function deepCopy(o) {
    try { return structuredClone(o); } catch (e) { return JSON.parse(JSON.stringify(o)); }
  }

  /* ── 교과서 자료 펼치기 ───────────────── */
  /* 출판사별 공식 교과서 e북 주소 (채택 출판사 기준) */
  var EBOOK_BY_PUBLISHER = {
    '국정': { label: '에듀넷 디지털교과서', url: 'https://webdt.edunet.net/' },
    '천재교과서': { label: '천재교과서 e북', url: 'https://text.tsherpa.co.kr/' },
    '천재교육': { label: '천재교과서 e북', url: 'https://text.tsherpa.co.kr/' },
    '아이스크림': { label: '아이스크림 e북', url: 'https://text.i-scream.co.kr/' },
    '동아출판': { label: '동아출판 e북', url: 'https://promotion.douclass.com/' }
  };
  function ebookFor(s) {
    if (s.ebook && s.ebook.url) return s.ebook;
    return EBOOK_BY_PUBLISHER[s.publisher] || null;
  }
  /* 중학교는 학교별로 채택 출판사가 달라 과목별 e북 링크 대신 출판사 교과서 자료 사이트를 안내합니다. */
  var MID_EBOOK_SITES = [
    { ico: '📘', name: '미래엔 엠티처', note: '국어·사회·역사·과학 교과서 보기', url: 'https://m-teacher.co.kr/' },
    { ico: '📙', name: '비상교육 교과서', note: '수학·사회·역사·과학·영어 교과서 보기', url: 'https://text.vivasam.com/' },
    { ico: '📕', name: '동아출판 e-book', note: '영어·수학 교과서 보기', url: 'https://ebook.dongapublishing.com/' },
    { ico: '📗', name: '천재교과서 e북', note: '수학·과학·국어 교과서 보기', url: 'https://text.tsherpa.co.kr/' },
    { ico: '📓', name: '지학사 교과서', note: '수학·영어 교과서 보기', url: 'https://new.jihak.co.kr/' },
    { ico: '📔', name: '해냄에듀 교과서', note: '국어·역사 교과서 미리보기', url: 'https://preview.hnedu.co.kr/' }
  ];

  /* 학기 목록: 4-2(기존 데이터) + window.CURRICULUM_MORE에 push된 학기들(4-1, 5-1, 5-2, 6-1, 6-2 …)
     학년·학기 순(4-1 → 6-2)으로 정렬해 다음 학년(중학교)이 더해져도 순서가 유지됩니다. */
  var SEMESTERS = [{
    id: '4-2', short: '4-2', grade: 4, term: 2, label: '4학년 2학기', note: '복습용',
    updated: (DATA.meta && DATA.meta.updated) || '', subjects: DATA.subjects || []
  }].concat(window.CURRICULUM_MORE || []).sort(function (a, b) {
    return ((a.grade || 0) - (b.grade || 0)) || ((a.term || 0) - (b.term || 0));
  });
  var SEM_BY_ID = {};
  SEMESTERS.forEach(function (sem) { SEM_BY_ID[sem.id] = sem; });

  var UNITS = [];
  SEMESTERS.forEach(function (sem) {
    sem.subjects.forEach(function (s) {
      s.semesterId = sem.id;
      s.ebook = ebookFor(s);
      s.units.forEach(function (u) {
        UNITS.push({
          id: u.id, no: u.no, title: u.title, subs: u.subs || [], goals: u.goals || [],
          concepts: u.concepts || [], terms: u.terms || [], linkedBooks: u.linkedBooks || [],
          standards: u.standards || [], assessment: u.assessment || null,
          subjectId: s.id, subjectName: s.name, subjectIcon: s.icon,
          publisher: s.publisher, author: s.author || '', volume: s.volume || '', pubNote: s.pubNote || '',
          accent: s.accent || '#3F7391', helper: !!s.helper, ebook: s.ebook,
          semesterId: sem.id, semesterShort: sem.short || sem.id, semesterLabel: sem.label
        });
      });
    });
  });
  var UNIT_BY_ID = {};
  UNITS.forEach(function (u) { UNIT_BY_ID[u.id] = u; });

  /* ── 저장 ─────────────────────────────── */
  function blankState() {
    return { app: APP_TAG, version: 1, updatedAt: '', prefs: { blankMode: false, semester: '' }, units: {} };
  }
  function loadState() {
    try {
      var raw = localStorage.getItem(STORE_KEY);
      if (!raw) return blankState();
      var p = JSON.parse(raw);
      if (!p || typeof p !== 'object' || !p.units) return blankState();
      var s = blankState();
      s.updatedAt = p.updatedAt || '';
      s.prefs = p.prefs && typeof p.prefs === 'object' ? p.prefs : s.prefs;
      s.units = p.units;
      return s;
    } catch (e) {
      return blankState();
    }
  }
  var state = loadState();
  if (!state.prefs || typeof state.prefs !== 'object') state.prefs = { blankMode: false, semester: '' };
  if (typeof state.prefs.semester !== 'string') state.prefs.semester = '';

  var saveTimer = 0;
  function saveNow() {
    state.updatedAt = new Date().toISOString();
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(state));
      return true;
    } catch (e) {
      toast('저장 공간이 부족해요. 사진을 줄이거나 백업 후 정리해 주세요.');
      return false;
    }
  }
  function saveSoon() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(saveNow, 250);
  }

  function U(id) {
    var u = state.units[id];
    if (!u) { u = { status: 'todo', star: false, note: '', question: '', answer: '', attempts: [] }; state.units[id] = u; }
    if (STATUS[u.status] == null) u.status = 'todo';
    if (typeof u.note !== 'string') u.note = '';
    if (typeof u.question !== 'string') u.question = '';
    if (typeof u.answer !== 'string') u.answer = '';
    u.star = !!u.star;
    if (!Array.isArray(u.attempts)) u.attempts = [];
    return u;
  }
  function unitStateSafe(id) {
    var u = state.units[id];
    if (!u) return { status: 'todo', star: false, note: '', question: '', answer: '', attempts: [] };
    return {
      status: STATUS[u.status] ? u.status : 'todo',
      star: !!u.star,
      note: typeof u.note === 'string' ? u.note : '',
      question: typeof u.question === 'string' ? u.question : '',
      answer: typeof u.answer === 'string' ? u.answer : '',
      attempts: Array.isArray(u.attempts) ? u.attempts : []
    };
  }
  function latestAttempt(us) {
    var list = us.attempts || [];
    if (!list.length) return null;
    return list.slice().sort(function (a, b) {
      var da = (a.date || '') + '|' + (a.addedAt || '');
      var db = (b.date || '') + '|' + (b.addedAt || '');
      return da < db ? 1 : da > db ? -1 : 0;
    })[0];
  }
  function scoredAttempts(us) {
    return (us.attempts || []).filter(function (a) { return typeof a.score === 'number' && !isNaN(a.score); });
  }
  function latestScore(us) {
    var list = (us.attempts || []).filter(function (a) { return typeof a.score === 'number' && !isNaN(a.score); });
    if (!list.length) return null;
    list.sort(function (a, b) {
      var da = (a.date || '') + '|' + (a.addedAt || '');
      var db = (b.date || '') + '|' + (b.addedAt || '');
      return da < db ? 1 : da > db ? -1 : 0;
    });
    return list[0].score;
  }
  function photoCount(us) {
    var n = 0;
    (us.attempts || []).forEach(function (a) { n += (a.photos || []).length; });
    return n;
  }
  function allStats() {
    var done = 0, attempts = 0, photos = 0;
    semUnits().forEach(function (u) {
      var us = unitStateSafe(u.id);
      if (us.status === 'done') done++;
      attempts += us.attempts.length;
      photos += photoCount(us);
    });
    return { done: done, total: semUnits().length, attempts: attempts, photos: photos };
  }

  /* ── 화면 상태 ───────────────────────── */
  var ui = { semester: '', tab: 'units', subject: 'all', status: 'all', q: '', weak: 'all' };
  if (SEM_BY_ID[state.prefs.semester]) ui.semester = state.prefs.semester;
  else if (SEM_BY_ID['5-1']) ui.semester = '5-1';
  else ui.semester = SEMESTERS[0].id;

  function curSem() { return SEM_BY_ID[ui.semester] || SEMESTERS[0]; }
  function semUnits() {
    return UNITS.filter(function (u) { return u.semesterId === ui.semester; });
  }
  function semSubjects() { return curSem().subjects || []; }
  function curSubject(id) {
    var list = semSubjects();
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }
  var currentUnitId = null;
  var pendingPhotos = [];
  var lastFocus = null;
  var confirmResolve = null;

  var els = {
    headStatus: $('#headStatus'),
    semesterTabs: $('#semesterTabs'),
    brandSub: $('#brandSub'),
    subjectTabs: $('#subjectTabs'),
    subjectInfo: $('#subjectInfo'),
    unitList: $('#unitList'),
    unitsEmpty: $('#unitsEmpty'),
    todayBody: $('#todayBody'),
    todayDate: $('#todayDate'),
    weakBody: $('#weakBody'),
    sheet: $('#sheet'),
    sheetKicker: $('#sheetKicker'),
    sheetTitle: $('#sheetTitle'),
    sheetBody: $('#sheetBody'),
    guide: $('#guideSheet'),
    lightbox: $('#lightbox'),
    lbImg: $('#lbImg'),
    confirmBox: $('#confirmBox'),
    toast: $('#toast')
  };

  /* ── 공통 UI ─────────────────────────── */
  var toastTimer = 0;
  function toast(msg) {
    els.toast.textContent = msg;
    els.toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { els.toast.classList.remove('show'); }, 2600);
  }

  /* 클립보드 복사: 최신 API가 없거나 막혀 있으면 예전 방식(execCommand)으로도 시도한다. */
  function legacyCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-1000px';
      ta.style.left = '-1000px';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      ta.setSelectionRange(0, text.length);
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return !!ok;
    } catch (e) { return false; }
  }
  function copyToClipboard(text) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        return navigator.clipboard.writeText(text).then(function () { return true; }).catch(function () { return legacyCopy(text); });
      }
    } catch (e) {}
    return Promise.resolve(legacyCopy(text));
  }

  function askConfirm(title, body, okLabel) {
    $('#confirmTitle').textContent = title;
    $('#confirmBody').textContent = body;
    $('#confirmOk').textContent = okLabel || '확인';
    els.confirmBox.hidden = false;
    $('#confirmCancel').focus();
    return new Promise(function (resolve) {
      confirmResolve = resolve;
    });
  }
  function closeConfirm(result) {
    if (els.confirmBox.hidden) return;
    els.confirmBox.hidden = true;
    if (confirmResolve) {
      var r = confirmResolve;
      confirmResolve = null;
      r(result);
    }
  }
  $('#confirmOk').addEventListener('click', function () { closeConfirm(true); });
  $('#confirmCancel').addEventListener('click', function () { closeConfirm(false); });
  $('#confirmBox .modal-backdrop').addEventListener('click', function () { closeConfirm(false); });

  /* ── 탭 ─────────────────────────────── */
  function setTab(name) {
    if (!$('#page-' + name)) name = 'units';
    ui.tab = name;
    $$('.tab-btn').forEach(function (b) {
      var on = b.getAttribute('data-tab') === name;
      b.classList.toggle('is-on', on);
      if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
    $$('.page').forEach(function (p) { p.hidden = p.id !== 'page-' + name; });
    if (location.hash !== '#' + name) {
      try { history.replaceState(null, '', '#' + name); } catch (e) { location.hash = name; }
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
    if (name === 'today') renderToday();
    if (name === 'weak') renderWeak();
    if (name === 'more') renderMore();
  }

  /* ── 헤더 · 배지 ─────────────────────── */
  function renderHead() {
    var st = allStats();
    var todayN = 0;
    semUnits().forEach(function (u) { if (unitStateSafe(u.id).status === 'today') todayN++; });
    els.headStatus.innerHTML =
      '<span class="hs-pill timer-pill" title="학습 시간 타이머">⏱ <b id="timerClock">' + fmtClock(timer.sec) + '</b></span>' +
      '<span class="hs-pill">🚩 <b>' + todayN + '</b></span>' +
      '<span class="hs-pill">✅ <b>' + st.done + '</b>/' + st.total + '</span>';
    var tb = $('#todayCount');
    tb.textContent = todayN; tb.hidden = todayN === 0;
    var weakN = weakUnits('all').length;
    var wb = $('#weakCount');
    wb.textContent = weakN; wb.hidden = weakN === 0;
    if (els.brandSub) els.brandSub.textContent = '2022 개정 · ' + curSem().label;
    document.title = '복습 교과서 · ' + curSem().label;
  }

  /* 학년·학기 선택: 초등(4-1~6-2)과 중등(중1-1~중3-2) 두 묶음으로 나눠 보여 줍니다. */
  function semTabBtn(sem) {
    var on = sem.id === ui.semester;
    return '<button type="button" class="sem-btn' + (on ? ' is-on' : '') + '" data-semester="' + esc(sem.id) + '" role="tab" aria-selected="' + on + '">' +
      '<span class="sem-short">' + esc(sem.short || sem.id) + '</span>' +
      '<span class="sem-label">' + esc(sem.label) + '</span></button>';
  }

  function renderSemesterTabs() {
    if (!els.semesterTabs) return;
    var elem = SEMESTERS.filter(function (s) { return (s.grade || 0) < 7; });
    var mid = SEMESTERS.filter(function (s) { return (s.grade || 0) >= 7; });
    var html = '';
    if (elem.length) {
      html += '<div class="sem-group" data-group="elem">' +
        '<div class="sem-group-label" role="presentation"><b>초등</b><small>4~6학년</small></div>' +
        '<div class="semester-strip">' + elem.map(semTabBtn).join('') + '</div></div>';
    }
    if (mid.length) {
      html += '<div class="sem-group" data-group="mid">' +
        '<div class="sem-group-label" role="presentation"><b>중등</b><small>중1~중3</small></div>' +
        '<div class="semester-strip">' + mid.map(semTabBtn).join('') + '</div></div>';
    }
    els.semesterTabs.innerHTML = html;
  }

  function setSemester(id) {
    if (!SEM_BY_ID[id] || id === ui.semester) return;
    ui.semester = id;
    ui.subject = 'all';
    lastOpenedUnitId = '';
    state.prefs.semester = id;
    saveSoon();
    closeSheet();
    renderAll();
    refreshTitleSuggestion();
    window.scrollTo({ top: 0, behavior: 'auto' });
    toast(curSem().label + '으로 바꿨어요.');
  }

  function ebookLink(book, cls) {
    if (!book || !book.url) return '';
    return '<a class="ebook-btn' + (cls ? ' ' + cls : '') + '" href="' + esc(book.url) + '" target="_blank" rel="noopener">📘 ' + esc(book.label || '교과서 e북') + ' ↗</a>';
  }

  function renderSubjectTabs() {
    var st = allStats();
    var html = '<button type="button" class="subj-btn' + (ui.subject === 'all' ? ' is-on' : '') + '" data-subject="all" role="tab" aria-selected="' + (ui.subject === 'all') + '">' +
      '<span class="sb-ico" aria-hidden="true">🗂️</span>전체 <span class="sb-n">' + st.done + '/' + st.total + '</span></button>';
    semSubjects().forEach(function (s) {
      var done = 0;
      s.units.forEach(function (u) { if (unitStateSafe(u.id).status === 'done') done++; });
      html += '<button type="button" class="subj-btn' + (ui.subject === s.id ? ' is-on' : '') + '" data-subject="' + s.id + '" role="tab" aria-selected="' + (ui.subject === s.id) + '">' +
        '<span class="sb-ico" aria-hidden="true">' + s.icon + '</span>' + esc(s.name) +
        ' <span class="sb-n">' + done + '/' + s.units.length + '</span></button>';
    });
    els.subjectTabs.innerHTML = html;
  }

  function pubBadge(s) {
    var t = s.publisher + (s.author ? ' · ' + s.author : '');
    return '<span class="pub-badge' + (s.helper ? ' helper' : '') + '">' + esc(t) + '</span>';
  }

  function renderSubjectInfo() {
    var st = allStats();
    var subjects = semSubjects();
    if (ui.subject === 'all') {
      var pct = st.total ? Math.round(st.done / st.total * 100) : 0;
      var helpers = subjects.filter(function (s) { return s.helper; }).length;
      var desc = subjects.map(function (s) { return s.name; }).join(', ') + (helpers ? '를 보조 과목과 함께 담았어요.' : '를 담았어요.');
      els.subjectInfo.innerHTML =
        '<div class="si-title"><span class="si-ico" aria-hidden="true">🗂️</span>전체 단원</div>' +
        '<span class="pub-badge">2022 개정 · ' + subjects.length + '과목</span>' +
        '<div class="si-desc">' + esc(desc) + '</div>' +
        '<div class="progress-wrap"><div class="progress-track"><div class="progress-fill" style="width:' + pct + '%"></div></div><span class="progress-num">' + st.done + '/' + st.total + '</span></div>';
      return;
    }
    var s = curSubject(ui.subject);
    if (!s) { els.subjectInfo.innerHTML = ''; return; }
    var done = 0;
    s.units.forEach(function (u) { if (unitStateSafe(u.id).status === 'done') done++; });
    var pct2 = s.units.length ? Math.round(done / s.units.length * 100) : 0;
    els.subjectInfo.innerHTML =
      '<div class="si-title"><span class="si-ico" aria-hidden="true">' + s.icon + '</span>' + esc(s.name) + '</div>' +
      pubBadge(s) +
      (s.volume ? '<span class="sub-chip">' + esc(s.volume) + '</span>' : '') +
      ebookLink(s.ebook) +
      '<div class="si-desc">' + esc(s.desc) + '</div>' +
      (s.pubNote ? '<div class="si-note">' + esc(s.pubNote) + '</div>' : '') +
      '<div class="progress-wrap"><div class="progress-track"><div class="progress-fill" style="width:' + pct2 + '%"></div></div><span class="progress-num">' + done + '/' + s.units.length + '</span></div>';
  }

  /* ── 단원 카드 ───────────────────────── */
  function plainConcept(c) {
    return c.replace(/\{\{(.+?)\}\}/g, '$1');
  }
  function peekConcept(u) {
    var c = u.concepts[0] || '';
    return esc(c).replace(/\{\{(.+?)\}\}/g, '<b>$1</b>');
  }
  function statusOptions(sel) {
    return Object.keys(STATUS).map(function (k) {
      return '<option value="' + k + '"' + (k === sel ? ' selected' : '') + '>' + STATUS[k].label + '</option>';
    }).join('');
  }
  function selectClass(st) { return 'status-select ' + (STATUS[st] ? STATUS[st].cls : 'st-todo'); }

  function unitCard(u) {
    var us = unitStateSafe(u.id);
    var score = latestScore(us);
    var scoreHtml = score == null ? '' :
      '<span class="score-mini' + (score < 80 ? ' low' : '') + '">' + score + '점</span>';
    var meta = [];
    if (ui.subject === 'all') meta.push(u.subjectIcon + ' ' + esc(u.subjectName));
    meta.push(esc(u.publisher) + (u.author ? '\u00A0· ' + esc(u.author) : ''));
    var nAtt = us.attempts.length;
    if (nAtt) meta.push('평가 ' + nAtt + '회');
    if (u.linkedBooks && u.linkedBooks.length) meta.push('📚 연계도서 ' + u.linkedBooks.length);
    if (u.standards && u.standards.length) meta.push('🎯 성취기준');
    if (u.assessment) meta.push('📝 수행평가');
    var noteMark = us.note.trim() ? '📝' : '';
    return '<article class="unit-card s-' + us.status + '" data-unit="' + u.id + '" style="--uc-accent:' + u.accent + '" tabindex="0" role="button" aria-label="' + esc(u.title) + ' 단원 열기">' +
      '<div class="unit-top">' +
        '<span class="unit-no">' + esc(u.no) + '</span>' +
        '<div class="unit-name"><h3>' + esc(u.title) + '</h3>' +
          (u.subs.length ? '<div class="u-sub">' + u.subs.map(esc).join('\u00A0· ') + '</div>' : '') +
        '</div>' +
        '<div class="unit-side">' +
          '<button type="button" class="flag-btn' + (us.status === 'today' ? ' on' : '') + '" data-flag="' + u.id + '" aria-pressed="' + (us.status === 'today') + '" aria-label="오늘 진도 표시" title="오늘 진도">⚑</button>' +
          '<button type="button" class="star-btn' + (us.star ? ' on' : '') + '" data-star="' + u.id + '" aria-pressed="' + us.star + '" aria-label="약한 단원 별표" title="약한 단원 별표">★</button>' +
        '</div>' +
      '</div>' +
      '<p class="concept-peek">' + peekConcept(u) + '</p>' +
      '<div class="unit-foot">' +
        '<select class="' + selectClass(us.status) + '" data-status-for="' + u.id + '" aria-label="' + esc(u.title) + ' 상태">' + statusOptions(us.status) + '</select>' +
        scoreHtml +
        '<span class="unit-meta">' + meta.join('\u00A0· ') + ' ' + noteMark + '</span>' +
        '<span class="unit-open" aria-hidden="true">개념 보기 ›</span>' +
      '</div>' +
    '</article>';
  }

  function matchesQuery(u, q) {
    if (!q) return true;
    var hay = [u.title, u.no, u.subjectName, u.publisher, (u.subs || []).join(' '), (u.goals || []).join(' ')]
      .concat((u.concepts || []).map(plainConcept))
      .concat((u.terms || []).map(function (t) { return t.t + ' ' + t.d; }))
      .concat((u.linkedBooks || []).map(function (b) { return (b.t || '') + ' ' + (b.a || '') + ' ' + (b.why || ''); }))
      .concat((u.standards || []).map(function (s) { return '[' + s.code + '] ' + s.text; }))
      .concat(u.assessment ? [u.assessment.ratio || '', (u.assessment.types || []).join(' '), u.assessment.focus || '', (u.assessment.tips || []).join(' ')] : [])
      .join(' ').toLowerCase();
    return hay.indexOf(q) !== -1;
  }

  function filteredUnits() {
    var q = ui.q.trim().toLowerCase();
    return semUnits().filter(function (u) {
      if (ui.subject !== 'all' && u.subjectId !== ui.subject) return false;
      if (ui.status !== 'all' && unitStateSafe(u.id).status !== ui.status) return false;
      return matchesQuery(u, q);
    });
  }

  function renderUnits() {
    renderSubjectTabs();
    renderSubjectInfo();
    var list = filteredUnits();
    els.unitList.innerHTML = list.map(unitCard).join('');
    els.unitsEmpty.hidden = list.length > 0;
    $$('.fchip', els.statusFilters || $('#statusFilters')).forEach(function (b) {
      b.classList.toggle('is-on', b.getAttribute('data-status') === ui.status);
    });
  }

  /* ── 오늘 화면 ───────────────────────── */
  function miniUnit(u, opts) {
    var us = unitStateSafe(u.id);
    var score = latestScore(us);
    var sub = opts && opts.sub ? opts.sub : (u.subs[0] || '');
    return '<div class="mini-unit" data-unit="' + u.id + '" tabindex="0" role="button" aria-label="' + esc(u.title) + ' 열기">' +
      '<span class="mu-ico" aria-hidden="true">' + u.subjectIcon + '</span>' +
      '<div class="mu-body"><strong>' + esc(u.no) + '. ' + esc(u.title) + '</strong>' +
      '<small>' + esc(u.subjectName) + '\u00A0· ' + esc(sub) + (us.note.trim() ? '\u00A0· 📝 메모 있음' : '') + '</small></div>' +
      (score == null ? '' : '<span class="score-mini' + (score < 80 ? ' low' : '') + '">' + score + '점</span>') +
    '</div>';
  }

  function groupBySubject(list) {
    var out = [];
    semSubjects().forEach(function (s) {
      var mine = list.filter(function (u) { return u.subjectId === s.id; });
      if (mine.length) out.push({ subject: s, units: mine });
    });
    return out;
  }

  function renderToday() {
    els.todayDate.textContent = longToday();
    var todays = semUnits().filter(function (u) { return unitStateSafe(u.id).status === 'today'; });
    var reviews = semUnits().filter(function (u) { return unitStateSafe(u.id).status === 'review'; });
    var html = '';
    html += '<div class="today-hero">' +
      '<div class="big">' + todays.length + '</div>' +
      '<h2>오늘 복습할 단원</h2>' +
      '<p>' + (todays.length
        ? '아래 단원부터 개념을 펼쳐 보세요. 끝나면 완료 ✅로 바꾸면 돼요.'
        : '아직 표시한 단원이 없어요. 단원표에서 상태를 <b>오늘 진도 🚩</b>로 골라 보세요.') + '</p>' +
      '</div>';

    if (todays.length) {
      html += '<div class="sec-head"><h2>🚩 오늘 진도</h2><span class="count">' + todays.length + '개</span></div>';
      groupBySubject(todays).forEach(function (g) {
        html += '<div class="today-group">' +
          '<div class="today-subj"><span aria-hidden="true">' + g.subject.icon + '</span>' + esc(g.subject.name) + '</div>' +
          g.units.map(function (u) { return miniUnit(u); }).join('') + '</div>';
      });
    }

    html += '<div class="sec-head"><h2>◐ 복습 중인 단원</h2><span class="count">' + reviews.length + '개</span></div>';
    if (reviews.length) {
      html += reviews.map(function (u) { return miniUnit(u); }).join('');
    } else {
      html += '<p class="empty">복습 중으로 표시한 단원이 없어요.</p>';
    }

    var doneToday = semUnits().filter(function (u) {
      var us = unitStateSafe(u.id);
      if (us.status !== 'done') return false;
      return (us.attempts || []).some(function (a) { return a.date === todayStr(); });
    });
    if (doneToday.length) {
      html += '<div class="sec-head"><h2>오늘 평가한 단원</h2><span class="count">' + doneToday.length + '개</span></div>';
      html += doneToday.map(function (u) { return miniUnit(u, { sub: '오늘 평가 기록 있음' }); }).join('');
    }
    els.todayBody.innerHTML = html;
  }

  /* ── 약한 단원 ───────────────────────── */
  function weakUnits(mode) {
    var out = [];
    semUnits().forEach(function (u) {
      var us = unitStateSafe(u.id);
      var sc = latestScore(us);
      var low = sc != null && sc < 80;
      if (mode === 'low' && !low) return;
      if (mode === 'star' && !us.star) return;
      if (mode === 'all' && !low && !us.star) return;
      out.push({ u: u, us: us, score: sc, low: low });
    });
    out.sort(function (a, b) {
      if (a.low !== b.low) return a.low ? -1 : 1;
      var sa = a.score == null ? 101 : a.score;
      var sb = b.score == null ? 101 : b.score;
      if (sa !== sb) return sa - sb;
      return a.u.subjectName.localeCompare(b.u.subjectName);
    });
    return out;
  }

  function renderWeak() {
    var lowN = weakUnits('low').length;
    var starN = weakUnits('star').length;
    var allN = weakUnits('all').length;
    var withScore = semUnits().filter(function (u) { return latestScore(unitStateSafe(u.id)) != null; });
    var avg = 0;
    if (withScore.length) {
      var sum = 0;
      withScore.forEach(function (u) { sum += latestScore(unitStateSafe(u.id)); });
      avg = Math.round(sum / withScore.length);
    }
    var html = '<div class="weak-summary">' +
      '<div class="weak-stat"><b>' + lowN + '</b><span>80점 미만</span></div>' +
      '<div class="weak-stat star"><b>' + starN + '</b><span>⭐ 별표</span></div>' +
      '<div class="weak-stat ' + (avg >= 80 ? 'ok' : '') + '"><b>' + (withScore.length ? avg : '–') + '</b><span>평균 점수</span></div>' +
      '</div>';

    $$('#weakFilters .fchip').forEach(function (b) {
      b.classList.toggle('is-on', b.getAttribute('data-wfilter') === ui.weak);
    });
    var list = weakUnits(ui.weak);
    if (!list.length) {
      html += '<p class="empty">' + (allN
        ? '이 조건에 맞는 단원이 없어요. 필터를 바꿔 보세요.'
        : '아직 약한 단원이 없어요. 단원평가를 기록하거나 ⭐를 누르면 여기에 모여요.') + '</p>';
      els.weakBody.innerHTML = html;
      return;
    }
    html += list.map(function (row) {
      var latest = latestAttempt(row.us);
      var memo = latest && latest.memo ? latest.memo : '';
      var metaBits = [];
      if (latest && latest.date) metaBits.push('최근 ' + prettyDate(latest.date));
      var pc = photoCount(row.us);
      if (pc) metaBits.push('사진 ' + pc + '장');
      if (row.us.attempts.length) metaBits.push('기록 ' + row.us.attempts.length + '회');
      return '<div class="weak-card" data-unit="' + row.u.id + '" tabindex="0" role="button" aria-label="' + esc(row.u.title) + ' 열기">' +
        '<span class="mu-ico" aria-hidden="true">' + row.u.subjectIcon + '</span>' +
        '<div class="wc-body">' +
          '<div class="wc-top"><span class="wc-subj">' + esc(row.u.subjectName) + '</span><strong>' + esc(row.u.no) + '. ' + esc(row.u.title) + '</strong>' +
            (row.us.star ? '<span aria-label="별표한 단원">⭐</span>' : '') + '</div>' +
          (memo ? '<div class="wc-memo">' + esc(memo) + '</div>' : '<div class="wc-memo" style="color:var(--muted)">오답 메모가 아직 없어요.</div>') +
          (metaBits.length ? '<div class="wc-meta">' + metaBits.join('\u00A0· ') + '</div>' : '') +
        '</div>' +
        '<div class="wc-score">' + (row.score == null ? '–' : row.score) + '<small>' + (row.score == null ? '점수 없음' : '점') + '</small></div>' +
      '</div>';
    }).join('');
    els.weakBody.innerHTML = html;
  }

  /* ── 바로가기·백업 ───────────────────── */
  function fmtBytes(n) {
    if (n < 1024) return n + 'B';
    if (n < 1024 * 1024) return Math.round(n / 1024) + 'KB';
    return (n / 1024 / 1024).toFixed(1) + 'MB';
  }
  function renderMore() {
    var st = allStats();
    $('#statDone').textContent = st.done + '/' + st.total;
    $('#statScore').textContent = st.attempts;
    $('#statPhoto').textContent = st.photos;
    var size = 0;
    try { size = new Blob([JSON.stringify(state)]).size; } catch (e) { size = JSON.stringify(state).length; }
    $('#statStorage').textContent = fmtBytes(size);
    var ver = curSem().updated || (DATA.meta && DATA.meta.updated) || '';
    $('#footVersion').textContent = APP_VERSION_BASE + ' · ' + ver;
    try { $('#exportPhotos').checked = localStorage.getItem(STORE_KEY + '.photos') !== '0'; } catch (e) {}

    /* 과목별 교과서 e북 바로가기 (채택 출판사 기준) */
    var ebookBox = $('#ebookLinks');
    if (ebookBox) {
      var subs = semSubjects();
      var isMid = (curSem().grade || 0) >= 7;
      var html = subs.map(function (s) {
        var eb = s.ebook;
        if (!eb || !eb.url) return '';
        return '<a class="ebook-card" href="' + esc(eb.url) + '" target="_blank" rel="noopener">' +
          '<span class="ec-ico" aria-hidden="true">' + s.icon + '</span>' +
          '<span class="ec-body"><strong>' + esc(s.name) + ' 교과서 보기</strong>' +
          '<small>' + esc(s.publisher + (s.author ? ' · ' + s.author : '')) + ' · ' + esc(eb.label) + '</small></span>' +
          '<span class="ec-go" aria-hidden="true">↗</span></a>';
      }).join('');
      if (!html && isMid) {
        html = MID_EBOOK_SITES.map(function (m) {
          return '<a class="ebook-card" href="' + esc(m.url) + '" target="_blank" rel="noopener">' +
            '<span class="ec-ico" aria-hidden="true">' + m.ico + '</span>' +
            '<span class="ec-body"><strong>' + esc(m.name) + '</strong>' +
            '<small>' + esc(m.note) + '</small></span>' +
            '<span class="ec-go" aria-hidden="true">↗</span></a>';
        }).join('');
      }
      ebookBox.innerHTML = html;
    }

    /* 교과서 안내 */
    var guide = $('#guideInfo');
    if (guide) {
      var mid = (curSem().grade || 0) >= 7;
      var list = semSubjects().map(function (s) {
        var pub = s.publisher + (s.author ? ' (' + s.author + ')' : '') + (s.helper ? ' · 보조' : '');
        var note = s.pubNote ? ' <span class="pub-note">' + esc(s.pubNote) + '</span>' : '';
        return '<li><span>' + esc(s.name) + '</span> ' + esc(pub) + note + '</li>';
      }).join('');
      guide.innerHTML =
        '<p><b>2026학년도 ' + esc(curSem().label) + '</b> · ' + (mid ? '2022 개정 교육과정 기준' : '2022 개정 교육과정') + '</p>' +
        '<ul class="pub-list">' + list + '</ul>' +
        '<p class="hint">단원명과 차시는 채택 교과서와 학교 진도에 따라 조금 다를 수 있어요. 개념은 2022 개정 교육과정 성취기준을 바탕으로 정리했습니다.</p>' +
        (mid ? '<p class="hint">2022 개정 교육과정은 2025년 중1, 2026년 중2, 2027년 중3부터 차례로 적용돼요. 중학교 교과서는 학교마다 채택 출판사가 달라서 “검정 · 학교별 채택”으로 표시했고, 수행평가 정보는 다른 학교들의 공개 평가계획을 참고해 일반화했어요. 우리 학교의 평가계획을 꼭 확인하세요.</p>' : '');
    }
  }

  $('#exportPhotos').addEventListener('change', function () {
    try { localStorage.setItem(STORE_KEY + '.photos', this.checked ? '1' : '0'); } catch (e) {}
  });

  function exportBackup() {
    var includePhotos = $('#exportPhotos').checked;
    var copy = deepCopy(state);
    if (!includePhotos) {
      Object.keys(copy.units).forEach(function (id) {
        (copy.units[id].attempts || []).forEach(function (a) { a.photos = []; });
      });
    }
    var payload = {
      app: APP_TAG,
      version: state.version || 1,
      exportedAt: new Date().toISOString(),
      includePhotos: includePhotos,
      curriculum: DATA.meta.curriculum,
      state: copy
    };
    var blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = '복습교과서_백업_' + todayStr() + '.json';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
    toast(includePhotos ? '사진까지 담아 백업했어요.' : '기록만 백업했어요 (사진 제외).');
  }
  $('#btnExport').addEventListener('click', exportBackup);

  function validStatus(s) { return STATUS[s] ? s : 'todo'; }
  function sanitizeUnit(raw) {
    if (!raw || typeof raw !== 'object') return null;
    var out = { status: validStatus(raw.status), star: !!raw.star, note: typeof raw.note === 'string' ? raw.note : '',
      question: typeof raw.question === 'string' ? raw.question : '', answer: typeof raw.answer === 'string' ? raw.answer : '', attempts: [] };
    if (Array.isArray(raw.attempts)) {
      raw.attempts.forEach(function (a) {
        if (!a || typeof a !== 'object') return;
        var photos = [];
        if (Array.isArray(a.photos)) {
          a.photos.forEach(function (p) {
            if (p && typeof p.dataUrl === 'string' && /^data:image\//.test(p.dataUrl)) {
              photos.push({ id: p.id || uid(), dataUrl: p.dataUrl, w: p.w || 0, h: p.h || 0, addedAt: p.addedAt || '' });
            }
          });
        }
        var score = (typeof a.score === 'number' && isFinite(a.score)) ? Math.max(0, Math.min(100, Math.round(a.score))) : null;
        out.attempts.push({
          id: a.id || uid(), score: score,
          date: typeof a.date === 'string' ? a.date : todayStr(),
          memo: typeof a.memo === 'string' ? a.memo : '',
          photos: photos, addedAt: a.addedAt || new Date().toISOString()
        });
      });
    }
    return out;
  }

  $('#btnImport').addEventListener('click', function () { $('#importFile').click(); });
  $('#importFile').addEventListener('change', function (ev) {
    var file = ev.target.files && ev.target.files[0];
    ev.target.value = '';
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
      var payload;
      try { payload = JSON.parse(String(reader.result)); } catch (e) { toast('백업 파일을 읽을 수 없어요.'); return; }
      var imported = payload && payload.state && payload.state.units ? payload.state.units : (payload && payload.units ? payload.units : null);
      if (!imported || typeof imported !== 'object') { toast('이 앱의 백업 파일이 아니에요.'); return; }
      var ids = Object.keys(imported).filter(function (id) { return UNIT_BY_ID[id]; });
      if (!ids.length) { toast('가져올 단원 기록이 없어요.'); return; }
      askConfirm('백업 가져오기', '백업에 들어 있는 ' + ids.length + '개 단원의 기록으로 바꿔요.\n같은 단원의 지금 기록은 덮어써지고, 백업에 없는 단원은 그대로 남아요.', '가져오기').then(function (ok) {
        if (!ok) return;
        var prev = state;
        var next = deepCopy(state);
        ids.forEach(function (id) {
          var cleaned = sanitizeUnit(imported[id]);
          if (cleaned) next.units[id] = cleaned;
        });
        state = next;
        if (!saveNow()) { state = prev; return; }
        renderAll();
        renderSheetIfOpen();
        toast(ids.length + '개 단원 기록을 가져왔어요.');
      });
    };
    reader.readAsText(file);
  });

  $('#btnReset').addEventListener('click', function () {
    askConfirm('기록을 모두 지울까요?', '모든 단원 상태, 학습노트, 단원평가 기록과 사진이 지워집니다.\n되돌릴 수 없으니 먼저 백업해 두세요.', '모두 지우기').then(function (ok) {
      if (!ok) return;
      state = blankState();
      try { localStorage.removeItem(STORE_KEY); } catch (e) {}
      pendingPhotos = [];
      closeSheet();
      renderAll();
      toast('기록을 모두 지웠어요.');
    });
  });

  /* ── 단원 상세 ───────────────────────── */
  function renderConceptText(text, blankMode) {
    var out = '';
    var last = 0;
    var re = /\{\{(.+?)\}\}/g, m;
    while ((m = re.exec(text))) {
      out += esc(text.slice(last, m.index));
      var ans = m[1];
      out += '<button type="button" class="blank' + (blankMode ? ' masked' : '') + '" data-answer="' + esc(ans) + '" aria-label="' + (blankMode ? '가려진 빈칸 보기' : '빈칸 가리기') + '">' + esc(ans) + '</button>';
      last = m.index + m[0].length;
    }
    out += esc(text.slice(last));
    return out;
  }

  function renderSheet() {
    if (!currentUnitId) return;
    var u = UNIT_BY_ID[currentUnitId];
    if (!u) { closeSheet(); return; }
    var keepScroll = els.sheetBody.scrollTop || 0;
    var us = unitStateSafe(u.id);
    var blankMode = !!(state.prefs && state.prefs.blankMode);

    els.sheetKicker.textContent = u.semesterShort + ' · ' + u.subjectName + ' · ' + u.publisher + (u.author ? ' · ' + u.author : '') + ' · ' + u.no + (/^[0-9]+$/.test(u.no) ? '단원' : '');
    els.sheetTitle.textContent = u.title;

    var score = latestScore(us);
    var hero = '<section class="unit-hero">' +
      '<div class="uh-badges">' + pubBadge({ publisher: u.publisher, author: u.author, helper: u.helper }) +
        (u.volume ? '<span class="sub-chip">' + esc(u.volume) + '</span>' : '') +
        (score != null ? '<span class="score-mini' + (score < 80 ? ' low' : '') + '">최근 ' + score + '점</span>' : '') +
        ebookLink(u.ebook, 'sm') +
      '</div>' +
      (u.goals.length ? '<div class="uh-goal"><span class="ug-label">🎯 학습목표</span><ul class="ug-list">' + u.goals.map(function (g) { return '<li>' + esc(g) + '</li>'; }).join('') + '</ul></div>' : '') +
      (u.subs.length ? '<div class="uh-sub">' + u.subs.map(function (s) { return '<span class="sub-chip">' + esc(s) + '</span>'; }).join('') + '</div>' : '') +
      '<div class="uh-controls">' +
        '<select class="' + selectClass(us.status) + '" data-status-for="' + u.id + '" aria-label="단원 상태">' + statusOptions(us.status) + '</select>' +
        '<button type="button" class="star-btn' + (us.star ? ' on' : '') + '" data-star="' + u.id + '" aria-pressed="' + us.star + '" aria-label="약한 단원 별표">⭐</button>' +
        '<span class="unit-meta">평가 ' + us.attempts.length + '회 · 사진 ' + photoCount(us) + '장</span>' +
      '</div>' +
    '</section>';

    /* 교육과정 성취기준 (중등 단원에만 있음) */
    var stdBlock = '';
    if (u.standards && u.standards.length) {
      stdBlock = '<section class="block" id="standards">' +
        '<div class="block-head"><h3>📌 교육과정 성취기준</h3><span class="bh-sub">2022 개정 · ' + u.standards.length + '개</span></div>' +
        '<div class="block-body">' +
          '<ul class="std-list">' + u.standards.map(function (st) {
            return '<li><span class="std-code">[' + esc(st.code) + ']</span> ' + esc(st.text) + '</li>';
          }).join('') + '</ul>' +
          '<p class="hint">교육부 고시 2022 개정 교육과정(중학교 1~3학년군) 성취기준 원문이에요. 학교 진도와 채택 교과서에 맞추어 이 단원에서 배우는 기준을 골라요.</p>' +
        '</div>' +
      '</section>';
    }

    var diagramBlock = '';
    var dlist = (window.DIAGRAMS && window.DIAGRAMS[u.id]) || [];
    if (dlist.length) {
      diagramBlock = '<div class="diagram-list">' + dlist.map(function (d) {
        return '<figure class="concept-diagram" data-diagram="' + esc(d.id) + '">' +
          '<div class="cd-svg">' + d.svg + '</div>' +
          '<figcaption><strong>' + esc(d.title) + '</strong><span>' + esc(d.caption) + '</span></figcaption>' +
        '</figure>';
      }).join('') + '</div>';
    }

    var conceptBlock = '<section class="block">' +
      '<div class="block-head"><h3>핵심 개념</h3>' +
        '<label class="memo-switch"><input type="checkbox" id="blankMode"' + (blankMode ? ' checked' : '') + '> 빈칸 가리기</label>' +
      '</div>' +
      '<div class="block-body">' +
        '<div class="blank-tools">' +
          '<button type="button" class="soft-btn sm" data-blank-all="hide">모두 가리기</button>' +
          '<button type="button" class="soft-btn sm" data-blank-all="show">모두 보기</button>' +
          (blankMode ? '<span class="blank-hint">가려진 핵심 구절을 누르면 펼쳐져요</span>' : '') +
        '</div>' +
        '<ul class="concept-list">' + u.concepts.map(function (c) { return '<li>' + renderConceptText(c, blankMode) + '</li>'; }).join('') + '</ul>' +
        diagramBlock +
      '</div>' +
    '</section>';

    var termsBlock = '<section class="block">' +
      '<div class="block-head"><h3>중요 용어</h3><span class="bh-sub">' + (blankMode ? '눌러서 정답 보기' : '') + '</span></div>' +
      '<div class="block-body"><ul class="term-list">' +
        u.terms.map(function (t, i) {
          var id = 'term-' + i;
          var dd = blankMode
            ? '<button type="button" class="term-reveal" data-term="' + i + '" aria-label="' + esc(t.t) + ' 뜻 보기">정답 보기</button>'
            : esc(t.d);
          return '<li class="term-item"><dl><dt>' + esc(t.t) + '</dt><dd id="' + id + '"' + (blankMode ? ' class="masked-term"' : '') + '>' + dd + '</dd></dl></li>';
        }).join('') +
      '</ul></div>' +
    '</section>';

    /* 수행평가 대비 포인트 (중등 단원에만 있음) */
    var assessBlock = '';
    if (u.assessment) {
      var as = u.assessment;
      assessBlock = '<section class="block" id="assessment">' +
        '<div class="block-head"><h3>📝 수행평가 대비 포인트</h3><span class="bh-sub">' + esc(as.ratio || '') + '</span></div>' +
        '<div class="block-body">' +
          ((as.types && as.types.length) ? '<div class="as-types">' + as.types.map(function (t) { return '<span class="as-type">' + esc(t) + '</span>'; }).join('') + '</div>' : '') +
          (as.focus ? '<div class="as-focus"><strong>채점의 핵심</strong><p>' + esc(as.focus) + '</p></div>' : '') +
          ((as.tips && as.tips.length) ? '<div class="as-tips"><strong>준비 팁</strong><ul>' + as.tips.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul></div>' : '') +
          '<p class="hint">수행평가 유형과 비중은 학교 평가계획에 따라 달라요. 이 안내는 중학교에서 자주 쓰는 수행평가 경향을 정리한 거예요.</p>' +
        '</div>' +
      '</section>';
    }

    var linkedBlock = '';
    if (u.linkedBooks.length) {
      linkedBlock = '<section class="block" id="linkedBooks">' +
        '<div class="block-head"><h3>📚 교과연계도서</h3><span class="bh-sub">' + u.linkedBooks.length + '권 · 읽고 생각 넓히기</span></div>' +
        '<div class="block-body"><ul class="book-list">' +
        u.linkedBooks.map(function (b) {
          return '<li class="book-item">' +
            '<div class="book-top"><strong>' + esc(b.t) + '</strong>' +
              (b.tag ? '<span class="book-tag' + (b.tag === '교과서 수록' ? ' in' : '') + '">' + esc(b.tag) + '</span>' : '') +
            '</div>' +
            (b.a ? '<div class="book-author">' + esc(b.a) + '</div>' : '') +
            (b.why ? '<p class="book-why">' + esc(b.why) + '</p>' : '') +
          '</li>';
        }).join('') +
        '</ul></div></section>';
    }

    var qVal = us.question || '', aVal = us.answer || '';
    var qaBlock = '<div class="qa-card" id="qaCard">' +
      '<div class="qa-head"><strong>❓ 궁금한 점 · 질문 노트</strong><span class="qa-sub">질문을 복사해 채팅에 붙여넣어 보세요</span></div>' +
      '<label class="qa-label" for="questionArea">궁금한 점</label>' +
      '<textarea class="qa-area" id="questionArea" placeholder="이해 안 되는 부분을 적어 두세요">' + esc(qVal) + '</textarea>' +
      '<div class="qa-actions">' +
        '<button type="button" class="primary-btn sm" id="btnCopyQuestion">📋 질문 복사</button>' +
        '<span class="qa-status" id="qaStatus">' + (qVal.trim() ? '질문이 저장돼 있어요' : '입력하면 자동 저장돼요') + '</span>' +
      '</div>' +
      '<label class="qa-label" for="answerArea">답변 메모</label>' +
      '<textarea class="qa-area" id="answerArea" placeholder="설명 들은 내용이나 타카틴 답변을 붙여넣어 보관하세요">' + esc(aVal) + '</textarea>' +
    '</div>';

    var noteBlock = '<section class="block" id="noteBlock">' +
      '<div class="block-head"><h3>학습노트</h3><span class="bh-sub">이 기기에 자동 저장</span></div>' +
      '<div class="block-body">' +
        '<textarea class="note-area" id="noteArea" placeholder="헷갈린 것, 틀린 이유, 선생님이 짚어 준 것을 적어 두세요.">' + esc(us.note) + '</textarea>' +
        '<div class="note-status" id="noteStatus">' + (us.note.trim() ? '저장된 메모가 있어요' : '입력하면 자동으로 저장돼요') + '</div>' +
        qaBlock +
      '</div>' +
    '</section>';

    var attemptsBlock = '<section class="block">' +
      '<div class="block-head"><h3>단원평가 · 사진</h3><button type="button" class="soft-btn sm" id="btnAddAttempt">+ 기록 추가</button></div>' +
      '<div class="block-body">' +
        '<ul class="attempt-list" id="attemptList">' + renderAttempts(us) + '</ul>' +
        '<div id="attemptFormWrap" hidden></div>' +
      '</div>' +
    '</section>';

    els.sheetBody.innerHTML = hero + stdBlock + conceptBlock + termsBlock + assessBlock + linkedBlock + noteBlock + attemptsBlock + '<div class="sheet-foot-pad"></div>';
    els.sheetBody.scrollTop = keepScroll;
    bindSheetEvents();
  }

  function renderAttempts(us) {
    var list = (us.attempts || []).slice().sort(function (a, b) {
      var da = (a.date || '') + '|' + (a.addedAt || '');
      var db = (b.date || '') + '|' + (b.addedAt || '');
      return da < db ? 1 : da > db ? -1 : 0;
    });
    if (!list.length) {
      return '<li><p class="photo-empty">아직 기록이 없어요. 점수·오답 메모를 남기고 시험지 사진을 붙여 두세요.</p></li>';
    }
    return list.map(function (a) {
      var scoreHtml = a.score == null
        ? '<span class="at-score none">사진·메모</span>'
        : '<span class="at-score' + (a.score < 80 ? ' low' : '') + '">' + a.score + '점</span>';
      var thumbs = (a.photos || []).map(function (p) {
        return '<span class="thumb">' +
          '<button type="button" class="thumb-open" data-photo="' + p.id + '" data-attempt="' + a.id + '" aria-label="사진 크게 보기">' +
            '<img src="' + p.dataUrl + '" alt="첨부한 시험지 사진" loading="lazy">' +
          '</button>' +
          '<button type="button" class="thumb-del" data-del-photo="' + p.id + '" data-attempt="' + a.id + '" aria-label="사진 지우기">✕</button>' +
        '</span>';
      }).join('');
      return '<li class="attempt" data-attempt-row="' + a.id + '">' +
        '<div class="at-top">' + scoreHtml +
          '<span class="at-date">' + esc(prettyDate(a.date)) + '</span>' +
          '<button type="button" class="at-del" data-del-attempt="' + a.id + '">지우기</button>' +
        '</div>' +
        (a.memo ? '<div class="at-memo">' + esc(a.memo) + '</div>' : '') +
        (thumbs ? '<div class="thumbs">' + thumbs + '</div>' : '') +
      '</li>';
    }).join('');
  }

  function openUnit(id) {
    var u = UNIT_BY_ID[id];
    if (!u) return;
    currentUnitId = id;
    lastOpenedUnitId = id;
    refreshTitleSuggestion();
    pendingPhotos = [];
    lastFocus = document.activeElement;
    renderSheet();
    els.sheet.hidden = false;
    document.body.style.overflow = 'hidden';
    var closeBtn = $('.icon-btn', els.sheet);
    if (closeBtn) closeBtn.focus();
  }
  function closeSheet() {
    if (els.sheet.hidden) return;
    els.sheet.hidden = true;
    document.body.style.overflow = '';
    currentUnitId = null;
    pendingPhotos = [];
    if (lastFocus && lastFocus.focus) { try { lastFocus.focus(); } catch (e) {} }
    lastFocus = null;
  }
  function renderSheetIfOpen() {
    if (!currentUnitId || els.sheet.hidden) return;
    renderSheet();
  }

  function setStatus(id, st) {
    if (!STATUS[st]) return;
    var us = U(id);
    us.status = st;
    saveSoon();
    refreshAfterChange();
  }
  function toggleStar(id) {
    var us = U(id);
    us.star = !us.star;
    saveSoon();
    refreshAfterChange();
    toast(us.star ? '⭐ 약한 단원에 담았어요.' : '⭐ 표시를 풀었어요.');
  }
  function toggleFlag(id) {
    var us = U(id);
    us.status = us.status === 'today' ? 'review' : 'today';
    saveSoon();
    refreshAfterChange();
    toast(us.status === 'today' ? '🚩 오늘 진도로 표시했어요.' : '오늘 진도 표시를 풀었어요.');
  }
  function refreshAfterChange() {
    renderHead();
    renderUnits();
    if (ui.tab === 'today') renderToday();
    if (ui.tab === 'weak') renderWeak();
    if (ui.tab === 'more') renderMore();
    renderSheetIfOpen();
  }

  function bindSheetEvents() {
    var body = els.sheetBody;
    var note = $('#noteArea', body);
    var noteStatus = $('#noteStatus', body);
    var noteTimer = 0;

    if (note) {
      note.addEventListener('input', function () {
        var us = U(currentUnitId);
        us.note = note.value;
        noteStatus.textContent = '저장 중…';
        noteStatus.classList.remove('saved');
        clearTimeout(noteTimer);
        noteTimer = setTimeout(function () {
          saveNow();
          noteStatus.textContent = '저장됨 ✓';
          noteStatus.classList.add('saved');
          renderHead();
        }, 500);
      });
      note.addEventListener('blur', function () {
        if (currentUnitId) {
          U(currentUnitId).note = note.value;
          saveNow();
        }
      });
    }

    var qArea = $('#questionArea', body);
    var aArea = $('#answerArea', body);
    var qaStatus = $('#qaStatus', body);
    var qaTimer = 0;
    function saveQaSoon() {
      if (!currentUnitId) return;
      var us = U(currentUnitId);
      if (qArea) us.question = qArea.value;
      if (aArea) us.answer = aArea.value;
      if (qaStatus) { qaStatus.textContent = '저장 중…'; qaStatus.classList.remove('saved'); }
      clearTimeout(qaTimer);
      qaTimer = setTimeout(function () {
        if (!currentUnitId) return;
        saveNow();
        if (qaStatus) { qaStatus.textContent = '저장됨 ✓'; qaStatus.classList.add('saved'); }
      }, 500);
    }
    if (qArea) {
      qArea.addEventListener('input', saveQaSoon);
      qArea.addEventListener('blur', function () { if (currentUnitId) { U(currentUnitId).question = qArea.value; saveNow(); } });
    }
    if (aArea) {
      aArea.addEventListener('input', saveQaSoon);
      aArea.addEventListener('blur', function () { if (currentUnitId) { U(currentUnitId).answer = aArea.value; saveNow(); } });
    }
    var copyBtn = $('#btnCopyQuestion', body);
    if (copyBtn) copyBtn.addEventListener('click', function () {
      if (!currentUnitId) return;
      var u = UNIT_BY_ID[currentUnitId];
      if (!u) return;
      var qv = (qArea && qArea.value || '').trim();
      if (!qv) {
        toast('궁금한 점을 먼저 적어 주세요.');
        if (qArea) qArea.focus();
        return;
      }
      var us = U(currentUnitId);
      us.question = qArea.value;
      if (aArea) us.answer = aArea.value;
      saveNow();
      var unitLabel = /^[0-9]+$/.test(String(u.no)) ? u.no + '단원' : String(u.no);
      var text = '[' + u.semesterShort + ' ' + u.subjectName + ' · ' + unitLabel + ' ' + u.title + '] 질문: ' + qv;
      copyToClipboard(text).then(function (ok) {
        if (ok) {
          if (qaStatus) { qaStatus.textContent = '질문을 복사했어요'; qaStatus.classList.add('saved'); }
          toast('질문이 복사됐어요! 채팅에 붙여넣어 보세요');
        } else {
          if (qArea) { qArea.focus(); qArea.select(); }
          toast('복사하지 못했어요. 질문 칸을 길게 눌러 직접 복사해 주세요.');
        }
      });
    });

    var blankModeEl = $('#blankMode', body);
    if (blankModeEl) {
      blankModeEl.addEventListener('change', function () {
        state.prefs.blankMode = blankModeEl.checked;
        saveSoon();
        renderSheet();
      });
    }

    var addBtn = $('#btnAddAttempt', body);
    if (addBtn) addBtn.addEventListener('click', openAttemptForm);
  }

  /* 시트 안쪽 클릭은 한 번만 위임해 둔다(다시 그려도 중복 등록되지 않게) */
  function bindSheetBodyOnce() {
    var body = els.sheetBody;
    body.addEventListener('click', function (ev) {
      var t = ev.target;
      var blank = t.closest && t.closest('.blank');
      if (blank) {
        var masked = blank.classList.toggle('masked');
        blank.setAttribute('aria-label', masked ? '가려진 빈칸 보기' : '빈칸 가리기');
        return;
      }
      var ba = t.closest && t.closest('[data-blank-all]');
      if (ba) {
        var hide = ba.getAttribute('data-blank-all') === 'hide';
        $$('.blank', body).forEach(function (b) {
          b.classList.toggle('masked', hide);
          b.setAttribute('aria-label', hide ? '가려진 빈칸 보기' : '빈칸 가리기');
        });
        return;
      }
      var term = t.closest && t.closest('[data-term]');
      if (term) {
        var ti = Number(term.getAttribute('data-term'));
        var u = currentUnitId ? UNIT_BY_ID[currentUnitId] : null;
        if (u && u.terms[ti]) {
          var dd = term.parentNode;
          dd.innerHTML = esc(u.terms[ti].d);
          dd.classList.remove('masked-term');
        }
        return;
      }
      var delPhoto = t.closest && t.closest('[data-del-photo]');
      if (delPhoto) {
        ev.stopPropagation();
        askConfirm('사진을 지울까요?', '이 사진은 이 기기에서만 보관되고 있어요. 지우면 되돌릴 수 없어요.', '지우기').then(function (ok) {
          if (ok) deletePhoto(delPhoto.getAttribute('data-attempt'), delPhoto.getAttribute('data-del-photo'));
        });
        return;
      }
      var photo = t.closest && t.closest('[data-photo]');
      if (photo) { openLightbox(photo.getAttribute('data-attempt'), photo.getAttribute('data-photo')); return; }
    });
  }

  /* 사진 첨부 폼 */
  function openAttemptForm() {
    var wrap = $('#attemptFormWrap');
    if (!wrap) return;
    pendingPhotos = [];
    wrap.hidden = false;
    wrap.innerHTML =
      '<div class="attempt-form">' +
        '<div class="form-row">' +
          '<div class="field"><label for="afScore">점수 (없어도 돼요)</label><input id="afScore" type="number" min="0" max="100" inputmode="numeric" placeholder="예: 85"></div>' +
          '<div class="field"><label for="afDate">날짜</label><input id="afDate" type="date" value="' + todayStr() + '"></div>' +
        '</div>' +
        '<div class="form-row"><div class="field wide"><label for="afMemo">오답 메모</label><textarea id="afMemo" placeholder="틀린 문제, 다시 볼 개념을 적어 두세요."></textarea></div></div>' +
        '<div class="photo-pick">' +
          '<label class="soft-btn sm" for="afPhoto">📷 사진 추가</label>' +
          '<input id="afPhoto" type="file" accept="image/*" multiple hidden>' +
          '<span class="pp-hint">시험지·출력물을 찍거나 골라 주세요 (자동으로 줄여 저장해요)</span>' +
        '</div>' +
        '<div class="pending-thumbs" id="afThumbs"></div>' +
        '<p class="form-error" id="afError" hidden></p>' +
        '<div class="form-actions">' +
          '<button type="button" class="soft-btn sm" id="afCancel">취소</button>' +
          '<button type="button" class="primary-btn sm" id="afSave">저장</button>' +
        '</div>' +
      '</div>';

    $('#afCancel').addEventListener('click', function () {
      wrap.hidden = true;
      wrap.innerHTML = '';
      pendingPhotos = [];
    });

    $('#afPhoto').addEventListener('change', async function (ev) {
      var files = Array.prototype.slice.call(ev.target.files || []);
      ev.target.value = '';
      var err = $('#afError');
      err.hidden = true;
      if (!files.length) return;
      if (pendingPhotos.length + files.length > 6) {
        err.textContent = '사진은 한 번에 6장까지 붙일 수 있어요.';
        err.hidden = false;
        files = files.slice(0, Math.max(0, 6 - pendingPhotos.length));
      }
      toast('사진을 줄이는 중…');
      for (var i = 0; i < files.length; i++) {
        try {
          var shot = await compressImage(files[i]);
          pendingPhotos.push(shot);
        } catch (e) {
          err.textContent = '이 사진은 읽을 수 없어요. 다른 사진으로 해 보세요.';
          err.hidden = false;
        }
      }
      renderPendingThumbs();
    });

    $('#afSave').addEventListener('click', saveAttempt);
  }

  function renderPendingThumbs() {
    var box = $('#afThumbs');
    if (!box) return;
    box.innerHTML = pendingPhotos.map(function (p, i) {
      return '<span class="thumb"><img src="' + p.dataUrl + '" alt="붙일 사진 ' + (i + 1) + '">' +
        '<button type="button" class="thumb-del" data-pending-del="' + i + '" aria-label="이 사진 빼기">✕</button></span>';
    }).join('');
    $$('[data-pending-del]', box).forEach(function (b) {
      b.addEventListener('click', function () {
        pendingPhotos.splice(Number(b.getAttribute('data-pending-del')), 1);
        renderPendingThumbs();
      });
    });
  }

  async function compressImage(file) {
    var maxDim = 1200;
    var w = 0, h = 0, drawable = null;
    if (window.createImageBitmap) {
      try {
        drawable = await createImageBitmap(file, { imageOrientation: 'from-image' });
        w = drawable.width; h = drawable.height;
      } catch (e) { drawable = null; }
    }
    if (!drawable) {
      drawable = await new Promise(function (resolve, reject) {
        var img = new Image();
        var url = URL.createObjectURL(file);
        img.onload = function () { URL.revokeObjectURL(url); resolve(img); };
        img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('image load failed')); };
        img.src = url;
      });
      w = drawable.naturalWidth || drawable.width;
      h = drawable.naturalHeight || drawable.height;
    }
    var scale = Math.min(1, maxDim / Math.max(w, h));
    var cw = Math.max(1, Math.round(w * scale));
    var ch = Math.max(1, Math.round(h * scale));
    var canvas = document.createElement('canvas');
    canvas.width = cw; canvas.height = ch;
    var ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, cw, ch);
    ctx.drawImage(drawable, 0, 0, cw, ch);
    if (drawable.close) { try { drawable.close(); } catch (e) {} }
    var q = 0.72;
    var url = canvas.toDataURL('image/jpeg', q);
    while (url.length > 215000 && q > 0.4) {
      q = Math.round((q - 0.08) * 100) / 100;
      url = canvas.toDataURL('image/jpeg', q);
    }
    if (url.length > 260000) {
      var scale2 = 900 / Math.max(cw, ch);
      if (scale2 < 1) {
        var c2 = document.createElement('canvas');
        c2.width = Math.max(1, Math.round(cw * scale2));
        c2.height = Math.max(1, Math.round(ch * scale2));
        var x2 = c2.getContext('2d');
        x2.fillStyle = '#fff'; x2.fillRect(0, 0, c2.width, c2.height);
        x2.drawImage(canvas, 0, 0, c2.width, c2.height);
        canvas = c2; cw = c2.width; ch = c2.height;
        url = canvas.toDataURL('image/jpeg', 0.62);
      }
    }
    return { id: uid(), dataUrl: url, w: cw, h: ch, addedAt: new Date().toISOString() };
  }

  function saveAttempt() {
    if (!currentUnitId) return;
    var err = $('#afError');
    var scoreRaw = $('#afScore').value.trim();
    var date = $('#afDate').value || todayStr();
    var memo = $('#afMemo').value.trim();
    err.hidden = true;
    var score = null;
    if (scoreRaw !== '') {
      var n = Number(scoreRaw);
      if (!isFinite(n) || n < 0 || n > 100) {
        err.textContent = '점수는 0~100 사이 숫자로 넣어 주세요.';
        err.hidden = false;
        return;
      }
      score = Math.round(n);
    }
    if (score == null && !memo && !pendingPhotos.length) {
      err.textContent = '점수, 오답 메모, 사진 중 하나는 넣어 주세요.';
      err.hidden = false;
      return;
    }
    var us = U(currentUnitId);
    var before = deepCopy(us);
    us.attempts.push({
      id: uid(), score: score, date: date, memo: memo,
      photos: pendingPhotos.slice(), addedAt: new Date().toISOString()
    });
    if (!saveNow()) {
      state.units[currentUnitId] = before;
      return;
    }
    pendingPhotos = [];
    renderHead();
    renderUnits();
    if (ui.tab === 'weak') renderWeak();
    if (ui.tab === 'more') renderMore();
    renderSheet();
    var list = $('#attemptList');
    if (list) list.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    toast('평가 기록을 저장했어요.');
  }

  function deletePhoto(attemptId, photoId) {
    if (!currentUnitId) return;
    var us = U(currentUnitId);
    var at = us.attempts.filter(function (a) { return a.id === attemptId; })[0];
    if (!at) return;
    var before = deepCopy(us);
    at.photos = (at.photos || []).filter(function (p) { return p.id !== photoId; });
    if (!saveNow()) { state.units[currentUnitId] = before; return; }
    closeLightbox();
    renderHead(); renderUnits(); renderMore(); renderSheet();
    toast('사진을 지웠어요.');
  }

  function deleteAttempt(id) {
    if (!currentUnitId) return;
    var us = U(currentUnitId);
    var before = deepCopy(us);
    us.attempts = us.attempts.filter(function (a) { return a.id !== id; });
    if (!saveNow()) { state.units[currentUnitId] = before; return; }
    renderHead(); renderUnits(); renderMore(); renderSheet();
    toast('평가 기록을 지웠어요.');
  }

  /* 라이트박스 */
  var lbCtx = { attemptId: null, photoId: null };
  function openLightbox(attemptId, photoId) {
    if (!currentUnitId) return;
    var us = U(currentUnitId);
    var at = us.attempts.filter(function (a) { return a.id === attemptId; })[0];
    if (!at) return;
    var ph = (at.photos || []).filter(function (p) { return p.id === photoId; })[0];
    if (!ph) return;
    lbCtx = { attemptId: attemptId, photoId: photoId };
    els.lbImg.src = ph.dataUrl;
    els.lightbox.hidden = false;
  }
  function closeLightbox() {
    els.lightbox.hidden = true;
    els.lbImg.removeAttribute('src');
    lbCtx = { attemptId: null, photoId: null };
  }
  $('#lbClose').addEventListener('click', closeLightbox);
  $('#lightbox').addEventListener('click', function (ev) {
    if (ev.target === els.lightbox) closeLightbox();
  });
  $('#lbDelete').addEventListener('click', function () {
    if (!lbCtx.attemptId) return;
    askConfirm('사진을 지울까요?', '이 사진은 이 기기에서만 보관되고 있어요. 지우면 되돌릴 수 없어요.', '지우기').then(function (ok) {
      if (ok) deletePhoto(lbCtx.attemptId, lbCtx.photoId);
    });
  });

  /* ── 전역 클릭 위임 ──────────────────── */
  document.addEventListener('click', function (ev) {
    var t = ev.target;
    var tab = t.closest && t.closest('[data-tab]');
    if (tab) { setTab(tab.getAttribute('data-tab')); return; }
    var go = t.closest && t.closest('[data-goto]');
    if (go) { setTab(go.getAttribute('data-goto')); return; }

    var sem = t.closest && t.closest('[data-semester]');
    if (sem) { setSemester(sem.getAttribute('data-semester')); return; }

    var subj = t.closest && t.closest('[data-subject]');
    if (subj) { ui.subject = subj.getAttribute('data-subject'); lastOpenedUnitId = ''; renderUnits(); refreshTitleSuggestion(); return; }

    var fc = t.closest && t.closest('[data-status]');
    if (fc) { ui.status = fc.getAttribute('data-status'); renderUnits(); return; }

    var wf = t.closest && t.closest('[data-wfilter]');
    if (wf) { ui.weak = wf.getAttribute('data-wfilter'); renderWeak(); return; }

    var star = t.closest && t.closest('[data-star]');
    if (star) { ev.stopPropagation(); toggleStar(star.getAttribute('data-star')); return; }

    var flag = t.closest && t.closest('[data-flag]');
    if (flag) { ev.stopPropagation(); toggleFlag(flag.getAttribute('data-flag')); return; }

    var delAttempt = t.closest && t.closest('[data-del-attempt]');
    if (delAttempt) {
      ev.stopPropagation();
      var aid = delAttempt.getAttribute('data-del-attempt');
      askConfirm('평가 기록을 지울까요?', '점수·오답 메모·사진이 함께 지워져요.', '지우기').then(function (ok) {
        if (ok) deleteAttempt(aid);
      });
      return;
    }

    var unitEl = t.closest && t.closest('[data-unit]');
    if (unitEl) {
      if (t.closest('select, option')) return;
      openUnit(unitEl.getAttribute('data-unit'));
      return;
    }

    var closeS = t.closest && t.closest('[data-close-sheet]');
    if (closeS) { closeSheet(); return; }
    var closeG = t.closest && t.closest('[data-close-guide]');
    if (closeG) { closeGuide(); return; }
  });

  /* 상태 select */
  document.addEventListener('change', function (ev) {
    var sel = ev.target.closest && ev.target.closest('[data-status-for]');
    if (!sel) return;
    var id = sel.getAttribute('data-status-for');
    var st = sel.value;
    if (STATUS[st]) {
      sel.className = selectClass(st);
      setStatus(id, st);
      var boneun = { todo: '미완료로', review: '복습 중으로', today: '오늘 진도로', done: '완료로' };
      toast((boneun[st] || STATUS[st].label + '로') + ' 바꿨어요.');
    }
  });

  /* 단원 카드 키보드 열기 */
  document.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape') {
      if (!els.lightbox.hidden) { closeLightbox(); return; }
      if (!els.confirmBox.hidden) { closeConfirm(false); return; }
      if (!els.guide.hidden) { closeGuide(); return; }
      if (!els.sheet.hidden) { closeSheet(); return; }
    }
    if (ev.key === 'Enter' || ev.key === ' ') {
      var el = ev.target.closest && ev.target.closest('[data-unit][role="button"]');
      if (el && !ev.target.closest('button, select, a, textarea, input')) {
        ev.preventDefault();
        openUnit(el.getAttribute('data-unit'));
      }
    }
  });

  /* 안내 시트 */
  function openGuide() { els.guide.hidden = false; document.body.style.overflow = 'hidden'; }
  function closeGuide() { els.guide.hidden = true; if (els.sheet.hidden) document.body.style.overflow = ''; }
  $('#btnGuide').addEventListener('click', openGuide);

  /* 검색 */
  var searchTimer = 0;
  $('#searchInput').addEventListener('input', function () {
    var v = this.value;
    clearTimeout(searchTimer);
    searchTimer = setTimeout(function () { ui.q = v; renderUnits(); }, 120);
  });

  /* ── ⏱ 학습 시간 타이머 · 포트폴리오 학습기록 ─────────────── */
  var TIMER_KEY = 'textbook.studyTimer.v1';
  var STUDYLOG_KEY = 'textbook.studyLog.v1';
  var INBOX_KEY = 'readingPortfolio.externalInbox.v1';
  var PORTFOLIO_URL = 'https://jamsusim.github.io/reading-portfolio/?importStudy=1#portfolio';
  var timer = { sec: 0, paused: false };
  var scMinutesTouched = false;
  var scTitleTouched = false;
  var lastOpenedUnitId = '';
  (function loadTimer() {
    try {
      var t = JSON.parse(localStorage.getItem(TIMER_KEY) || 'null');
      if (t && typeof t === 'object') {
        timer.sec = Math.max(0, Math.floor(Number(t.sec) || 0));
        timer.paused = !!t.paused;
      }
    } catch (e) {}
  })();
  function fmtClock(sec) {
    sec = Math.max(0, Math.floor(sec || 0));
    var m = Math.floor(sec / 60), s = sec % 60;
    if (m >= 60) { var h = Math.floor(m / 60); return h + ':' + (m % 60 < 10 ? '0' : '') + (m % 60) + ':' + (s < 10 ? '0' : '') + s; }
    return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
  }
  function persistTimer() {
    try { localStorage.setItem(TIMER_KEY, JSON.stringify({ sec: timer.sec, paused: timer.paused })); } catch (e) {}
  }
  function autoMinutes() { return Math.max(1, Math.round(timer.sec / 60)); }
  function renderTimerUI() {
    var txt = fmtClock(timer.sec);
    var hc = $('#timerClock'); if (hc) hc.textContent = txt;
    var sc = $('#scClock'); if (sc) sc.textContent = txt;
    var tg = $('#timerToggle');
    if (tg) {
      tg.textContent = timer.paused ? '▶' : '⏸';
      tg.setAttribute('aria-label', timer.paused ? '타이머 다시 시작' : '타이머 일시정지');
      tg.title = timer.paused ? '다시 시작' : '일시정지';
    }
    if (!scMinutesTouched) { var mi = $('#scMinutes'); if (mi) mi.value = String(autoMinutes()); }
  }
  function startTimer() {
    renderTimerUI();
    setInterval(function () {
      if (document.visibilityState !== 'visible' || timer.paused) return;
      timer.sec += 1;
      persistTimer();
      renderTimerUI();
    }, 1000);
  }
  function suggestTitle() {
    if (lastOpenedUnitId && UNIT_BY_ID[lastOpenedUnitId]) {
      var u = UNIT_BY_ID[lastOpenedUnitId];
      return u.semesterLabel + ' · ' + u.subjectName + ' · ' + (u.no ? u.no + ' ' : '') + u.title;
    }
    if (ui.subject !== 'all') {
      var s = curSubject(ui.subject);
      if (s) return curSem().label + ' · ' + s.name;
    }
    return curSem().label + ' · 교과 복습';
  }
  function refreshTitleSuggestion() {
    if (scTitleTouched) return;
    var el = $('#scTitle');
    if (el) el.value = suggestTitle();
  }
  function loadStudyLog() {
    try { var v = JSON.parse(localStorage.getItem(STUDYLOG_KEY) || '[]'); return Array.isArray(v) ? v : []; }
    catch (e) { return []; }
  }
  function updateStudyCardMeta() {
    var el = $('#scTotal'); if (!el) return;
    var logs = loadStudyLog(), dk = todayStr(), n = 0, mins = 0;
    logs.forEach(function (r) { if (r && r.date === dk) { n++; mins += Number(r.minutes) || 0; } });
    el.textContent = '오늘 ' + n + '건 · ' + mins + '분';
  }
  function saveStudyRecord() {
    var minEl = $('#scMinutes');
    var mins = parseInt(minEl.value, 10);
    if (!mins || mins < 1 || mins > 300) { toast('분을 1~300 사이로 넣어 주세요.'); minEl.focus(); return; }
    var titleEl = $('#scTitle');
    var title = (titleEl.value || '').trim() || '교과 복습';
    var memoEl = $('#scMemo');
    var memo = (memoEl.value || '').trim();
    var scoreEl = $('#scScore');
    var score = scoreEl && scoreEl.value ? parseInt(scoreEl.value, 10) : '';
    if (isNaN(score)) score = '';
    var now = new Date();
    var rec = {
      id: 'tb-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7),
      date: todayStr(now),
      category: '교과',
      title: title.slice(0, 120),
      minutes: mins,
      score: score,
      memo: memo,
      sourceApp: 'textbook',
      createdAt: now.toISOString()
    };
    // (a) 독서·학습 포트폴리오 공통 인박스 (같은 jamsusim.github.io 도메인)
    var inboxOk = false;
    try {
      var inbox = [];
      var raw = localStorage.getItem(INBOX_KEY);
      if (raw) {
        try {
          var parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) inbox = parsed;
          else if (parsed && Array.isArray(parsed.items)) inbox = parsed.items;
          else if (parsed && typeof parsed === 'object' && (parsed.id || parsed.title)) inbox = [parsed];
        } catch (e2) { inbox = []; }
      }
      inbox.push(rec);
      localStorage.setItem(INBOX_KEY, JSON.stringify(inbox));
      inboxOk = true;
    } catch (e) { inboxOk = false; }
    // (b) 이 앱 자체 학습기록
    var logs = loadStudyLog();
    logs.push(rec);
    try { localStorage.setItem(STUDYLOG_KEY, JSON.stringify(logs)); } catch (e3) {}
    // (c) 저장하지 않은 시간 초기화
    timer.sec = 0;
    persistTimer();
    scMinutesTouched = false;
    renderTimerUI();
    updateStudyCardMeta();
    var done = $('#scDone');
    if (done) {
      done.hidden = false;
      done.innerHTML = (inboxOk ? '✓ 학습기록을 저장했어요' : '✓ 이 기기에 저장했어요') +
        ' · <a id="scPortfolioLink" href="' + PORTFOLIO_URL + '" target="_blank" rel="noopener">포트폴리오에서 확인하기 →</a>';
    }
    if (memoEl) memoEl.value = '';
    toast('학습기록을 저장했어요 · 타이머를 0으로 돌렸어요.');
  }
  function bindStudyCard() {
    var tgl = $('#timerToggle');
    if (tgl) tgl.addEventListener('click', function () {
      timer.paused = !timer.paused;
      persistTimer();
      renderTimerUI();
      toast(timer.paused ? '타이머를 멈췄어요.' : '타이머를 다시 시작했어요.');
    });
    var rst = $('#timerReset');
    if (rst) rst.addEventListener('click', function () {
      if (timer.sec <= 0) return;
      askConfirm('타이머를 0으로 돌릴까요?', '저장하지 않은 학습 시간이 사라져요.', '초기화').then(function (ok) {
        if (ok) { timer.sec = 0; persistTimer(); scMinutesTouched = false; renderTimerUI(); toast('타이머를 0으로 돌렸어요.'); }
      });
    });
    var mi = $('#scMinutes');
    if (mi) mi.addEventListener('input', function () { scMinutesTouched = true; });
    var ti = $('#scTitle');
    if (ti) ti.addEventListener('input', function () { scTitleTouched = true; });
    var sv = $('#scSave');
    if (sv) sv.addEventListener('click', saveStudyRecord);
  }

  /* ── 시작 ───────────────────────────── */
  function renderAll() {
    renderSemesterTabs();
    renderHead();
    renderUnits();
    renderToday();
    renderWeak();
    renderMore();
  }

  bindSheetBodyOnce();

  var initial = (location.hash || '').replace('#', '');
  setTab(initial || 'units');
  renderAll();
  setTab(ui.tab);
  bindStudyCard();
  refreshTitleSuggestion();
  updateStudyCardMeta();
  startTimer();

  window.addEventListener('pagehide', function () { saveNow(); persistTimer(); });
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden') { saveNow(); persistTimer(); }
  });

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () {});
    });
  }
})();
