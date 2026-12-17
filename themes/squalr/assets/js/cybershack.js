/* ============================================================
   CYBER-SHACK dynamic bits — pure JS, static-host friendly.
   visitor counter · guestbook · sparkle cursor
   ============================================================ */
(function () {
  'use strict';

  /* ---------- GA4 EVENT HELPER ---------- */
  function track(event, params) {
    if (typeof window.gtag === 'function') window.gtag('event', event, params || {});
  }

  /* ---------- VISITOR COUNTER (odometer) ---------- */
  // Persists per-browser via localStorage; seeded with a fake "you're the
  // 133,742nd visitor" base so it always looks impressively well-trafficked.
  var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function initCounter() {
    var odo = document.getElementById('odo');
    if (!odo) return;
    var BASE = 133742;
    var n = parseInt(localStorage.getItem('cybershack:visits') || '0', 10);
    n = n + 1;
    localStorage.setItem('cybershack:visits', String(n));
    var total = BASE + n;
    var str = String(total).padStart(8, '0');
    odo.innerHTML = '';
    str.split('').forEach(function (ch, i) {
      var d = document.createElement('span');
      d.className = 'd';
      odo.appendChild(d);
      if (reducedMotion) {
        d.textContent = ch;
        return;
      }
      // little roll-up animation
      d.textContent = '0';
      var target = parseInt(ch, 10);
      var step = 0;
      var iv = setInterval(function () {
        d.textContent = String((step) % 10);
        step++;
        if (step > target + 6) { clearInterval(iv); d.textContent = ch; }
      }, 40 + i * 8);
    });
  }

  /* ---------- GUESTBOOK (localStorage) ---------- */
  var SEED = [
    { who: 'prog_gandalf', mood: '🎸 in 7/8', msg: 'finally someone with TASTE. Plini is the correct answer.', when: 'Feb 14, 2026' },
    { who: 'webmaster_kelly', mood: '✨ stoked', msg: 'love the neon. added u to my links page! sign mine back ok??', when: 'Nov 30, 2024' },
    { who: 'glizzmaster99', mood: '🌭 hungry', msg: 'the Glizzy Relay scoreboard changed my LIFE. see u at regionals chad', when: 'Jun 09, 2023' },
    { who: 'xX_DialUpDan_Xx', mood: '☎ 56k', msg: 'sick site bro!! took 4 min to load on my modem but worth it. webring 4 life', when: 'Apr 22, 2021' }
  ];
  function loadGB() {
    try {
      var raw = localStorage.getItem('cybershack:guestbook');
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    return SEED.slice();
  }
  function saveGB(list) {
    try { localStorage.setItem('cybershack:guestbook', JSON.stringify(list)); } catch (e) {}
  }
  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  function renderGB() {
    var list = loadGB();
    var el = document.getElementById('gb-list');
    var cnt = document.getElementById('gb-count');
    if (!el) return;
    el.innerHTML = '';
    list.forEach(function (e) {
      var div = document.createElement('div');
      div.className = 'gb-entry';
      var mood = e.mood ? '<span class="mood">[' + esc(e.mood) + ']</span>' : '';
      div.innerHTML =
        '<div class="meta"><span class="who">' + esc(e.who) + '</span>' + mood +
        '<span class="when">' + esc(e.when) + '</span></div>' +
        '<div class="msg">' + esc(e.msg) + '</div>';
      el.appendChild(div);
    });
    if (cnt) cnt.textContent = '— ' + list.length + ' rad humans have signed —';
  }
  function initGuestbook() {
    var form = document.getElementById('gb-form');
    if (!form) return;
    renderGB();
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var name = document.getElementById('gb-name').value.trim();
      var mood = document.getElementById('gb-mood').value.trim();
      var msg = document.getElementById('gb-msg').value.trim();
      if (!msg) { document.getElementById('gb-msg').focus(); return; }
      var now = new Date();
      var when = now.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' });
      var list = loadGB();
      list.unshift({ who: name || 'anonymous surfer', mood: mood, msg: msg, when: when });
      saveGB(list);
      renderGB();
      track('guestbook_sign');
      form.reset();
      // confetti-ish toast
      var btn = form.querySelector('.gb-send');
      var old = btn.textContent;
      btn.textContent = '✓ STAMPED!!';
      setTimeout(function () { btn.textContent = old; }, 1600);
    });
  }

  /* ---------- WINDOW CONTROLS (Win95) ---------- */

  // Shared fixed taskbar — minimized/closed windows dock here
  var _tbEl    = null;
  var _tbItems = {}; // key → { title, restoreFn }
  var _winReset = null; // set by initWindowControls — resets all .win states

  function _tbAdd(key, title, restoreFn) {
    _tbItems[key] = { title: title, restoreFn: restoreFn };
    _tbRender();
  }

  function _tbRemove(key) {
    delete _tbItems[key];
    _tbRender();
  }

  function _tbRender() {
    var keys = Object.keys(_tbItems);
    if (!keys.length) {
      if (_tbEl) { _tbEl.remove(); _tbEl = null; }
      return;
    }
    if (!_tbEl) {
      _tbEl = document.createElement('div');
      _tbEl.id = 'win-taskbar';
      _tbEl.setAttribute('role', 'toolbar');
      _tbEl.setAttribute('aria-label', 'Taskbar');
      document.body.appendChild(_tbEl);

      // Start button (Win2000 style — favicon + bold label)
      var startBtn = document.createElement('button');
      startBtn.className = 'tb-start';
      startBtn.setAttribute('aria-label', 'Start');
      startBtn.setAttribute('aria-haspopup', 'true');
      startBtn.setAttribute('aria-expanded', 'false');
      var startImg = document.createElement('img');
      startImg.src = '/img/favicon.ico';
      startImg.alt = '';
      startImg.setAttribute('aria-hidden', 'true');
      startImg.width = 16;
      startImg.height = 16;
      startBtn.appendChild(startImg);
      var startText = document.createElement('span');
      startText.textContent = 'Start';
      startBtn.appendChild(startText);

      // Start menu popup
      var startMenu = document.createElement('div');
      startMenu.id = 'start-menu';
      startMenu.setAttribute('role', 'menu');
      startMenu.setAttribute('aria-label', 'Start menu');
      startMenu.hidden = true;
      document.body.appendChild(startMenu);

      function buildStartMenu() {
        startMenu.innerHTML = '';

        // Header strip
        var hdr = document.createElement('div');
        hdr.className = 'sm-header';
        hdr.textContent = '✦ SQUALRUS ✦';
        startMenu.appendChild(hdr);

        var body = document.createElement('div');
        body.className = 'sm-body';
        startMenu.appendChild(body);

        // Navigation items
        var navItems = [
          { icon: '📁', label: 'Blog',      url: '/blog/' },
          { icon: '📁', label: 'Projects',  url: '/projects/' },
          { icon: '📁', label: 'Tags',      url: '/tags/' },
          { icon: '📄', label: 'Changelog', url: '/changelog/' },
          { icon: '📄', label: 'Backlog',   url: '/backlog/' },
        ];
        navItems.forEach(function (item) {
          var a = document.createElement('a');
          a.className = 'sm-item';
          a.href = item.url;
          a.setAttribute('role', 'menuitem');
          a.innerHTML = '<span class="sm-icon" aria-hidden="true">' + item.icon + '</span><span>' + item.label + '</span>';
          a.addEventListener('click', function () { track('start_menu_nav', { label: item.label }); });
          body.appendChild(a);
        });

        // Separator
        var sep1 = document.createElement('div');
        sep1.className = 'sm-sep';
        body.appendChild(sep1);

        // Hidden/fun destinations
        var funItems = [
          { icon: '😎', label: 'Chillout',  url: '/chillout-with-chad/' },
        ];
        funItems.forEach(function (item) {
          var a = document.createElement('a');
          a.className = 'sm-item';
          a.href = item.url;
          a.setAttribute('role', 'menuitem');
          a.innerHTML = '<span class="sm-icon" aria-hidden="true">' + item.icon + '</span><span>' + item.label + '</span>';
          a.addEventListener('click', function () { track('start_menu_nav', { label: item.label }); });
          body.appendChild(a);
        });

        // Restore section — minimized/closed windows
        var restoreKeys = Object.keys(_tbItems);
        if (restoreKeys.length) {
          var sep2 = document.createElement('div');
          sep2.className = 'sm-sep';
          body.appendChild(sep2);

          restoreKeys.forEach(function (key) {
            var item = _tbItems[key];
            var btn = document.createElement('button');
            btn.className = 'sm-item';
            btn.setAttribute('role', 'menuitem');
            btn.innerHTML = '<span class="sm-icon" aria-hidden="true">▣</span><span>' + item.title + '</span>';
            btn.addEventListener('click', (function (title) {
              return function () {
                track('start_menu_restore', { window_title: title });
                item.restoreFn();
                closeStartMenu();
              };
            })(item.title));
            body.appendChild(btn);
          });
        }

        // Separator + Shut Down
        var sep3 = document.createElement('div');
        sep3.className = 'sm-sep';
        body.appendChild(sep3);

        var shutBtn = document.createElement('button');
        shutBtn.className = 'sm-item sm-shutdown';
        shutBtn.setAttribute('role', 'menuitem');
        shutBtn.innerHTML = '<span class="sm-icon" aria-hidden="true">⏻</span><span>Restore All</span>';
        shutBtn.addEventListener('click', function () {
          track('start_menu_restore_all');
          sessionStorage.clear();
          if (_winReset) _winReset();
          closeStartMenu();
        });
        body.appendChild(shutBtn);
      }

      function openStartMenu() {
        buildStartMenu();
        startMenu.hidden = false;
        startBtn.classList.add('tb-start--active');
        startBtn.setAttribute('aria-expanded', 'true');
        track('start_menu_open');
      }

      function closeStartMenu() {
        startMenu.hidden = true;
        startBtn.classList.remove('tb-start--active');
        startBtn.setAttribute('aria-expanded', 'false');
      }

      startBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        if (!startMenu.hidden) { closeStartMenu(); return; }
        openStartMenu();
      });

      document.addEventListener('click', function (e) {
        if (!startMenu.hidden && !startMenu.contains(e.target)) closeStartMenu();
      });

      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && !startMenu.hidden) closeStartMenu();
      });

      _tbEl.appendChild(startBtn);

      // Task area (window restore buttons go here)
      var taskArea = document.createElement('div');
      taskArea.className = 'tb-tasks';
      _tbEl.appendChild(taskArea);

      // System tray + clock
      var tray = document.createElement('div');
      tray.className = 'tb-tray';
      var clock = document.createElement('time');
      clock.className = 'tb-clock';
      tray.appendChild(clock);
      _tbEl.appendChild(tray);

      function tickClock() {
        var now = new Date();
        var h = now.getHours() % 12 || 12;
        var m = now.getMinutes();
        clock.textContent = h + ':' + (m < 10 ? '0' + m : m) + (now.getHours() >= 12 ? ' PM' : ' AM');
        clock.setAttribute('datetime', now.toTimeString().slice(0, 5));
      }
      tickClock();
      setInterval(tickClock, 1000);
    }

    // Rebuild only the task buttons — Start and clock stay intact
    var taskArea = _tbEl.querySelector('.tb-tasks');
    taskArea.innerHTML = '';
    keys.forEach(function (key) {
      var item = _tbItems[key];
      var btn = document.createElement('button');
      btn.className = 'tb-task';
      btn.textContent = '▣ ' + item.title;
      btn.addEventListener('click', function () { item.restoreFn(); });
      taskArea.appendChild(btn);
    });
  }

  function initWindowControls() {
    var wins = document.querySelectorAll('.win');
    if (!wins.length) return;
    var winData = [];

    function applyState(w, newState) {
      var prevState = w.state;
      w.state = newState;
      if (newState) sessionStorage.setItem(w.key, newState);
      else sessionStorage.removeItem(w.key);

      // track meaningful transitions only (ignore no-op restores on init)
      if (newState !== prevState) {
        var action = newState || 'restore';
        track('window_' + action, { window_title: w.title });
      }

      w.el.classList.remove('win-minimized', 'win-maximized', 'win-closed');
      if (newState) w.el.classList.add('win-' + newState);

      var maxBtn = w.el.querySelector('.tb-btn[data-action="maximize"]');
      if (maxBtn) {
        maxBtn.textContent = newState === 'maximized' ? '❐' : '▢';
        maxBtn.setAttribute('aria-label', newState === 'maximized' ? 'Restore' : 'Maximize');
        maxBtn.setAttribute('title',      newState === 'maximized' ? 'Restore' : 'Maximize');
      }

      if (newState === 'minimized' || newState === 'closed') {
        _tbAdd(w.key, w.title, function () { applyState(w, ''); });
      } else {
        _tbRemove(w.key);
      }
    }

    // Phase 1: collect windows + saved state
    wins.forEach(function (winEl, idx) {
      var titleEl = winEl.querySelector('.tbar > span:first-child');
      var title = (titleEl ? titleEl.textContent.trim() : '') || ('Window ' + (idx + 1));
      var key = 'win:' + location.pathname + ':' + idx;
      winData.push({ el: winEl, title: title, key: key, state: sessionStorage.getItem(key) || '' });
    });

    // Phase 2: apply saved classes + seed taskbar entries
    winData.forEach(function (w) {
      w.el.classList.remove('win-minimized', 'win-maximized', 'win-closed');
      if (w.state) w.el.classList.add('win-' + w.state);
      var maxBtn = w.el.querySelector('.tb-btn[data-action="maximize"]');
      if (maxBtn && w.state === 'maximized') {
        maxBtn.textContent = '❐';
        maxBtn.setAttribute('aria-label', 'Restore');
        maxBtn.setAttribute('title', 'Restore');
      }
      if (w.state === 'minimized' || w.state === 'closed') {
        _tbAdd(w.key, w.title, function () { applyState(w, ''); });
      }
    });

    // Register global reset so the Start button can restore all windows
    _winReset = function () { winData.forEach(function (w) { applyState(w, ''); }); };

    // Phase 3: wire up button + dblclick handlers
    winData.forEach(function (w) {
      w.el.querySelectorAll('.tb-btn').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var a = btn.dataset.action;
          if (a === 'minimize')      applyState(w, w.state === 'minimized' ? '' : 'minimized');
          else if (a === 'maximize') applyState(w, w.state === 'maximized' ? '' : 'maximized');
          else if (a === 'close')    applyState(w, 'closed');
        });
      });
      var tbar = w.el.querySelector('.tbar');
      if (tbar) {
        tbar.addEventListener('dblclick', function (e) {
          if (e.target.closest('.tb-btns')) return;
          applyState(w, w.state === 'maximized' ? '' : 'maximized');
        });
      }
    });
  }

  /* ---------- GALLERY LIGHTBOX (keyboard nav) ---------- */
  function initGalleryLightbox() {
    var boxes = document.querySelectorAll('.gallery-lightbox');
    if (!boxes.length) return;
    var count = boxes.length;

    function currentIndex() {
      var m = location.hash.match(/^#img-(\d+)$/);
      return m ? parseInt(m[1], 10) : -1;
    }

    document.addEventListener('keydown', function (e) {
      var idx = currentIndex();
      if (idx === -1) return;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        track('gallery_nav', { direction: 'next' });
        location.hash = '#img-' + ((idx + 1) % count);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        track('gallery_nav', { direction: 'prev' });
        location.hash = '#img-' + ((idx - 1 + count) % count);
      } else if (e.key === 'Escape') {
        e.preventDefault();
        track('gallery_close');
        location.hash = '#gallery';
      }
    });

    // Track lightbox open (hash changes to #img-N)
    window.addEventListener('hashchange', function () {
      if (currentIndex() !== -1) track('gallery_open', { index: currentIndex() });
    });
  }

  /* ---------- PROJECT SCREENSHOT CAROUSEL ---------- */
  // The track is a CSS scroll-snap strip (swipe works without JS); this adds
  // arrow buttons, dots, a counter, and arrow-key nav when the track is focused.
  function initCarousels() {
    var carousels = document.querySelectorAll('.project-carousel');
    Array.prototype.forEach.call(carousels, function (root) {
      var strip = root.querySelector('.pc-track');
      var bar = root.querySelector('.pc-bar');
      var slides = root.querySelectorAll('.pc-slide');
      var dots = root.querySelectorAll('.pc-dot');
      var count = root.querySelector('.pc-count');
      var n = slides.length;
      if (!strip || !bar || n < 2) return;
      bar.hidden = false;

      function current() {
        return Math.round(strip.scrollLeft / strip.clientWidth);
      }
      function go(i) {
        i = (i + n) % n;
        strip.scrollTo({ left: i * strip.clientWidth, behavior: reducedMotion ? 'auto' : 'smooth' });
      }
      function sync() {
        var i = Math.min(n - 1, Math.max(0, current()));
        count.textContent = (i + 1) + ' / ' + n;
        Array.prototype.forEach.call(dots, function (d, j) {
          if (j === i) d.setAttribute('aria-current', 'true');
          else d.removeAttribute('aria-current');
        });
      }

      var ticking = false;
      strip.addEventListener('scroll', function () {
        if (ticking) return;
        ticking = true;
        window.requestAnimationFrame(function () { ticking = false; sync(); });
      }, { passive: true });

      function nav(how) { track('carousel_nav', { method: how }); }
      root.querySelector('.pc-prev').addEventListener('click', function () {
        nav('prev'); go(current() - 1);
      });
      root.querySelector('.pc-next').addEventListener('click', function () {
        nav('next'); go(current() + 1);
      });
      Array.prototype.forEach.call(dots, function (d, j) {
        d.addEventListener('click', function () { nav('dot'); go(j); });
      });
      strip.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight') { e.preventDefault(); go(current() + 1); }
        else if (e.key === 'ArrowLeft') { e.preventDefault(); go(current() - 1); }
      });

      // Closing the lightbox after paging through it lands the carousel on
      // the last image viewed.
      window.addEventListener('hashchange', function () {
        var m = location.hash.match(/^#img-(\d+)$/);
        if (m) strip.scrollLeft = parseInt(m[1], 10) * strip.clientWidth;
      });
    });
  }

  /* ---------- RETRO AD SLOT (random pick) ---------- */
  function initAdSlot() {
    var ads = document.querySelectorAll('.ad-banner');
    if (!ads.length) return;
    var picked = ads[(Math.random() * ads.length) | 0];
    picked.style.display = 'block';
    var adName = (picked.className.match(/ad-(\S+)/) || [])[1] || 'unknown';
    var link = picked.querySelector('.ad-body');
    if (link) link.addEventListener('click', function () { track('ad_click', { ad_name: adName }); });
  }

  /* ---------- SPARKLE CURSOR TRAIL ---------- */
  var GLYPHS = ['✦', '✧', '★', '+', '·'];
  var trailOn = true;
  var lastSpawn = 0;
  function initSparkles() {
    if (reducedMotion) return;
    if (window.matchMedia && window.matchMedia('(pointer:coarse)').matches) return;
    window.addEventListener('mousemove', function (e) {
      if (!trailOn) return;
      var now = Date.now();
      if (now - lastSpawn < 32) return;
      lastSpawn = now;
      var s = document.createElement('div');
      s.className = 'spark';
      s.setAttribute('aria-hidden', 'true');
      s.textContent = GLYPHS[(Math.random() * GLYPHS.length) | 0];
      var hue = (Math.random() * 360) | 0;
      s.style.color = 'hsl(' + hue + ',100%,65%)';
      s.style.left = e.clientX + (Math.random() * 14 - 7) + 'px';
      s.style.top = e.clientY + (Math.random() * 14 - 7) + 'px';
      s.style.fontSize = (10 + Math.random() * 10) + 'px';
      document.body.appendChild(s);
      var start = now, dur = 650 + Math.random() * 250;
      (function fall() {
        var t = (Date.now() - start) / dur;
        if (t >= 1) { s.remove(); return; }
        s.style.opacity = String(1 - t);
        s.style.transform = 'translate(-50%,-50%) translateY(' + (t * 18) + 'px) scale(' + (1 - t * 0.6) + ')';
        requestAnimationFrame(fall);
      })();
    }, { passive: true });
  }
  // exposed so a future tweaks panel can toggle it
  window.cybershack = {
    setTrail: function (on) { trailOn = !!on; },
    setTrailGlyphs: function (arr) { if (Array.isArray(arr) && arr.length) GLYPHS = arr; }
  };

  function boot() {
    initCounter();
    initGuestbook();
    initAdSlot();
    initSparkles();
    initWindowControls();
    initGalleryLightbox();
    initCarousels();
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else { boot(); }
})();
