/* 콩도쌤 수학과외 소개 웹앱 — Vanilla JS */
(function () {
  'use strict';

  const $ = function (s, r) { return (r || document).querySelector(s); };
  const $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  const reduceMotion = function () {
    return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  };
  // html{scroll-behavior:smooth} 때문에 behavior:'auto'도 애니메이션되는 것을 막고 즉시 이동한다
  const scrollToInstant = function (y) {
    const root = document.documentElement;
    const prev = root.style.scrollBehavior;
    root.style.scrollBehavior = 'auto';
    try { window.scrollTo({ top: Math.max(0, y), left: 0, behavior: 'instant' }); }
    catch (e) { window.scrollTo(0, Math.max(0, y)); }
    root.style.scrollBehavior = prev;
  };

  /* ================= 지역 데이터 (2023 ~ 현재, 실제 지도 기록) ================= */
  const REGIONS = [
    { id: 'nowon', name: '노원구', sub: '중계 · 공릉 · 하계 · 월계', count: 6, view: { cx: 347.1, cy: 167.5, w: 140 } },
    { id: 'dobong', name: '도봉구', sub: '쌍문 · 방학', count: 1, view: { cx: 301.7, cy: 154, w: 122 } },
    { id: 'gangdong', name: '강동구', sub: '고덕 · 명일', count: 4, view: { cx: 416.3, cy: 301.5, w: 116 } },
    { id: 'gwangjin', name: '광진구', sub: '군자 · 선화예고 앞', count: 1, view: { cx: 355.8, cy: 302.6, w: 104 } },
    { id: 'gangnam', name: '강남구', sub: '청담 · 삼성', count: 1, view: { cx: 336.4, cy: 368.4, w: 138 } },
    { id: 'namyangju', name: '남양주시', sub: '호평 · 금곡', count: 1, view: { cx: 500, cy: 188, w: 280 } }
  ];

  const REGION_MAP = {};
  REGIONS.forEach(function (r) { REGION_MAP[r.id] = r; });

  /* ================= 지도: 전체 보기 ↔ 구역 줌인 ================= */
  // index.html #regionMap viewBox(-73.00 38.18 640.00 499.04)와 정확히 일치시켜 초기화 때 화면이 튀지 않게 한다
  const MAP_RATIO = 499.04 / 640;
  const MAP_FULL = { cx: 247, cy: 287.7, w: 640 };
  let mapSvg = null, mapVB = null, mapPins = [], mapDongLabels = [], mapAnim = null, mapBuilt = false, mapRegion = null, mapSchool = null;

  function vbFromView(v) {
    const w = v.w, h = v.w * MAP_RATIO;
    return [v.cx - w / 2, v.cy - h / 2, w, h];
  }

  function renderMapVB(vb) {
    mapVB = vb;
    if (!mapSvg) return;
    mapSvg.setAttribute('viewBox', vb[0].toFixed(2) + ' ' + vb[1].toFixed(2) + ' ' + vb[2].toFixed(2) + ' ' + vb[3].toFixed(2));
    scaleMapPins(vb[2]);
  }

  function collectMapPins() {
    mapPins = $$('.map-pin', mapSvg).map(function (g) {
      return {
        el: g,
        halo: $('.pin-halo', g),
        dot: $('.pin-dot', g),
        hit: $('.pin-hit', g),
        text: $('.pin-school', g),
        lx: parseFloat(g.getAttribute('data-lx') || '0'),
        ly: parseFloat(g.getAttribute('data-ly') || '0'),
        anchor: g.getAttribute('data-anchor') || 'start'
      };
    });
  }

  // 줌 비율과 상관없이 핀·학교명·법정동 이름이 화면에서 같은 크기로 보이도록 사용자 단위를 환산한다
  function scaleMapPins(vbW) {
    if (!mapSvg || !mapPins.length) return;
    const rw = mapSvg.getBoundingClientRect().width || 640;
    const u = vbW / rw; // 화면 1px에 해당하는 사용자 단위
    const labelPx = Math.max(9, Math.min(12.5, rw * 0.027));
    mapPins.forEach(function (p) {
      if (p.halo) p.halo.setAttribute('r', (7.4 * u).toFixed(2));
      if (p.dot) p.dot.setAttribute('r', (4.1 * u).toFixed(2));
      if (p.hit) p.hit.setAttribute('r', (16 * u).toFixed(2));
      const t = p.text;
      if (!t) return;
      t.setAttribute('font-size', (labelPx * u).toFixed(2));
      t.setAttribute('stroke-width', (2.4 * u).toFixed(2));
      const tx = p.anchor === 'end' ? -p.lx : p.lx;
      t.setAttribute('x', (tx * u).toFixed(2));
      t.setAttribute('y', (p.ly * u).toFixed(2));
    });
    const dongPx = Math.max(8.5, Math.min(11, rw * 0.021));
    mapDongLabels.forEach(function (d) {
      d.el.setAttribute('font-size', (dongPx * d.fs * u).toFixed(2));
      d.el.setAttribute('stroke-width', (2.2 * u).toFixed(2));
    });
  }

  function zoomMapTo(v, animate, done) {
    const to = vbFromView(v);
    if (mapAnim) { cancelAnimationFrame(mapAnim); mapAnim = null; }
    if (!animate || reduceMotion()) {
      renderMapVB(to);
      if (done) done();
      return;
    }
    const from = (mapVB || vbFromView(MAP_FULL)).slice();
    const c0x = from[0] + from[2] / 2, c0y = from[1] + from[3] / 2;
    const c1x = to[0] + to[2] / 2, c1y = to[1] + to[3] / 2;
    const ratio = to[2] / from[2];
    const dur = 480;
    const t0 = performance.now();
    function step(now) {
      let pr = (now - t0) / dur;
      if (pr > 1) pr = 1;
      const e = 1 - Math.pow(1 - pr, 3);
      const w = from[2] * Math.pow(ratio, e);
      const cx = c0x + (c1x - c0x) * e;
      const cy = c0y + (c1y - c0y) * e;
      renderMapVB([cx - w / 2, cy - w * MAP_RATIO / 2, w, w * MAP_RATIO]);
      if (pr < 1) {
        mapAnim = requestAnimationFrame(step);
      } else {
        mapAnim = null;
        renderMapVB(to);
        if (done) done();
      }
    }
    mapAnim = requestAnimationFrame(step);
  }

  // 학생 카드 정렬: 대표 사례(김OO·이OO) 최상단 → 초·중·고 → 가나다순 (교육봉사는 맨 뒤)
  function sortStudentCards() {
    const grid = $('#stuGrid');
    if (!grid) return;
    const cards = $$('.stu-card', grid);
    function lvRank(c) {
      const el = $('.stu-lv', c);
      const t = el ? el.textContent.trim() : '';
      if (t.indexOf('초') >= 0) return 0;
      if (t.indexOf('중') >= 0) return 1;
      if (t.indexOf('고') >= 0) return 2;
      return 3;
    }
    function stuName(c) {
      const el = $('h4 strong', c);
      if (el) return el.textContent.trim();
      const h3 = $('.case-person h3', c);
      return h3 ? h3.textContent.trim().split(/\s+/)[0] : '';
    }
    cards.sort(function (x, y) {
      const fx = x.classList.contains('is-rich') ? 0 : 1;
      const fy = y.classList.contains('is-rich') ? 0 : 1;
      if (fx !== fy) return fx - fy;
      const lx = lvRank(x), ly = lvRank(y);
      if (lx !== ly) return lx - ly;
      return stuName(x).localeCompare(stuName(y), 'ko');
    });
    cards.forEach(function (c) { grid.appendChild(c); });
  }

  function buildRegions() {
    if (mapBuilt) return;
    mapBuilt = true;

    mapSvg = $('#regionMap');
    if (mapSvg) {
      collectMapPins();
      mapDongLabels = $$('.dong-name', mapSvg).map(function (el) {
        const reg = el.closest('.dong-region');
        return { el: el, fs: parseFloat((reg && reg.getAttribute('data-fs')) || '1') };
      });
      mapVB = vbFromView(MAP_FULL);
      renderMapVB(mapVB);
      window.addEventListener('resize', function () {
        if (mapSvg && mapVB) scaleMapPins(mapVB[2]);
      });
    }

    $$('.map-pin').forEach(function (pin) {
      const id = pin.getAttribute('data-region');
      const school = pin.getAttribute('data-school');
      pin.addEventListener('click', function (e) {
        e.stopPropagation();
        selectRegion(id, true, school);
      });
      pin.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.stopPropagation(); e.preventDefault(); selectRegion(id, true, school); }
      });
    });

    $$('.region-map path[data-region]').forEach(function (path) {
      const id = path.getAttribute('data-region');
      path.addEventListener('click', function () {
        if (mapRegion !== id || mapSchool) selectRegion(id, true, null);
      });
      path.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          if (mapRegion !== id || mapSchool) selectRegion(id, true, null);
        }
      });
    });

    $$('.map-dist-chip').forEach(function (chip) {
      chip.addEventListener('click', function () {
        const id = chip.getAttribute('data-region');
        if (mapRegion === id && !mapSchool) clearRegion();
        else selectRegion(id, true, null);
      });
    });

    const back = $('#mapBack');
    if (back) back.addEventListener('click', clearRegion);
    const reset = $('#stuFilterReset');
    if (reset) reset.addEventListener('click', clearRegion);

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && mapRegion) clearRegion();
    });

    sortStudentCards();
    applyStudentFilter();
  }

  function selectRegion(id, animate, school) {
    const r = REGION_MAP[id];
    if (!r) return;
    mapRegion = id;
    mapSchool = school || null;

    // 구역 강조 + 법정동 경계 표시
    $$('.region-map .m-hi').forEach(function (p) {
      p.classList.toggle('is-selected', p.getAttribute('data-region') === id);
    });
    $$('.region-map .dong-region').forEach(function (g) {
      g.classList.toggle('is-on', g.getAttribute('data-region') === id);
    });
    $$('.map-pin').forEach(function (p) {
      const on = p.getAttribute('data-region') === id;
      p.classList.toggle('is-region-active', on);
      p.setAttribute('tabindex', on ? '0' : '-1');
    });
    $$('.map-dist-chip').forEach(function (b) {
      const on = b.getAttribute('data-region') === id;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });

    if (mapSvg) mapSvg.classList.add('is-zoomed');
    // 선택한 구의 외곽선이 이웃한 수업 지역(도봉↔노원, 광진↔강동)의 흰 테두리 위에 그려지도록 맨 뒤로 옮긴다
    const selShape = $('#shape-' + id);
    if (selShape && selShape.parentNode) selShape.parentNode.appendChild(selShape);
    const stage = $('.map-stage');
    if (stage) stage.classList.add('is-zoomed');
    const back = $('#mapBack');
    if (back) back.hidden = false;
    const zl = $('#mapZoomLabel');
    if (zl) {
      zl.innerHTML = mapSchool
        ? '<b>' + mapSchool + '</b><span>' + r.name + '</span>'
        : '<b>' + r.name + '</b><span>' + r.count + '명</span>';
      zl.hidden = false;
    }

    zoomMapTo(r.view, animate !== false);
    applyStudentFilter();
  }

  // 지도에서 고른 구역·핀에 맞춰 아래 학생 카드를 필터링
  function applyStudentFilter() {
    const grid = $('#stuGrid');
    if (!grid) return;
    const cards = $$('.stu-card', grid);
    let nStu = 0, nVol = 0;
    cards.forEach(function (c) {
      const isVol = c.hasAttribute('data-vol');
      let show;
      if (!mapRegion) {
        show = !isVol;
      } else if (mapSchool) {
        const schools = (c.getAttribute('data-schools') || c.getAttribute('data-school') || '').split(',');
        show = schools.indexOf(mapSchool) >= 0;
      } else {
        show = c.getAttribute('data-region') === mapRegion && (!isVol || mapRegion === 'nowon');
      }
      c.hidden = !show;
      if (show) { if (isVol) nVol += 1; else nStu += 1; }
    });

    const label = $('#stuFilterLabel');
    const reset = $('#stuFilterReset');
    const head = $('.stu-head');
    const tMain = $('#stuTitleMain');
    const tSub = $('#stuTitleSub');
    const total = nStu + nVol;
    if (label) {
      if (!mapRegion) label.textContent = '전체';
      else if (mapSchool) label.textContent = mapSchool + ' · ' + total + '명';
      else label.textContent = REGION_MAP[mapRegion].name + ' ' + nStu + '명' + (nVol ? ' + 봉사 ' + nVol : '');
    }
    // 섹션 제목: 구역/핀을 고르면 '노원구 5명'처럼 선택한 구역과 인원으로 바뀐다(전체 보기일 때는 '가르친 학생')
    if (tMain) {
      if (!mapRegion) tMain.textContent = '가르친 학생';
      else if (mapSchool) tMain.textContent = mapSchool + ' ' + total + '명';
      else tMain.textContent = REGION_MAP[mapRegion].name + ' ' + total + '명';
    }
    if (tSub) {
      if (!mapRegion) tSub.textContent = '2023 ~ 현재 · 성함은 성OO 표기';
      else if (mapSchool) tSub.textContent = REGION_MAP[mapRegion].name + ' · 지도에서 고른 학교';
      else tSub.textContent = '지도에서 고른 구역' + (nVol ? ' · 수업 ' + nStu + '명 + 교육봉사 ' + nVol : '');
    }
    if (head) head.classList.toggle('is-filtered', !!mapRegion);
    if (reset) reset.hidden = !mapRegion;
    // 전체 보기일 때는 지도만 보여 주고 학생 카드는 숨긴다(구역·핀을 누르면 열림)
    const empty = $('#stuEmpty');
    if (empty) empty.hidden = !!mapRegion;
    if (head) head.hidden = !mapRegion;
    grid.hidden = !mapRegion;
    if (grid) {
      grid.classList.toggle('is-filtered', !!mapRegion);
      grid.classList.remove('is-flash');
      if (mapRegion && !reduceMotion()) {
        void grid.offsetWidth;
        grid.classList.add('is-flash');
      }
    }
  }

  function clearRegion() {
    mapRegion = null;
    mapSchool = null;
    $$('.region-map .m-hi').forEach(function (p) { p.classList.remove('is-selected'); });
    $$('.region-map .dong-region').forEach(function (g) { g.classList.remove('is-on'); });
    $$('.map-pin').forEach(function (p) {
      p.classList.remove('is-region-active');
      p.setAttribute('tabindex', '-1');
    });
    $$('.map-dist-chip').forEach(function (b) {
      b.classList.remove('is-active');
      b.setAttribute('aria-pressed', 'false');
    });
    if (mapSvg) mapSvg.classList.remove('is-zoomed');
    const stage = $('.map-stage');
    if (stage) stage.classList.remove('is-zoomed');
    const back = $('#mapBack');
    if (back) back.hidden = true;
    const zl = $('#mapZoomLabel');
    if (zl) { zl.hidden = true; zl.innerHTML = ''; }

    zoomMapTo(MAP_FULL, true);
    applyStudentFilter();
  }

  /* ================= 탭1 · 대시보드 애니메이션 ================= */
  function formatCount(v, dec) {
    return dec > 0 ? v.toFixed(dec) : String(Math.round(v));
  }

  function animateCount(el, to, dec, duration) {
    const start = performance.now();
    const dur = duration || 1200;
    function frame(now) {
      let p = (now - start) / dur;
      if (p > 1) p = 1;
      const e = 1 - Math.pow(1 - p, 3);
      el.textContent = formatCount(to * e, dec);
      if (p < 1) requestAnimationFrame(frame);
      else el.textContent = formatCount(to, dec);
    }
    requestAnimationFrame(frame);
  }

  /* ================= 탭1 · 스크롤 진입 시 모션 1회 재생 ================= */
  function playProof() {
    const band = $('.proof-band');
    if (!band) return;
    const counts = $$('.count', band);
    const reduce = reduceMotion();
    counts.forEach(function (el) { el.textContent = '0'; });
    band.classList.add('is-play');
    if (reduce) {
      counts.forEach(function (el) {
        el.textContent = formatCount(parseFloat(el.getAttribute('data-count')), parseInt(el.getAttribute('data-dec') || '0', 10));
      });
      return;
    }
    requestAnimationFrame(function () {
      counts.forEach(function (el, i) {
        const to = parseFloat(el.getAttribute('data-count'));
        const dec = parseInt(el.getAttribute('data-dec') || '0', 10);
        animateCount(el, to, dec, 1150 + i * 70);
      });
    });
  }

  function playGrowth() {
    const block = $('.growth-block');
    if (block) block.classList.add('is-play');
  }

  // 핵심 지표 숫자·성적 도약 그래프·걸어온 길이 화면 밖에서 먼저 끝나지 않도록
  // 각 섹션이 뷰포트에 30% 이상 들어왔을 때 모션을 1회만 재생한다.
  function initDashMotion() {
    const items = [
      { key: 'road', el: $('.road-section') },
      { key: 'proof', el: $('.proof-band') },
      { key: 'growth', el: $('.growth-block') }
    ].filter(function (it) { return !!it.el; });
    const done = {};
    function start(key) {
      if (done[key]) return;
      done[key] = true;
      if (key === 'road') playRoad();
      else if (key === 'proof') playProof();
      else if (key === 'growth') playGrowth();
    }
    if (reduceMotion() || !('IntersectionObserver' in window)) {
      items.forEach(function (it) { start(it.key); });
      return;
    }
    const io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        const key = en.target.getAttribute('data-dash-key');
        if (key) start(key);
        io.unobserve(en.target);
      });
    }, { threshold: 0.35, rootMargin: '0px 0px -15% 0px' });
    items.forEach(function (it) {
      it.el.setAttribute('data-dash-key', it.key);
      io.observe(it.el);
    });
  }

  /* ================= 전 탭 공통: 스크롤 진입 리빌 (fade-up) ================= */
  function initScrollReveal() {
    const els = $$('.reveal');
    if (!els.length) return;
    if (reduceMotion() || !('IntersectionObserver' in window)) {
      els.forEach(function (el) { el.classList.add('is-in'); });
      return;
    }
    const io = new IntersectionObserver(function (entries) {
      let idx = 0;
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        const el = en.target;
        io.unobserve(el);
        if (el.classList.contains('is-in')) return;
        el.style.setProperty('--i', Math.min(idx, 5));
        idx += 1;
        el.classList.add('is-in');
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -12% 0px' });
    els.forEach(function (el) { io.observe(el); });
  }

  /* ================= 탭1 · 콩도쌤이 걸어온 길 (수직 타임라인 드로잉 모션) ================= */
  const ROAD_LINE_MS = 1150;
  function playRoad() {
    const sec = $('.road-section');
    if (!sec) return;
    const tl = $('.road-timeline', sec);
    const items = $$('.rt-item', sec);
    const reduce = reduceMotion();
    if (tl && items.length) {
      const tr = tl.getBoundingClientRect();
      const inset = parseFloat(getComputedStyle(tl).getPropertyValue('--rt-inset')) || 0;
      const span = tr.height - inset * 2;
      items.forEach(function (li, i) {
        const r = li.getBoundingClientRect();
        const cy = r.top + r.height / 2;
        const frac = span > 0
          ? Math.min(1, Math.max(0, (cy - tr.top - inset) / span))
          : (items.length > 1 ? i / (items.length - 1) : 0);
        li.style.setProperty('--d', (reduce ? 0 : (frac * ROAD_LINE_MS / 1000)).toFixed(3) + 's');
      });
    }
    sec.classList.remove('is-play');
    void sec.offsetWidth;
    sec.classList.add('is-play');
  }

  /* ================= 탭1 · 우리 아이 체크리스트 ================= */
  function initChecklist() {
    const list = $('.chk-list');
    const fb = $('#chkFeedback');
    if (!list || !fb) return;
    const boxes = $$('input[type="checkbox"]', list);
    function sync() {
      let n = 0;
      boxes.forEach(function (b) {
        const lab = b.closest('.chk-item');
        if (lab) lab.classList.toggle('is-checked', b.checked);
        if (b.checked) n += 1;
      });
      if (n > 0) {
        let msg = '';
        if (n === 1) {
          msg = '약한 단원만 <b>무료 1:1 학습진단</b>으로 가볍게 점검해 보세요.';
        } else if (n === 2) {
          msg = '막히는 지점과 데일리 관리가 함께 필요해요. <b>무료 1:1 학습진단</b>으로 순서를 확인해 보세요.';
        } else {
          msg = '기초부터 순서를 다시 잡는 게 먼저예요. <b>무료 1:1 학습진단</b>으로 함께 점검해 보세요.';
        }
        fb.innerHTML = msg +
          '<small>아래 시범수업 · 학습 상담 버튼으로 바로 신청해 보세요</small>';
        fb.hidden = false;
        if (!reduceMotion()) {
          fb.classList.remove('is-swap');
          void fb.offsetWidth;
          fb.classList.add('is-swap');
        }
      } else {
        fb.hidden = true;
        fb.innerHTML = '';
      }
    }
    boxes.forEach(function (b) {
      b.addEventListener('change', function () {
        sync();
        syncConcernFromChecklist();
      });
    });
  }

  /* ================= 탭2 · 5단계 순환 도식 ================= */
  const STEPS = [
    { name: '이해', desc: '정의와 원리부터 설명합니다. 코넬식 개념노트와 ‘콩도쌤과 함께해요’ 질문으로 자기 말의 정리를 남깁니다.' },
    { name: '연결', desc: '개념 → 조건 → 풀이. 정석 풀이를 기본으로, 상황에 따라 다른 풀이도 함께 봅니다.' },
    { name: '실전', desc: '학교별 동형 모의고사로 실제 시험과 같은 제한 시간, OMR 마킹, 서술형 답안까지 직접 연습합니다.' },
    { name: '오답', desc: '틀린 문항은 정답 표시가 없는 백지 재시험지와 직접 만든 변형 문제로 다시 풉니다.' },
    { name: '관리', desc: '네이버 밴드 1:1로 요일별 숙제·질문·보충 영상, 학교 수학 수행평가까지 함께 관리합니다.' }
  ];
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const LOOP = { cx: 220, cy: 220, r: 132, nr: 40, delay: 4400, manualPause: 10000 };
  let loopBuilt = false, loopNodes = [], loopDots = [], loopIndex = 0, loopTimer = null;

  function svgEl(tag, attrs) {
    const el = document.createElementNS(SVG_NS, tag);
    Object.keys(attrs || {}).forEach(function (k) { el.setAttribute(k, attrs[k]); });
    return el;
  }
  function polar(r, deg) {
    const a = deg * Math.PI / 180;
    return [LOOP.cx + r * Math.cos(a), LOOP.cy + r * Math.sin(a)];
  }

  function buildLoop() {
    if (loopBuilt) return;
    const svg = $('#loopSvg');
    if (!svg) return;
    loopBuilt = true;

    // 배경 궤도
    svg.appendChild(svgEl('circle', { cx: LOOP.cx, cy: LOOP.cy, r: LOOP.r + 26, class: 'loop-orbit-spin' }));
    svg.appendChild(svgEl('circle', { cx: LOOP.cx, cy: LOOP.cy, r: LOOP.r, class: 'loop-orbit' }));

    // 노드 사이 순환 화살표
    for (let i = 0; i < STEPS.length; i++) {
      const startDeg = -90 + i * 72 + 21;
      const endDeg = -90 + (i + 1) * 72 - 21;
      const p0 = polar(LOOP.r, startDeg);
      const p1 = polar(LOOP.r, endDeg);
      svg.appendChild(svgEl('path', {
        class: 'loop-arc',
        d: 'M' + p0[0].toFixed(1) + ' ' + p0[1].toFixed(1) + ' A ' + LOOP.r + ' ' + LOOP.r + ' 0 0 1 ' + p1[0].toFixed(1) + ' ' + p1[1].toFixed(1)
      }));
    }

    // 가운데 허브
    svg.appendChild(svgEl('circle', { cx: LOOP.cx, cy: LOOP.cy, r: 50, class: 'loop-hub' }));
    svg.appendChild(svgEl('circle', { cx: LOOP.cx, cy: LOOP.cy, r: 57, class: 'loop-hub-ring' }));
    const hubT = svgEl('text', { x: LOOP.cx, y: LOOP.cy - 2, class: 'hub-t' });
    hubT.textContent = '5단계';
    svg.appendChild(hubT);
    const hubS = svgEl('text', { x: LOOP.cx, y: LOOP.cy + 16, class: 'hub-s' });
    hubS.textContent = '학습 시스템';
    svg.appendChild(hubS);

    // 노드 5개
    STEPS.forEach(function (step, i) {
      const deg = -90 + i * 72;
      const p = polar(LOOP.r, deg);
      const g = svgEl('g', {
        class: 'loop-node', transform: 'translate(' + p[0].toFixed(1) + ' ' + p[1].toFixed(1) + ')',
        tabindex: '0', role: 'button', 'aria-label': (i + 1) + '단계 ' + step.name
      });
      g.appendChild(svgEl('circle', { r: LOOP.nr + 9, class: 'node-halo' }));
      g.appendChild(svgEl('circle', { r: LOOP.nr, class: 'node-circle' }));
      const num = svgEl('text', { x: 0, y: -8, class: 'node-num' });
      num.textContent = '0' + (i + 1);
      g.appendChild(num);
      const name = svgEl('text', { x: 0, y: 17, class: 'node-name' });
      name.textContent = step.name;
      g.appendChild(name);
      g.addEventListener('click', function () { selectStep(i, false); });
      g.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); selectStep(i, false); }
      });
      svg.appendChild(g);
      loopNodes.push(g);
    });

    // 아래 점 인디케이터
    const dotsBox = $('#loopDots');
    if (dotsBox) {
      dotsBox.innerHTML = STEPS.map(function (s, i) {
        return '<button type="button" data-step="' + i + '" aria-label="' + (i + 1) + '단계 ' + s.name + '"></button>';
      }).join('');
      loopDots = $$('button', dotsBox);
      loopDots.forEach(function (b) {
        b.addEventListener('click', function () { selectStep(Number(b.getAttribute('data-step')), false); });
      });
    }

    const prev = $('#loopPrev');
    const next = $('#loopNext');
    if (prev) prev.addEventListener('click', function () { selectStep((loopIndex - 1 + STEPS.length) % STEPS.length, false); });
    if (next) next.addEventListener('click', function () { selectStep((loopIndex + 1) % STEPS.length, false); });

    selectStep(0, true);
  }

  function methodVisible() {
    const p = $('#panel-method');
    return p && !p.hidden;
  }

  function stopLoopTimer() {
    if (loopTimer) { clearTimeout(loopTimer); loopTimer = null; }
  }
  function scheduleLoopNext(delay) {
    stopLoopTimer();
    if (reduceMotion() || !methodVisible()) return;
    loopTimer = setTimeout(function () {
      loopTimer = null;
      selectStep((loopIndex + 1) % STEPS.length, true);
    }, typeof delay === 'number' ? delay : LOOP.delay);
  }

  function selectStep(i, fromAuto) {
    loopIndex = i;
    const step = STEPS[i];
    const bubble = $('#loopBubble');

    loopNodes.forEach(function (g, k) { g.classList.toggle('is-active', k === i); });
    loopNodes.forEach(function (g, k) { g.setAttribute('aria-pressed', k === i ? 'true' : 'false'); });
    loopDots.forEach(function (b, k) { b.classList.toggle('is-active', k === i); });

    if (bubble) {
      $('#lbStep').textContent = 'STEP 0' + (i + 1);
      $('#lbTitle').textContent = step.name;
      $('#lbText').textContent = step.desc;
      bubble.classList.remove('is-swap');
      void bubble.offsetWidth;
      if (!reduceMotion()) {
        bubble.classList.add('is-swap');
      }
    }

    // 자동 순환 중에는 기본 간격(4.4초)으로, 사용자가 직접 단계를 골랐을 때는 10초간 멈췄다가 재개한다
    scheduleLoopNext(fromAuto ? LOOP.delay : LOOP.manualPause);
  }

  /* ================= 탭 전환 ================= */
  const TAB_KEYS = ['overview', 'method', 'videos', 'cases', 'guide'];
  let currentTab = null;

  function showTab(key, historyMode) {
    if (TAB_KEYS.indexOf(key) < 0) key = 'overview';
    currentTab = key;
    document.body.classList.toggle('on-guide', key === 'guide');

    $$('.tab').forEach(function (t) {
      const on = t.getAttribute('data-tab') === key;
      t.classList.toggle('is-active', on);
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      t.tabIndex = on ? 0 : -1;
    });

    $$('.panel').forEach(function (p) {
      const on = p.getAttribute('data-panel') === key;
      if (on) {
        p.hidden = false;
        p.classList.remove('is-active');
        void p.offsetWidth;
        p.classList.add('is-active');
      } else {
        p.hidden = true;
        p.classList.remove('is-active');
      }
    });

    const tabsBox = $('.tabs');
    const activeTab = $('.tab.is-active');
    if (tabsBox && activeTab && tabsBox.scrollWidth > tabsBox.clientWidth) {
      const tr = activeTab.getBoundingClientRect();
      const br = tabsBox.getBoundingClientRect();
      if (tr.left < br.left || tr.right > br.right + 1) {
        tabsBox.scrollLeft += (tr.left - br.left) - (br.width - tr.width) / 2;
      }
    }

    if (key === 'overview') {
      // 숫자·그래프·걸어온 길 모션은 initDashMotion()의 IntersectionObserver가 스크롤 진입 시 재생
    }
    if (key === 'cases') {
      buildRegions();
      requestAnimationFrame(function () { if (mapSvg && mapVB) scaleMapPins(mapVB[2]); });
    }
    if (key === 'method') {
      buildLoop();
      scheduleLoopNext();
    } else {
      stopLoopTimer();
    }

    if (historyMode === 'push') {
      try { history.pushState({ tab: key }, '', '#' + key); } catch (e) {}
    } else if (historyMode === 'replace') {
      try { history.replaceState({ tab: key }, '', '#' + key); } catch (e) {}
    }
  }

  function initTabs() {
    $$('.tab').forEach(function (t) {
      t.addEventListener('click', function () {
        const key = t.getAttribute('data-tab');
        const changed = key !== currentTab;
        showTab(key, changed ? 'push' : false);
        // 탭을 바꾸면 이전 탭의 스크롤 위치가 남지 않도록 맨 위로 바로 맞춘다
        scrollToInstant(0);
      });
      t.addEventListener('keydown', function (e) {
        const idx = TAB_KEYS.indexOf(t.getAttribute('data-tab'));
        let next = -1;
        if (e.key === 'ArrowRight') next = (idx + 1) % TAB_KEYS.length;
        if (e.key === 'ArrowLeft') next = (idx - 1 + TAB_KEYS.length) % TAB_KEYS.length;
        if (e.key === 'Home') next = 0;
        if (e.key === 'End') next = TAB_KEYS.length - 1;
        if (next >= 0) {
          e.preventDefault();
          const target = $('.tab[data-tab="' + TAB_KEYS[next] + '"]');
          target.focus(); target.click();
        }
      });
    });
    $$('[data-goto]').forEach(function (b) {
      b.addEventListener('click', function () {
        const key = b.getAttribute('data-goto');
        const tab = $('.tab[data-tab="' + key + '"]');
        if (tab) tab.click();
      });
    });
    const h = (location.hash || '').replace('#', '');
    const isInquiryHash = h === 'trial' || h === 'consult';
    const initial = TAB_KEYS.indexOf(h) >= 0 ? h : (isInquiryHash ? 'guide' : 'overview');
    showTab(initial, false);
    try { history.replaceState({ tab: initial }, '', '#' + (TAB_KEYS.indexOf(h) >= 0 || isInquiryHash ? h : initial)); } catch (e) {}
    // #trial · #consult 로 바로 들어오면 수업 안내 탭 위에 해당 전용 신청 화면을 바로 띄운다
    if (isInquiryHash) setTimeout(function () { openModal(h, { hash: false }); }, 0);
    // 브라우저 뒤로가기/앞으로가기(popstate)로 해시에 맞는 탭·신청 화면으로 돌아간다
    window.addEventListener('popstate', function () {
      const ph = (location.hash || '').replace('#', '');
      if (ph === 'trial' || ph === 'consult') {
        showTab('guide', false);
        scrollToInstant(0);
        openModal(ph, { hash: false });
        return;
      }
      const key = TAB_KEYS.indexOf(ph) >= 0 ? ph : 'overview';
      const mi = $('#inquiryModal');
      if (mi && !mi.hidden) {
        hideInquiryModal();
      }
      showTab(key, false);
      scrollToInstant(0);
    });
  }

  /* ================= 수업 안내 코스 항목 → 수업 방식 미리보기 점프 ================= */
  function scrollToTabTarget(target) {
    if (!target) return;
    const bar = $('.tabbar');
    // 모바일은 탭바가 하단 고정(fixed), 데스크톱은 상단 sticky(top:24px)라 가림 방지 여백을 다르게 잡는다
    let off = 36;
    if (bar) {
      const cs = getComputedStyle(bar);
      if (cs.position !== 'fixed') {
        const top = parseFloat(cs.top) || 0;
        // 패널 진입(8px)·스크롤 리빌(16px) 이동분까지 감안해 상단 탭바 아래로 여유 있게 둔다
        off = top + bar.getBoundingClientRect().height + 40;
      }
    }
    const y = window.scrollY + target.getBoundingClientRect().top - off;
    window.scrollTo({ top: Math.max(0, y), behavior: reduceMotion() ? 'auto' : 'smooth' });
  }
  function flashTarget(el) {
    if (!el || reduceMotion()) return;
    el.classList.remove('is-flash');
    void el.offsetWidth;
    el.classList.add('is-flash');
    setTimeout(function () { el.classList.remove('is-flash'); }, 1500);
  }
  function initGuideJumps() {
    $$('[data-jump-preview]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const key = btn.getAttribute('data-jump-preview');
        const card = $('.preview-card[data-preview="' + key + '"]');
        showTab('method', 'push');
        if (!card) return;
        // 패널이 펼쳐진 뒤 해당 미리보기 카드로 부드럽게 스크롤
        requestAnimationFrame(function () {
          requestAnimationFrame(function () {
            scrollToTabTarget(card);
            flashTarget(card);
          });
        });
      });
    });
  }

  /* ================= 시범수업 · 학습 상담 신청 카드 ================= */

  /* ================= 토스트 ================= */
  let toastTimer = null;
  function toast(msg) {
    const el = $('#toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('is-show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('is-show'); }, 2200);
  }
  function copyText(text, okMsg) {
    function fallback() {
      const ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); toast(okMsg); } catch (e) { toast('복사하지 못했습니다. 길게 눌러 복사해 주세요.'); }
      document.body.removeChild(ta);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { toast(okMsg); }, fallback);
    } else fallback();
  }

  /* ================= 체크리스트 ↔ 상담 모달 연동 ================= */
  let concernAutofill = '';
  function checkedConcernLabels() {
    return $$('.chk-list input[type="checkbox"]').filter(function (b) { return b.checked; }).map(function (b) {
      const item = b.closest('.chk-item');
      return item ? item.textContent.replace(/\s+/g, ' ').trim() : '';
    }).filter(function (t) { return !!t; });
  }
  function buildConcernAutofill() {
    const items = checkedConcernLabels();
    if (!items.length) return '';
    return '[아이 고민 체크]\n' + items.map(function (t) { return '· ' + t; }).join('\n');
  }
  // 사용자가 직접 쓴 글이 있으면 그대로 두고, 비어 있거나 자동으로 채운 글일 때만 고친다
  function syncConcernFromChecklist() {
    const ta = $('#fConcern');
    if (!ta) return;
    const next = buildConcernAutofill();
    const cur = ta.value;
    if (cur.trim() === '' || cur === concernAutofill) {
      const changed = ta.value !== next;
      ta.value = next;
      concernAutofill = next;
      if (changed) saveInquiryDraft();
    }
  }

  /* ================= 상담 모달 ================= */
  // 도현 님 Google Forms '콩도쌤 수학과외 상담 문의 접수' (2026-12-18 생성)
  const INQUIRY_FORM = {
    endpoint: 'https://docs.google.com/forms/d/e/1FAIpQLSdXuiw7icoPZWcsPy7tzmaMpM1F5lAub4LZOgP7DwXFICYerQ/formResponse',
    entries: {
      type: 'entry.588253906',
      grade: 'entry.1587702642',
      school: 'entry.1632514650',
      score: 'entry.1354400880',
      concern: 'entry.537375699',
      phone: 'entry.1414860293'
    }
  };
  let lastFocus = null;
  let inquiryType = 'consult';

  /* ================= 유입 경로(채널 할인 판별) ================= */
  const REFERRAL_KEY = 'kongdoInquiryFrom_v1';
  const REFERRAL_LABELS = { blog: '네이버 블로그', insta: '인스타그램', yt: '유튜브', youtube: '유튜브', daangn: '당근' };
  function normalizeReferral(raw) {
    const v = String(raw || '').trim();
    if (!v) return '';
    return REFERRAL_LABELS[v.toLowerCase()] || v;
  }
  // ?from= 또는 ?utm_source= 가 있으면 이 세션 동안 기억해 둔다(없으면 이전에 기억한 값 유지)
  function captureReferral() {
    let raw = '';
    try {
      const q = new URLSearchParams(location.search);
      raw = q.get('from') || q.get('utm_source') || '';
    } catch (e) {}
    const label = normalizeReferral(raw);
    if (!label) return;
    try { sessionStorage.setItem(REFERRAL_KEY, label); } catch (e) {}
  }
  function getReferral() {
    try { return sessionStorage.getItem(REFERRAL_KEY) || ''; } catch (e) { return ''; }
  }

  // 문의 유형별 전용 화면: 제목·안내 문구·라벨·placeholder·버튼 문구만 바꾼다(전송되는 값과 entry 매핑은 그대로)
  const INQUIRY_TYPE_COPY = {
    trial: {
      badge: '시범수업',
      title: '1:1 수학 시범수업 신청',
      sub: '60분 1:1 대면 시범수업(3만 원) 일정을 조율합니다.',
      progressLabel: '최근 배운 단원 · 교재',
      progressPh: '예) 일차함수, 쎈 중2-1 풀고 있어요',
      hopeLabel: '시범수업 희망 요일 · 시간대',
      hopePh: '예) 평일 저녁 7시 이후 / 주말 오후',
      concernLabel: '선생님이 미리 참고할 점',
      concernPh: '예) 개념은 아는데 응용에서 자주 막혀요',
      submit: '시범수업 신청 보내기',
      resultTitle: '시범수업 신청이 접수되었어요'
    },
    consult: {
      badge: '학습 상담',
      title: '1:1 학습 상담 신청',
      sub: '학년·성적·고민을 바탕으로 맞는 수업 방향을 안내해 드립니다.',
      progressLabel: '현재 진도 · 성적대',
      progressPh: '예) 중2 선행 중, 학교 시험 70점대',
      hopeLabel: '희망 수업 방향',
      hopePh: '예) 내신 대비, 개념부터 다시 잡고 싶어요',
      concernLabel: '가장 큰 고민 · 궁금한 점',
      concernPh: '예) 혼자 숙제를 안 해요, 데일리 관리 방식이 궁금해요',
      submit: '학습 상담 신청 보내기',
      resultTitle: '학습 상담 신청이 접수되었어요'
    }
  };
  function setInquiryType(type) {
    if (type !== 'trial' && type !== 'consult') return;
    inquiryType = type;
    const copy = INQUIRY_TYPE_COPY[type];
    const badge = $('#inquiryBadge');
    if (badge) badge.textContent = copy.badge;
    const title = $('#inquiryTitle');
    if (title) title.textContent = copy.title;
    const sub = $('#inquirySub');
    if (sub) sub.textContent = copy.sub;
    const btn = $('#submitBtn');
    if (btn && !btn.disabled) btn.textContent = copy.submit;
    const rTitle = $('#resultTitle');
    if (rTitle) rTitle.textContent = copy.resultTitle;
    const labels = [
      ['#lblProgress', '#fProgress', copy.progressLabel, copy.progressPh],
      ['#lblHopeStudy', '#fHopeStudy', copy.hopeLabel, copy.hopePh],
      ['#lblConcern', '#fConcern', copy.concernLabel, copy.concernPh]
    ];
    labels.forEach(function (it) {
      const label = $(it[0]), field = $(it[1]);
      if (label) label.textContent = it[2];
      if (field) field.setAttribute('placeholder', it[3]);
    });
  }

  // 010-1234-5678 형태 자동 하이픈 포맷팅
  function formatPhoneNumber(raw) {
    let d = String(raw || '').replace(/\D/g, '').slice(0, 11);
    if (!d) return '';
    if (d.length <= 3) return d;
    if (d.slice(0, 3) === '010') {
      if (d.length <= 7) return '010-' + d.slice(3);
      return '010-' + d.slice(3, 7) + (d.length > 7 ? '-' + d.slice(7) : '');
    }
    if (d.length <= 6) return d.slice(0, 3) + '-' + d.slice(3);
    if (d.length <= 10) return d.slice(0, 3) + '-' + d.slice(3, 6) + '-' + d.slice(6);
    return d.slice(0, 3) + '-' + d.slice(3, 7) + '-' + d.slice(7);
  }
  function isValidPhone(value) {
    const d = String(value || '').replace(/\D/g, '');
    return /^01[016789]\d{7,8}$/.test(d);
  }
  function buildSmsHref(body) {
    const isiOS = /iPhone|iPad|iPod/i.test(navigator.userAgent);
    return 'sms:010-2948-1149' + (isiOS ? '&' : '?') + 'body=' + encodeURIComponent(body);
  }
  // 전송 실패 시 #formError 바로 아래에 '입력 내용 그대로 문자로 보내기' 링크를 띄운다(빈 값이면 숨김)
  function setFormSmsFallback(body) {
    const link = $('#formSmsFallback');
    if (!link) return;
    if (!body) {
      link.hidden = true;
      link.setAttribute('href', 'sms:010-2948-1149');
      return;
    }
    link.setAttribute('href', buildSmsHref(body));
    link.hidden = false;
  }

  /* ================= 모달 공통: 모바일 스크롤 잠금 ================= */
  let modalLockCount = 0, lockedScrollY = 0;
  function lockBodyScroll() {
    if (modalLockCount === 0) {
      lockedScrollY = window.scrollY || window.pageYOffset || 0;
      document.body.style.top = (-lockedScrollY) + 'px';
      document.body.classList.add('modal-open');
    }
    modalLockCount += 1;
  }
  function unlockBodyScroll() {
    modalLockCount = Math.max(0, modalLockCount - 1);
    if (modalLockCount > 0) return;
    document.body.classList.remove('modal-open');
    document.body.style.top = '';
    scrollToInstant(lockedScrollY);
  }

  /* ================= 상담 문의 입력 임시저장 (localStorage) ================= */
  const INQUIRY_DRAFT_KEY = 'kongdoInquiryDraft_v1';
  const INQUIRY_FIELDS = {
    grade: '#fGrade', school: '#fSchool', region: '#fRegion', score: '#fScore',
    progress: '#fProgress', hopeStudy: '#fHopeStudy', concern: '#fConcern', phone: '#fPhone'
  };
  function inquiryFormHasContent() {
    return Object.keys(INQUIRY_FIELDS).some(function (k) {
      const el = $(INQUIRY_FIELDS[k]);
      return el && String(el.value || '').trim() !== '';
    });
  }
  function saveInquiryDraft() {
    const form = $('#inquiryForm');
    if (!form || form.hidden || form.dataset.submitted === '1') return;
    if (!inquiryFormHasContent()) {
      try { localStorage.removeItem(INQUIRY_DRAFT_KEY); } catch (e) {}
      return;
    }
    const data = { concernAutofill: concernAutofill };
    Object.keys(INQUIRY_FIELDS).forEach(function (k) {
      const el = $(INQUIRY_FIELDS[k]);
      if (el) data[k] = el.value;
    });
    try { localStorage.setItem(INQUIRY_DRAFT_KEY, JSON.stringify(data)); } catch (e) {}
  }
  function loadInquiryDraft() {
    let data = null;
    try { data = JSON.parse(localStorage.getItem(INQUIRY_DRAFT_KEY) || 'null'); } catch (e) {}
    if (!data || typeof data !== 'object') return;
    Object.keys(INQUIRY_FIELDS).forEach(function (k) {
      const el = $(INQUIRY_FIELDS[k]);
      if (el && typeof data[k] === 'string') el.value = data[k];
    });
    // 체크리스트가 자동으로 채운 문구였는지 함께 복원한다(기억하지 못하면 새로고침 뒤 체크를 해제해도 옛 문구가 남는다)
    if (typeof data.concernAutofill === 'string') {
      concernAutofill = data.concernAutofill;
    } else if (typeof data.concern === 'string' && data.concern.indexOf('[아이 고민 체크]') === 0) {
      // 이전 버전에서 저장된 임시저장에는 자동완성 표시가 없으니 문구 패턴으로 판별한다
      concernAutofill = data.concern;
    }
  }
  function clearInquiryDraft() {
    try { localStorage.removeItem(INQUIRY_DRAFT_KEY); } catch (e) {}
  }

  let modalClosing = false;
  let closeTimer = null;
  let inquiryLocked = false;

  // 닫힘 애니메이션(250ms) 도중 탭 전환·뒤로가기·모달 재오픈이 겹쳐도 상태가 꼬이지 않게 한 곳에서 정리한다
  function cancelModalClose() {
    if (closeTimer) { clearTimeout(closeTimer); closeTimer = null; }
    modalClosing = false;
    const m = $('#inquiryModal');
    if (m) m.classList.remove('is-closing');
  }
  function releaseInquiryLock() {
    if (!inquiryLocked) return;
    inquiryLocked = false;
    unlockBodyScroll();
  }
  function hideInquiryModal() {
    if (closeTimer) { clearTimeout(closeTimer); closeTimer = null; }
    modalClosing = false;
    const m = $('#inquiryModal');
    if (!m) return;
    m.hidden = true;
    m.classList.remove('is-closing');
    releaseInquiryLock();
  }

  function openModal(type, opts) {
    const m = $('#inquiryModal');
    if (!m) return;
    // 닫힘 애니메이션 중이면 취소하고 그대로 이어서 연다(늦게 도착한 닫힘 타이머가 모달을 닫거나 잠금을 풀지 않도록)
    cancelModalClose();
    const nextType = (type === 'trial' || type === 'consult') ? type : inquiryType;
    // 다시 열면 지난번 검증 오류·접수 완료 화면은 거두고 새 신청서로 연다(임시저장 입력값은 그대로)
    const prevErr = $('#formError');
    if (prevErr) prevErr.hidden = true;
    setFormSmsFallback('');
    const result = $('#inquiryResult'), form = $('#inquiryForm');
    if (result) result.hidden = true;
    if (form) { form.hidden = false; form.dataset.submitted = ''; }
    m.classList.remove('is-result');
    setInquiryType(nextType);
    syncConcernFromChecklist();
    const wasHidden = m.hidden;
    if (wasHidden) {
      lastFocus = document.activeElement;
      m.hidden = false;
    }
    if (!inquiryLocked) {
      inquiryLocked = true;
      lockBodyScroll();
    }
    if (!opts || opts.hash !== false) {
      try { history.pushState({ inquiry: nextType }, '', '#' + nextType); } catch (e) {}
    }
    const f = $('#fGrade'); if (f && wasHidden) setTimeout(function () { f.focus(); }, 30);
  }
  function closeModal() {
    const m = $('#inquiryModal');
    if (!m || m.hidden || modalClosing) return;
    const y = lockedScrollY;
    if (location.hash === '#trial' || location.hash === '#consult') {
      try { history.replaceState({ tab: currentTab || 'guide' }, '', '#' + (currentTab || 'guide')); } catch (e) {}
    }
    const restore = function () {
      closeTimer = null;
      modalClosing = false;
      m.hidden = true;
      m.classList.remove('is-closing');
      releaseInquiryLock();
      if (lastFocus && lastFocus.focus) {
        try { lastFocus.focus({ preventScroll: true }); } catch (e) { lastFocus.focus(); }
      }
      scrollToInstant(y);
    };
    if (reduceMotion()) { restore(); return; }
    modalClosing = true;
    m.classList.add('is-closing');
    closeTimer = setTimeout(restore, 250);
  }
  // FAB: 모달을 바로 띄우지 않고 '수업 안내' 탭의 시범수업 · 학습 상담 구역으로 안내한다
  function goToLessonPick() {
    const tab = $('.tab[data-tab="guide"]');
    if (tab && currentTab !== 'guide') tab.click();
    const target = $('.lesson-pick');
    if (!target) return;
    setTimeout(function () {
      const bar = $('.tabbar');
      const off = (bar ? bar.getBoundingClientRect().height : 0) + 16;
      const y = window.scrollY + target.getBoundingClientRect().top - off;
      window.scrollTo({ top: Math.max(0, y), behavior: reduceMotion() ? 'auto' : 'smooth' });
      flashTarget(target);
    }, 120);
  }
  function initModal() {
    $$('[data-open-inquiry]').forEach(function (b) {
      b.addEventListener('click', function () { openModal(b.getAttribute('data-inquiry-type')); });
    });
    const fab = $('#fabInquiry'); if (fab) fab.addEventListener('click', goToLessonPick);
    const m = $('#inquiryModal');
    const close = $('#modalClose'); if (close) close.addEventListener('click', closeModal);
    // 입력 중 실수로 바깥을 눌러도 작성 내용이 날아가지 않게: 내용이 있을 때는 닫기 동작으로만 닫는다
    if (m) m.addEventListener('click', function (e) {
      if (e.target !== m) return;
      const f = $('#inquiryForm');
      if (f && !f.hidden && inquiryFormHasContent()) {
        toast('작성 중인 내용은 ✕ 버튼이나 ESC를 누를 때까지 유지됩니다.');
        return;
      }
      closeModal();
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && m && !m.hidden) closeModal(); });

    const form = $('#inquiryForm');
    loadInquiryDraft();

    // 연락처 자동 하이픈 포맷팅
    const phoneInput = $('#fPhone');
    if (phoneInput) {
      if (phoneInput.value) phoneInput.value = formatPhoneNumber(phoneInput.value);
      phoneInput.addEventListener('input', function () {
        const formatted = formatPhoneNumber(phoneInput.value);
        if (phoneInput.value !== formatted) phoneInput.value = formatted;
      });
    }

    const result = $('#inquiryResult');
    const error = $('#formError');
    if (form) {
      // 입력할 때마다 localStorage에 임시저장 (새로고침해도 복구)
      form.addEventListener('input', saveInquiryDraft);
      form.addEventListener('change', saveInquiryDraft);
      // 입력칸에서 Enter를 눌러도 바로 제출되지 않게 (textarea 줄바꿈은 허용)
      form.addEventListener('keydown', function (e) {
        if (e.key !== 'Enter') return;
        const t = e.target;
        if (t && t.tagName === 'INPUT') e.preventDefault();
      });
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        if (form.dataset.sending === '1') return;
        setFormSmsFallback('');
        const grade = $('#fGrade').value.trim();
        const school = $('#fSchool').value.trim();
        const region = $('#fRegion').value.trim();
        const score = $('#fScore').value.trim();
        const progress = $('#fProgress').value.trim();
        const hopeStudy = $('#fHopeStudy').value.trim();
        const phone = $('#fPhone').value.trim();
        const concern = $('#fConcern').value.trim();
        if (!grade || !school || !region || !score || !progress || !hopeStudy || !phone || !concern) {
          const labelOf = function (sel, fallback) {
            const el = $(sel);
            const t = el ? el.textContent.replace(/\s+/g, ' ').trim() : '';
            return t || fallback;
          };
          const required = [
            ['학생 학년', '#fGrade', grade],
            ['학교', '#fSchool', school],
            ['희망 지역', '#fRegion', region],
            ['현재 성적', '#fScore', score],
            [labelOf('#lblProgress', '진도 현황'), '#fProgress', progress],
            [labelOf('#lblHopeStudy', '희망 진도 · 수업 내용'), '#fHopeStudy', hopeStudy],
            ['상담 받으실 연락처', '#fPhone', phone],
            [labelOf('#lblConcern', '고민 / 목표'), '#fConcern', concern]
          ].filter(function (item) { return !item[2]; });
          error.textContent = '필수 항목을 모두 입력해 주세요: ' + required.map(function (item) { return item[0]; }).join(', ');
          error.hidden = false;
          const first = $(required[0][1]); if (first) first.focus();
          return;
        }
        if (!isValidPhone(phone)) {
          error.textContent = '연락처를 휴대폰 번호 10~11자리(010-1234-5678) 형식으로 입력해 주세요.';
          error.hidden = false;
          $('#fPhone').focus();
          return;
        }
        error.hidden = true;
        const typeLabel = inquiryType === 'trial' ? '1:1 시범수업' : '1:1 학습 상담';
        const referral = getReferral();
        const lines = [
          '[콩도쌤 수학과외 상담 문의]',
          '- 문의 유형: ' + typeLabel,
          '- 학생 학년: ' + grade,
          '- 학교: ' + (school || '미입력'),
          '- 희망 지역: ' + (region || '미입력'),
          '- 현재 성적: ' + (score || '미입력'),
          '- 진도 현황: ' + (progress || '미입력'),
          '- 희망 진도·수업 내용: ' + (hopeStudy || '미입력'),
          '- 고민/목표: ' + concern,
          '- 연락처: ' + phone
        ];
        if (referral) lines.push('- 유입 경로: ' + referral);
        const summary = lines.join('\n');
        if (navigator.onLine === false) {
          error.textContent = '인터넷에 연결되어 있지 않아요. 연결을 확인한 뒤 다시 시도하시거나, 아래 전화·문자로 바로 문의해 주세요.';
          error.hidden = false;
          setFormSmsFallback(summary);
          return;
        }

        // Google Forms 접수 (formResponse · no-cors)
        // 기존 폼 구조(질문 6개)와 알림 액션 호환을 위해 추가 항목은 고민/목표 항목에 함께 담는다
        let concernPayload = concern;
        if (region) concernPayload += '\n[희망 지역: ' + region + ']';
        if (progress) concernPayload += '\n[진도 현황: ' + progress + ']';
        if (hopeStudy) concernPayload += '\n[희망 진도·수업 내용: ' + hopeStudy + ']';
        if (referral) concernPayload += '\n[유입 경로: ' + referral + ']';
        const payload = new URLSearchParams();
        payload.append(INQUIRY_FORM.entries.type, typeLabel);
        payload.append(INQUIRY_FORM.entries.grade, grade);
        payload.append(INQUIRY_FORM.entries.school, school || '-');
        payload.append(INQUIRY_FORM.entries.score, score || '-');
        payload.append(INQUIRY_FORM.entries.concern, concernPayload);
        payload.append(INQUIRY_FORM.entries.phone, phone);

        const btn = $('#submitBtn');
        const idleLabel = btn ? btn.textContent : '';
        form.dataset.sending = '1';
        if (btn) {
          btn.disabled = true;
          btn.setAttribute('aria-busy', 'true');
          btn.textContent = '보내는 중...';
        }

        // 8초 안에 응답이 없으면 실패로 안내한다(no-cors라 서버 오류는 구분할 수 없음)
        let timedOut = false;
        const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
        let timer = null;
        const timeoutPromise = new Promise(function (_, reject) {
          timer = setTimeout(function () { timedOut = true; if (ctrl) ctrl.abort(); reject(new Error('timeout')); }, 8000);
        });
        const opts = {
          method: 'POST',
          mode: 'no-cors',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: payload.toString()
        };
        if (ctrl) opts.signal = ctrl.signal;

        Promise.race([fetch(INQUIRY_FORM.endpoint, opts), timeoutPromise]).then(function () {
          clearTimeout(timer);
          $('#resultSummary').textContent = summary;
          const sms = $('#smsSend');
          if (sms) sms.setAttribute('href', buildSmsHref(summary));
          setFormSmsFallback('');
          form.hidden = true;
          result.hidden = false;
          if (m) m.classList.add('is-result');
          form.dataset.submitted = '1';
          clearInquiryDraft();
          const copyResult = $('#copyResult');
          copyResult.onclick = function () { copyText(summary, '문의 내용을 복사했습니다.'); };
        }).catch(function () {
          clearTimeout(timer);
          error.textContent = timedOut
            ? '접수 응답이 늦어지고 있어요. 잠시 후 다시 시도하시거나, 아래 전화·문자로 바로 문의해 주세요.'
            : '접수에 실패했어요. 인터넷 연결을 확인한 뒤 다시 시도하시거나, 아래 전화·문자로 바로 문의해 주세요.';
          error.hidden = false;
          setFormSmsFallback(summary);
        }).then(function () {
          form.dataset.sending = '';
          if (btn) {
            btn.disabled = false;
            btn.removeAttribute('aria-busy');
            btn.textContent = (INQUIRY_TYPE_COPY[inquiryType] && INQUIRY_TYPE_COPY[inquiryType].submit) || idleLabel;
          }
        });
      });
    }
    const edit = $('#editInquiry');
    if (edit) edit.addEventListener('click', function () {
      if (result) result.hidden = true;
      if (m) m.classList.remove('is-result');
      if (form) { form.dataset.submitted = ''; form.hidden = false; $('#fConcern').focus(); }
    });
  }

  /* ================= 수업 안내 · 자주 묻는 질문 아코디언 ================= */
  function initFaq() {
    const items = $$('.faq-item');
    if (!items.length) return;
    items.forEach(function (item) {
      const btn = $('.faq-q', item);
      const panel = $('.faq-a', item);
      if (!btn || !panel) return;
      panel.style.height = '0px';
      panel.addEventListener('transitionend', function (e) {
        if (e.target !== panel || e.propertyName !== 'height') return;
        if (item.classList.contains('is-open')) panel.style.height = 'auto';
      });
      btn.addEventListener('click', function () {
        const open = btn.getAttribute('aria-expanded') !== 'true';
        btn.setAttribute('aria-expanded', open ? 'true' : 'false');
        item.classList.toggle('is-open', open);
        if (reduceMotion()) {
          panel.style.height = open ? 'auto' : '0px';
          return;
        }
        const from = panel.getBoundingClientRect().height;
        const to = open ? panel.scrollHeight : 0;
        panel.style.height = from + 'px';
        void panel.offsetHeight;
        panel.style.height = to + 'px';
      });
    });
  }

  /* ================= 대표 영상 인앱 재생 모달 ================= */
  function initVideoModal() {
    const modal = $('#videoModal');
    if (!modal) return;
    const frame = $('#videoFrame');
    const title = $('#videoModalTitle');
    const openLink = $('#videoOpenLink');
    const closeBtn = $('#videoModalClose');
    let lastVideoFocus = null;

    function openVideo(id, name) {
      if (!id) return;
      lastVideoFocus = document.activeElement;
      if (title) title.textContent = name || '수업 영상';
      if (openLink) openLink.href = 'https://youtu.be/' + encodeURIComponent(id);
      if (frame) {
        frame.title = (name || '수업 영상') + ' — 콩도쌤 수학과외';
        frame.src = 'https://www.youtube.com/embed/' + encodeURIComponent(id) + '?autoplay=1&rel=0&playsinline=1';
      }
      modal.hidden = false;
      lockBodyScroll();
      if (closeBtn) setTimeout(function () { closeBtn.focus(); }, 30);
    }
    function closeVideo() {
      if (modal.hidden) return;
      modal.hidden = true;
      if (frame) { frame.src = 'about:blank'; frame.title = ''; }
      const y = lockedScrollY;
      unlockBodyScroll();
      if (lastVideoFocus && lastVideoFocus.focus) {
        try { lastVideoFocus.focus({ preventScroll: true }); } catch (e) { lastVideoFocus.focus(); }
      }
      scrollToInstant(y);
    }
    $$('.video-card').forEach(function (card) {
      const id = card.getAttribute('data-video-id');
      if (!id) return;
      card.addEventListener('click', function () {
        openVideo(id, card.getAttribute('data-video-title') || '');
      });
    });
    if (closeBtn) closeBtn.addEventListener('click', closeVideo);
    modal.addEventListener('click', function (e) { if (e.target === modal) closeVideo(); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !modal.hidden) closeVideo();
    });
  }

  /* ================= 상단 '우리 아이 체크리스트' 배너 ================= */
  function initHeaderChecklist() {
    const btn = $('#hdrChkBtn');
    if (!btn) return;
    btn.addEventListener('click', function () {
      const tab = $('.tab[data-tab="guide"]');
      if (tab) tab.click();
      const target = $('.chk-block');
      if (!target) return;
      setTimeout(function () {
        const bar = $('.tabbar');
        const off = (bar ? bar.getBoundingClientRect().height : 0) + 16;
        const y = window.scrollY + target.getBoundingClientRect().top - off;
        window.scrollTo({ top: Math.max(0, y), behavior: reduceMotion() ? 'auto' : 'smooth' });
        target.classList.remove('is-flash');
        void target.offsetWidth;
        if (!reduceMotion()) {
          target.classList.add('is-flash');
          setTimeout(function () { target.classList.remove('is-flash'); }, 1400);
        }
      }, 120);
    });
  }

  /* ================= 초기화 ================= */
  document.addEventListener('DOMContentLoaded', function () {
    captureReferral();
    initDashMotion();
    initScrollReveal();
    initTabs();
    initGuideJumps();
    initChecklist();
    initHeaderChecklist();
    initFaq();
    initModal();
    initVideoModal();
  });
})();
