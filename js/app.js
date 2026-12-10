/* 비밀 서재 — 화면 동작 */
(function () {
  'use strict';
  var P = window.SLParser;
  var $ = function (id) { return document.getElementById(id); };
  var reduceMotion = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  var MAX_BOOKS = 15; // 책장에 꽂을 수 있는 책은 최대 15권
  var KEY = { names: 'sl.names', lib: 'sl.lib', paste: 'sl.paste', view: 'sl.view', opts: 'sl.opts' };

  /* ---------- OOC 문구 (권수에 맞춰 만들어짐) ---------- */
  var FORMAT = ['〔START〕', '제목: 비 오던 날의 일기 (15자 이내)', '분류: 일기', '색: 틸 (토마토·머스타드·세이지·틸·보라 중 하나)', '첫장: 책 첫 장에 {{char}}가 적어 둔 짧은 한 줄', '내용: 3~5문장', '밑줄: 내용 중 가장 마음에 남는 한 문장'];
  function buildOOC(n, k) {
    var pick;
    if (k <= 0) pick = '일기·편지·메모·사진첩 중에서 고를 것.';
    else if (k >= n) pick = '일기·편지·메모·사진첩 중에서 고르고, ' + (n === 1 ? '' : n + '권 모두 ') + '{{user}}에 관한 책으로 할 것.';
    else pick = '일기·편지·메모·사진첩 중에서 고르고, ' + n + '권 중 ' + k + '권 이상은 {{user}}에 관한 책으로 할 것.';
    var lines = [
      '[OOC: 롤플레이 중단. 아래 요청에만 답할 것.',
      '{{char}}의 잠긴 책장에 꽂힌 비밀 기록 책 ' + n + '권을 쓸 것.',
      pick,
      '내용은 {{char}}의 말투와 설정을 지키고, 지금까지 {{char}}·{{user}} 사이에 있었던 일에 맞출 것.',
      n > 1 ? '〔START〕와 〔END〕 사이에 아래 형식으로만 쓰고, 책 사이는 === 한 줄로 나눌 것.' : '〔START〕와 〔END〕 사이에 아래 형식으로만 쓸 것.'
    ].concat(FORMAT);
    if (n > 1) lines.push('===', '(다음 책도 같은 형식)');
    lines.push('〔END〕', '형식 외의 말은 하지 말 것. 지문·대사·설명도 붙이지 말 것.]');
    return lines.join('\n');
  }
  function buildRetry(n) {
    var lines = [
      '[OOC: 롤플레이 중단. 방금 답은 형식이 맞지 않았음. 아래 요청에만 답할 것.',
      '{{char}}의 비밀 기록 책 ' + n + '권을 {{char}}의 말투 그대로, 〔START〕와 〔END〕 사이에 아래 형식으로만 쓸 것.' + (n > 1 ? ' 책 사이는 === 한 줄.' : ''),
      '〔START〕', '제목: 비 오던 날의 일기 (15자 이내)', '분류: 일기', '색: 틸', '첫장: 첫 장에 적은 한 줄', '내용: 3~5문장', '밑줄: 내용 속 한 문장'
    ];
    if (n > 1) lines.push('===');
    lines.push('〔END〕', '지문·대사·인사 없이, 형식 외의 말은 하지 말 것.]');
    return lines.join('\n');
  }

  var SAMPLE = [
    '*{{char}}는 한참 망설이다 서랍 깊은 곳에서 작은 열쇠를 꺼낸다.*',
    '"…웃지 마. 진짜로."',
    '〔START〕',
    '제목: 비 오던 날의 일기',
    '분류: 일기',
    '색: 틸',
    '첫장: 누가 읽으면 곤란한 날들.',
    '내용: 오늘도 비가 왔다. 우산을 두고 나온 건 일부러였다. 젖은 어깨로 돌아왔더니 {{user}}가 말없이 수건을 건넸다. 고맙다는 말은 끝내 못 했다.',
    '밑줄: 우산을 두고 나온 건 일부러였다.',
    '===',
    '제목: 부치지 못한 편지',
    '분류: 편지',
    '색: 토마토',
    '첫장: 받는 사람 — 너. 보내는 날 — 아마 없음.',
    '내용: {{user}}에게. 네가 웃을 때마다 나는 괜히 창밖을 본다. 들키면 안 되니까.',
    '이 편지도 결국 서랍에 넣겠지.',
    '밑줄: 들키면 안 되니까.',
    '===',
    '제목: 냉장고 메모',
    '분류: 메모',
    '색: 머스타드',
    '첫장: 장 보러 가기 전에 꼭 볼 것.',
    '내용: 우유, 달걀, 레몬. {{user}}가 좋아하는 복숭아 맛 사탕 — 잊지 말 것. 두 봉지.',
    '밑줄: 복숭아 맛 사탕 — 잊지 말 것.',
    '===',
    '제목: 바닷가 사진첩',
    '분류: 사진첩',
    '색: 세이지',
    '첫장: 버리려다 못 버린 것들.',
    '내용: 사진 세 장. 파도, 모래 위 발자국 두 쌍, 그리고 초점이 나간 누군가의 옆얼굴.',
    '밑줄: 그 사진만은 버리지 못했다.',
    '===',
    '제목: 열쇠의 행방',
    '분류: 메모',
    '색: 보라',
    '첫장: 이 책을 찾았다면, 모른 척해 줘.',
    '내용: 맨 아래 칸의 책은 아직 아무에게도 보여주지 않는다. 열쇠는 내가 가지고 있다.',
    '밑줄: 아직 아무에게도',
    '〔END〕',
    '*{{char}}가 고개를 돌린다.*'
  ].join('\n');

  /* ---------- 저장소 ---------- */
  function load(k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* 저장 불가 환경 */ } }

  var names = { user: '', char: '' }; // 이름 입력은 받지 않아요 ({{user}}·{{char}} 그대로)
  var lib = load(KEY.lib, { books: [], goal: 12 });
  if (!lib || !Array.isArray(lib.books)) lib = { books: [], goal: 12 };
  lib.books = lib.books.slice(0, MAX_BOOKS);
  if (!(lib.goal >= 1)) lib.goal = 12; if (lib.goal > MAX_BOOKS) lib.goal = MAX_BOOKS;
  var opts = load(KEY.opts, { n: 4, k: 3 });
  if (!opts || !(opts.n >= 1)) opts = { n: 4, k: 3 };
  var sample = null;          // 예시 화면일 때 { books, goal }
  var view = load(KEY.view, 'wood') === 'app' ? 'app' : 'wood';
  var pendingCelebrate = false;

  function curLib() { return sample || lib; }
  function charName() { return sample ? sample.char : ''; }
  function shelfName(word) { var c = charName(); return c ? c + '의 ' + word : '비밀 ' + word; }

  function fill(tpl, u, c) {
    return tpl.replace(/\{\{\s*user\s*\}\}/g, u || '{{user}}').replace(/\{\{\s*char\s*\}\}/g, c || '{{char}}');
  }

  /* ---------- 토스트·복사 ---------- */
  var toastTimer;
  function toast(msg, ms) {
    var t = $('toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.classList.remove('show'); }, ms || 2000);
  }
  function legacyCopy(box) {
    try {
      box.focus({ preventScroll: true }); box.select(); box.setSelectionRange(0, box.value.length);
      return document.execCommand && document.execCommand('copy');
    } catch (e) { return false; }
  }
  function copyFrom(box, btn) {
    var text = box.value;
    var done = function () {
      toast('복사됐어요');
      if (btn) {
        var old = btn.dataset.label || btn.textContent; btn.dataset.label = old;
        var lab = btn.querySelector('.lbl') || btn; old = lab.textContent;
        lab.textContent = '복사됨'; btn.classList.add('is-done');
        setTimeout(function () { lab.textContent = old; btn.classList.remove('is-done'); }, 1600);
      }
    };
    var fail = function () {
      var det = box.closest('details'); if (det) det.open = true;
      if (legacyCopy(box)) { done(); return; }
      box.focus(); box.select(); try { box.setSelectionRange(0, text.length); } catch (e) {}
      toast('자동 복사가 막혀 있어요. 선택된 글자를 길게 눌러 직접 복사해 주세요.', 4200);
    };
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(done, fail);
    else fail();
  }

  /* ---------- 입력 ---------- */
  var oocBox = $('ooc-box'), paste = $('paste-box');
  function renderOOC() {
    oocBox.value = fill(buildOOC(opts.n, opts.k), names.user.trim(), names.char.trim());
    $('ooc-count').textContent = opts.n + '권 · ' + oocBox.value.length + '자';
    renderPlan();
  }
  function clampInt(v, lo, hi, d) { v = Math.round(Number(v)); if (!isFinite(v)) v = d; return Math.min(hi, Math.max(lo, v)); }
  function renderPlan() {
    var plan = $('plan'); if (!plan) return;
    var read = lib.books.length, goal = lib.goal, left = Math.max(0, goal - read);
    plan.textContent = '';
    var add = function (t, strong) { plan.appendChild(strong ? el('b', null, t) : document.createTextNode(t)); };
    add('책장 칸 '); add(goal + '개', true); add(' · 꽂힌 책 '); add(read + '권', true);
    if (left > 0) { add(' · 남은 '); add(left + '칸', true); add('은 한 번에 ' + opts.n + '권씩 OOC 약 '); add(Math.ceil(left / opts.n) + '번', true); add('이면 다 차요.'); }
    else add(' · 책장이 다 찼어요. 목표를 늘리면 빈 칸이 더 생겨요.');
  }
  var optGoal = $('opt-goal'), optN = $('opt-n'), optK = $('opt-k');
  function syncOptInputs() { optGoal.value = lib.goal; optN.value = opts.n; optK.value = opts.k; optK.max = opts.n; }
  function setGoal(g) {
    lib.goal = clampInt(g, 1, MAX_BOOKS, 12); save(KEY.lib, lib); syncOptInputs();
    if (!sample && !$('result').hidden) renderAll(false);
    renderPlan();
  }
  optGoal.addEventListener('change', function () { setGoal(this.value); });
  optN.addEventListener('change', function () {
    opts.n = clampInt(this.value, 1, 8, 4); opts.k = Math.min(opts.k, opts.n);
    save(KEY.opts, opts); syncOptInputs(); renderOOC();
  });
  optK.addEventListener('change', function () {
    opts.k = clampInt(this.value, 0, opts.n, Math.min(3, opts.n));
    save(KEY.opts, opts); syncOptInputs(); renderOOC();
  });
  $('btn-fit').addEventListener('click', function () {
    var left = Math.max(0, lib.goal - lib.books.length);
    if (!left) { toast('책장이 이미 다 찼어요. 목표 권수를 늘려 보세요.', 2600); return; }
    opts.n = Math.min(8, left); opts.k = Math.min(opts.k, opts.n);
    save(KEY.opts, opts); syncOptInputs(); renderOOC();
    toast(left > 8 ? '한 번에 최대 8권으로 맞췄어요' : '남은 ' + left + '칸에 맞춰 OOC를 바꿨어요', 2400);
  });
  paste.value = load(KEY.paste, '');
  var pasteTimer;
  paste.addEventListener('input', function () { clearTimeout(pasteTimer); pasteTimer = setTimeout(function () { save(KEY.paste, paste.value); }, 300); });
  $('btn-copy').addEventListener('click', function () { copyFrom(oocBox, this); });
  $('btn-paste-clear').addEventListener('click', function () { paste.value = ''; save(KEY.paste, ''); hideNotice(); paste.focus(); });

  /* ---------- 안내 ---------- */
  var notice = $('notice');
  function hideNotice() { notice.hidden = true; notice.textContent = ''; }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function showOk(msg) { notice.className = 'notice ok'; notice.textContent = ''; notice.appendChild(el('p', null, msg)).style.margin = '0'; notice.hidden = false; }
  function showProblem(problem) {
    var why = {
      empty: ['붙여넣기 칸이 비어 있어요.', '캐릭터 채팅에서 받은 답을 길게 눌러 복사한 뒤 여기에 붙여넣어 주세요.'],
      'markers-empty': ['〔START〕와 〔END〕 사이가 비어 있어요.', '답이 중간에 잘렸거나, 표시만 쓰고 내용을 빼먹은 것 같아요.'],
      'no-title': ['책 내용은 보이는데 "제목:" 항목이 없어요.', '제목이 없는 책은 책장에 꽂을 수 없어요. 각 책 맨 위에 "제목:"을 써 달라고 해 주세요.'],
      'no-fields': ['"제목:", "내용:" 같은 항목을 찾지 못했어요.', '캐릭터가 OOC를 무시하고 롤플레이로 답한 것 같아요.']
    }[problem] || ['답을 읽지 못했어요.', ''];
    notice.className = 'notice'; notice.textContent = '';
    notice.appendChild(el('h3', null, '책을 한 권도 찾지 못했어요'));
    var ul = el('ul'); why.forEach(function (w) { if (w) ul.appendChild(el('li', null, w)); }); notice.appendChild(ul);
    notice.appendChild(el('p', null, '아래 OOC를 다시 보내 보세요. 형식을 더 엄격하게 요청해요.'));
    var ta = el('textarea'); ta.readOnly = true; ta.rows = 3; ta.value = fill(buildRetry(opts.n), names.user.trim(), names.char.trim()); ta.setAttribute('aria-label', '다시 보낼 OOC');
    notice.appendChild(ta);
    var b = el('button', 'btn btn-main', '다시 보낼 OOC 복사'); b.type = 'button';
    b.addEventListener('click', function () { copyFrom(ta, b); });
    var row = el('div', 'row'); row.appendChild(b); notice.appendChild(row);
    notice.hidden = false;
  }

  /* ---------- 변환 ---------- */
  $('btn-convert').addEventListener('click', function () {
    var r = P.parse(paste.value);
    save(KEY.paste, paste.value);
    if (!r.books.length) { showProblem(r.problem); notice.scrollIntoView({ behavior: smooth(), block: 'center' }); return; }
    var before = lib.books.length, dup = 0, full = 0, newIds = [];
    r.books.forEach(function (b) {
      if (lib.books.some(function (x) { return x.title === b.title && x.content === b.content; })) { dup++; return; }
      if (lib.books.length >= MAX_BOOKS) { full++; return; }
      b.id = 'b' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      b.addedAt = Date.now();
      lib.books.push(b); newIds.push(b.id);
    });
    save(KEY.lib, lib); renderPlan();
    var msg = '책 ' + newIds.length + '권을 책장에 꽂았어요.';
    var extra = [];
    if (r.skipped) extra.push('제목이 없는 블록 ' + r.skipped + '개는 건너뛰었어요');
    if (dup) extra.push('이미 꽂힌 책 ' + dup + '권은 다시 꽂지 않았어요');
    if (full) extra.push('책장은 최대 ' + MAX_BOOKS + '권이라 ' + full + '권은 꽂지 못했어요');
    if (r.markers === 'none') extra.push('〔START〕〔END〕 표시가 없어 글 전체에서 찾았어요');
    showOk(msg + (extra.length ? ' (' + extra.join(' · ') + ')' : ''));
    if (before < lib.goal && lib.books.length >= lib.goal) pendingCelebrate = true;
    sample = null;
    showResult({ newIds: newIds, closed: true });
  });

  /* ---------- 결과 그리기 ---------- */
  var resultSec = $('result'), caseEl = document.querySelector('.case');
  function smooth() { return reduceMotion.matches ? 'auto' : 'smooth'; }

  function showResult(opts) {
    resultSec.hidden = false;
    $('sample-band').hidden = !sample;
    setView(view, true);
    setDoors(false, true);
    renderAll(true, opts && opts.newIds);
    if (view === 'app') maybeCelebrate();
    requestAnimationFrame(function () { resultSec.scrollIntoView({ behavior: smooth(), block: 'start' }); });
  }

  function stats() {
    var L = curLib(), read = L.books.length, goal = L.goal, left = Math.max(0, goal - read);
    document.querySelectorAll('[data-stat]').forEach(function (n) {
      var k = n.getAttribute('data-stat');
      if (k === 'read') n.textContent = read;
      else if (k === 'goal') n.textContent = goal;
      else if (k === 'left') n.textContent = left;
      else if (k === 'msg') {
        n.textContent = '';
        if (left > 0) n.textContent = '목표까지 ' + left + '권 남았어요';
        else n.appendChild(el('span', 'yay', read > goal ? '목표 달성! 목표보다 ' + (read - goal) + '권 더 채웠어요' : '목표 달성! ' + goal + '권을 모두 채웠어요'));
      }
    });
  }

  function renderAll(withAnim, newIds) {
    var c = charName();
    $('nameplate').textContent = shelfName('서재');
    $('app-title').textContent = shelfName('책장');
    $('in-goal').value = curLib().goal;
    stats();
    layout('wood', withAnim ? newIds : null);
    layout('app', withAnim ? newIds : null);
  }

  // 책 크기는 제목으로 정해서 다시 그려도 같게
  function dims() { return { w: SPINE_W, h: SPINE_H }; }

  var LOCK_HTML = '<span class="lock" aria-hidden="true"><i class="shackle"></i><i class="lbody"></i></span>';
  var SUCCULENT = '<svg viewBox="0 0 60 86" aria-hidden="true"><path d="M30 52 C18 46 10 36 12 28 C20 32 26 40 30 52Z" fill="#7fa67a"/><path d="M30 52 C42 46 50 36 48 28 C40 32 34 40 30 52Z" fill="#8bb486"/><path d="M30 52 C24 40 24 28 30 18 C36 28 36 40 30 52Z" fill="#9cc496"/><path d="M30 54 C20 52 10 48 6 42 C16 40 24 46 30 54Z" fill="#6f9a6b"/><path d="M30 54 C40 52 50 48 54 42 C44 40 36 46 30 54Z" fill="#78a274"/><path d="M14 54h32l-4 30H18z" fill="#d98b5f"/><rect x="12" y="52" width="36" height="7" rx="2" fill="#e8a074"/></svg>';
  var FLOWER = '<svg viewBox="0 0 60 86" aria-hidden="true"><path d="M30 56V22" stroke="#6f9a6b" stroke-width="3"/><path d="M30 46c-8-2-12-8-12-14 7 1 11 6 12 14z" fill="#86b07f"/><path d="M30 40c8-2 12-8 12-14-7 1-11 6-12 14z" fill="#7aa574"/><path d="M22 14c0-6 4-9 8-11 4 2 8 5 8 11 0 6-4 9-8 9s-8-3-8-9z" fill="#e8737a"/><path d="M26 10c1-4 3-6 4-7 1 1 3 3 4 7" fill="none" stroke="#c9545d" stroke-width="1.5"/><path d="M16 56h28l-4 28H20z" fill="#7aa0b8"/><rect x="14" y="54" width="32" height="7" rx="2" fill="#8fb4cb"/></svg>';

  function makeSpine(book, idx, isNew, delay) {
    var d = dims(book);
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'spine c-' + book.color + (isNew ? ' is-new' : '');
    b.style.setProperty('--w', d.w + 'px'); b.style.setProperty('--h', d.h + 'px');
    if (isNew) b.style.setProperty('--d', delay + 's');
    b.setAttribute('aria-label', book.title + (book.cat ? ' (' + book.cat + ')' : '') + ' — 펼쳐 읽기');
    b.dataset.idx = idx;
    var sl = el('span', 'sl'); sl.setAttribute('aria-hidden', 'true');
    b.appendChild(sl);
    if (isNew) b.appendChild(el('span', 'veil'));
    b._dims = d;
    return b;
  }
  // 책등 제목: 세로 한 줄, 자르지 않고 길면 글씨를 줄여 끝까지 보여 줌
  function fillLabel(b, title, scale) {
    var sl = b.querySelector('.sl'); sl.textContent = '';
    var chars = Array.from(title.replace(/\s+/g, ' ').trim());
    var units = chars.reduce(function (a, ch) { return a + (ch === ' ' ? 0.4 : 1); }, 0) || 1;
    var room = SPINE_H * scale - (scale < 1 ? 20 : 40); // 위아래 금띠 자리 빼고
    var fs = Math.min(13 * scale, room / (units * 1.04));
    sl.style.fontSize = fs.toFixed(2) + 'px';
    chars.forEach(function (ch) { var x = el('b', null, ch === ' ' ? ' ' : ch); if (ch === ' ') x.style.height = '.4em'; sl.appendChild(x); });
  }

  var SPINE_W = 38, SPINE_H = 190; // 모든 책은 같은 크기
  function layout(which, newIds) {
    var box = $(which === 'wood' ? 'shelves-wood' : 'shelves-app');
    var L = curLib();
    box.textContent = '';
    var W = box.clientWidth;
    if (!W) return; // 숨겨진 보기는 나중에
    var scale = which === 'app' ? 0.8 : 1;
    box.style.setProperty('--s', scale);
    box.style.setProperty('--sh', SPINE_H + 'px');
    var pad = which === 'wood' ? 16 : 4, gap = which === 'wood' ? 3 : 4;
    var avail = W - pad;
    var items = [];
    var newSet = {}; (newIds || []).forEach(function (id) { newSet[id] = true; });
    var nNew = 0, sw = SPINE_W * scale;
    L.books.forEach(function (bk, i) {
      var isNew = !!newSet[bk.id];
      var s = makeSpine(bk, i, isNew, isNew ? (nNew++) * 0.12 : 0);
      items.push({ el: s, w: sw, title: bk.title });
    });
    // 받은 책까지만 꽂음 (목표가 더 커도 빈 번호 칸은 만들지 않음)
    for (var n = L.books.length + 1; false && n <= L.goal; n++) {
      var e = el('div', 'spine empty'); e.setAttribute('role', 'img'); e.setAttribute('aria-label', '빈 칸 ' + n + '번');
      e.style.setProperty('--w', SPINE_W + 'px'); e.style.setProperty('--h', SPINE_H + 'px');
      e.appendChild(el('span', 'no', String(n)));
      items.push({ el: e, w: sw });
    }
    var lk = el('button', 'spine locked'); lk.type = 'button';
    lk.style.setProperty('--w', SPINE_W + 'px'); lk.style.setProperty('--h', SPINE_H + 'px');
    lk.setAttribute('aria-label', '잠긴 책 — 열리지 않음');
    lk.innerHTML = LOCK_HTML; // 고정된 모양만 넣음 (사용자 글자 아님)
    items.push({ el: lk, w: sw, locked: true });

    var plantW = 60 * scale + 6, leanExtra = 30 * scale;
    // 책장 폭 안에서 줄을 바꿔 가며 꽂음 (옆으로 넘치지 않음)
    var rowW = avail, rows = [[]], used = 0, ri = 0;
    items.forEach(function (it) {
      var reserve = ri === 0 ? plantW + leanExtra : 0;
      if (rows[ri].length && used + it.w + gap > rowW - reserve) { rows.push([]); ri++; used = 0; }
      rows[ri].push(it); used += it.w + gap;
    });
    while (rows.length < 2) rows.push([]); // 선반은 늘 2칸 (책장 높이 유지)
    var track = el('div', 'track');
    rows.forEach(function (row, r) {
      var shelf = el('div', 'shelf');
      var rowEl = el('div', 'shelf-row');
      var usedW = 0;
      row.forEach(function (it, k) {
        if (it.title != null) fillLabel(it.el, it.title, scale);
        if (r === 0 && k === row.length - 1 && it.title != null && row.length > 1) it.el.classList.add('lean');
        rowEl.appendChild(it.el); usedW += it.w + gap;
      });
      if (r === 0) { rowEl.appendChild(el('span', 'spacer')); var p1 = el('span', 'plant'); p1.innerHTML = SUCCULENT; rowEl.appendChild(p1); }
      else if (r === rows.length - 1 && usedW + plantW <= rowW) { rowEl.appendChild(el('span', 'spacer')); var p2 = el('span', 'plant'); p2.innerHTML = FLOWER; rowEl.appendChild(p2); }
      shelf.appendChild(rowEl);
      var board = el('div', 'shelf-board');
      board.appendChild(el('span', 'plate', '서가 ' + (r + 1)));
      shelf.appendChild(board);
      track.appendChild(shelf);
    });
    box.appendChild(track);
  }

  /* ---------- 보기 전환 ---------- */
  function setView(v, silent) {
    view = v; save(KEY.view, v);
    $('tab-wood').setAttribute('aria-selected', v === 'wood');
    $('tab-app').setAttribute('aria-selected', v === 'app');
    $('view-wood').hidden = v !== 'wood';
    $('view-app').hidden = v !== 'app';
    $('btn-close-doors').style.display = v === 'wood' ? '' : 'none';
    if (!silent) { layout(v); if (v === 'app') maybeCelebrate(); }
  }
  $('tab-wood').addEventListener('click', function () { setView('wood'); });
  $('tab-app').addEventListener('click', function () { setView('app'); });

  /* ---------- 목표 ---------- */
  $('in-goal').addEventListener('change', function () {
    var g = Math.round(Number(this.value));
    if (!isFinite(g) || g < 1) g = 1; if (g > MAX_BOOKS) g = MAX_BOOKS;
    this.value = g;
    curLib().goal = g;
    if (!sample) { save(KEY.lib, lib); syncOptInputs(); renderPlan(); }
    renderAll(false);
  });

  /* ---------- 책장 문 ---------- */
  var doorTimer = null, doorsBusy = false;
  function setDoors(open, instant) {
    $('btn-close-doors').hidden = !open;
    clearTimeout(doorTimer);
    if (instant || reduceMotion.matches) caseEl.classList.add('no-anim');
    caseEl.classList.toggle('is-open', open);
    $('doors').setAttribute('aria-expanded', open);
    $('doors').setAttribute('aria-label', open ? '책장 문 열림' : '책장 문 열기');
    if (instant || reduceMotion.matches) {
      void caseEl.offsetWidth; doorsBusy = false;
      requestAnimationFrame(function () { caseEl.classList.remove('no-anim'); });
      if (open) maybeCelebrate();
      return;
    }
    doorsBusy = true;
    doorTimer = setTimeout(function () { doorsBusy = false; if (open) maybeCelebrate(); }, 1050);
  }
  $('doors').addEventListener('click', function () { setDoors(true); });
  // 문이 움직이는 중에 누르면 바로 끝
  $('case-body').addEventListener('click', function (e) {
    if (doorsBusy) { e.stopPropagation(); e.preventDefault(); setDoors(caseEl.classList.contains('is-open'), true); }
  }, true);
  $('btn-close-doors').addEventListener('click', function () { setDoors(false); });
  $('btn-reread').addEventListener('click', function () {
    if (view !== 'wood') setView('wood');
    setDoors(false, true);
    caseEl.scrollIntoView({ behavior: smooth(), block: 'center' });
    setTimeout(function () { setDoors(true); }, reduceMotion.matches ? 0 : 450);
  });

  /* ---------- 축하 ---------- */
  function maybeCelebrate() {
    if (!pendingCelebrate) return;
    var box = $(view === 'wood' ? 'shelves-wood' : 'shelves-app');
    if (!box.clientWidth) return;
    pendingCelebrate = false;
    if (reduceMotion.matches) { toast('목표 달성! 책장을 모두 채웠어요'); return; }
    var c = el('div', 'confetti');
    var colors = ['#c4553f', '#cf9c39', '#8a9a66', '#2f7774', '#866b8c', '#f4b6c4', '#f3df86'];
    for (var i = 0; i < 28; i++) {
      var p = el('i'); p.style.left = (Math.random() * 100) + '%'; p.style.background = colors[i % colors.length];
      p.style.animationDelay = (Math.random() * 0.6) + 's'; c.appendChild(p);
    }
    box.appendChild(c);
    box.appendChild(el('div', 'cheer', '목표 달성! 🎉'));
    setTimeout(function () { c.remove(); var ch = box.querySelector('.cheer'); if (ch) ch.remove(); }, 3200);
  }

  /* ---------- 잠긴 책 / 책 펼치기 ---------- */
  var LOCK_LINES = ['이 책은 끝까지 열리지 않아요.', '자물쇠가 단단히 잠겨 있어요. 열쇠는 책장 주인만 가지고 있대요.', '…아직은 안 된대요.'];
  var lockN = 0;
  function onShelfClick(e) {
    var s = e.target.closest('.spine');
    if (!s || s.classList.contains('empty')) return;
    if (s.classList.contains('locked')) {
      s.classList.remove('shake'); void s.offsetWidth; s.classList.add('shake');
      toast(fill(LOCK_LINES[lockN++ % LOCK_LINES.length], '', charName()), 2400);
      return;
    }
    openBook(Number(s.dataset.idx), s);
  }
  $('shelves-wood').addEventListener('click', onShelfClick);
  $('shelves-app').addEventListener('click', onShelfClick);

  var reader = $('reader'), fly = $('fly'), cover = $('cover');
  var rState = 'closed', rTimers = [], rSpine = null, rIdx = -1;
  function clearR() { rTimers.forEach(clearTimeout); rTimers = []; }
  function later(fn, ms) { rTimers.push(setTimeout(fn, ms)); }

  function fillBook(book, idx) {
    $('pg-cat').textContent = book.cat || '분류 · 기록 없음';
    $('pg-title').textContent = book.title;
    $('cf-title').textContent = book.title;
    // 왼쪽 쪽: 첫 장에 적힌 한 줄 → 밑줄 친 문장 (제목·분류는 오른쪽에만)
    $('leaf-first').textContent = book.first || '';
    $('leaf-first').hidden = !book.first;
    $('leaf-quote').textContent = book.underline ? '“' + book.underline + '”' : '';
    $('leaf-quote').hidden = !book.underline;
    var pc = $('pg-content'); pc.textContent = ''; pc.classList.remove('none');
    var q = $('pg-quote'), qt = $('pg-quote-text'); qt.textContent = ''; qt.classList.remove('none'); q.hidden = true;
    if (!book.content) { pc.textContent = '기록 없음'; pc.classList.add('none'); }
    var loc = P.locateUnderline(book.content, book.underline);
    if (book.content && loc) {
      pc.appendChild(document.createTextNode(book.content.slice(0, loc.start)));
      pc.appendChild(el('mark', 'hl', book.content.slice(loc.start, loc.end)));
      pc.appendChild(document.createTextNode(book.content.slice(loc.end)));
    } else {
      if (book.content) pc.textContent = book.content;
      q.hidden = false;
      if (book.underline) qt.appendChild(el('mark', null, '“' + book.underline + '”'));
      else { qt.textContent = '기록 없음'; qt.classList.add('none'); }
    }
    $('page-right').querySelector('.page-scroll').scrollTop = 0;
  }

  function spineTransform(spine) {
    var S = spine.getBoundingClientRect(), C = cover.getBoundingClientRect();
    return 'translate(' + (S.left - C.left) + 'px,' + (S.top - C.top) + 'px) scale(' + (S.width / C.width) + ',' + (S.height / C.height) + ')';
  }

  function openBook(idx, spine) {
    var book = curLib().books[idx]; if (!book) return;
    clearR(); rSpine = spine; rIdx = idx; rState = 'flying';
    fillBook(book, idx);
    var cs = getComputedStyle(spine);
    var cf = $('cover-front');
    cf.style.backgroundColor = cs.backgroundColor; cf.style.color = cs.color;
    reader.classList.remove('on', 'opened', 'no-anim');
    centerOnShelf();
    reader.hidden = false;
    document.body.style.overflow = 'hidden';
    fly.style.transition = 'none'; fly.style.transform = 'none';
    var Pw = cover.getBoundingClientRect().width;
    fly.style.transformOrigin = (Pw / 2) + 'px 0';
    reader.style.setProperty('--shift-open', (window.innerWidth >= Pw * 2 + 24 ? 0 : -Pw / 2) + 'px');
    if (reduceMotion.matches) { finishOpen(); spine.classList.add('is-out'); return; }
    fly.style.transform = spineTransform(spine);
    void fly.offsetWidth;
    spine.classList.add('is-out');
    fly.style.transition = 'transform .55s cubic-bezier(.3,.7,.2,1)';
    fly.style.transform = 'none';
    reader.classList.add('on');
    fitPages();
    later(function () { rState = 'opening'; reader.classList.add('opened'); }, 560);
    later(function () { rState = 'open'; $('btn-shelve').focus({ preventScroll: true }); }, 560 + 820);
  }
  // 책은 화면 가운데가 아니라 책장(앱 보기면 폰) 한가운데에서 펼쳐짐
  function centerOnShelf() {
    var t = document.querySelector(view === 'app' ? '#view-app .phone' : '#view-wood .case');
    if (!t || !t.offsetWidth) { reader.style.removeProperty('--cx'); reader.style.removeProperty('--cy'); return; }
    var r = t.getBoundingClientRect();
    reader.style.setProperty('--cx', Math.round(r.left + r.width / 2) + 'px');
    reader.style.setProperty('--cy', Math.round(Math.min(Math.max(r.top + r.height / 2, 250), window.innerHeight - 250)) + 'px');
  }
  function fitPages() {
    var ps = reader.querySelector('.page-scroll');
    var f = fitText(ps, ps, 16, 10);
    // 왼쪽 쪽은 오른쪽 본문보다 커지지 않게
    fitText(reader.querySelector('.cover-back'), $('leaf'), f, 9);
  }
  function finishOpen() {
    clearR();
    reader.classList.add('no-anim', 'on', 'opened');
    fitPages();
    fly.style.transition = 'none'; fly.style.transform = 'none';
    void fly.offsetWidth;
    rState = 'open';
    $('btn-shelve').focus({ preventScroll: true });
    requestAnimationFrame(function () { requestAnimationFrame(function () { if (!reduceMotion.matches) reader.classList.remove('no-anim'); }); });
  }
  function closeBook() {
    if (making) return; // 이미지 만드는 중에는 닫지 않음
    if (rState === 'closed' || rState === 'closing') return;
    if (rState !== 'open') { finishOpen(); }
    clearR(); rState = 'closing';
    var spine = rSpine;
    var end = function () {
      clearR(); reader.hidden = true; reader.classList.remove('on', 'opened', 'no-anim');
      fly.style.transition = 'none'; fly.style.transform = 'none';
      document.body.style.overflow = '';
      if (spine) { spine.classList.remove('is-out'); spine.focus({ preventScroll: true }); }
      rState = 'closed';
    };
    if (reduceMotion.matches || !spine || !document.body.contains(spine)) { end(); return; }
    reader.classList.remove('opened');
    later(function () {
      spine.style.transition = 'none'; spine.classList.remove('is-out');
      var t = spineTransform(spine);
      spine.classList.add('is-out'); void spine.offsetWidth; spine.style.transition = '';
      fly.style.transition = 'transform .5s cubic-bezier(.5,0,.6,1)';
      fly.style.transform = t;
      reader.classList.remove('on');
    }, 650);
    later(end, 650 + 520);
  }
  $('btn-shelve').addEventListener('click', function (e) { e.stopPropagation(); if (rState === 'open') closeBook(); else finishOpen(); });
  $('reader-dim').addEventListener('click', function () { if (rState === 'open') closeBook(); else finishOpen(); });
  fly.addEventListener('click', function () { if (rState === 'flying' || rState === 'opening') finishOpen(); else if (rState === 'closing') { /* 돌아가는 중 */ } });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (!reader.hidden) closeBook();
    else if (!$('shot').hidden) closeShot();
  });

  /* ---------- 보관함: 이미지(PNG) · 움직이는 GIF 저장 ---------- */
  var fmt = 'png', curFiles = [], making = false, dlCap = null;
  var picked = {}; // 펼쳐 보일 책 (책 id → true)
  try {
    if (window.claude && typeof window.claude.use === 'function') {
      window.claude.use('downloads').then(function (d) { dlCap = d; }, function () {});
    }
  } catch (e) { /* 일반 웹에서는 없음 */ }

  var FMT_TEXT = {
    png: ['고른 책이 책장 위에서 펼쳐진 장면을 한 권에 한 장씩 저장해요. 하나도 고르지 않으면 책장만 저장해요.', '이미지 만들기'],
    gif: ['고른 책만 책장에서 빠져나와 표지가 넘어가며 펼쳐지고, 다시 꽂히는 움직임을 만들어요. 화면과 같은 순서예요.', 'GIF 만들기']
  };
  function pickKey(b, i) { return b.id || ('s' + i + ':' + b.title); }
  function renderPick() {
    var list = $('pick-list'); list.textContent = '';
    var books = curLib().books;
    books.forEach(function (b, i) {
      var k = pickKey(b, i);
      var c = el('button', 'pick-chip c-' + b.color);
      c.type = 'button'; c.setAttribute('aria-pressed', picked[k] ? 'true' : 'false');
      c.appendChild(el('span', 'pick-no', String(i + 1)));
      c.appendChild(el('span', 'pick-t', b.title));
      c.addEventListener('click', function () {
        if (making) return;
        if (picked[k]) delete picked[k]; else picked[k] = true;
        c.setAttribute('aria-pressed', picked[k] ? 'true' : 'false');
        pickCount(); resetShot();
      });
      list.appendChild(c);
    });
    pickCount();
  }
  function pickCount() {
    var n = pickedIdx().length;
    $('pick-count').textContent = n ? n + '권 골랐어요' : '아직 고르지 않았어요';
    $('shot-make').disabled = making || (fmt === 'gif' && !n);
    $('pick-warn').hidden = !(fmt === 'gif' && n > 5);
  }
  function setFmt(f) {
    fmt = f;
    $('fmt-png').setAttribute('aria-pressed', f === 'png');
    $('fmt-gif').setAttribute('aria-pressed', f === 'gif');
    $('shot-desc').textContent = FMT_TEXT[f][0];
    $('shot-make').textContent = FMT_TEXT[f][1];
    resetShot(); pickCount();
  }
  function resetShot() {
    $('shot-wrap').hidden = true; $('shot-hint').hidden = true; $('shot-dl').hidden = true; $('shot-prog').hidden = true;
    $('shot-img').removeAttribute('src');
    Array.prototype.forEach.call($('shot-wrap').querySelectorAll('img.more'), function (im) { im.remove(); });
    curFiles.forEach(function (f) { URL.revokeObjectURL(f.url); });
    curFiles = [];
  }
  function progress(p, text) {
    $('shot-prog').hidden = false;
    $('shot-bar').style.width = Math.round(p * 100) + '%';
    $('shot-step').textContent = text;
  }
  function closeShot() { if (making) return; $('shot').hidden = true; $('btn-save').focus({ preventScroll: true }); }
  $('shot-close').addEventListener('click', closeShot);
  $('shot').addEventListener('click', function (e) { if (e.target === this) closeShot(); });
  $('fmt-png').addEventListener('click', function () { if (!making) setFmt('png'); });
  $('fmt-gif').addEventListener('click', function () { if (!making) setFmt('gif'); });
  function openShot(f) {
    if (making) return;
    if (f) fmt = f;
    renderPick(); setFmt(fmt);
    $('shot').hidden = false;
    $('shot-make').focus({ preventScroll: true });
  }
  $('btn-save').addEventListener('click', function () { openShot(); });
  $('btn-png').addEventListener('click', function () { openShot('png'); });
  $('btn-gif').addEventListener('click', function () { openShot('gif'); });
  $('pick-all').addEventListener('click', function () { if (making) return; curLib().books.forEach(function (b, i) { picked[pickKey(b, i)] = true; }); renderPick(); resetShot(); });
  $('pick-none').addEventListener('click', function () { if (making) return; picked = {}; renderPick(); resetShot(); });
  function saveFiles() {
    var files = curFiles.slice();
    if (!files.length) return;
    var go = function (i) {
      if (i >= files.length) { toast(files.length > 1 ? files.length + '장을 저장했어요' : '저장했어요'); return; }
      var f = files[i];
      var next = function () { setTimeout(function () { go(i + 1); }, 450); };
      if (dlCap) {
        Promise.resolve().then(function () { return dlCap.save({ filename: f.name, data: f.blob }); })
          .then(next, function () { toast('저장이 취소됐어요. 이미지를 길게 눌러 저장할 수도 있어요.', 3000); });
      } else {
        var a = document.createElement('a'); a.href = f.url; a.download = f.name;
        document.body.appendChild(a); a.click(); a.remove(); next();
      }
    };
    go(0);
  }
  $('shot-dl').addEventListener('click', function (e) {
    if (dlCap || curFiles.length > 1) { e.preventDefault(); saveFiles(); }
  });
  function fileName(ext, no) {
    var d = new Date(), z = function (n) { return String(n).padStart(2, '0'); };
    return 'secret-library-' + d.getFullYear() + z(d.getMonth() + 1) + z(d.getDate()) + '-' + z(d.getHours()) + z(d.getMinutes()) + (no ? '-book' + z(no) : '') + '.' + ext;
  }

  // 저장 이미지는 화면과 똑같이: 열린 문·책갈피 리본까지. 단, 아직 안 온 책의 빈 번호 칸은 그리지 않음
  var shotNoEmpty = false;
  var BASE_CLONE_CSS = '*{animation:none!important;transition:none!important}.case-light,.confetti,.cheer,.veil,.door-hint{display:none!important}' +
    '.case-inner::after{opacity:0!important;visibility:hidden!important}.case-inner,.spine,.case-crown,.case-foot,.door,.door .panel{box-shadow:none!important}' +
    '.case-inner{background:linear-gradient(90deg,#1c0f07,#2c180d 9%,#3a2112 50%,#2c180d 91%,#1c0f07)!important}' +
    '.spine{transform:none!important}.spine.lean{transform:rotate(8deg)!important}.spine.is-out{opacity:1!important}.capture{margin-top:0!important}';

  // mode: final(지금 화면 그대로) · bare(책만 빠진 책장 — 책을 꺼낸 자리용)
  function snap(mode, scale) {
    var info = {};
    var cap = $('capture');
    var ready = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    return ready.then(function () {
      shotNoEmpty = true; layout(view);
      // 화면에서 열린 문이 실제로 보이는 폭 (3D 회전을 2D로 옮기기 위해 재 둠)
      var dl = cap.querySelector('.case.is-open .door-l'), dr = cap.querySelector('.case.is-open .door-r');
      var kl = dl && dl.offsetWidth ? dl.getBoundingClientRect().width / dl.offsetWidth : 0;
      var kr = dr && dr.offsetWidth ? dr.getBoundingClientRect().width / dr.offsetWidth : 0;
      var c0 = cap.getBoundingClientRect(), rb = document.querySelector('.ribbons').getBoundingClientRect();
      var ribTop = rb.top - c0.top, ribRight = c0.right - rb.right;
      var ribColors = Array.prototype.map.call(document.querySelectorAll('.ribbons .ribbon'), function (r) { return { c: getComputedStyle(r).backgroundColor, w: r.offsetWidth, h: r.offsetHeight }; });
      return window.html2canvas(cap, {
        scale: scale, logging: false,
        backgroundColor: view === 'app' ? '#e8dff8' : '#f6eedb',
        onclone: function (doc) {
          var c2 = doc.getElementById('capture');
          var st = doc.createElement('style');
          var css = BASE_CLONE_CSS +
            '.case.is-open .door-l{transform:scaleX(' + (-kl).toFixed(3) + ')!important}.case.is-open .door-r{transform:scaleX(' + (-kr).toFixed(3) + ')!important}' +
            '.case:not(.is-open) .doors{display:none!important}' +
            '#capture{position:relative!important}.ribbons{position:absolute!important;left:auto!important;top:' + ribTop + 'px!important;right:' + ribRight + 'px!important}';
          if (mode === 'bare') css += '.spine[data-idx]{visibility:hidden!important}';
          st.textContent = css; doc.head.appendChild(st);
          var rib = doc.querySelector('.ribbons'); if (rib) c2.appendChild(rib);
          // 이미지 도구가 못 그리는 모양(리본 꼬리, 명패 못)을 같은 모양으로 바꿔 그림
          Array.prototype.forEach.call(doc.querySelectorAll('.ribbons .ribbon'), function (r, i) {
            var rc = ribColors[i] || { c: '#8f1d24', w: 78, h: 104 };
            var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + rc.w + '" height="' + rc.h + '" viewBox="0 0 ' + rc.w + ' ' + rc.h + '"><polygon points="0,0 ' + rc.w + ',0 ' + rc.w + ',' + rc.h + ' ' + (rc.w / 2) + ',' + (rc.h * 0.82) + ' 0,' + rc.h + '" fill="' + rc.c + '"/></svg>';
            r.style.clipPath = 'none'; r.style.webkitClipPath = 'none';
            r.style.background = 'url("data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg) + '") 0 0 no-repeat';
          });
          Array.prototype.forEach.call(doc.querySelectorAll('.nameplate'), function (n) {
            n.style.background = 'linear-gradient(#efd99a, var(--brass) 55%, #9c7a37)';
            n.style.boxShadow = '0 2px 4px rgba(0,0,0,.5)';
            ['left', 'right'].forEach(function (side) {
              var d = doc.createElement('i');
              d.style.cssText = 'position:absolute;top:50%;' + side + ':6px;width:4px;height:4px;margin-top:-2px;border-radius:50%;background:#6b5020';
              n.appendChild(d);
            });
          });
          var vw = doc.getElementById(view === 'app' ? 'view-app' : 'view-wood');
          var books = Array.prototype.slice.call(vw.querySelectorAll('.spine[data-idx]'));
          var cc = c2.getBoundingClientRect();
          var rel = function (n) { var r = n.getBoundingClientRect(); return { x: (r.left - cc.left) * scale, y: (r.top - cc.top) * scale, w: r.width * scale, h: r.height * scale }; };
          info.books = []; books.forEach(function (b) { info.books[Number(b.dataset.idx)] = rel(b); });
        }
      });
    }).then(function (canvas) {
      shotNoEmpty = false; layout(view);
      info.canvas = canvas; return info;
    }, function (e) { shotNoEmpty = false; layout(view); throw e; });
  }
  // 상자 안에 다 들어갈 때까지 글자를 조금씩 줄임 (스크롤 없이)
  function fitText(box, target, max, min, prop) {
    var f = max;
    var set = function (v) { if (prop) target.style.setProperty(prop, v + 'px'); else target.style.fontSize = v + 'px'; };
    set(f);
    while (box.scrollHeight > box.clientHeight + 1 && f > min) { f -= 0.5; set(f); }
    return f;
  }
  function wait0() { return new Promise(function (r) { setTimeout(r, 0); }); }
  function showMade(files) {
    curFiles = files.map(function (f) { return { blob: f.blob, name: f.name, url: URL.createObjectURL(f.blob) }; });
    var wrap = $('shot-wrap');
    $('shot-img').src = curFiles[0].url;
    curFiles.slice(1).forEach(function (f) { var im = el('img', 'more'); im.alt = '펼친 책 장면'; im.src = f.url; wrap.appendChild(im); });
    var dl = $('shot-dl'); dl.href = curFiles[0].url; dl.download = curFiles[0].name;
    dl.textContent = fmt === 'gif' ? 'GIF 내려받기' : (curFiles.length > 1 ? 'PNG ' + curFiles.length + '장 내려받기' : 'PNG 내려받기');
    wrap.hidden = false; $('shot-hint').hidden = false; dl.hidden = false;
    $('shot-prog').hidden = true;
  }

  /* --- 고른 책이 책장 위에서 펼쳐지는 장면 (이미지용) --- */
  // 화면의 책 펼침 부품(표지 앞·뒤, 오른쪽 쪽)을 그대로 찍어 둔다
  function grabPart(node, scale, tweak) {
    return window.html2canvas(node, { scale: scale, logging: false, backgroundColor: null,
      onclone: function (doc) {
        var st = doc.createElement('style');
        st.textContent = '*{animation:none!important;transition:none!important}.reader.xshot{visibility:visible!important}' +
          '.reader-dim,.reader-bar{display:none!important}.fly,.spread,.cover,.cover-back{transform:none!important}' +
          '.cover-front,.cover-back,.page-right{box-shadow:none!important;backface-visibility:visible!important;-webkit-backface-visibility:visible!important}' +
          '.page-scroll{opacity:1!important}' + (tweak || '');
        doc.head.appendChild(st);
        // 두 줄에 걸친 밑줄이 다음 줄을 덮지 않도록 글자마다 칠함
        Array.prototype.forEach.call(doc.querySelectorAll('#reader mark'), function (m) {
          var t = m.textContent; m.textContent = ''; m.className = 'hl hl-x';
          Array.from(t).forEach(function (ch) { var i = doc.createElement('i'); i.textContent = ch; m.appendChild(i); });
        });
      } });
  }
  async function bookLayers(idx, scale) {
    var book = curLib().books[idx];
    fillBook(book, idx);
    var spine = document.querySelector('#' + (view === 'app' ? 'shelves-app' : 'shelves-wood') + ' .spine[data-idx="' + idx + '"]');
    var cf = $('cover-front');
    if (spine) { var cs = getComputedStyle(spine); cf.style.backgroundColor = cs.backgroundColor; cf.style.color = cs.color; }
    reader.hidden = false;
    reader.classList.add('xshot', 'on', 'opened', 'no-anim');
    var ps = reader.querySelector('.page-scroll');
    try {
      fitPages();
      var L = { P: cover.offsetWidth, H: cover.offsetHeight };
      L.front = await grabPart(cf, scale, '.cover-back{display:none!important}');
      L.back = await grabPart(reader.querySelector('.cover-back'), scale, '.cover-front{display:none!important}');
      L.page = await grabPart($('page-right'), scale, '');
      L.blank = await grabPart($('page-right'), scale, '.page-scroll{visibility:hidden!important}');
      return L;
    } finally {
      reader.classList.remove('xshot', 'on', 'opened', 'no-anim');
      reader.hidden = true;
    }
  }
  function ease(t) { return t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
  function easeOut(t) { return 1 - Math.pow(1 - t, 3); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  // 한 장면 그리기. st.fly: 0(책장에 꽂힘)→1(가운데로 나옴) / st.flip: 0(표지 닫힘)→1(펼침) / st.text: 내용 보임 정도
  function drawScene(ctx, S, L, idx, st) {
    var W = S.canvas.width, H = S.canvas.height, sc = S.scale;
    ctx.globalAlpha = 1; ctx.drawImage(S.canvas, 0, 0);
    var r = S.books[idx];
    if (!r) return;
    if (st.out) { // 책이 빠진 자리
      var x = Math.max(0, Math.floor(r.x) - 2), y = Math.max(0, Math.floor(r.y) - 2);
      var w = Math.min(W - x, Math.ceil(r.w) + 4), h = Math.min(H - y, Math.ceil(r.h) + 4);
      ctx.drawImage(S.bare, x, y, w, h, x, y, w, h);
    }
    var dim = st.fly;
    if (dim > 0) { ctx.fillStyle = 'rgba(24,16,10,' + (0.62 * dim).toFixed(3) + ')'; ctx.fillRect(0, 0, W, H); }
    if (st.fly <= 0) return;
    var k = Math.min(1, (H * 0.74) / (L.H * sc), (W * 0.9) / (L.P * 2 * sc)); // 책장이 둘레에 보이게
    var Pw = L.P * sc * k, Ph = L.H * sc * k;
    var cx = W / 2, top = Math.max(H * 0.05, H / 2 - Ph / 2 - 24 * sc * k);
    var openShift = W >= Pw * 2 + 24 * sc ? 0 : -Pw / 2;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = 24 * sc; ctx.shadowOffsetY = 10 * sc;
    if (st.flip <= 0) { // 책장에서 가운데로 날아오는 중 (표지만 보임)
      var e = st.fly, x0 = lerp(r.x, cx - Pw / 2, e), y0 = lerp(r.y, top, e), w0 = lerp(r.w, Pw, e), h0 = lerp(r.h, Ph, e);
      ctx.drawImage(L.front, x0, y0, w0, h0);
      ctx.restore(); return;
    }
    var f = st.flip, shift = lerp(-Pw / 2, openShift, f), hinge = cx - Pw + shift + Pw;
    ctx.drawImage(L.blank, hinge, top, Pw, Ph);
    ctx.shadowColor = 'transparent';
    if (st.text > 0) { ctx.globalAlpha = st.text; ctx.drawImage(L.page, hinge, top, Pw, Ph); ctx.globalAlpha = 1; }
    var c = Math.cos(Math.PI * f), shade = 0.28 * Math.sin(Math.PI * f);
    ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = 16 * sc; ctx.shadowOffsetY = 8 * sc;
    if (c > 0.01) {
      ctx.drawImage(L.front, hinge, top, Pw * c, Ph);
      ctx.shadowColor = 'transparent'; ctx.fillStyle = 'rgba(0,0,0,' + shade.toFixed(3) + ')'; ctx.fillRect(hinge, top, Pw * c, Ph);
    } else if (c < -0.01) {
      var bw = Pw * -c;
      ctx.drawImage(L.back, hinge - bw, top, bw, Ph);
      ctx.shadowColor = 'transparent'; ctx.fillStyle = 'rgba(0,0,0,' + shade.toFixed(3) + ')'; ctx.fillRect(hinge - bw, top, bw, Ph);
    }
    ctx.restore();
  }
  // 화면과 같은 순서: 책이 빠져나옴 → 표지가 넘어감 → 펼쳐짐 → 다시 꽂힘
  function sceneSteps() {
    var s = [], i;
    for (i = 1; i <= 6; i++) s.push({ st: { out: true, fly: easeOut(i / 6), flip: 0, text: 0 }, d: 90 });
    for (i = 1; i <= 9; i++) { var t = i / 9; s.push({ st: { out: true, fly: 1, flip: ease(t), text: Math.max(0, Math.min(1, (t * 0.8 - 0.45) / 0.35)) }, d: i === 9 ? 4200 : 90 }); }
    for (i = 8; i >= 0; i--) { var u = i / 9; s.push({ st: { out: true, fly: 1, flip: ease(u), text: i >= 5 ? (i - 4) / 4 : 0 }, d: 80 }); }
    for (i = 5; i >= 0; i--) s.push({ st: { out: i > 0, fly: easeOut(i / 6), flip: 0, text: 0 }, d: i === 0 ? 700 : 80 });
    return s;
  }
  var OPEN_STATE = { out: true, fly: 1, flip: 1, text: 1 };

  function pickedIdx() {
    var out = [];
    curLib().books.forEach(function (b, i) { if (picked[pickKey(b, i)]) out.push(i); });
    return out;
  }
  function toBlob(c) { return new Promise(function (res, rej) { c.toBlob(function (b) { b ? res(b) : rej(new Error('blob')); }, 'image/png'); }); }

  async function scenePng(A, idx, sc) {
    var L = await bookLayers(idx, sc);
    var cv = document.createElement('canvas'); cv.width = A.canvas.width; cv.height = A.canvas.height;
    drawScene(cv.getContext('2d'), A, L, idx, OPEN_STATE);
    return toBlob(cv);
  }
  function downloadFiles(files) {
    files.forEach(function (f, i) {
      setTimeout(function () {
        if (dlCap) { Promise.resolve().then(function () { return dlCap.save({ filename: f.name, data: f.blob }); }).catch(function () { toast('저장이 취소됐어요', 2400); }); return; }
        var url = URL.createObjectURL(f.blob), a = document.createElement('a');
        a.href = url; a.download = f.name; document.body.appendChild(a); a.click(); a.remove();
        setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
      }, i * 450);
    });
  }
  // 펼친 책 아래 '이미지 저장': 지금 이 책이 책장 위에서 펼쳐진 장면을 바로 PNG로
  $('btn-shot-book').addEventListener('click', async function (e) {
    e.stopPropagation();
    if (making || rIdx < 0 || typeof window.html2canvas !== 'function') return;
    if (rState !== 'open') finishOpen();
    var idx = rIdx, btn = this;
    making = true; btn.disabled = true; $('btn-shelve').disabled = true;
    var old = btn.lastChild.textContent; btn.lastChild.textContent = '만드는 중…';
    try {
      if (view === 'wood' && !caseEl.classList.contains('is-open')) setDoors(true, true);
      var sc = Math.min(2, Math.max(1.5, window.devicePixelRatio || 1));
      var A = await snap('final', sc);
      A.bare = (await snap('bare', sc)).canvas; A.scale = sc;
      var blob = await scenePng(A, idx, sc);
      downloadFiles([{ blob: blob, name: fileName('png', idx + 1) }]);
      toast('이 책 장면을 PNG로 저장했어요');
    } catch (err) {
      if (window.console) console.warn(err);
      toast('만들지 못했어요. 다시 한 번 눌러 주세요.', 3000);
    } finally {
      // 찍는 동안 잠깐 숨겼던 펼친 책을 그대로 되돌림
      fillBook(curLib().books[idx], idx);
      reader.hidden = false; reader.classList.add('no-anim', 'on', 'opened');
      fitPages();
      var sp = document.querySelector('#' + (view === 'app' ? 'shelves-app' : 'shelves-wood') + ' .spine[data-idx="' + idx + '"]');
      if (sp) { sp.classList.add('is-out'); rSpine = sp; }
      rState = 'open';
      making = false; btn.disabled = false; $('btn-shelve').disabled = false; btn.lastChild.textContent = old;
    }
  });

  async function makePng() {
    var sc = Math.min(2, Math.max(1.5, window.devicePixelRatio || 1));
    var picks = pickedIdx();
    progress(0.1, '책장을 찍는 중…');
    var A = await snap('final', sc);
    if (!picks.length) { showMade([{ blob: await toBlob(A.canvas), name: fileName('png') }]); return; }
    progress(0.2, '책이 빠진 자리를 찍는 중…');
    A.bare = (await snap('bare', sc)).canvas; A.scale = sc;
    var files = [];
    for (var n = 0; n < picks.length; n++) {
      progress(0.25 + 0.7 * (n / picks.length), '책을 펼치는 중… ' + (n + 1) + '/' + picks.length);
      files.push({ blob: await scenePng(A, picks[n], sc), name: fileName('png', picks.length > 1 ? picks[n] + 1 : 0) });
    }
    showMade(files);
  }

  async function makeGif() {
    var G = window.gifenc;
    if (!G) throw new Error('gifenc');
    var picks = pickedIdx();
    var sc = Math.min(1.2, 560 / Math.max(200, $('capture').offsetWidth));
    progress(0.04, '책장을 찍는 중…');
    var A = await snap('final', sc);
    progress(0.1, '책이 빠진 자리를 찍는 중…');
    A.bare = (await snap('bare', sc)).canvas; A.scale = sc;
    var W = A.canvas.width, H = A.canvas.height;
    var layers = [];
    for (var n = 0; n < picks.length; n++) {
      progress(0.14 + 0.26 * (n / picks.length), '펼칠 책을 찍는 중… ' + (n + 1) + '/' + picks.length);
      layers.push(await bookLayers(picks[n], sc));
    }
    progress(0.42, '색을 고르는 중…');
    await wait0();
    var cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    var ctx = cv.getContext('2d', { willReadFrequently: true });
    // 팔레트: 책장 + 펼친 장면에서 고루 뽑음
    var srcs = [];
    ctx.drawImage(A.canvas, 0, 0); srcs.push(ctx.getImageData(0, 0, W, H).data);
    layers.slice(0, 6).forEach(function (L, j) { drawScene(ctx, A, L, picks[j], OPEN_STATE); srcs.push(ctx.getImageData(0, 0, W, H).data); });
    var step = 3, o = 0, total = 0;
    srcs.forEach(function (d) { total += Math.floor(d.length / 4 / step) + 1; });
    var sample = new Uint8ClampedArray(total * 4);
    srcs.forEach(function (d) { for (var p = 0; p + 3 < d.length; p += 4 * step) { sample[o++] = d[p]; sample[o++] = d[p + 1]; sample[o++] = d[p + 2]; sample[o++] = 255; } });
    var palette = G.quantize(sample.subarray(0, o), 256);
    var gif = G.GIFEncoder();
    var steps = sceneSteps(), count = 0, all = 1 + picks.length * steps.length;
    function put(delay) {
      var index = G.applyPalette(ctx.getImageData(0, 0, W, H).data, palette);
      gif.writeFrame(index, W, H, { palette: palette, delay: delay, repeat: 0 });
      count++;
    }
    ctx.drawImage(A.canvas, 0, 0); put(picks.length ? 1200 : 2000);
    for (var b = 0; b < picks.length; b++) {
      for (var s = 0; s < steps.length; s++) {
        if (s % 4 === 0) { progress(0.45 + 0.53 * (count / all), '움직임을 엮는 중… ' + (b + 1) + '/' + picks.length + '권'); await wait0(); }
        drawScene(ctx, A, layers[b], picks[b], steps[s].st); put(steps[s].d);
      }
    }
    gif.finish();
    showMade([{ blob: new Blob([gif.bytes()], { type: 'image/gif' }), name: fileName('gif') }]);
  }

  $('shot-make').addEventListener('click', function () {
    if (making) return;
    if (typeof window.html2canvas !== 'function') { toast('이미지 도구를 불러오지 못했어요. 새로고침 후 다시 시도해 주세요.', 3200); return; }
    resetShot(); making = true;
    if (view === 'wood' && !caseEl.classList.contains('is-open')) setDoors(true, true); // 책이 보이게 문을 연 상태로 찍음
    var btn = this, btnS = $('btn-save');
    btn.disabled = true; btnS.disabled = true; $('btn-png').disabled = true; $('btn-gif').disabled = true;
    (fmt === 'gif' ? makeGif() : makePng()).catch(function (err) {
      if (window.console) console.warn(err);
      reader.classList.remove('xshot', 'on', 'opened', 'no-anim'); reader.hidden = true;
      if (shotNoEmpty) { shotNoEmpty = false; layout(view); }
      $('shot-prog').hidden = true;
      toast('만들지 못했어요. 다시 한 번 눌러 주세요.', 3000);
    }).then(function () {
      making = false; btn.disabled = false; btnS.disabled = false;
      $('btn-png').disabled = false; $('btn-gif').disabled = false;
      pickCount();
    });
  });

  /* ---------- 예시 / 기타 ---------- */
  $('btn-sample').addEventListener('click', function () {
    var u = '지은', c = '서하';
    var r = P.parse(fill(SAMPLE, u, c));
    r.books.forEach(function (b, i) { b.id = 's' + i; });
    sample = { books: r.books, goal: 12, char: c };
    hideNotice();
    showResult({ newIds: r.books.map(function (b) { return b.id; }), closed: true });
  });
  $('btn-mine').addEventListener('click', function () {
    sample = null;
    $('sample-band').hidden = true;
    if (lib.books.length) renderAll(false); else resultSec.hidden = true;
    $('step-paste').scrollIntoView({ behavior: smooth(), block: 'start' });
    setTimeout(function () { paste.focus({ preventScroll: true }); }, reduceMotion.matches ? 0 : 500);
  });
  $('btn-more').addEventListener('click', function () {
    $('step-ooc').scrollIntoView({ behavior: smooth(), block: 'start' });
  });
  $('btn-empty-lib').addEventListener('click', function () {
    if (sample) { toast('예시 화면은 비울 수 없어요'); return; }
    if (!confirm('서재의 책을 모두 빼낼까요? (이름과 목표는 남아요)')) return;
    lib.books = []; save(KEY.lib, lib); renderAll(false); renderPlan(); toast('서재를 비웠어요');
  });
  $('btn-wipe').addEventListener('click', function () {
    if (!confirm('이 브라우저에 저장된 이름·답·서재를 모두 지울까요?')) return;
    try { Object.keys(KEY).forEach(function (k) { localStorage.removeItem(KEY[k]); }); } catch (e) {}
    names = { user: '', char: '' }; lib = { books: [], goal: 12 }; opts = { n: 4, k: 3 }; sample = null; syncOptInputs();
    paste.value = '';
    renderOOC(); hideNotice(); resultSec.hidden = true;
    toast('저장된 정보를 모두 지웠어요');
  });

  var rz;
  window.addEventListener('resize', function () {
    clearTimeout(rz);
    rz = setTimeout(function () { if (!resultSec.hidden) layout(view); }, 160);
  });

  /* 시작 */
  syncOptInputs();
  renderOOC();
  if (lib.books.length) {
    resultSec.hidden = false; setView(view, true); renderAll(false);
  }
})();
