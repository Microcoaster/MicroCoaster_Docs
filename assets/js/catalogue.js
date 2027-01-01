/* Catalogue : filtres de l'index et visionneuse des fiches. Sans dépendance.
   Sans JavaScript, les filtres passent par l'adresse et les images s'empilent. */
(function () {
  'use strict';
  document.documentElement.classList.add('js');
  var $$ = function (sel, from) {
    return Array.prototype.slice.call((from || document).querySelectorAll(sel));
  };

  /* Index : filtrage immédiat */
  var form = document.querySelector('[data-pfilter]');
  if (form) {
    var cards = $$('[data-part]');
    var groups = $$('[data-pgroup]');
    var count = document.querySelector('[data-pcount]');
    var noun = document.querySelector('[data-pcount-noun]');
    var empty = document.querySelector('[data-pempty]');
    var reset = document.querySelector('[data-preset]');
    var jumps = $$('[data-pjump]');
    // Sur téléphone, les listes se rangent sous un bouton
    var toggle = form.querySelector('[data-pfilter-toggle]');
    var more = document.getElementById('pfilter-more');
    toggle.addEventListener('click', function () {
      toggle.setAttribute('aria-expanded', String(more.classList.toggle('is-open')));
    });
    var fold = function (s) {
      return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\u2019/g, "'").toLowerCase().replace(/[\s\u2010-\u2015-]+/g, ' ');
    };
    var apply = function () {
      var f = {
        q: fold(form.q.value.trim()),
        edition: form.edition.value,
        group: form.group.value ? form.group.value.split(',') : [],
        type: form.type.value,
        avail: form.avail.value,
      };
      var shown = 0;
      cards.forEach(function (card) {
        var d = card.dataset;
        var ok =
          (!f.edition || d.edition === f.edition) &&
          (!f.group.length || f.group.indexOf(d.group) !== -1) &&
          (!f.type || d.type === f.type) &&
          (!f.avail || d.avail === f.avail) &&
          (!f.q || fold(d.name).indexOf(f.q) !== -1);
        card.hidden = !ok;
        if (ok) shown++;
      });
      groups.forEach(function (g) {
        var n = g.querySelectorAll('[data-part]:not([hidden])').length;
        g.hidden = !n;
        g.querySelector('[data-pgroup-count]').textContent = n;
        jumps.forEach(function (jump) {
          if (jump.dataset.pjump !== g.id) return;
          jump.hidden = !n;
          jump.querySelector('i').textContent = n;
        });
      });
      count.textContent = shown;
      noun.textContent = shown === 1 ? noun.dataset.one : noun.dataset.many;
      empty.hidden = shown > 0;
      var params = [];
      ['edition', 'group', 'type', 'avail', 'q'].forEach(function (k) {
        var v = form[k].value.trim();
        if (v) params.push(k + '=' + (k === 'q' ? encodeURIComponent(v) : v));
      });
      reset.hidden = !params.length;
      // Les filtres ne sont plus ceux de l'entrée du menu : la page reprend son nom
      $$('[data-ptitle]').forEach(function (el) {
        el.textContent = el.dataset.ptitle;
        el.removeAttribute('data-ptitle');
      });
      $$('[data-pintro]').forEach(function (el) {
        el.hidden = true;
      });
      $$('[data-psolo]').forEach(function (el) {
        el.classList.remove('sr-only');
        el.removeAttribute('data-psolo');
      });
      history.replaceState(null, '', location.pathname + (params.length ? '?' + params.join('&') : ''));
    };
    form.addEventListener('input', apply);
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      apply();
    });
    reset.addEventListener('click', function (e) {
      e.preventDefault();
      form.reset();
      ['q', 'edition', 'group', 'type', 'avail'].forEach(function (k) {
        form[k].value = '';
      });
      apply();
    });
  }

  /* Comparatif des kits : une ombre à droite tant qu'il reste des colonnes à faire défiler */
  $$('[data-more-right]').forEach(function (box) {
    var scroller = box.firstElementChild;
    var check = function () {
      box.classList.toggle('has-more', scroller.scrollLeft + scroller.clientWidth < scroller.scrollWidth - 2);
    };
    check();
    scroller.addEventListener('scroll', check, { passive: true });
    if (window.ResizeObserver) new ResizeObserver(check).observe(scroller);
  });

  /* Fiche : passer du dessin à la 3D, ou d'une photo à l'autre */
  $$('[data-pview]').forEach(function (view) {
    var figs = $$('[data-pview-fig]', view);
    var tabs = $$('[data-pview-tab]', view);
    if (figs.length < 2 || !tabs.length) return;
    var show = function (n) {
      figs.forEach(function (fig, i) {
        fig.classList.toggle('is-on', i === n);
      });
      tabs.forEach(function (tab) {
        var on = Number(tab.dataset.pviewTab) === n;
        if (tab.hasAttribute('aria-pressed')) tab.setAttribute('aria-pressed', on);
        else if (on) tab.setAttribute('aria-current', 'true');
        else tab.removeAttribute('aria-current');
      });
    };
    view.classList.add('is-ready');
    show(0);
    tabs.forEach(function (tab) {
      tab.addEventListener('click', function (e) {
        e.preventDefault();
        show(Number(tab.dataset.pviewTab));
      });
    });
  });
})();
