/* AI 빈집 분석 리포트 사진 크게 보기 (2026-12-11)
   리포트는 ai.yoohuu.kr 화면을 홈페이지 안(iframe)에 넣어 보여 준다. iframe 은 리포트 길이만큼
   길어서, 그 안에서 화면 가운데에 사진 창을 띄울 수 없다. 그래서 리포트가 사진 주소를 보내면
   (postMessage type 'lightbox') 홈페이지 창에서 이 스크립트가 사진 창을 띄운다.
   닫기: X 버튼, 바깥 누르기, Esc. 넘기기: 좌우 버튼, 방향키, 휴대폰은 옆으로 밀기. */
(function () {
  var box = null, img = null, count = null, list = [], index = 0, lastFocus = null, startX = null;

  function el(tag, css, text) {
    var e = document.createElement(tag);
    if (css) e.style.cssText = css;
    if (text) e.textContent = text;
    return e;
  }

  function build() {
    box = el('div', 'position:fixed;inset:0;z-index:2147483000;background:rgba(17,17,17,0.92);display:none;align-items:center;justify-content:center;touch-action:pan-y;');
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-label', '사진 크게 보기');
    img = el('img', 'max-width:calc(100vw - 32px);max-height:calc(100vh - 120px);object-fit:contain;border-radius:12px;box-shadow:0 12px 40px rgba(0,0,0,0.5);user-select:none;');
    img.alt = '분석에 쓴 사진';
    var btn = 'position:absolute;display:flex;align-items:center;justify-content:center;border:0;border-radius:999px;background:#FFFFFF;color:#111111;cursor:pointer;font-family:inherit;font-weight:800;box-shadow:0 4px 14px rgba(0,0,0,0.3);';
    var close = el('button', btn + 'top:16px;right:16px;width:52px;height:52px;font-size:28px;line-height:1;', '×');
    close.type = 'button';
    close.setAttribute('aria-label', '닫기');
    var prev = el('button', btn + 'left:16px;top:50%;transform:translateY(-50%);width:48px;height:48px;font-size:22px;', '‹');
    prev.type = 'button';
    prev.setAttribute('aria-label', '이전 사진');
    var next = el('button', btn + 'right:16px;top:50%;transform:translateY(-50%);width:48px;height:48px;font-size:22px;', '›');
    next.type = 'button';
    next.setAttribute('aria-label', '다음 사진');
    count = el('div', 'position:absolute;left:50%;bottom:20px;transform:translateX(-50%);padding:6px 14px;border-radius:999px;background:#FFFFFF;color:#111111;font-size:14px;font-weight:800;');
    box.appendChild(img); box.appendChild(close); box.appendChild(prev); box.appendChild(next); box.appendChild(count);
    box.addEventListener('click', function (e) { if (e.target === box) hide(); });
    close.addEventListener('click', hide);
    prev.addEventListener('click', function () { show(index - 1); });
    next.addEventListener('click', function () { show(index + 1); });
    box.addEventListener('touchstart', function (e) { startX = e.touches[0].clientX; }, { passive: true });
    box.addEventListener('touchend', function (e) {
      if (startX === null) return;
      var dx = e.changedTouches[0].clientX - startX; startX = null;
      if (Math.abs(dx) > 50) show(index + (dx < 0 ? 1 : -1));
    });
    document.addEventListener('keydown', function (e) {
      if (!box || box.style.display === 'none') return;
      if (e.key === 'Escape') hide();
      if (e.key === 'ArrowLeft') show(index - 1);
      if (e.key === 'ArrowRight') show(index + 1);
    });
    box._prev = prev; box._next = next; box._close = close;
    document.body.appendChild(box);
  }

  function show(i) {
    if (!list.length) return;
    index = (i + list.length) % list.length;
    img.src = list[index];
    count.textContent = (index + 1) + ' / ' + list.length;
    var many = list.length > 1;
    box._prev.style.display = many ? 'flex' : 'none';
    box._next.style.display = many ? 'flex' : 'none';
  }

  function hide() {
    box.style.display = 'none';
    img.removeAttribute('src');
    document.documentElement.style.overflow = '';
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  window.yhLightbox = {
    open: function (images, start) {
      if (!images || !images.length) return;
      if (!box) build();
      list = images.slice(0, 200);
      lastFocus = document.activeElement;
      box.style.display = 'flex';
      document.documentElement.style.overflow = 'hidden';
      show(start || 0);
      box._close.focus();
    }
  };
})();
