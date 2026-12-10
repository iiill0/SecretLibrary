/* 비밀 서재 — OOC 답변 정리·파싱 (브라우저/Node 공용, DOM 사용 안 함) */
(function (root) {
  'use strict';

  var FIELD_MAP = {
    '제목': 'title', '책제목': 'title', '책 제목': 'title', 'title': 'title',
    '분류': 'cat', '종류': 'cat', '카테고리': 'cat', 'category': 'cat',
    '색': 'color', '색깔': 'color', '색상': 'color', '책등색': 'color', '책등 색': 'color', 'color': 'color',
    '첫장': 'first', '첫 장': 'first', '첫장 한 줄': 'first', '첫 장 한 줄': 'first', '속지': 'first', '헌사': 'first',
    '내용': 'content', '본문': 'content', 'content': 'content',
    '밑줄': 'underline', '밑줄 친 문장': 'underline', '밑줄친 문장': 'underline', '밑줄 문장': 'underline', '인용': 'underline', 'underline': 'underline'
  };
  var FIELD_NORM = {};
  Object.keys(FIELD_MAP).forEach(function (k) { FIELD_NORM[k.replace(/\s+/g, '')] = FIELD_MAP[k]; });
  var LABELS = Object.keys(FIELD_MAP).sort(function (a, b) { return b.length - a.length; })
    .map(function (s) { return s.replace(/ /g, '\\s?'); }).join('|');
  // [제목]: / 제목 : / - 제목: / 1. 제목: / 제목 - (대시는 공백이 앞뒤에 있을 때만)
  var FIELD_RE = new RegExp('^\\s*(?:[-•·▶▷>]\\s*)?(?:\\d+[.)]\\s*)?[\\[(<]?\\s*(' + LABELS + ')\\s*[\\])>]?\\s*(?::|=|\\s[-—–]\\s?)\\s*(.*)$', 'i');
  var SEP_RE = /^\s*(?:={2,}|-{3,}|[—–]{2,}|_{3,}|\*{3,}|~{3,}|#{3,}|(?:=\s){2,}=?|(?:-\s){2,}-?)\s*$/;
  var HEADING_RE = /^\s*(?:#+\s*)?(?:\d+\s*(?:권|번|번째\s*책)?\s*[.)]?|책\s*\d+\s*[.)]?|book\s*\d+|\(?\s*다음\s*책[^)\n]*\)?|\(?\s*책\s*\d*\s*끝\s*\)?)\s*$/i;

  var COLOR_WORDS = [
    ['tomato', /토마토|빨강|빨간|붉|레드|red|주홍|다홍|코랄/i],
    ['mustard', /머스타드|머스터드|겨자|노랑|노란|금색|황금|yellow|mustard|오렌지|주황/i],
    ['sage', /세이지|초록|연두|녹색|올리브|민트|green|sage|olive/i],
    ['teal', /틸|청록|파랑|파란|남색|하늘|푸른|블루|blue|teal|navy/i],
    ['purple', /보라|퍼플|라벤더|자주|purple|violet|lavender|분홍|핑크|pink/i]
  ];
  var COLOR_KEYS = ['tomato', 'mustard', 'sage', 'teal', 'purple'];

  function hash(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }

  /* 1) 붙여넣기 자동 정리 */
  function cleanup(raw) {
    var t = String(raw == null ? '' : raw);
    t = t.replace(/\r\n?/g, '\n').replace(/[​-‍﻿]/g, '').replace(/ |　/g, ' ');
    // 전각 영숫자·기호 → 반각, 괄호류 통일
    t = t.replace(/[！-～]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0xFEE0); });
    t = t.replace(/[〔【〖〘]/g, '[').replace(/[〕】〗〙]/g, ']');
    t = t.replace(/[“”]/g, '"').replace(/[‘’]/g, "'");
    // 코드블록 표시
    t = t.replace(/^\s*```[^\n]*$/gm, '').replace(/```/g, '');
    var lines = t.split('\n').map(function (line) {
      var s = line.replace(/\s+$/, '');
      if (/^\s*>+\s?/.test(s)) s = s.replace(/^\s*>+\s?/, '');      // 인용 기호
      if (/^\s*#{1,6}\s+/.test(s)) s = s.replace(/^\s*#{1,6}\s+/, ''); // 제목 기호
      s = s.replace(/\*\*\*|\*\*|__|~~/g, '');                         // 굵게·취소선
      s = s.replace(/`/g, '');
      return s;
    });
    // 줄 전체가 *지문* 인 줄은 지운다 (항목명이 있으면 남김)
    lines = lines.filter(function (s) {
      var m = s.match(/^\s*\*([^*]+)\*\s*$/);
      return !(m && !FIELD_RE.test(m[1]));
    });
    lines = lines.map(function (s) {
      s = s.replace(/\*([^*\n]+)\*/g, '$1');            // 남은 *기울임*
      s = s.replace(/(^|[\s(])_([^_\n]+)_(?=[\s.,!?):]|$)/g, '$1$2'); // _기울임_
      s = s.replace(/^(\s*)\*\s+/, '$1- ').replace(/\*/g, '');
      return s;
    });
    t = lines.join('\n').trim();
    t = t.replace(/\n[ \t]*\n(?:[ \t]*\n)+/g, '\n\n');   // 빈 줄 여러 개 → 하나
    return t;
  }

  /* 2) 〔START〕~〔END〕 사이 꺼내기 (정리된 텍스트 기준: [START] [END]) */
  function extractBetweenMarkers(t) {
    var s = t.match(/[\[(<]\s*START\s*[\])>]|(?:^|\n)\s*START\s*(?=\n)/i);
    if (!s) return { text: t, markers: 'none' };
    var rest = t.slice(s.index + s[0].length);
    var e = rest.match(/[\[(<]\s*END\s*[\])>]|(?:^|\n)\s*END\s*(?:\n|$)/i);
    return e ? { text: rest.slice(0, e.index), markers: 'both' } : { text: rest, markers: 'start-only' };
  }

  function stripQuotes(s) {
    return s.trim().replace(/^["'『「《<〈]+|["'』」》>〉]+$/g, '').trim();
  }

  function normalizeColor(word, title) {
    var w = (word || '').trim();
    for (var i = 0; i < COLOR_WORDS.length; i++) if (w && COLOR_WORDS[i][1].test(w)) return COLOR_WORDS[i][0];
    return COLOR_KEYS[hash(title || w) % COLOR_KEYS.length];
  }

  function catType(cat) {
    if (/일기|다이어리|diary/i.test(cat)) return 'diary';
    if (/편지|letter|쪽지/i.test(cat)) return 'letter';
    if (/메모|노트|memo|note|낙서/i.test(cat)) return 'memo';
    if (/사진|앨범|photo/i.test(cat)) return 'photo';
    return 'etc';
  }

  /* 밑줄이 내용 안에 있으면 위치를 찾는다 */
  function locateUnderline(content, underline) {
    if (!content || !underline) return null;
    var u = stripQuotes(underline);
    var cands = [u, u.replace(/[.。!?…~]+$/, ''), u.replace(/\s+/g, ' ')];
    for (var i = 0; i < cands.length; i++) {
      var c = cands[i];
      if (c.length < 2) continue;
      var idx = content.indexOf(c);
      if (idx >= 0) return { start: idx, end: idx + c.length };
    }
    // 공백 차이를 무시하고 찾기
    var map = [], squashed = '';
    for (var j = 0; j < content.length; j++) if (!/\s/.test(content[j])) { map.push(j); squashed += content[j]; }
    var uq = u.replace(/\s+/g, '').replace(/[.。!?…~]+$/, '');
    if (uq.length >= 2) {
      var k = squashed.indexOf(uq);
      if (k >= 0) return { start: map[k], end: map[k + uq.length - 1] + 1 };
    }
    return null;
  }

  function parse(raw) {
    var report = { books: [], skipped: 0, markers: 'none', problem: null, cleaned: '' };
    if (!String(raw || '').trim()) { report.problem = 'empty'; return report; }
    var cleaned = cleanup(raw);
    var ex = extractBetweenMarkers(cleaned);
    report.markers = ex.markers;
    report.cleaned = ex.text;
    var lines = ex.text.split('\n');
    var blocks = [], cur = null, lastKey = null;

    function flush() {
      if (cur && Object.keys(cur).length) blocks.push(cur);
      cur = null; lastKey = null;
    }
    lines.forEach(function (line) {
      if (SEP_RE.test(line) || HEADING_RE.test(line)) { flush(); return; }
      var m = line.match(FIELD_RE);
      if (m) {
        var key = FIELD_NORM[m[1].toLowerCase().replace(/\s+/g, '')];
        if (key === 'title' && cur && cur.title != null) flush(); // 구분선이 빠져도 새 책으로
        cur = cur || {};
        cur[key] = (cur[key] ? cur[key] + '\n' : '') + m[2].trim();
        lastKey = key;
        return;
      }
      if (!line.trim()) { if (cur && lastKey === 'content') cur.content += '\n'; return; }
      if (cur && lastKey) { cur[lastKey] += (cur[lastKey] ? (lastKey === 'content' && /\n$/.test(cur[lastKey]) ? '' : '\n') : '') + line.trim(); }
      // 항목명 없는 줄이 블록 처음에 오면 버린다 (지문·인사말 등)
    });
    flush();

    blocks.forEach(function (b) {
      var title = stripQuotes((b.title || '').split('\n')[0]).replace(/\s*\((?:일기|편지|메모|사진첩)[^)]*\)\s*$/, '');
      if (!title) { report.skipped++; return; }
      var content = (b.content || '').replace(/\n{2,}/g, '\n\n').trim();
      var underline = stripQuotes((b.underline || '').replace(/\n+/g, ' '));
      var cat = stripQuotes((b.cat || '').split('\n')[0].replace(/\s*\([^)]*\)\s*$/, ''));
      if (/^(없음|없다|x|-|n\/a)$/i.test(underline)) underline = '';
      var first = stripQuotes((b.first || '').replace(/\n+/g, ' ').trim());
      if (/^(없음|없다|x|-|n\/a)$/i.test(first)) first = '';
      report.books.push({
        title: title.slice(0, 20),
        cat: cat.slice(0, 20),
        type: catType(cat),
        color: normalizeColor((b.color || '').replace(/\(.*?\)/g, ''), title),
        content: content.slice(0, 2000),
        underline: underline.slice(0, 300),
        first: first.slice(0, 80)
      });
    });
    report.books = report.books.slice(0, 30);

    if (!report.books.length) {
      if (report.markers !== 'none' && !ex.text.trim()) report.problem = 'markers-empty';
      else if (report.skipped) report.problem = 'no-title';
      else report.problem = 'no-fields';
    }
    return report;
  }

  var api = { cleanup: cleanup, parse: parse, locateUnderline: locateUnderline, hash: hash, COLOR_KEYS: COLOR_KEYS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.SLParser = api;
})(this);
