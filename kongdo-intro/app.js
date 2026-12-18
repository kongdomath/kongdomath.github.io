/* 콩도쌤 수학과외 소개 웹앱 — Vanilla JS */
(function () {
  'use strict';

  /* ---------------- 활동 데이터 (실제 확인된 항목만) ---------------- */
  const CATS = [
    { id: 'teach',   name: '과외 지도',     short: '과외 지도', color: '#2563eb', angle: -54 },
    { id: 'book',    name: '교재 검토',     short: '교재 검토', color: '#7c3aed', angle: 18 },
    { id: 'service', name: '수학교육봉사',  short: '교육봉사',  color: '#0ea574', angle: 90 },
    { id: 'edtech',  name: '에듀테크·연구', short: '에듀테크',  color: '#e08a00', angle: 162 },
    { id: 'content', name: '콘텐츠',        short: '콘텐츠',    color: '#e1488a', angle: 234 }
  ];

  const ACTIVITIES = [
    { id: 'a1', year: 2023, period: '2023.01~현재', cat: 'teach', title: '콩도쌤 수학과외 운영 시작', desc: '중계·공릉·고덕·명일 중심 서울권에서 1:1·소수정예로 중·고등 수학을 지도해 왔습니다. 현재도 진행 중입니다.' },
    { id: 'a2', year: 2023, period: '2023.01~02', cat: 'teach', title: '시그마수학과학학원 수학 클리닉 선생님', desc: '학원 클리닉에서 학생별 취약 단원을 진단하고 보완 수업을 진행했습니다.' },
    { id: 'a3', year: 2023, period: '2023.02~', cat: 'edtech', title: '상명대학교 사범대학 수학교육과', desc: '2023학번 · 과 수석 · 3학년 1학기 수료. 수석장학금으로 등록금을 면제받고 있습니다.' },
    { id: 'a4', year: 2023, period: '2023.03~', cat: 'edtech', title: '수학교육과 학술부 활동', desc: '정기 수업시연과 수학·교육 세미나에 참여하며 수업 설계를 훈련했습니다.' },
    { id: 'a5', year: 2023, period: '2023.07~08', cat: 'service', title: '염광고등학교 수학교육봉사 60시간', desc: '고등학교 수학 수업을 보조하고 학생들의 학습을 지도했습니다.' },
    { id: 'a6', year: 2023, period: '2023.08', cat: 'edtech', title: 'AIEDAP 데이터 과학 & 머신러닝 워크숍', desc: '수학 예비교원을 대상으로 데이터 과학과 머신러닝을 수학교육에 적용하는 방법을 익혔습니다.' },

    { id: 'b1', year: 2024, period: '2024.11', cat: 'edtech', title: 'AI 디지털 교과서 워크숍 수료', desc: '상명대학교 사범대학 주최. 예비교원을 위한 디지털 교과서 기반 수업 설계를 다뤘습니다.' },

    { id: 'c1', year: 2025, period: '2023~2025 · 3년', cat: 'teach', title: '경기기계공업고 3D융합설계과 3년 지도', desc: '고1부터 고3까지 3년 수강. 내신 3년 연속 1등급, 모의고사 6→3등급, 전교 1등·노원구청장 표창으로 이어졌습니다.' },
    { id: 'c2', year: 2025, period: '2025 · 한 학기', cat: 'teach', title: '선화예술고 미술과 2학년 1:1 지도', desc: '대치동 학원 폐강 후 1:1 맞춤 수업으로 전환. 학생 후기 5.0점, 학교 프린트와 기출 변형으로 내신을 대비했습니다.' },
    { id: 'c3', year: 2025, period: '2025.02.19', cat: 'content', title: '네이버 블로그 대표 소개글 공개', desc: '「중고등 수학과외｜개념을 아는 수학에서 시험에서 풀어내는 수학으로」 — 5단계 학습 시스템과 관리·후기를 정리한 대표 글입니다.' },
    { id: 'c4', year: 2025, period: '2025.09~11', cat: 'content', title: '학생 후기·지도 사례 공개', desc: '선화예고 후기(2025.09.29), 경기기계공고 후기(2025.11.04)를 블로그에 정리해 공개했습니다.' },
    { id: 'c5', year: 2025, period: '2025.11.22', cat: 'content', title: '수학 오답노트 공부법 글 발행', desc: '「수학 문제집을 많이 풀어도 성적이 안 오르는 이유」 — 백지 재시험지와 변형 문제로 오답을 다시 푸는 방법을 정리했습니다.' },
    { id: 'c6', year: 2025, period: '2025.11.30', cat: 'teach', title: '고덕중 3학년 동형 모의고사 지도 사례', desc: '동형 모의고사 구성법과 실전 감각을 만드는 방법을 고덕중 3학년 지도 사례로 정리했습니다.' },

    { id: 'd1', year: 2026, period: '2026.01~12', cat: 'book', title: '2026 이투스북 연간검토단', desc: '중학 수학 1-1과 미적분 I 도서를 연구하고 문항을 검토했습니다. 출제 의도와 난이도 기준을 문항 단위로 확인합니다.' },
    { id: 'd2', year: 2026, period: '2026', cat: 'book', title: '교재 문항 검토 · 변형 문제 제작', desc: '학교 시험 범위에 맞춘 자체 교재와 변형 문항을 만들고, 시험 전 동형 모의고사·백지 재시험지로 이어 갑니다.' },
    { id: 'd3', year: 2026, period: '2026.05~08', cat: 'content', title: '개념노트·미적분 개념 지도 글 발행', desc: '「미적분 개념을 종이 한 장에 정리해야 하는 이유」(2026.05.06), 「불암중 수학과외 — 내가 직접 만드는 수학 개념노트」(2026.08.09)를 발행했습니다.' },
    { id: 'd4', year: 2026, period: '2026.11', cat: 'content', title: '[강의 맛보기] 블로그 시리즈 4편', desc: '최소공배수·함수·합성함수·역함수 개념 글을 유튜브 롱폼 강의와 연결해 발행했습니다.' },
    { id: 'd5', year: 2026, period: '2026', cat: 'content', title: '유튜브 롱폼 개념 강의 운영', desc: '수학(하) 함수·합성함수·역함수·유리함수·무리함수, 중1 최대공약수·최소공배수 등을 직접 판서해 촬영했습니다.' },
    { id: 'd6', year: 2026, period: '2026 · 진행 중', cat: 'teach', title: '불암중 1학년 개념 설명력 지도', desc: '과도한 선행 없이 개념을 자기 말로 설명할 수 있는 수준까지 — 문제 해석과 공부 습관을 함께 지도하고 있습니다.' },

    { id: 'e1', year: 2027, period: '2027', cat: 'book', title: '2027 이투스북 연간검토단', desc: '2026년에 이어 2027 연간검토단으로 선정돼 도서 검토를 이어갑니다.' }
  ];

  const YEARS = [2023, 2024, 2025, 2026, 2027];
  const RADIUS = { 2023: 66, 2024: 90, 2025: 114, 2026: 138, 2027: 162 };
  const CAT = {}; CATS.forEach(function (c, i) { CAT[c.id] = Object.assign({ index: i }, c); });

  const state = { year: 2027, selected: null, animId: 0 };

  const $ = function (s, r) { return (r || document).querySelector(s); };
  const $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---------------- 물결 지도 SVG ---------------- */
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const CX = 260, CY = 260;

  function svgEl(tag, attrs) {
    const el = document.createElementNS(SVG_NS, tag);
    Object.keys(attrs || {}).forEach(function (k) { el.setAttribute(k, attrs[k]); });
    return el;
  }
  function polar(r, deg) {
    const a = deg * Math.PI / 180;
    return [CX + r * Math.cos(a), CY + r * Math.sin(a)];
  }
  function wedgePath(a0, a1, r0, r1) {
    const p0 = polar(r0, a0), p1 = polar(r1, a0), p2 = polar(r1, a1), p3 = polar(r0, a1);
    return 'M' + p0[0].toFixed(2) + ' ' + p0[1].toFixed(2) +
      ' L' + p1[0].toFixed(2) + ' ' + p1[1].toFixed(2) +
      ' A' + r1 + ' ' + r1 + ' 0 0 1 ' + p2[0].toFixed(2) + ' ' + p2[1].toFixed(2) +
      ' L' + p3[0].toFixed(2) + ' ' + p3[1].toFixed(2) +
      ' A' + r0 + ' ' + r0 + ' 0 0 0 ' + p0[0].toFixed(2) + ' ' + p0[1].toFixed(2) + ' Z';
  }

  let mapBuilt = false;
  const dots = []; // {id, x, y, year, cat, el, hit, targetOpacity}

  function buildMap() {
    const svg = $('#rippleMap');
    if (!svg || mapBuilt) return;
    mapBuilt = true;
    svg.innerHTML = '';

    // 분류별 부채꼴
    CATS.forEach(function (c) {
      const a0 = c.angle - 36, a1 = c.angle + 36;
      svg.appendChild(svgEl('path', {
        d: wedgePath(a0, a1, 44, 170),
        fill: c.color, 'fill-opacity': '0.075', stroke: '#e2eaf5', 'stroke-width': '1'
      }));
      // 경계선
      const p0 = polar(44, a0), p1 = polar(170, a0);
      svg.appendChild(svgEl('line', { x1: p0[0], y1: p0[1], x2: p1[0], y2: p1[1], stroke: '#e2eaf5', 'stroke-width': '1' }));
      // 분류 라벨
      const lp = polar(190, c.angle);
      const cosv = Math.cos(c.angle * Math.PI / 180);
      const anchor = Math.abs(cosv) < 0.2 ? 'middle' : (cosv > 0 ? 'start' : 'end');
      const ty = lp[1] + (Math.abs(cosv) < 0.2 ? 12 : (Math.sin(c.angle * Math.PI / 180) > 0 ? 6 : -4));
      const name = svgEl('text', {
        x: lp[0].toFixed(1), y: ty.toFixed(1), 'text-anchor': anchor,
        'font-size': '12.5', 'font-weight': '700', fill: '#334155',
        'paint-order': 'stroke', stroke: '#ffffff', 'stroke-width': '3', 'stroke-linejoin': 'round'
      });
      name.textContent = c.short;
      svg.appendChild(name);
      const cnt = svgEl('text', {
        x: lp[0].toFixed(1), y: (ty + 14).toFixed(1), 'text-anchor': anchor,
        'font-size': '11', 'font-weight': '600', fill: c.color,
        'paint-order': 'stroke', stroke: '#ffffff', 'stroke-width': '3', 'stroke-linejoin': 'round'
      });
      cnt.setAttribute('data-cat-count', c.id);
      cnt.textContent = '0';
      svg.appendChild(cnt);
    });

    // 동심원
    YEARS.forEach(function (y) {
      svg.appendChild(svgEl('circle', {
        cx: CX, cy: CY, r: RADIUS[y], fill: 'none', stroke: '#dfe8f4', 'stroke-width': '1.1'
      }));
    });

    // 연도 라벨 (위쪽 경계선)
    YEARS.forEach(function (y) {
      const t = svgEl('text', {
        x: CX, y: CY - RADIUS[y] + 4, 'text-anchor': 'middle',
        'font-size': '9.5', 'font-weight': '600', fill: '#8a96a8',
        'paint-order': 'stroke', stroke: '#ffffff', 'stroke-width': '3'
      });
      t.textContent = y;
      svg.appendChild(t);
    });

    // 점 위치 계산
    const pos = {};
    CATS.forEach(function (c) {
      YEARS.forEach(function (y) {
        const list = ACTIVITIES.filter(function (a) { return a.cat === c.id && a.year === y; });
        list.forEach(function (a, i) {
          const n = list.length;
          const step = n <= 1 ? 0 : Math.min(13, 40 / (n - 1));
          const angle = c.angle + (i - (n - 1) / 2) * step;
          const p = polar(RADIUS[y], angle);
          pos[a.id] = { x: p[0], y: p[1] };
        });
      });
    });

    // 점(뒤: hit, 앞: dot) — hit를 먼저 깔아 클릭 영역 확보
    ACTIVITIES.forEach(function (a) {
      const p = pos[a.id];
      const c = CAT[a.cat];
      const hit = svgEl('circle', {
        cx: p.x.toFixed(2), cy: p.y.toFixed(2), r: '13', fill: 'transparent',
        class: 'dot-hit', 'data-id': a.id, tabindex: '0', role: 'button',
        'aria-label': a.year + '년 · ' + c.name + ' · ' + a.title
      });
      svg.appendChild(hit);
      const el = svgEl('circle', {
        cx: p.x.toFixed(2), cy: p.y.toFixed(2), r: '7', fill: c.color,
        stroke: '#ffffff', 'stroke-width': '1.8', class: 'dot', 'data-id': a.id, 'pointer-events': 'none'
      });
      svg.appendChild(el);
      dots.push({
        id: a.id, x: p.x, y: p.y, year: a.year, cat: a.cat,
        el: el, hit: hit, ringIdx: YEARS.indexOf(a.year)
      });
    });

    // 선택 표시 링
    const ring = svgEl('circle', { cx: 0, cy: 0, r: '12.5', fill: 'none', stroke: '#1e293b', 'stroke-width': '2', id: 'dotRing', 'pointer-events': 'none', opacity: '0' });
    svg.appendChild(ring);

    // 중심 원 (앞에 올림)
    svg.appendChild(svgEl('circle', { cx: CX, cy: CY, r: 42, fill: '#ffffff', stroke: '#dbe7f7', 'stroke-width': '1.5' }));
    svg.appendChild(svgEl('circle', { cx: CX, cy: CY, r: 46, fill: 'none', stroke: '#bfd5f5', 'stroke-width': '1', 'stroke-dasharray': '3 4' }));
    const cyText = svgEl('text', { x: CX, y: CY - 2, 'text-anchor': 'middle', 'font-size': '21', 'font-weight': '800', fill: '#1e293b', id: 'centerYear' });
    cyText.textContent = state.year;
    svg.appendChild(cyText);
    const ccText = svgEl('text', { x: CX, y: CY + 17, 'text-anchor': 'middle', 'font-size': '10.5', 'font-weight': '600', fill: '#64748b', id: 'centerCount' });
    ccText.textContent = '';
    svg.appendChild(ccText);

    // 클릭 / 키보드
    svg.addEventListener('click', function (e) {
      const t = e.target.closest('[data-id]');
      if (t) selectActivity(t.getAttribute('data-id'), true);
    });
    svg.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        const t = e.target.closest('[data-id]');
        if (t) { e.preventDefault(); selectActivity(t.getAttribute('data-id'), true); }
      }
    });
  }

  function visibleDots() { return dots.filter(function (d) { return d.year <= state.year; }); }

  function applyDotVisibility() {
    dots.forEach(function (d) {
      const on = d.year <= state.year;
      d.el.style.opacity = on ? (d.year === state.year ? '1' : '0.72') : '0';
      d.hit.style.pointerEvents = on ? 'auto' : 'none';
      d.hit.setAttribute('tabindex', on ? '0' : '-1');
    });
  }

  function animateSpread(duration) {
    const dur = duration || 720;
    const running = ++state.animId;
    const vis = visibleDots();
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      dots.forEach(function (d) {
        d.el.setAttribute('cx', d.x.toFixed(2)); d.el.setAttribute('cy', d.y.toFixed(2));
        d.hit.setAttribute('cx', d.x.toFixed(2)); d.hit.setAttribute('cy', d.y.toFixed(2));
      });
      applyDotVisibility();
      return;
    }
    const t0 = performance.now();
    function frame(now) {
      if (running !== state.animId) return;
      let active = false;
      vis.forEach(function (d, i) {
        const delay = d.ringIdx * 55 + i * 9;
        let p = (now - t0 - delay) / dur;
        if (p < 0) p = 0; if (p > 1) p = 1;
        if (p < 1) active = true;
        const e = 1 - Math.pow(1 - p, 3);
        const x = CX + (d.x - CX) * e, y = CY + (d.y - CY) * e;
        d.el.setAttribute('cx', x.toFixed(2)); d.el.setAttribute('cy', y.toFixed(2));
        d.hit.setAttribute('cx', x.toFixed(2)); d.hit.setAttribute('cy', y.toFixed(2));
        d.el.style.opacity = String(e * (d.year === state.year ? 1 : 0.72));
      });
      dots.forEach(function (d) {
        if (d.year > state.year) { d.el.style.opacity = '0'; }
      });
      if (active) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  function setYear(y, animate) {
    state.year = Math.min(2027, Math.max(2023, Number(y)));
    $('#yearRange').value = state.year;
    $('#yearOutput').textContent = state.year;
    $('#centerYear').textContent = state.year;
    const count = ACTIVITIES.filter(function (a) { return a.year <= state.year; }).length;
    $('#centerCount').textContent = '누적 ' + count + '건';
    // 카테고리별 개수
    CATS.forEach(function (c) {
      const n = ACTIVITIES.filter(function (a) { return a.year <= state.year && a.cat === c.id; }).length;
      const t = document.querySelector('[data-cat-count="' + c.id + '"]');
      if (t) t.textContent = n + '건';
    });
    renderLegend();
    renderBars();
    // 선택된 활동이 연도 밖이면 최신 보이는 항목으로
    if (state.selected) {
      const sel = ACTIVITIES.filter(function (a) { return a.id === state.selected; })[0];
      if (sel && sel.year > state.year) {
        const next = ACTIVITIES.filter(function (a) { return a.year <= state.year; }).slice(-1)[0];
        selectActivity(next ? next.id : null, false);
      }
    }
    if (animate) animateSpread(520); else applyDotVisibility();
  }

  function selectActivity(id, fromClick) {
    state.selected = id;
    const ring = $('#dotRing');
    const a = ACTIVITIES.filter(function (x) { return x.id === id; })[0];
    const box = $('#activityDetail');
    if (!a) {
      if (ring) ring.setAttribute('opacity', '0');
      if (box) box.innerHTML = '<p class="detail-empty">점을 누르면 해당 활동을 자세히 볼 수 있습니다.</p>';
      return;
    }
    const c = CAT[a.cat];
    dots.forEach(function (d) {
      if (d.id === id) d.el.setAttribute('stroke', '#1e293b'), d.el.setAttribute('stroke-width', '2.2'), d.el.setAttribute('r', '8.2');
      else d.el.setAttribute('stroke', '#ffffff'), d.el.setAttribute('stroke-width', '1.8'), d.el.setAttribute('r', '7');
    });
    if (ring) {
      ring.setAttribute('cx', a._x || (dots.filter(function (d) { return d.id === id; })[0] || { x: CX }).x);
      ring.setAttribute('cy', a._y || (dots.filter(function (d) { return d.id === id; })[0] || { y: CY }).y);
      ring.setAttribute('stroke', c.color);
      ring.setAttribute('opacity', '1');
    }
    box.innerHTML =
      '<div class="detail-tag" style="--c:' + c.color + '"><span class="dotmark"></span>' + c.name + ' · ' + a.year + '</div>' +
      '<h3>' + a.title + '</h3>' +
      '<p class="detail-period">' + a.period + '</p>' +
      '<p class="detail-desc">' + a.desc + '</p>';
    if (fromClick && box.scrollIntoView) {
      const rect = box.getBoundingClientRect();
      if (rect.top < 70 || rect.bottom > window.innerHeight) {
        box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    }
  }

  function renderLegend() {
    const el = $('#legend');
    if (!el) return;
    el.innerHTML = CATS.map(function (c) {
      const n = ACTIVITIES.filter(function (a) { return a.year <= state.year && a.cat === c.id; }).length;
      return '<span class="lg-item"><i style="background:' + c.color + '"></i>' + c.name + ' <b>' + n + '</b></span>';
    }).join('');
  }

  function renderBars() {
    const el = $('#yearBars');
    if (!el) return;
    const max = ACTIVITIES.length;
    el.innerHTML = YEARS.map(function (y) {
      const cum = ACTIVITIES.filter(function (a) { return a.year <= y; }).length;
      const added = ACTIVITIES.filter(function (a) { return a.year === y; }).length;
      const pct = Math.round(cum / max * 100);
      const active = y === state.year ? ' is-active' : '';
      return '<button type="button" class="bar-row' + active + '" data-year="' + y + '">' +
        '<span class="bar-year">' + y + '</span>' +
        '<span class="bar-track"><span class="bar-fill" style="width:' + pct + '%"></span></span>' +
        '<span class="bar-val"><b>' + cum + '</b>건<span class="bar-add">+' + added + '</span></span>' +
        '</button>';
    }).join('');
    $$('.bar-row', el).forEach(function (b) {
      b.addEventListener('click', function () { setYear(b.getAttribute('data-year'), true); });
    });
  }

  /* ---------------- 탭 ---------------- */
  const TAB_KEYS = ['map', 'class', 'cases', 'history', 'guide'];
  function showTab(key, pushHash) {
    if (TAB_KEYS.indexOf(key) < 0) key = 'map';
    $$('.tab').forEach(function (t) {
      const on = t.getAttribute('data-tab') === key;
      t.classList.toggle('is-active', on);
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      t.tabIndex = on ? 0 : -1;
    });
    $$('.panel').forEach(function (p) {
      const on = p.getAttribute('data-panel') === key;
      p.hidden = !on;
    });
    if (key === 'map') {
      if (!mapBuilt) {
        buildMap(); setYear(state.year, false);
        if (!state.selected) selectActivity(ACTIVITIES[ACTIVITIES.length - 1].id, false);
      }
    }
    if (pushHash) {
      try { history.replaceState(null, '', '#' + key); } catch (e) {}
    }
  }

  function initTabs() {
    const tablist = $('.tabs');
    $$('.tab').forEach(function (t) {
      t.addEventListener('click', function () {
        const key = t.getAttribute('data-tab');
        showTab(key, true);
        const bar = $('.tabbar');
        if (bar && window.scrollY > bar.offsetTop + 4) {
          window.scrollTo({ top: Math.max(0, bar.offsetTop - 2), behavior: 'smooth' });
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
    const h = (location.hash || '').replace('#', '');
    showTab(TAB_KEYS.indexOf(h) >= 0 ? h : 'map', false);
  }

  /* ---------------- 토스트 ---------------- */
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

  /* ---------------- 상담 모달 ---------------- */
  let lastFocus = null;
  function openModal() {
    const m = $('#inquiryModal');
    if (!m) return;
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
    $$('[data-open-inquiry]').forEach(function (b) { b.addEventListener('click', openModal); });
    const fab = $('#fabInquiry'); if (fab) fab.addEventListener('click', openModal);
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
        const grade = $('#fGrade').value.trim();
        const school = $('#fSchool').value.trim();
        const score = $('#fScore').value.trim();
        const phone = $('#fPhone').value.trim();
        const concern = $('#fConcern').value.trim();
        if (!grade || !phone || !concern) {
          error.hidden = false;
          if (!grade) $('#fGrade').focus(); else if (!concern) $('#fConcern').focus(); else $('#fPhone').focus();
          return;
        }
        error.hidden = true;
        const lines = [
          '[콩도쌤 수학과외 상담 문의]',
          '- 학생 학년: ' + grade,
          '- 학교: ' + (school || '미입력'),
          '- 현재 성적: ' + (score || '미입력'),
          '- 고민/목표: ' + concern,
          '- 연락처: ' + phone
        ];
        const summary = lines.join('\n');
        $('#resultSummary').textContent = summary;
        const isiOS = /iPhone|iPad|iPod/i.test(navigator.userAgent);
        const smsBody = encodeURIComponent(summary);
        const sms = $('#smsSend');
        if (sms) sms.setAttribute('href', 'sms:010-2948-1149' + (isiOS ? '&' : '?') + 'body=' + smsBody);
        form.hidden = true;
        result.hidden = false;
        const copyResult = $('#copyResult');
        copyResult.onclick = function () { copyText(summary, '문의 내용을 복사했습니다.'); };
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

  /* ---------------- 초기화 ---------------- */
  document.addEventListener('DOMContentLoaded', function () {
    initTabs();
    initModal();
    initTemplate();
    if (!$('#panel-map').hidden) {
      buildMap();
      setYear(state.year, false);
      // 첫 진입 퍼뜨리기
      setTimeout(function () { animateSpread(900); selectActivity(ACTIVITIES[ACTIVITIES.length - 1].id, false); }, 180);
    }
    const range = $('#yearRange');
    if (range) range.addEventListener('input', function () { setYear(range.value, true); });
    const ticks = $('#yearTicks');
    if (ticks) ticks.innerHTML = YEARS.map(function (y) { return '<span>' + y + '</span>'; }).join('');
    const replay = $('#replayBtn');
    if (replay) replay.addEventListener('click', function () { animateSpread(900); });
  });
})();
