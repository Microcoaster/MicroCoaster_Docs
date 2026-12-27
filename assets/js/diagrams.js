/* Schémas interactifs. Sans dépendance. Chaque schéma est lisible sans ce
   script : il ne fait qu'afficher les commandes et animer les états. */
(function () {
  // Même écriture que le HTML de départ : une espace après chaque virgule, pour que le texte se coupe entre deux mots.
  function json(o) {
    return JSON.stringify(o).replace(/,"/g, ', "');
  }
  'use strict';

  function show(el) {
    if (el) el.hidden = false;
  }
  function each(root, selector, fn) {
    Array.prototype.forEach.call(root.querySelectorAll(selector), fn);
  }

  /* ---------- Schémas à étapes : lift, launch, protocole ---------- */
  function stepper(fig) {
    var count = parseInt(fig.getAttribute('data-steps'), 10);
    var durs = (fig.getAttribute('data-durs') || '').split(',').map(Number);
    var timer = null;
    var playBtn = fig.querySelector('[data-dg-act="play"]');
    var playLabel = playBtn ? playBtn.textContent : '';

    function go(step) {
      fig.setAttribute('data-step', step);
      each(fig, '[data-on]', function (el) {
        el.classList.toggle('on', el.getAttribute('data-on').split(' ').indexOf(String(step)) !== -1);
      });
      each(fig, '.dg-steps li', function (li) {
        var on = li.getAttribute('data-s') === String(step);
        li.classList.toggle('on', on);
        if (on) li.setAttribute('aria-current', 'step');
        else li.removeAttribute('aria-current');
      });
    }
    function current() {
      var n = parseInt(fig.getAttribute('data-step'), 10);
      return isNaN(n) ? -1 : n;
    }
    function stop() {
      if (timer) clearTimeout(timer);
      timer = null;
      if (playBtn) {
        playBtn.textContent = playLabel;
        playBtn.removeAttribute('aria-label');
      }
    }
    function play(step) {
      go(step);
      if (step >= count - 1) return stop();
      timer = setTimeout(function () { play(step + 1); }, durs[step] || 1500);
    }

    fig.addEventListener('click', function (event) {
      var btn = event.target.closest('[data-dg-act], [data-dg-go], .dg-steps li');
      if (!btn || !fig.contains(btn)) return;
      var act = btn.getAttribute('data-dg-act');
      if (act === 'play') {
        if (timer) return stop();
        playBtn.textContent = '■';
        playBtn.setAttribute('aria-label', document.documentElement.lang === 'fr' ? 'Arrêter' : 'Stop');
        return play(0);
      }
      stop();
      if (act === 'next') go(current() >= count - 1 ? 0 : current() + 1);
      else if (act === 'prev') go(current() <= 0 ? count - 1 : current() - 1);
      else if (btn.hasAttribute('data-dg-go')) go(btn.getAttribute('data-dg-go'));
      else go(btn.getAttribute('data-s'));
    });
    go(0);
  }

  /* ---------- Switch Track : ce que fait le firmware 2.0.0 ---------- */
  function switchTrack(fig) {
    var busy = false;
    var pos = 'left';
    function sig(name) { return fig.querySelector('[data-sig="' + name + '"]'); }
    function level(name, value) {
      var el = sig(name);
      el.textContent = value;
      el.classList.toggle('hi', value === 1);
    }
    function buttons(disabled) {
      each(fig, '[data-sw]', function (b) { b.disabled = disabled; });
    }
    function reply(command, status) {
      sig('res').textContent = json({ type: 'command_response', command: command, status: status, position: pos });
      sig('pos').textContent = pos;
    }

    fig.addEventListener('click', function (event) {
      var btn = event.target.closest('[data-sw]');
      if (!btn || busy) return;
      var order = btn.getAttribute('data-sw');
      var command = order === 'get' ? 'get_position' : 'switch_' + order;
      sig('cmd').textContent = json({ type: 'command', data: { command: command } });
      if (order === 'get') return reply(command, 'success');

      // Le firmware ne lit aucun capteur : il lance le vérin 1,1 s dans le
      // sens demandé, même si le tronçon y est déjà, puis annonce la position.
      busy = true;
      buttons(true);
      sig('res').textContent = '…';
      level('in1', order === 'right' ? 1 : 0);
      level('in2', order === 'left' ? 1 : 0);
      sig('phase').textContent = fig.getAttribute('data-l-run');
      fig.setAttribute('data-pos', order);
      setTimeout(function () {
        level('in1', 0);
        level('in2', 0);
        sig('phase').textContent = fig.getAttribute('data-l-coast');
        pos = order;
        fig.setAttribute('data-led', pos);
        reply(command, 'success');
        busy = false;
        buttons(false);
      }, 1100);
    });
  }

  /* ---------- Fumée : la limite de 15 s ---------- */
  function smoke(fig) {
    var range = fig.querySelector('[data-smoke-range]');
    var out = fig.querySelector('[data-smoke-out]');
    function update() {
      var asked = parseInt(range.value, 10);
      var on = Math.min(asked, 15);
      fig.querySelector('[data-smoke-val]').textContent = asked + ' s';
      fig.querySelector('[data-smoke-fill]').setAttribute('width', on * 10);
      fig.querySelector('[data-smoke-over]').setAttribute('width', Math.max(0, asked - 15) * 10);
      out.textContent = out.getAttribute(asked > 15 ? 'data-l-cut' : 'data-l-ok').replace('{n}', asked);
    }
    range.addEventListener('input', update);
    update();
  }

  /* ---------- Bouton Wi-Fi : effet selon la durée d'appui ---------- */
  function wifiButton(fig) {
    var range = fig.querySelector('[data-wifi-range]');
    var out = fig.querySelector('[data-wifi-out]');
    var zones = fig.querySelectorAll('.dg-zone');
    function update() {
      var held = parseFloat(range.value);
      var zone = held >= 5 ? 2 : held >= 2 ? 1 : 0;
      fig.querySelector('[data-wifi-val]').textContent = String(held).replace('.', document.documentElement.lang === 'fr' ? ',' : '.') + ' s';
      fig.querySelector('[data-wifi-cursor]').setAttribute('transform', 'translate(' + (20 + 45 * held) + ' 0)');
      Array.prototype.forEach.call(zones, function (z, i) { z.classList.toggle('on', i === zone); });
      out.textContent = out.getAttribute('data-l-' + zone);
    }
    range.addEventListener('input', update);
    update();
  }

  var kinds = { 'switch': switchTrack, smoke: smoke, 'wifi-button': wifiButton };

  each(document, '.dg', function (fig) {
    var kind = fig.getAttribute('data-dg');
    var start = fig.hasAttribute('data-steps') ? stepper : kinds[kind];
    if (!start) return;
    fig.classList.add('dg-live');
    each(fig, '.dg-ctrl, .dg-field', show);
    start(fig);
  });
})();
