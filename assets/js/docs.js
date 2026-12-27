/* Interactions de la documentation : thème, menu mobile, recherche, copie du
   code, sommaire actif, agrandissement des planches. Aucune dépendance. */
(function () {
  'use strict';

  var body = document.body;
  var $ = function (sel, from) {
    return (from || document).querySelector(sel);
  };
  var $$ = function (sel, from) {
    return Array.prototype.slice.call((from || document).querySelectorAll(sel));
  };

  /* Thème */
  $$('[data-theme-toggle]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
      document.documentElement.dataset.theme = next;
      try {
        localStorage.setItem('theme', next);
      } catch (e) {
        /* tant pis : le choix ne sera pas retenu */
      }
    });
  });

  document.addEventListener('keydown', function (event) {
    if (event.key !== 'Escape') return;
    if (body.classList.contains('nav-open')) {
      setNav(false);
    }
    $$('details[data-menu][open]').forEach(function (menu) {
      menu.open = false;
      if (menu.contains(document.activeElement)) $('summary', menu).focus();
    });
  });
  /* Menus <details> : fermés au clic ailleurs et à Échap */
  document.addEventListener('click', function (event) {
    $$('details[data-menu][open]').forEach(function (menu) {
      if (!menu.contains(event.target)) menu.open = false;
    });
  });

  /* Barre du haut : ombre dès qu'on défile, et hauteur réelle pour caler les colonnes collantes */
  var topbar = $('.topbar');
  if (topbar) {
    var setBar = function () {
      // Arrondie vers le bas : sur un écran à densité fractionnaire, une fente laisserait passer le texte sous la barre.
      document.documentElement.style.setProperty('--bar', Math.floor(topbar.getBoundingClientRect().height) + 'px');
    };
    setBar();
    if (window.ResizeObserver) new ResizeObserver(setBar).observe(topbar);
    var onScroll = function () {
      topbar.classList.toggle('is-scrolled', window.scrollY > 8);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  /* Navigation latérale sur mobile : le focus entre dans le tiroir, et la page derrière ne répond plus */
  var toggle = $('[data-nav-toggle]');
  function setNav(open) {
    body.classList.toggle('nav-open', open);
    if (toggle) toggle.setAttribute('aria-expanded', String(open));
    var veil = $('.side-veil');
    if (veil) veil.hidden = !open;
    $$('main, .footer').forEach(function (el) {
      el.inert = open;
    });
    var target = open ? $('.side-close') : toggle;
    if (target) target.focus({ preventScroll: true });
  }
  if (toggle) {
    // Écran élargi, tiroir ouvert : la colonne redevient normale et la page répond de nouveau.
    window.matchMedia('(min-width: 901px)').addEventListener('change', function (event) {
      if (event.matches && body.classList.contains('nav-open')) setNav(false);
    });
    toggle.addEventListener('click', function () {
      setNav(!body.classList.contains('nav-open'));
    });
    $$('[data-nav-close]').forEach(function (el) {
      el.addEventListener('click', function () {
        setNav(false);
      });
    });
  }
  // La page active reste visible dans la colonne, sans faire défiler la page.
  var side = $('[data-side]');
  var active = side && $('a.on', side);
  if (active && active.offsetTop + active.offsetHeight > side.clientHeight - 48) {
    // La colonne s'ouvre sur un début de rubrique : le plus proche qui garde la page active vers le milieu.
    var middle = active.offsetTop - side.clientHeight / 2;
    var end = side.scrollHeight - side.clientHeight;
    var starts = $$('.side-group', side)
      .map(function (group) {
        return group.offsetTop - 24;
      })
      .filter(function (y) {
        return y <= end && y <= active.offsetTop - 24 && y + side.clientHeight >= active.offsetTop + active.offsetHeight + 24;
      })
      .sort(function (a, b) {
        return Math.abs(a - middle) - Math.abs(b - middle);
      });
    side.scrollTop = starts.length ? starts[0] : middle;
  }

  /* Copie des blocs de code */
  $$('[data-copy]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var code = $('pre', btn.closest('.code'));
      if (!code || !navigator.clipboard) return;
      navigator.clipboard.writeText(code.textContent).then(function () {
        var label = $('span', btn);
        label.textContent = body.dataset.tCopied;
        setTimeout(function () {
          label.textContent = body.dataset.tCopy;
        }, 1600);
      }, function () {
        /* Presse-papiers refusé : le texte reste sélectionnable à la main, rien d'autre à faire. */
      });
    });
  });

  /* Planches du manuel : agrandies dans une fenêtre */
  var zoomBox = $('[data-zoom-box]');
  if (zoomBox && zoomBox.showModal) {
    var zoomImg = $('img', zoomBox);
    var closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'zoom-close';
    closeBtn.setAttribute('aria-label', body.dataset.tClose);
    // Icône « x » de Lucide
    closeBtn.innerHTML =
      '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>';
    zoomBox.appendChild(closeBtn);
    // Sur téléphone, l'image dépasse l'écran : on l'ouvre centrée, et un toucher la fait défiler au lieu de la fermer.
    var center = function () {
      zoomBox.scrollLeft = (zoomBox.scrollWidth - zoomBox.clientWidth) / 2;
      zoomBox.scrollTop = (zoomBox.scrollHeight - zoomBox.clientHeight) / 2;
    };
    zoomImg.addEventListener('load', center);
    $$('[data-zoom]').forEach(function (link) {
      link.addEventListener('click', function (event) {
        event.preventDefault();
        var thumb = $('img', link);
        zoomImg.src = link.href;
        zoomImg.alt = thumb ? thumb.alt : '';
        zoomBox.setAttribute('aria-label', zoomImg.alt || link.getAttribute('aria-label') || '');
        zoomBox.showModal();
        center();
      });
    });
    zoomBox.addEventListener('click', function (event) {
      if (event.target === zoomImg && window.innerWidth <= 900) return;
      zoomBox.close();
    });
  }

  /* Sommaire de la barre collante : refermé dès qu'on a choisi un titre */
  $$('.doctoc a').forEach(function (a) {
    a.addEventListener('click', function () {
      a.closest('details').open = false;
    });
  });

  /* Sommaire : le titre en cours de lecture est marqué */
  var tocLinks = $$('[data-toc] a');
  if (tocLinks.length && 'IntersectionObserver' in window) {
    var heads = $$('.prose h2[id], .prose h3[id]');
    var mark = function () {
      var current = heads[0];
      for (var i = 0; i < heads.length; i++) {
        if (heads[i].getBoundingClientRect().top < topbar.offsetHeight + 80) current = heads[i];
      }
      tocLinks.forEach(function (a) {
        var on = Boolean(current) && decodeURIComponent(a.hash.slice(1)) === current.id;
        a.classList.toggle('on', on);
        if (on) a.setAttribute('aria-current', 'location');
        else a.removeAttribute('aria-current');
      });
    };
    var ticking = false;
    window.addEventListener(
      'scroll',
      function () {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(function () {
          mark();
          ticking = false;
        });
      },
      { passive: true }
    );
    mark();
  }

  /* Comme sur le forum : « / » place le curseur dans la recherche de la barre */
  document.addEventListener('keydown', function (event) {
    var typing = /^(INPUT|TEXTAREA|SELECT)$/.test(event.target.tagName) || event.target.isContentEditable;
    if (event.key !== '/' || typing || event.ctrlKey || event.metaKey) return;
    var field = $('.searchbox input');
    if (!field) return;
    event.preventDefault();
    if (field.offsetParent) field.focus();
    else location.href = field.form.action;
  });
})();
