/* =====================================================================
 * 유휴하우스 이용안내 — 구글 문서 연동 + 화면 동작
 * 각 지점 페이지(/jeju, /yeongju2 …)가 이 파일 하나를 함께 씁니다.
 *
 * ▶ 설정은 아래 한 줄뿐입니다.
 *   구글 앱스스크립트를 "웹 앱"으로 배포한 뒤 받은 주소(…/exec)를 넣으세요.
 *   비워두면 페이지에 들어 있는 내용이 그대로 보입니다.
 * ===================================================================== */
var GUIDE_API = '';

(function () {
  'use strict';
  var root = document.getElementById('guide');
  var house = root ? root.getAttribute('data-house') : '';

  /* ---------- 화면 동작: 사진 크게 보기, 목차 이동/표시 ---------- */
  var io = null, lock = 0;
  function initUI() {
    var lb = document.getElementById('lb'), im = lb && lb.querySelector('img');
    if (lb && !lb.dataset.bound) { lb.dataset.bound = '1'; lb.addEventListener('click', function () { lb.classList.remove('on'); }); }
    document.querySelectorAll('.yh-gallery img,.yh-photo img').forEach(function (i) {
      i.addEventListener('click', function () { if (!lb) return; im.src = i.src; lb.classList.add('on'); });
    });
    var links = [].slice.call(document.querySelectorAll('.toc a')), bar = document.querySelector('.toc ul');
    function mark(id) {
      links.forEach(function (a) {
        var on = a.getAttribute('href') === '#' + id; a.classList.toggle('on', on);
        if (on && bar) bar.scrollTo({ left: a.offsetLeft - (bar.clientWidth - a.offsetWidth) / 2, behavior: 'smooth' });
      });
    }
    links.forEach(function (a) {
      a.addEventListener('click', function (ev) {
        var t = document.getElementById(a.getAttribute('href').slice(1)); if (!t) return; ev.preventDefault();
        function go(b) { var d = t.getBoundingClientRect().top - 76; if (Math.abs(d) > 3) window.scrollTo({ top: window.pageYOffset + d, behavior: b }); }
        mark(t.id); lock = Date.now(); go('smooth');
        setTimeout(function () { go('smooth'); }, 700); setTimeout(function () { go('auto'); }, 1400);
        try { history.replaceState(null, '', '#' + t.id); } catch (e) {}
      });
    });
    if (io) io.disconnect();
    if (!('IntersectionObserver' in window) || !links.length) return;
    io = new IntersectionObserver(function (es) {
      if (Date.now() - lock < 1600) return;
      es.forEach(function (e) { if (e.isIntersecting) mark(e.target.id); });
    }, { rootMargin: '-40% 0px -55% 0px' });
    document.querySelectorAll('.card[id]').forEach(function (s) { io.observe(s); });
  }

  /* ---------- 구글 문서 HTML 정리 (서식 걷어내고 기본 태그만) ---------- */
  var ALLOW = ['H1','H2','H3','H4','P','BR','UL','OL','LI','STRONG','B','EM','I','A','IMG','TABLE','THEAD','TBODY','TR','TD','TH','HR','BLOCKQUOTE'];
  function unwrap(el) { var p = el.parentNode; while (el.firstChild) p.insertBefore(el.firstChild, el); p.removeChild(el); }
  function clean(html) {
    var doc = new DOMParser().parseFromString(html, 'text/html');
    var bold = {}, ital = {};
    [].forEach.call(doc.querySelectorAll('style'), function (st) {
      var re = /\.([a-z0-9_-]+)\{([^}]*)\}/gi, m;
      while ((m = re.exec(st.textContent))) {
        if (/font-weight:\s*(700|bold)/i.test(m[2])) bold[m[1]] = 1;
        if (/font-style:\s*italic/i.test(m[2])) ital[m[1]] = 1;
      }
    });
    var body = doc.body;
    body.querySelectorAll('style,script,meta,link,title,noscript,iframe,.title,.subtitle').forEach(function (n) { n.remove(); });
    [].slice.call(body.querySelectorAll('span')).forEach(function (s) {
      var cls = (s.getAttribute('class') || '').split(/\s+/), w = null;
      cls.forEach(function (c) { if (bold[c]) w = 'strong'; });
      if (!w) cls.forEach(function (c) { if (ital[c]) w = 'em'; });
      if (w && s.textContent.trim()) { var x = doc.createElement(w); while (s.firstChild) x.appendChild(s.firstChild); s.parentNode.replaceChild(x, s); }
      else unwrap(s);
    });
    [].slice.call(body.querySelectorAll('*')).forEach(function (el) {
      if (!el.parentNode) return;
      if (ALLOW.indexOf(el.tagName) < 0) { unwrap(el); return; }
      var keep = el.tagName === 'A' ? ['href'] : el.tagName === 'IMG' ? ['src', 'alt'] : (el.tagName === 'TD' || el.tagName === 'TH') ? ['colspan', 'rowspan'] : [];
      [].slice.call(el.attributes).forEach(function (a) { if (keep.indexOf(a.name) < 0) el.removeAttribute(a.name); });
      if (el.tagName === 'A') {
        var h = el.getAttribute('href') || '';
        var g = h.match(/^https?:\/\/www\.google\.com\/url\?(.*)$/);
        if (g) { var q = new URLSearchParams(g[1]).get('q'); if (q) h = q; }
        if (!/^(https?:|mailto:|tel:|sms:|#)/i.test(h)) el.removeAttribute('href');
        else { el.setAttribute('href', h); if (/^https?:/.test(h)) { el.setAttribute('target', '_blank'); el.setAttribute('rel', 'noopener'); } }
      }
      if (el.tagName === 'IMG') { if (!/^https?:/.test(el.getAttribute('src') || '')) el.remove(); else el.setAttribute('loading', 'lazy'); }
    });
    [].slice.call(body.querySelectorAll('p')).forEach(function (p) {
      var n = p.querySelectorAll('img').length, t = p.textContent.replace(/ /g, ' ').trim();
      if (!n && !t) { p.remove(); return; }
      if (n >= 2 && !t) p.className = 'yh-gallery'; else if (n >= 1 && !t) p.className = 'yh-photo';
    });
    return body;
  }

  /* ---------- 제목1(h1) 기준으로 섹션 만들기 ---------- */
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function render(body) {
    var secs = [], cur = null, intro = '';
    [].forEach.call(body.childNodes, function (n) {
      if (n.nodeType === 1 && n.tagName === 'H1') { if (cur) secs.push(cur); cur = { t: n.textContent.trim(), h: '' }; return; }
      var h = n.nodeType === 1 ? n.outerHTML : (n.nodeType === 3 && n.textContent.trim() ? esc(n.textContent) : '');
      if (cur) cur.h += h; else intro += h;
    });
    if (cur) secs.push(cur);
    if (intro.replace(/<(?!img)[^>]*>/g, '').trim()) secs.unshift({ t: '안내', h: intro });
    if (!secs.length) return false;
    var nav = '<nav class="toc" aria-label="목차"><ul>' + secs.map(function (s, i) { return '<li><a href="#s' + (i + 1) + '">' + esc(s.t) + '</a></li>'; }).join('') + '</ul></nav>';
    var cards = secs.map(function (s, i) {
      return '<section class="card" id="s' + (i + 1) + '"><h2><span class="no">' + (i + 1) + '</span>' + esc(s.t) + '</h2><div class="body">' + s.h + '</div></section>';
    }).join('');
    root.innerHTML = nav + cards;
    return true;
  }

  initUI();
  if (!GUIDE_API || !root || !house || !window.fetch || !window.DOMParser) return;
  var url = GUIDE_API + (GUIDE_API.indexOf('?') < 0 ? '?' : '&') + 'h=' + encodeURIComponent(house) + (/[?&]refresh=1/.test(location.search) ? '&refresh=1' : '');
  fetch(url).then(function (r) { return r.json(); }).then(function (d) {
    if (!d || !d.ok || !d.html) return;
    var hash = location.hash;
    if (render(clean(d.html))) {
      initUI();
      if (hash && document.getElementById(hash.slice(1))) document.getElementById(hash.slice(1)).scrollIntoView();
      root.setAttribute('data-source', 'gdoc');
    }
  }).catch(function () { /* 연결 실패 시 페이지에 들어 있는 내용을 그대로 둠 */ });
})();
