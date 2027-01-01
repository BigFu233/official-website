/* 天元赛记官网 · 交互
 * 顶栏：单条吸附，向下滚动滑出、向上回滚归位
 * 其余：窄屏导航面板、滚动进场、锚点高亮、FAQ 手风琴、入口提示
 */
(function () {
  'use strict';

  /* 系统入口地址：部署时填写，例如 'https://pe.example.edu.cn'。留空时点击入口按钮给出提示。 */
  var APP_URL = '';

  var EASE = {
    standard: 'cubic-bezier(0.4, 0, 0.2, 1)',
    decelerate: 'cubic-bezier(0, 0, 0.4, 1)',
    accelerate: 'cubic-bezier(0.4, 0, 1, 1)'
  };
  var DUR = { local: 200, screen: 350 };
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------- 提示条（Toast） ---------- */

  var toast = document.getElementById('toast');
  var toastTimer = 0;
  function showToast(text) {
    if (!toast) return;
    toast.textContent = text;
    if (toast.animate && !reduceMotion.matches) {
      toast.animate(
        [{ opacity: 0, transform: 'translate(-50%, 12px)' }, { opacity: 1, transform: 'translate(-50%, 0)' }],
        { duration: DUR.local, easing: EASE.decelerate, fill: 'forwards' }
      );
    } else {
      toast.style.opacity = '1';
      toast.style.transform = 'translate(-50%, 0)';
    }
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      if (toast.animate && !reduceMotion.matches) {
        toast.animate(
          [{ opacity: 1, transform: 'translate(-50%, 0)' }, { opacity: 0, transform: 'translate(-50%, 8px)' }],
          { duration: 150, easing: EASE.accelerate, fill: 'forwards' }
        );
      } else {
        toast.style.opacity = '0';
      }
    }, 2200);
  }

  document.querySelectorAll('[data-cta]').forEach(function (el) {
    if (APP_URL) {
      el.setAttribute('href', APP_URL);
      return;
    }
    el.addEventListener('click', function (e) {
      e.preventDefault();
      showToast('系统入口地址尚未配置');
    });
  });

  /* ---------- 顶栏：吸附 / 滑出 ---------- */

  var header = document.querySelector('[data-header]');
  var lastY = Math.max(0, window.scrollY || 0);
  var dirAcc = 0;
  var ticking = false;
  var lockHideUntil = 0;

  function updateHeader() {
    ticking = false;
    if (!header) return;
    var y = Math.max(0, window.scrollY || 0);
    var dy = y - lastY;
    lastY = y;
    if (dy > 0) dirAcc = dirAcc > 0 ? dirAcc + dy : dy;
    else if (dy < 0) dirAcc = dirAcc < 0 ? dirAcc + dy : dy;

    var menuOpen = header.classList.contains('is-menu-open');
    var locked = performance.now() < lockHideUntil;
    if (y <= 40) {
      header.classList.remove('is-hidden');
      setCurrent('');
    } else if (!menuOpen && !locked && dirAcc > 10) {
      /* 向下滚动（内容上移）：顶栏向上滑出 */
      header.classList.add('is-hidden');
    } else if (dirAcc < -8) {
      /* 向上滚动（内容下移）：顶栏吸附归位 */
      header.classList.remove('is-hidden');
    }
    header.classList.toggle('is-scrolled', y > 8);
  }

  function queueHeader() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(updateHeader);
  }

  window.addEventListener('scroll', queueHeader, { passive: true });
  window.addEventListener('resize', queueHeader, { passive: true });

  if (header) {
    header.addEventListener('focusin', function () {
      header.classList.remove('is-hidden');
    });
  }
  updateHeader();

  /* ---------- 窄屏导航面板 ---------- */

  var menuBtn = document.querySelector('[data-menu-toggle]');
  var nav = document.getElementById('site-nav');

  function setMenu(open) {
    if (!header || !menuBtn) return;
    header.classList.toggle('is-menu-open', open);
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    menuBtn.setAttribute('aria-label', open ? '关闭导航菜单' : '打开导航菜单');
    if (open) header.classList.remove('is-hidden');
  }
  function closeMenu() {
    if (header && header.classList.contains('is-menu-open')) setMenu(false);
  }

  if (menuBtn) {
    menuBtn.addEventListener('click', function () {
      setMenu(!header.classList.contains('is-menu-open'));
    });
  }
  if (nav) {
    nav.addEventListener('click', function (e) {
      if (e.target.closest('a, button')) closeMenu();
    });
  }
  document.addEventListener('click', function (e) {
    if (!header || !header.classList.contains('is-menu-open')) return;
    if (e.target.closest && e.target.closest('.header')) return;
    closeMenu();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeMenu();
  });
  window.addEventListener('resize', function () {
    if (window.innerWidth > 1024) closeMenu();
  });

  /* 页内锚点跳转：跳转期间保持顶栏可见，避免向下滚动时把顶栏收起 */
  document.querySelectorAll('a[href^="#"]').forEach(function (link) {
    var href = link.getAttribute('href');
    if (!href || href === '#' || !document.querySelector(href)) return;
    link.addEventListener('click', function () {
      lockHideUntil = performance.now() + 1100;
      if (header) header.classList.remove('is-hidden');
    });
  });

  /* ---------- 滚动进场 ---------- */

  var revealItems = Array.prototype.slice.call(document.querySelectorAll('[data-reveal]'));
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-in');
        io.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    revealItems.forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.top < window.innerHeight * 0.92 && r.bottom > 0) {
        el.classList.add('is-in');
      } else {
        io.observe(el);
      }
    });
  } else {
    revealItems.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* ---------- 锚点导航高亮 ---------- */

  var navLinks = Array.prototype.slice.call(document.querySelectorAll('.nav__link[href^="#"]'));
  var sections = navLinks.map(function (link) {
    return document.querySelector(link.getAttribute('href'));
  }).filter(Boolean);

  function setCurrent(id) {
    if (!navLinks || !navLinks.length) return;
    navLinks.forEach(function (link) {
      link.classList.toggle('is-current', id !== '' && link.getAttribute('href') === '#' + id);
    });
  }

  if ('IntersectionObserver' in window && sections.length) {
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) setCurrent(entry.target.id);
      });
    }, { rootMargin: '-40% 0px -55% 0px', threshold: 0 });
    sections.forEach(function (sec) { spy.observe(sec); });
  }

  /* ---------- FAQ：同时只展开一项 ---------- */

  var faqItems = Array.prototype.slice.call(document.querySelectorAll('.faq details'));
  faqItems.forEach(function (item) {
    item.addEventListener('toggle', function () {
      if (!item.open) return;
      faqItems.forEach(function (other) {
        if (other !== item && other.open) other.open = false;
      });
    });
  });

  /* ---------- 年份 ---------- */

  var yearEl = document.querySelector('[data-year]');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());
})();
