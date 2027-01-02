/* Interactions de la documentation : thème, sommaire (rubriques, filtre, clavier, tiroir sur
   téléphone), copie du code, titre en cours, agrandissement des planches. Aucune dépendance. */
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

  /* ---------- Sommaire ---------- */

  var rail = $('[data-rail]');
  var railNav = $('[data-rail-nav]');
  var filter = $('[data-rail-filter]');
  var toggles = $$('[data-nav-toggle]');
  var narrow = window.matchMedia('(max-width: 900px)');

  /* Rubriques : à l'arrivée, seule celle de la page ouverte est dépliée. Les autres s'ouvrent à la main, le temps de la page. */
  var cats = $$('.cat', rail);
  function setCat(cat, open) {
    cat.classList.toggle('is-open', open);
    $('.cat-head', cat).setAttribute('aria-expanded', String(open));
  }
  cats.forEach(function (cat) {
    $('.cat-head', cat).addEventListener('click', function () {
      setCat(cat, !cat.classList.contains('is-open'));
    });
  });

  /* La page ouverte est amenée dans la partie visible du sommaire, sans faire défiler la page */
  function reveal(el) {
    if (!el || !railNav) return;
    var box = railNav.getBoundingClientRect();
    var r = el.getBoundingClientRect();
    if (r.top < box.top + 12 || r.bottom > box.bottom - 48) railNav.scrollTop += r.top - box.top - box.height / 3;
  }
  if (rail) {
    reveal($('.pg.on', rail));
    requestAnimationFrame(function () {
      rail.classList.add('is-ready');
    });
  }

  /* Filtre : la recherche du sommaire réduit la liste à mesure qu'on tape ; Entrée cherche dans tout le site */
  var fold = function (text) {
    return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  };
  function applyFilter() {
    var words = fold(filter.value).split(/\s+/).filter(Boolean);
    var on = words.length > 0;
    var total = 0;
    rail.classList.toggle('is-filtering', on);
    cats.forEach(function (cat) {
      var title = fold($('.cat-name', cat).textContent);
      var whole = on && words.every(function (w) {
        return title.indexOf(w) >= 0;
      });
      var found = 0;
      $$('[data-rail-page]', cat).forEach(function (li) {
        var text = fold(li.textContent);
        var ok = !on || whole || words.every(function (w) {
          return text.indexOf(w) >= 0;
        });
        li.hidden = !ok;
        if (ok) found++;
      });
      cat.hidden = on && !found;
      total += found;
    });
    $('[data-rail-none]', rail).hidden = !on || total > 0;
  }
  if (filter) {
    // La valeur vient de la page de recherche : on ne filtre que ce qui est tapé ici.
    filter.addEventListener('input', applyFilter);
    filter.addEventListener('keydown', function (event) {
      if (event.key === 'ArrowDown') {
        var first = items()[0];
        if (first) {
          event.preventDefault();
          first.focus();
        }
      }
      if (event.key === 'Escape' && filter.value) {
        event.stopPropagation();
        filter.value = '';
        applyFilter();
      }
    });
  }

  /* Clavier : flèches haut et bas d'une entrée à l'autre, droite et gauche pour déplier et replier */
  function items() {
    return $$('[data-rail-item]', rail).filter(function (el) {
      return el.offsetParent !== null && getComputedStyle(el).visibility !== 'hidden';
    });
  }
  if (railNav) {
    railNav.addEventListener('keydown', function (event) {
      var el = event.target.closest('[data-rail-item]');
      if (!el) return;
      var list = items();
      var i = list.indexOf(el);
      var cat = el.closest('.cat');
      var go = null;
      if (event.key === 'ArrowDown') go = list[i + 1];
      else if (event.key === 'ArrowUp') go = i > 0 ? list[i - 1] : filter;
      else if (event.key === 'Home') go = list[0];
      else if (event.key === 'End') go = list[list.length - 1];
      else if (event.key === 'ArrowRight' && cat && el.classList.contains('cat-head')) {
        if (!cat.classList.contains('is-open')) setCat(cat, true);
        else go = $('.pg', cat);
      } else if (event.key === 'ArrowLeft' && cat) {
        if (el.classList.contains('cat-head')) {
          if (cat.classList.contains('is-open')) setCat(cat, false);
        } else go = $('.cat-head', cat);
      } else return;
      event.preventDefault();
      if (go) {
        go.focus({ preventScroll: true });
        reveal(go);
      }
    });
  }

  /* Téléphone : le sommaire glisse depuis la gauche ; le focus y entre et la page derrière ne répond plus */
  function setNav(open) {
    body.classList.toggle('nav-open', open);
    toggles.forEach(function (el) {
      el.setAttribute('aria-expanded', String(open));
    });
    var veil = $('.rail-veil');
    if (veil) veil.hidden = !open;
    $$('.page, .mbar, .topbar').forEach(function (el) {
      el.inert = open;
    });
    var target = open ? $('.rail-close') : toggles[0];
    if (target) target.focus({ preventScroll: true });
    if (open) reveal($('.pg.on', rail));
  }
  toggles.forEach(function (el) {
    el.addEventListener('click', function () {
      setNav(!body.classList.contains('nav-open'));
    });
  });
  $$('[data-nav-close]').forEach(function (el) {
    el.addEventListener('click', function () {
      setNav(false);
    });
  });
  // Un titre choisi dans le tiroir le referme ; l'écran élargi aussi.
  $$('.pg-toc a', rail).forEach(function (a) {
    a.addEventListener('click', function () {
      if (body.classList.contains('nav-open')) setNav(false);
    });
  });
  narrow.addEventListener('change', function (event) {
    if (!event.matches && body.classList.contains('nav-open')) setNav(false);
  });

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

  /* Un tableau ou un bloc de code qui défile de côté doit pouvoir recevoir le focus, pour défiler au clavier. */
  var scrollers = $$('.table-wrap, .code pre');
  var reach = function () {
    scrollers.forEach(function (box) {
      if (box.scrollWidth > box.clientWidth + 1) box.setAttribute('tabindex', '0');
      else box.removeAttribute('tabindex');
    });
  };
  if (scrollers.length) {
    reach();
    window.addEventListener('resize', reach);
  }

  /* Planches du manuel : agrandies dans une fenêtre */
  var zoomBox = $('[data-zoom-box]');
  if (zoomBox && zoomBox.showModal) {
    // L'image n'existe qu'à partir d'ici : une balise img sans adresse n'est pas du HTML valide.
    var zoomImg = zoomBox.appendChild(document.createElement('img'));
    zoomImg.alt = '';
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

  /* Sommaire : le titre en cours de lecture est marqué */
  var tocLists = $$('[data-toc]').map(function (list) {
    var links = $$('a', list);
    return {
      links: links,
      ids: links.map(function (a) {
        return decodeURIComponent(a.hash.slice(1));
      }),
    };
  });
  if (tocLists.length && 'IntersectionObserver' in window) {
    var heads = $$('main h2[id], main h3[id]');
    var mark = function () {
      var line = topbar.offsetHeight + (narrow.matches ? 48 : 0) + 80;
      tocLists.forEach(function (list) {
        // Chaque liste marque le dernier titre passé parmi ceux qu'elle affiche.
        var current = list.ids[0];
        heads.forEach(function (head) {
          if (list.ids.indexOf(head.id) >= 0 && head.getBoundingClientRect().top < line) current = head.id;
        });
        // En bas de page, les dernières sections sont trop courtes pour atteindre la ligne.
        if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) current = list.ids[list.ids.length - 1];
        list.links.forEach(function (a, i) {
          var on = list.ids[i] === current;
          if (on && !a.classList.contains('on') && !body.classList.contains('nav-open')) reveal(a);
          a.classList.toggle('on', on);
          if (on) a.setAttribute('aria-current', 'location');
          else a.removeAttribute('aria-current');
        });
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

  /* Les figures que le train peut passer : le tableau ne garde que celles dont la descente est assez haute */
  $$('.pfit').forEach(function (box) {
    var wrap = box.nextElementSibling;
    var rows = wrap ? $$('tbody tr', wrap) : [];
    var needs = box.dataset.fit.split(',');
    if (!rows.length || rows.length !== needs.length) return;
    var range = $('input', box);
    var buttons = $$('button', box);
    var before = rows.map(function (row) {
      return row.cells[1].textContent;
    });
    var after = rows.map(function (row) {
      return row.cells[row.cells.length - 1].textContent;
    });
    var see = JSON.parse(box.dataset.see);
    // Les figures d'abord, les circuits du kit sous le tableau.
    var groups = $$('.pfit-kit', box);
    wrap.after.apply(wrap, groups);
    var head = $('thead tr', wrap).lastElementChild;
    var title = head.textContent;
    var show = function (drop) {
      var count = 0;
      // Une figure déjà dans un circuit de ce kit passe toujours : elle y est plus petite que celle de sa page.
      var kit = buttons.filter(function (b) {
        return b.dataset.drop && Number(b.dataset.drop) === drop;
      })[0];
      rows.forEach(function (row, i) {
        var ok = drop === null || (needs[i] !== '' && Number(needs[i]) <= drop);
        var last = row.cells[row.cells.length - 1];
        var where = kit ? (see[kit.textContent] || {})[row.cells[0].firstElementChild.getAttribute('href').split('/').pop()] : null;
        var own = !ok && !!where;
        last.textContent = kit ? (where ? '' : box.dataset.none) : after[i];
        (where || []).forEach(function (w, n) {
          var link = document.createElement('a');
          link.href = w[1];
          link.textContent = w[0];
          last.append(n ? ', ' : '', link);
        });
        row.cells[1].textContent = own ? box.dataset.own : before[i];
        ok = ok || own;
        row.hidden = !ok;
        if (ok) count += 1;
      });
      head.textContent = kit ? box.dataset.where : title;
      groups.forEach(function (group) {
        group.hidden = !kit || group.dataset.kit !== kit.textContent;
      });
      if (drop !== null) range.value = drop;
      $('output', box).textContent = drop === null ? '' : drop + '\u00a0cm';
      $('.pfit-count', box).textContent = drop === null ? box.dataset.all : count === 1 ? box.dataset.one : box.dataset.many.replace('#', count);
      buttons.forEach(function (b) {
        b.setAttribute('aria-pressed', String(b.dataset.drop ? Number(b.dataset.drop) === drop : drop === null));
      });
    };
    buttons.forEach(function (b) {
      b.addEventListener('click', function () {
        if (!b.dataset.drop) range.value = range.max;
        show(b.dataset.drop ? Number(b.dataset.drop) : null);
      });
    });
    range.addEventListener('input', function () {
      show(Number(range.value));
    });
    box.hidden = false;
    show(null);
  });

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

  /* Une boucle animée s'arrête sur l'image en cours, et reprend au même endroit. Ses images sont lues une à une (ImageDecoder) et dessinées
     sur un canevas posé sur l'image. Un navigateur qui ne sait pas le faire garde l'ancien geste : l'image fixe, puis la boucle depuis le début. */
  function near(img, go) { // un peu avant que l'image entre à l'écran
    new IntersectionObserver(function (entries, watch) {
      if (!entries[entries.length - 1].isIntersecting) return;
      watch.disconnect();
      go();
    }, { rootMargin: '250px 0px' }).observe(img);
  }
  function player(img) {
    var canvas = document.createElement('canvas');
    var ctx = null;
    var decoder = null;
    var timer = 0;
    var frame = 0;
    var count = 0;
    var token = 0;
    var paused = false;
    var seen = false;
    var ready = false;
    var asked = false;
    canvas.className = 'loop-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    function next() {
      clearTimeout(timer);
      if (!ready || paused || !seen) return;
      if (img.closest('.scene-live')) { timer = setTimeout(next, 500); return; } // la vue 3D a pris sa place
      var mine = ++token;
      var from = performance.now();
      decoder.decode({ frameIndex: frame }).then(function (result) {
        var picture = result.image;
        var wait = (picture.duration || 50000) / 1000;
        if (mine !== token) return picture.close();
        if (!ctx) {
          canvas.width = picture.displayWidth;
          canvas.height = picture.displayHeight;
          ctx = canvas.getContext('2d');
        }
        ctx.drawImage(picture, 0, 0);
        picture.close();
        if (!canvas.parentNode) img.parentNode.appendChild(canvas);
        frame = (frame + 1) % count;
        timer = setTimeout(next, Math.max(0, wait - (performance.now() - from)));
      }).catch(function () {
        ready = false;
        if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
      });
    }
    function load() {
      if (asked) return;
      asked = true;
      fetch(img.dataset.reel).then(function (r) {
        if (!r.ok) throw new Error(String(r.status));
        return r.arrayBuffer();
      }).then(function (data) {
        decoder = new window.ImageDecoder({ data: data, type: 'image/webp' });
        return Promise.all([decoder.tracks.ready, decoder.completed]);
      }).then(function () {
        count = decoder.tracks.selectedTrack.frameCount;
        ready = count > 1;
        next();
      }).catch(function () {});
    }
    new IntersectionObserver(function (entries) {
      seen = entries[entries.length - 1].isIntersecting;
      if (seen) next();
    }).observe(img);
    near(img, load);
    return {
      able: function () { return ready; },
      set: function (stop) {
        paused = stop;
        token += 1;
        clearTimeout(timer);
        if (!stop) next();
      },
    };
  }
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    $$('[data-loop]').forEach(function (btn) {
      var img = btn.parentNode.querySelector('picture img');
      var moving = img.dataset.reel;
      var still = img.getAttribute('src');
      var stopped = false; // l'ancien geste est en cours
      if (!moving) return;
      var reel = window.ImageDecoder && window.IntersectionObserver ? player(img) : null;
      if (!reel && window.IntersectionObserver) near(img, function () { if (!stopped) img.src = moving; });
      else if (!reel) img.src = moving;
      btn.hidden = false;
      btn.addEventListener('click', function () {
        var stop = btn.classList.toggle('is-off');
        if (reel && reel.able() && !stopped) reel.set(stop);
        else {
          stopped = stop;
          if (reel) reel.set(stop);
          img.src = stop ? still : moving;
        }
        var label = btn.getAttribute('aria-label');
        btn.setAttribute('aria-label', btn.dataset.other);
        btn.dataset.other = label;
      });
    });
  }
})();
