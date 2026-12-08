/*
  AI 빈집 분석 – 홈페이지 입력창에서 바로 시작 (2026-12-08)

  - 입력창의 사진 버튼을 누르면 그 자리에서 사진을 고른다 (버튼에 장 수 표시)
  - 'AI 분석하기'를 누르면 고른 사진을 이 브라우저 안(IndexedDB)에 잠깐 담아 두고
    AI.html?address=...&start=1 (모바일 M-AI.html) 로 이동한다
  - AI 페이지가 사진을 꺼내 분석 화면(ai.yoohuu.kr/embed?auto=1)에 넘기면
    주소 확인·사진 고르기 없이 바로 분석이 시작된다
  - 사진을 안 골랐으면 예전처럼 AI 페이지에서 사진을 고른다
*/
(function () {
  var DB = 'yh-ai', STORE = 'pending', KEY = 'job';

  function openDb() {
    return new Promise(function (resolve, reject) {
      if (!window.indexedDB) return reject(new Error('no indexedDB'));
      var req = indexedDB.open(DB, 1);
      req.onupgradeneeded = function () { req.result.createObjectStore(STORE); };
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { reject(req.error); };
    });
  }

  window.yhAiPending = {
    save: function (job) {
      return openDb().then(function (db) {
        return new Promise(function (resolve, reject) {
          var tx = db.transaction(STORE, 'readwrite');
          tx.objectStore(STORE).put(job, KEY);
          tx.oncomplete = function () { resolve(); };
          tx.onerror = function () { reject(tx.error); };
        });
      });
    },
    // 한 번 꺼내면 지운다. 10분이 지난 것은 버린다.
    take: function () {
      return openDb().then(function (db) {
        return new Promise(function (resolve, reject) {
          var tx = db.transaction(STORE, 'readwrite');
          var store = tx.objectStore(STORE);
          var get = store.get(KEY);
          get.onsuccess = function () {
            store.delete(KEY);
            var job = get.result || null;
            resolve(job && Date.now() - job.at < 10 * 60 * 1000 ? job : null);
          };
          get.onerror = function () { reject(get.error); };
        });
      });
    }
  };

  function setupForm(form) {
    var input = form.querySelector('input[name="address"]');
    if (!input) return;
    var photoButton = form.querySelector('button[aria-label^="사진 첨부"]');
    var files = [];

    if (photoButton) {
      var picker = document.createElement('input');
      picker.type = 'file';
      picker.accept = 'image/*';
      picker.multiple = true;
      picker.hidden = true;
      form.appendChild(picker);

      photoButton.type = 'button';
      photoButton.setAttribute('aria-label', '사진 첨부');
      photoButton.removeAttribute('title');
      photoButton.style.position = 'relative';
      var label = null;
      [].forEach.call(photoButton.childNodes, function (n) {
        if (n.nodeType === 3 && n.textContent.trim() === '사진 첨부') label = n;
      });
      var badge = document.createElement('span');
      badge.style.cssText = 'display:none; position:absolute; top:6px; right:4px; min-width:18px; height:18px; padding:0 5px; border-radius:999px; background:#FF4100; color:#FFFFFF; font-size:11px; font-weight:800; line-height:18px; text-align:center; box-sizing:border-box;';
      photoButton.appendChild(badge);

      photoButton.addEventListener('click', function () { picker.click(); });
      picker.addEventListener('change', function () {
        // 아이폰 Safari 는 입력칸을 비우면 목록도 비워지므로 먼저 배열로 옮긴다
        var picked = Array.prototype.slice.call(picker.files || []);
        picker.value = '';
        if (!picked.length) return;
        files = files.concat(picked).slice(0, 70);
        // 글자가 있는 버튼(컴퓨터)은 '사진 N장', 아이콘만 있는 버튼(휴대폰)은 숫자 표시
        if (label) {
          label.textContent = '사진 ' + files.length + '장';
        } else {
          badge.textContent = String(files.length);
          badge.style.display = 'block';
        }
        if (!input.value.trim()) input.focus();
      });
    }

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      var address = input.value.replace(/\s+/g, ' ').trim();
      if (address.length < 2) {
        input.placeholder = '분석할 빈집 주소를 먼저 입력해 주세요';
        input.focus();
        return;
      }
      var base = form.getAttribute('action') + '?address=' + encodeURIComponent(address);
      if (!files.length) { location.href = base; return; }
      window.yhAiPending.save({ address: address, files: files, at: Date.now() })
        .then(function () { location.href = base + '&start=1'; })
        .catch(function () { location.href = base; });
    });
  }

  function init() {
    [].forEach.call(document.querySelectorAll('form[action="AI.html"], form[action="M-AI.html"]'), setupForm);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
