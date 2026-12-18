/* 콩도쌤 수학과외 소개 웹앱 — Vanilla JS */
(function () {
  'use strict';

  const $ = function (s, r) { return (r || document).querySelector(s); };
  const $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  const reduceMotion = function () {
    return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  };

  /* ================= 지역 데이터 (2023 ~ 현재, 실제 지도 기록) ================= */
  const LEVEL_ORDER = { '초': 0, '중': 1, '고': 2, '봉사': 3 };

  const REGIONS = [
    {
      id: 'nowon', name: '노원구', sub: '중계 · 공릉 · 하계 · 월계', count: 4,
      view: { cx: 348.5, cy: 170, w: 150 },
      detail: [
        { school: '불암중', level: '중', who: '박OO', grade: '중1', period: '25.12 ~ 현재', result: '청원초6→불암중1 · 개념노트·오답 루틴' },
        { school: '한천중', level: '중', who: '김OO', grade: '중3', period: '24.08 ~ 24.09', result: '공릉동 · 2개월 단기 지도' },
        { school: '경기공고', level: '고', who: '김OO', grade: '고3', period: '23.01 ~ 25.07', result: '모의 6→3등급 · 내신 3년 연속 전교 1등' },
        { school: '한국삼육고', level: '고', who: '김OO', grade: '고3', period: '남양주 평내동', result: '수능 수학 기초 → 개념 완성' },
        { school: '염광고', level: '봉사', who: '', grade: '교육봉사', period: '2023.07 ~ 08', result: '수학교육봉사 60시간 · 수업 보조', vol: true }
      ]
    },
    {
      id: 'dobong', name: '도봉구', sub: '쌍문 · 방학', count: 1,
      view: { cx: 304, cy: 157, w: 118 },
      detail: [
        { school: '선덕고', level: '고', who: '황OO', grade: '예비고1', period: '24.01', result: '하계동 거주 · 예비고1 단기 지도' }
      ]
    },
    {
      id: 'gangdong', name: '강동구', sub: '고덕 · 명일', count: 4,
      view: { cx: 417.9, cy: 306, w: 118 },
      detail: [
        { school: '서울대명초', level: '초', who: '이OO', grade: '초6', period: '26.11', result: '공통수학2 선행' },
        { school: '고덕중', level: '중', who: '민OO', grade: '중3', period: '25.01 ~ 25.04', result: '동형 모의고사·오답 루틴으로 4개월 유지' },
        { school: '광문고', level: '고', who: '박OO', grade: '고1', period: '26.08 ~ 26.10', result: '고덕동 · 고1 3개월 지도' },
        { school: '배재고', level: '고', who: '이OO', grade: '고1', period: '25.07', result: '기말 약점(경우의 수·방정식) 집중 보완' }
      ]
    },
    {
      id: 'gwangjin', name: '광진구', sub: '군자 · 선화예고 앞', count: 1,
      view: { cx: 357, cy: 304.6, w: 104 },
      detail: [
        { school: '선화예고', level: '고', who: '이OO', grade: '고2', period: '25.03 ~ 25.07', result: '내신 맞춤 진도 · 학생 후기 5.0 만점' }
      ]
    },
    {
      id: 'gangnam', name: '강남구', sub: '청담 · 삼성', count: 1,
      view: { cx: 339.2, cy: 369, w: 134 },
      detail: [
        { school: '언북중', level: '중', who: '주OO', grade: '예비중1', period: '26.01 ~ 26.04', result: '예비중1 · 4개월 지도' }
      ]
    },
    {
      id: 'namyangju', name: '남양주시', sub: '호평 · 금곡', count: 1,
      view: { cx: 500, cy: 188, w: 280 },
      detail: [
        { school: '판곡중 → 금곡고', level: '중', who: '조OO', grade: '중3 ~ 고1', period: '23.11 ~ 24.12', result: '1년 넘게 완주 · 밴드 데일리 관리' }
      ]
    }
  ];

  // 초 → 중 → 고 → 봉사, 같은 단계 안에서는 가나다순
  REGIONS.forEach(function (r) {
    r.detail.sort(function (a, b) {
      const la = LEVEL_ORDER[a.level] == null ? 9 : LEVEL_ORDER[a.level];
      const lb = LEVEL_ORDER[b.level] == null ? 9 : LEVEL_ORDER[b.level];
      if (la !== lb) return la - lb;
      return a.school.localeCompare(b.school, 'ko');
    });
  });

  const REGION_MAP = {};
  REGIONS.forEach(function (r) { REGION_MAP[r.id] = r; });

  /* ================= 지도: 전체 보기 ↔ 구역 줌인 ================= */
  const MAP_RATIO = 499 / 640;
  const MAP_FULL = { cx: 415.03, cy: 200, w: 554.07 };
  let mapSvg = null, mapVB = null, mapPins = [], mapAnim = null, mapBuilt = false, mapRegion = null;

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

  // 줌 비율과 상관없이 핀·학교명이 화면에서 같은 크기로 보이도록 사용자 단위를 환산한다
  function scaleMapPins(vbW) {
    if (!mapSvg || !mapPins.length) return;
    const rw = mapSvg.getBoundingClientRect().width || 640;
    const u = vbW / rw; // 화면 1px에 해당하는 사용자 단위
    mapPins.forEach(function (p) {
      if (p.halo) p.halo.setAttribute('r', (7.4 * u).toFixed(2));
      if (p.dot) p.dot.setAttribute('r', (4.1 * u).toFixed(2));
      if (p.hit) p.hit.setAttribute('r', (16 * u).toFixed(2));
      const t = p.text;
      if (!t) return;
      t.setAttribute('font-size', (12.5 * u).toFixed(2));
      t.setAttribute('stroke-width', (2.4 * u).toFixed(2));
      const tx = p.anchor === 'end' ? -p.lx : p.lx;
      t.setAttribute('x', (tx * u).toFixed(2));
      t.setAttribute('y', (p.ly * u).toFixed(2));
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

  function buildRegions() {
    if (mapBuilt) return;
    mapBuilt = true;

    mapSvg = $('#regionMap');
    if (mapSvg) {
      collectMapPins();
      mapVB = vbFromView(MAP_FULL);
      renderMapVB(mapVB);
      window.addEventListener('resize', function () {
        if (mapSvg && mapVB) scaleMapPins(mapVB[2]);
      });
    }

    $$('.map-pin').forEach(function (pin) {
      const id = pin.getAttribute('data-region');
      pin.addEventListener('click', function () {
        if (mapRegion !== id) selectRegion(id, true);
      });
      pin.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          if (mapRegion !== id) selectRegion(id, true);
        }
      });
    });

    $$('.region-map path[data-region]').forEach(function (path) {
      const id = path.getAttribute('data-region');
      path.addEventListener('click', function () {
        if (mapRegion !== id) selectRegion(id, true);
      });
      path.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          if (mapRegion !== id) selectRegion(id, true);
        }
      });
    });

    $$('.map-dist-chip').forEach(function (chip) {
      chip.addEventListener('click', function () {
        const id = chip.getAttribute('data-region');
        if (mapRegion === id) clearRegion();
        else selectRegion(id, true);
      });
    });

    const back = $('#mapBack');
    if (back) back.addEventListener('click', clearRegion);

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && mapRegion) clearRegion();
    });

    renderRegionDetail(null);
  }

  function selectRegion(id, animate) {
    const r = REGION_MAP[id];
    if (!r) return;
    mapRegion = id;

    // 구역 강조
    $$('.region-map .m-hi').forEach(function (p) {
      p.classList.toggle('is-selected', p.getAttribute('data-region') === id);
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
    const stage = $('.map-stage');
    if (stage) stage.classList.add('is-zoomed');
    const back = $('#mapBack');
    if (back) back.hidden = false;
    const zl = $('#mapZoomLabel');
    if (zl) {
      zl.innerHTML = '<b>' + r.name + '</b><span>' + r.count + '명</span>';
      zl.hidden = false;
    }

    zoomMapTo(r.view, animate !== false);
    renderRegionDetail(id, animate);
  }

  function clearRegion() {
    mapRegion = null;
    $$('.region-map .m-hi').forEach(function (p) { p.classList.remove('is-selected'); });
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
    renderRegionDetail(null);
  }

  function renderRegionDetail(id, animate) {
    const box = $('#regionDetail');
    if (!box) return;

    if (!id) {
      box.innerHTML =
        '<div class="rd-empty">' +
          '<span class="rd-empty-ico" aria-hidden="true">📍</span>' +
          '<p>지도의 <b>구역</b>을 누르면 지도가 확대되고<br>해당 지역 <b>지도 학생</b> 카드가 보여요.</p>' +
        '</div>';
      return;
    }

    const r = REGION_MAP[id];
    if (!r) return;

    box.innerHTML =
      '<div class="rd-head">' +
        '<div class="rd-head-l">' +
          '<strong>' + r.name + '<em>' + r.count + '명</em></strong>' +
          '<span>' + r.sub + '</span>' +
        '</div>' +
        '<button type="button" class="rd-close" id="regionClose" aria-label="선택 해제">✕</button>' +
      '</div>' +
      '<ul class="rd-cards">' +
        r.detail.map(function (d) {
          const meta = [d.grade, d.who].filter(Boolean).join(' · ');
          return '<li class="rd-card' + (d.vol ? ' is-vol' : '') + '">' +
            '<div class="rd-card-top">' +
              '<div class="rd-card-title"><b class="rd-school">' + d.school + '</b>' +
                (meta ? '<span class="rd-meta">' + meta + '</span>' : '') +
              '</div>' +
              (d.period ? '<span class="rd-period">' + d.period + '</span>' : '') +
            '</div>' +
            (d.result ? '<p class="rd-result">' + d.result + '</p>' : '') +
          '</li>';
        }).join('') +
      '</ul>';

    const close = $('#regionClose');
    if (close) close.addEventListener('click', clearRegion);

    if (animate && !reduceMotion()) {
      box.classList.remove('is-swap');
      void box.offsetWidth;
      box.classList.add('is-swap');
    }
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

  function playDash() {
    const dash = $('#dash');
    if (!dash) return;
    const counts = $$('.count', dash);
    const reduce = reduceMotion();

    counts.forEach(function (el) { el.textContent = '0'; });
    dash.classList.remove('is-play');
    void dash.offsetWidth;

    if (reduce) {
      counts.forEach(function (el) {
        el.textContent = formatCount(parseFloat(el.getAttribute('data-count')), parseInt(el.getAttribute('data-dec') || '0', 10));
      });
      dash.classList.add('is-play');
      playRoad();
      return;
    }

    requestAnimationFrame(function () {
      dash.classList.add('is-play');
      counts.forEach(function (el, i) {
        const to = parseFloat(el.getAttribute('data-count'));
        const dec = parseInt(el.getAttribute('data-dec') || '0', 10);
        animateCount(el, to, dec, 1150 + i * 70);
      });
      playRoad();
    });
  }

  /* ================= 탭1 · 콩도쌤이 걸어온 길 (S자 로드맵) ================= */
  const ROAD = [
    {
      year: '2023.03', label: '상명대 입학·수석', x: 200, y: 88, yearDy: -42, labelDy: 40,
      title: '상명대학교 사범대학 수학교육과 입학 · 과 수석',
      desc: '수학교육과 과 수석 · 3학년 1학기 수료. 학술부에서 수업시연과 수학·교육 세미나로 수업 설계를 훈련했습니다.',
      items: [
        ['2023.03~', '상명대학교 사범대학 수학교육과', '과 수석 · 3학년 1학기 수료'],
        ['2023.03~', '수학교육과 학술부', '정기 수업시연과 수학·교육 세미나로 수업 설계 훈련']
      ]
    },
    {
      year: '2023.08', label: 'AIEDAP 워크숍', x: 425, y: 88, yearDy: -42, labelDy: 40,
      title: '수학 예비교원 데이터 과학 & 머신러닝 워크숍',
      desc: '데이터·머신러닝을 수학교육에 적용하는 연수를 이수. 2024년에는 AI 디지털 교과서 워크숍에도 참여했습니다.',
      items: [
        ['2023.08', '수학 예비교원을 위한 데이터 과학 & 머신러닝 워크숍', 'AIEDAP · 데이터와 머신러닝을 수학교육에 적용하는 연수'],
        ['2024.11', '예비교원을 위한 AI 디지털 교과서 워크숍', '상명대학교 사범대학 · 디지털 교과서 기반 수업 설계']
      ]
    },
    {
      year: '2023~2025', label: '과외 12명·봉사 60h', x: 505, y: 212, yearDy: -31, labelDy: 38,
      title: '과외 누적 12명 · 염광고 교육봉사 60시간',
      desc: '노원·도봉·강동·광진·강남·남양주에서 12명을 1:1로 지도. 염광고에서 수학교육봉사 60시간.',
      items: [
        ['2023.01~현재', '콩도쌤 수학과외 운영', '노원·도봉·강동·광진·강남·남양주 · 1:1 · 소수정예 중·고등 수학 · 누적 12명'],
        ['2023.01~02', '시그마수학과학학원 수학 클리닉 선생님', '학생별 취약 단원 진단 및 보완 수업'],
        ['2023.07~08', '염광고등학교 수학교육봉사 60시간', '고등학교 수학 수업 보조 및 학습 지도']
      ]
    },
    {
      year: '2026', label: '이투스북 검토 완료', x: 250, y: 212, yearDy: -31, labelDy: 38,
      title: '이투스북 연간검토단 2026 · 교재 검토 완료',
      desc: '중학 수학 1-1과 미적분 I 도서의 연구·문항 검토를 마쳤습니다.',
      items: [
        ['2026', '이투스북 연간검토단 2026 · 교재 검토 완료', '중학 수학 1-1 · 미적분 I 도서 연구·문항 검토']
      ],
      img: 'assets/etoos-cert.jpg', imgAlt: '2026년 이투스북 연간검토단 위촉장과 검토 도서', cap: '2026 이투스북 연간검토단 위촉장 · 검토 도서'
    },
    {
      year: '2027', label: '연간검토단 위촉', x: 470, y: 336, yearDy: -31, labelDy: 40,
      title: '이투스북 연간검토단 2027 · 위촉',
      desc: '2027년 연간검토단에 다시 위촉되었습니다. 2027년 활동은 예정 단계로, 아직 활동 내역은 없습니다.',
      items: [
        ['2027', '이투스북 연간검토단 2027 · 위촉', '2027년 활동 예정 · 아직 활동 내역은 없습니다']
      ],
      img: 'assets/etoos-cert.jpg', imgAlt: '이투스북 연간검토단 위촉장과 검토 도서', cap: '이투스북 연간검토단 위촉장 · 검토 도서'
    }
  ];
  let roadBuilt = false, roadNodes = [], roadIndex = 0, roadTimers = [];
  let roadPath = null, roadPathLen = 0, roadWalker = null, roadLen = [];
  let roadTour = { active: false, raf: 0, idx: 0, phase: 'idle', t0: 0, from: 0, to: 0, next: 0, dur: 0 };
  const ROAD_TIME = { travel: 1350, back: 1500, dwell: 2400, start: 1500 };

  function buildRoad() {
    if (roadBuilt) return;
    const host = $('#roadNodes');
    if (!host) return;
    roadBuilt = true;

    const svg = $('#roadSvg');
    roadPath = svg ? $('.road-base', svg) : null;
    if (roadPath && roadPath.getTotalLength) roadPathLen = roadPath.getTotalLength();

    ROAD.forEach(function (d, i) {
      const g = svgEl('g', {
        class: 'road-node',
        transform: 'translate(' + d.x + ' ' + d.y + ')',
        tabindex: '0', role: 'button',
        'aria-label': (i + 1) + '단계 ' + d.year + ' ' + d.title
      });
      g.appendChild(svgEl('circle', { r: 25, class: 'road-node-halo' }));
      g.appendChild(svgEl('circle', { r: 14, class: 'road-node-dot' }));
      const num = svgEl('text', { x: 0, y: 5, class: 'road-node-num' });
      num.textContent = String(i + 1);
      g.appendChild(num);
      const year = svgEl('text', { x: 0, y: d.yearDy, class: 'road-node-year' });
      year.textContent = d.year;
      g.appendChild(year);
      const label = svgEl('text', { x: 0, y: d.labelDy, class: 'road-node-label' });
      label.textContent = d.label;
      g.appendChild(label);
      g.addEventListener('click', function () { manualRoad(i); });
      g.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); manualRoad(i); }
      });
      host.appendChild(g);
      roadNodes.push(g);
    });

    // 길 위 각 노드까지의 호 길이 (아이콘이 정확히 노드 위에 서도록)
    roadLen = ROAD.map(function (d) {
      if (!roadPath || !roadPathLen) return 0;
      let best = 0, bestD = Infinity;
      for (let l = 0; l <= roadPathLen; l += 2) {
        const p = roadPath.getPointAtLength(l);
        const dd = (p.x - d.x) * (p.x - d.x) + (p.y - d.y) * (p.y - d.y);
        if (dd < bestD) { bestD = dd; best = l; }
      }
      return best;
    });

    // S자 길을 따라 걷는 선생님 아이콘
    if (svg) {
      roadWalker = svgEl('g', { class: 'road-walker', id: 'roadWalker', 'aria-hidden': 'true' });
      const inner = svgEl('g', { class: 'rw-inner' });
      inner.appendChild(svgEl('circle', { r: 26, class: 'rw-halo' }));
      inner.appendChild(svgEl('circle', { r: 18, class: 'rw-badge' }));
      inner.appendChild(svgEl('circle', { cx: 0, cy: -4.5, r: 5, class: 'rw-head' }));
      inner.appendChild(svgEl('path', { d: 'M-7.2 8.8 C-7.2 3.4 -3.9 1.3 0 1.3 C3.9 1.3 7.2 3.4 7.2 8.8 C4.8 10.4 -4.8 10.4 -7.2 8.8 Z', class: 'rw-body' }));
      roadWalker.appendChild(inner);
      svg.appendChild(roadWalker);
    }

    document.addEventListener('visibilitychange', function () {
      if (!document.hidden && roadTour.active) roadTour.t0 = performance.now();
    });

    placeWalker(roadLen[0] || 0, false);
    selectRoad(0, false);
  }

  function placeWalker(len, walking) {
    if (!roadPath || !roadWalker) return;
    const l = Math.max(0, Math.min(roadPathLen, len));
    const p = roadPath.getPointAtLength(l);
    roadWalker.setAttribute('transform', 'translate(' + p.x.toFixed(1) + ' ' + p.y.toFixed(1) + ')');
    if (walking != null) roadWalker.classList.toggle('is-walking', !!walking);
  }

  function selectRoad(i, animate) {
    if (i < 0 || i >= ROAD.length) return;
    roadIndex = i;
    roadNodes.forEach(function (g, k) {
      g.classList.toggle('is-active', k === i);
      g.setAttribute('aria-pressed', k === i ? 'true' : 'false');
    });
    renderRoadDetail(i, animate);
  }

  // 노드 직접 클릭: 자동 이동을 멈추고 해당 노드로 즉시 점프해 고정
  function manualRoad(i) {
    stopRoadTour();
    if (roadNodes[i]) roadNodes[i].classList.add('is-lit');
    placeWalker(roadLen[i] || 0, false);
    selectRoad(i, true);
  }

  function arriveRoad(i) {
    if (roadNodes[i]) roadNodes[i].classList.add('is-lit');
    selectRoad(i, true);
  }

  function stopRoadTour() {
    roadTour.active = false;
    if (roadTour.raf) { cancelAnimationFrame(roadTour.raf); roadTour.raf = 0; }
    if (roadWalker) roadWalker.classList.remove('is-walking');
  }

  function easeInOut(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  function startRoadTour(fromIdx) {
    stopRoadTour();
    if (reduceMotion() || !roadPath || !roadNodes.length) return;
    roadTour.active = true;
    roadTour.idx = fromIdx;
    roadTour.phase = 'dwell';
    roadTour.t0 = performance.now();
    function frame(now) {
      if (!roadTour.active) return;
      const el = now - roadTour.t0;
      if (roadTour.phase === 'dwell') {
        if (el >= ROAD_TIME.dwell) {
          const next = (roadTour.idx + 1) % ROAD.length;
          roadTour.phase = 'travel';
          roadTour.from = roadLen[roadTour.idx];
          roadTour.to = roadLen[next];
          roadTour.next = next;
          roadTour.dur = next === 0 ? ROAD_TIME.back : ROAD_TIME.travel;
          roadTour.t0 = now;
          if (roadWalker) roadWalker.classList.add('is-walking');
        }
      } else if (roadTour.phase === 'travel') {
        const pr = Math.min(1, el / roadTour.dur);
        placeWalker(roadTour.from + (roadTour.to - roadTour.from) * easeInOut(pr), true);
        if (pr >= 1) {
          roadTour.idx = roadTour.next;
          roadTour.phase = 'dwell';
          roadTour.t0 = now;
          if (roadWalker) roadWalker.classList.remove('is-walking');
          arriveRoad(roadTour.idx);
        }
      }
      roadTour.raf = requestAnimationFrame(frame);
    }
    roadTour.raf = requestAnimationFrame(frame);
  }

  function renderRoadDetail(i, animate) {
    const box = $('#roadDetail');
    const d = ROAD[i];
    if (!box || !d) return;
    box.innerHTML =
      '<div class="rm-head"><span class="rm-step">STEP 0' + (i + 1) + ' / 0' + ROAD.length + '</span><span class="rm-period">' + d.year + '</span></div>' +
      '<h4 class="rm-title">' + d.title + '</h4>' +
      '<p class="rm-desc">' + d.desc + '</p>' +
      '<ul class="rm-items">' + d.items.map(function (it) {
        return '<li><span class="rm-when">' + it[0] + '</span><div class="rm-body"><b>' + it[1] + '</b><span>' + it[2] + '</span></div></li>';
      }).join('') + '</ul>' +
      (d.img ? '<figure class="rm-figure"><img src="' + d.img + '" alt="' + d.imgAlt + '" loading="lazy"><figcaption>' + d.cap + '</figcaption></figure>' : '');
    if (animate && !reduceMotion()) {
      box.classList.remove('is-swap');
      void box.offsetWidth;
      box.classList.add('is-swap');
    }
  }

  function playRoad() {
    if (!roadBuilt) buildRoad();
    if (!roadNodes.length) return;
    roadTimers.forEach(clearTimeout);
    roadTimers = [];
    stopRoadTour();
    roadNodes.forEach(function (g) { g.classList.remove('is-lit'); });
    placeWalker(roadLen[0] || 0, false);
    selectRoad(0, false);
    if (roadWalker) roadWalker.classList.add('is-on');

    if (reduceMotion()) {
      roadNodes.forEach(function (g) { g.classList.add('is-lit'); });
      return;
    }
    roadNodes[0].classList.add('is-lit');
    roadTimers.push(setTimeout(function () { startRoadTour(0); }, ROAD_TIME.start));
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
          msg = '큰 틀은 잡혀 있는 편이에요. 특정 단원이나 학습 흐름만 <b>15분 무료 진단</b>으로 가볍게 점검해 보셔도 충분합니다.';
        } else if (n === 2) {
          msg = '혼자 공부할 때 막히는 지점과 매일 관리가 함께 필요한 시기예요. 무료 학습 진단을 통해 현재 단계에 맞는 커리큘럼을 먼저 확인해 보세요.';
        } else {
          msg = '여러 항목이 겹쳐 있다면 지금은 기초부터 순서를 다시 잡는 게 먼저일 수 있어요. 무료 15분 진단으로 약점 단원과 학습 습관을 함께 점검해 보세요.';
        }
        fb.innerHTML = msg +
          '<small>무료 15분 학습 진단 · 오른쪽 아래 💬 상담 문의 버튼으로 편하게 남겨 주세요.</small>';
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
    boxes.forEach(function (b) { b.addEventListener('change', sync); });
  }

  /* ================= 탭2 · 5단계 순환 도식 ================= */
  const STEPS = [
    { name: '이해', desc: '정의와 원리부터 설명합니다. 코넬식 개념노트와 ‘콩도쌤과 함께해요’ 질문으로 자기 말의 정리를 남깁니다.', tags: ['코넬식 개념노트', '콩도쌤과 함께해요', '자기 말로 정리'] },
    { name: '연결', desc: '개념 → 조건 → 풀이. 정석 풀이를 기본으로, 상황에 따라 다른 풀이도 함께 봅니다.', tags: ['개념 → 조건 → 풀이', '정석 풀이', '상황별 풀이'] },
    { name: '실전', desc: '학교별 동형 모의고사로 실제 시험과 같은 제한 시간, OMR 마킹, 서술형 답안까지 직접 연습합니다.', tags: ['동형 모의고사', 'OMR 마킹', '서술형 답안'] },
    { name: '오답', desc: '틀린 문항은 정답 표시가 없는 백지 재시험지와 직접 만든 변형 문제로 다시 풉니다.', tags: ['백지 재시험지', '변형 문제', '20 → 5 → 1~2문항'] },
    { name: '관리', desc: '네이버 밴드 1:1로 요일별 숙제·질문·보충 영상, 학교 수학 수행평가까지 함께 관리합니다.', tags: ['밴드 1:1', '요일별 숙제', '수행평가 관리'] }
  ];
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const LOOP = { cx: 220, cy: 220, r: 132, nr: 40, delay: 4400 };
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
  function scheduleLoopNext() {
    stopLoopTimer();
    if (reduceMotion() || !methodVisible()) return;
    loopTimer = setTimeout(function () {
      selectStep((loopIndex + 1) % STEPS.length, true);
      scheduleLoopNext();
    }, LOOP.delay);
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
      bubble.classList.remove('is-swap', 'is-anim');
      void bubble.offsetWidth;
      if (!reduceMotion()) {
        bubble.classList.add('is-swap');
        bubble.classList.add('is-anim');
      }
    }

    if (!fromAuto) scheduleLoopNext();
  }

  /* ================= 탭 전환 ================= */
  const TAB_KEYS = ['overview', 'method', 'videos', 'cases', 'guide'];
  let currentTab = null;

  function assignRevealIndex() {
    $$('.reveal').forEach(function (el) {
      const sibs = Array.prototype.filter.call(el.parentNode.children, function (c) { return c.classList.contains('reveal'); });
      el.style.setProperty('--i', Math.min(sibs.indexOf(el), 8));
    });
  }

  function showTab(key, pushHash) {
    if (TAB_KEYS.indexOf(key) < 0) key = 'overview';
    currentTab = key;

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
      buildRegions();
      setTimeout(playDash, 60);
    }
    if (key === 'method') {
      buildLoop();
      scheduleLoopNext();
    } else {
      stopLoopTimer();
    }
    if (key !== 'overview') stopRoadTour();

    if (pushHash) {
      try { history.replaceState(null, '', '#' + key); } catch (e) {}
    }
  }

  function initTabs() {
    assignRevealIndex();
    $$('.tab').forEach(function (t) {
      t.addEventListener('click', function () {
        const key = t.getAttribute('data-tab');
        showTab(key, true);
        const bar = $('.tabbar');
        const panels = $('.panels');
        if (panels) {
          const fixed = bar && getComputedStyle(bar).position === 'fixed';
          const off = fixed ? 6 : ((bar ? bar.getBoundingClientRect().height : 0) + 10);
          const top = window.scrollY + panels.getBoundingClientRect().top - off;
          if (window.scrollY > top + 4) {
            window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
          }
        }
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
    showTab(TAB_KEYS.indexOf(h) >= 0 ? h : 'overview', false);
  }

  /* ================= 시범수업 · 학습 상담 선택 카드 ================= */
  function initPicker() {
    const cards = $$('.pick-card');
    if (!cards.length) return;
    function pick(type) {
      cards.forEach(function (c) {
        const on = c.getAttribute('data-pick') === type;
        c.classList.toggle('is-active', on);
        c.setAttribute('aria-checked', on ? 'true' : 'false');
      });
      $$('.pick-panel').forEach(function (p) {
        const on = p.getAttribute('data-pick-panel') === type;
        p.hidden = !on;
        if (on && !reduceMotion()) {
          p.classList.remove('is-swap');
          void p.offsetWidth;
          p.classList.add('is-swap');
        }
      });
    }
    cards.forEach(function (c, i) {
      c.addEventListener('click', function () { pick(c.getAttribute('data-pick')); });
      c.addEventListener('keydown', function (e) {
        let next = -1;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = (i + 1) % cards.length;
        if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = (i - 1 + cards.length) % cards.length;
        if (next >= 0) { e.preventDefault(); cards[next].focus(); cards[next].click(); }
      });
    });
    pick('trial');
  }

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

  function setInquiryType(type) {
    if (type !== 'trial' && type !== 'consult') return;
    inquiryType = type;
    $$('.inq-type-opt').forEach(function (b) {
      const on = b.getAttribute('data-inq-type') === type;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-checked', on ? 'true' : 'false');
    });
  }

  function openModal(type) {
    const m = $('#inquiryModal');
    if (!m) return;
    if (type) setInquiryType(type);
    lastFocus = document.activeElement;
    m.hidden = false;
    document.body.classList.add('modal-open');
    const f = $('#fGrade'); if (f) setTimeout(function () { f.focus(); }, 30);
  }
  function closeModal() {
    const m = $('#inquiryModal');
    if (!m) return;
    m.hidden = true;
    document.body.classList.remove('modal-open');
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  function initModal() {
    $$('[data-open-inquiry]').forEach(function (b) {
      b.addEventListener('click', function () { openModal(b.getAttribute('data-inquiry-type')); });
    });
    const fab = $('#fabInquiry'); if (fab) fab.addEventListener('click', function () { openModal(null); });
    $$('.inq-type-opt').forEach(function (b) {
      b.addEventListener('click', function () { setInquiryType(b.getAttribute('data-inq-type')); });
    });
    const m = $('#inquiryModal');
    const close = $('#modalClose'); if (close) close.addEventListener('click', closeModal);
    if (m) m.addEventListener('click', function (e) { if (e.target === m) closeModal(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && m && !m.hidden) closeModal(); });

    const form = $('#inquiryForm');
    const result = $('#inquiryResult');
    const error = $('#formError');
    if (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        if (form.dataset.sending === '1') return;
        const grade = $('#fGrade').value.trim();
        const school = $('#fSchool').value.trim();
        const score = $('#fScore').value.trim();
        const phone = $('#fPhone').value.trim();
        const concern = $('#fConcern').value.trim();
        if (!grade || !phone || !concern) {
          error.textContent = '학년, 고민/목표, 연락처를 입력해 주세요.';
          error.hidden = false;
          if (!grade) $('#fGrade').focus(); else if (!concern) $('#fConcern').focus(); else $('#fPhone').focus();
          return;
        }
        error.hidden = true;
        const typeLabel = inquiryType === 'trial' ? '1:1 시범수업' : '1:1 학습 상담';
        const lines = [
          '[콩도쌤 수학과외 상담 문의]',
          '- 문의 유형: ' + typeLabel,
          '- 학생 학년: ' + grade,
          '- 학교: ' + (school || '미입력'),
          '- 현재 성적: ' + (score || '미입력'),
          '- 고민/목표: ' + concern,
          '- 연락처: ' + phone
        ];
        const summary = lines.join('\n');

        // Google Forms 접수 (formResponse · no-cors)
        const payload = new URLSearchParams();
        payload.append(INQUIRY_FORM.entries.type, typeLabel);
        payload.append(INQUIRY_FORM.entries.grade, grade);
        payload.append(INQUIRY_FORM.entries.school, school || '-');
        payload.append(INQUIRY_FORM.entries.score, score || '-');
        payload.append(INQUIRY_FORM.entries.concern, concern);
        payload.append(INQUIRY_FORM.entries.phone, phone);

        const btn = $('#submitBtn');
        form.dataset.sending = '1';
        if (btn) { btn.disabled = true; btn.textContent = '접수 중…'; }

        fetch(INQUIRY_FORM.endpoint, {
          method: 'POST',
          mode: 'no-cors',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: payload.toString()
        }).then(function () {
          $('#resultSummary').textContent = summary;
          const isiOS = /iPhone|iPad|iPod/i.test(navigator.userAgent);
          const smsBody = encodeURIComponent(summary);
          const sms = $('#smsSend');
          if (sms) sms.setAttribute('href', 'sms:010-2948-1149' + (isiOS ? '&' : '?') + 'body=' + smsBody);
          form.hidden = true;
          result.hidden = false;
          const copyResult = $('#copyResult');
          copyResult.onclick = function () { copyText(summary, '문의 내용을 복사했습니다.'); };
        }).catch(function () {
          error.textContent = '접수에 실패했어요. 인터넷 연결을 확인한 뒤 다시 시도하시거나 전화·문자로 문의해 주세요.';
          error.hidden = false;
        }).then(function () {
          form.dataset.sending = '';
          if (btn) { btn.disabled = false; btn.textContent = '문의 접수하기'; }
        });
      });
    }
    const edit = $('#editInquiry');
    if (edit) edit.addEventListener('click', function () {
      if (result) result.hidden = true;
      if (form) { form.hidden = false; $('#fConcern').focus(); }
    });
  }

  function initTemplate() {
    const btn = $('#copyTemplate');
    const tpl = $('#inqTemplate');
    if (btn && tpl) btn.addEventListener('click', function () {
      copyText(tpl.textContent.replace(/\s+$/, ''), '문의 양식을 복사했습니다.');
    });
  }

  /* ================= 스크롤 힌트 ================= */
  function initScrollHint() {
    const btn = $('#scrollHint');
    if (!btn) return;
    btn.addEventListener('click', function () {
      const target = $('#roadSvg') || $('#panel-overview .dash');
      if (!target) return;
      const y = window.scrollY + target.getBoundingClientRect().top - 64;
      window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
    });
  }

  /* ================= 초기화 ================= */
  document.addEventListener('DOMContentLoaded', function () {
    buildRoad();
    initTabs();
    initPicker();
    initChecklist();
    initModal();
    initTemplate();
    initScrollHint();
  });
})();
