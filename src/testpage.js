/* v2 test page only (build.py --v2test). Not part of the public game. Copyright (c) 2026 LFC Foundry. MIT License (see LICENSE). */
(function () {
  /* bottom of the menu: this device's thread count and memory, and (if the last load died mid-play) where it stopped */
  var top = document.createElement('div'), prev = LfcCorePlan.lastRun.previous();
  top.id = 'testTop'; top.setAttribute('role', 'status');
  top.style.cssText = 'position:fixed;left:0;right:0;bottom:0;z-index:70;padding:.35em .7em;font:700 12px/1.3 system-ui,sans-serif;color:#173f4f;background:rgba(255,247,227,.96);border-top:2px solid #b79a63;pointer-events:none';
  top.textContent = 'Test page v2, tester version {{VERSION}}. ' + cpLine() + (prev ? ' ' + prev : '');
  document.body.appendChild(top);
  new MutationObserver(function () { top.hidden = !gameEl.hidden; }).observe(gameEl, { attributes: true, attributeFilter: ['hidden'] });   /* the line shows on the menu only, never over the play field */
  /* compare the firing effects in play: one button, the choice is remembered */
  var fx = document.createElement('button'); fx.id = 'testFx'; fx.type = 'button';
  fx.style.cssText = 'position:fixed;left:8px;top:24%;z-index:70;padding:.55em .8em;border-radius:12px;border:2px solid #b79a63;font:800 13px/1.2 system-ui,sans-serif;color:#4a2b0f;background:rgba(255,247,227,.96);touch-action:manipulation';
  try { cnFxMode = (+localStorage.getItem('pdTestFx') || 0) % CN_FX.length; } catch (e) {}
  function fxName() { fx.textContent = 'Effect ' + (cnFxMode + 1) + ': ' + CN_FX[cnFxMode] + ' \u25B8'; }
  fxName(); fx.hidden = gameEl.hidden; document.body.appendChild(fx);
  fx.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
  fx.addEventListener('click', function () { cnFxMode = (cnFxMode + 1) % CN_FX.length; fxName(); try { localStorage.setItem('pdTestFx', cnFxMode); } catch (e) {} });
  new MutationObserver(function () { fx.hidden = gameEl.hidden; }).observe(gameEl, { attributes: true, attributeFilter: ['hidden'] });
  LfcCorePlan.lastRun.step('opened the page');
  window.addEventListener('pagehide', function () { LfcCorePlan.lastRun.done(); });
  setInterval(function () { if (S && !S.over && !gameEl.hidden && !document.hidden) LfcCorePlan.lastRun.step('Stage ' + S.stage + (S.inBoss ? ' Champion' : ' wave ' + S.wave) + ', ' + (S.ammo > 999 ? 'unlimited' : S.ammo + ' pineapples left')); }, 2000);   /* before each stretch of play, so a crash names the stage */
  /* full screen as soon as Play or Continue is tapped */
  ['bPlay', 'bCont'].forEach(function (id) { var b = document.getElementById(id); if (b) b.addEventListener('click', function () { try { var d = document.documentElement; if (!document.fullscreenElement && d.requestFullscreen) { var p = d.requestFullscreen(); if (p && p.catch) p.catch(function () {}); } } catch (e) {} }); });
  /* pick up a newer tester version by itself: ask only for version.txt, never in the middle of play */
  function look() {
    if (!gameEl.hidden || document.hidden || location.protocol.indexOf('http') !== 0) return;
    fetch('version.txt', { cache: 'no-store' }).then(function (r) { return r.ok ? r.text() : ''; }).then(function (t) {
      t = t.trim(); if (/^\d{4}\.\d\d\.\d\d\.\d{4}$/.test(t) && t > '{{VERSION}}'.split(' ')[0] && location.search !== '?v=' + t && gameEl.hidden) location.replace(location.pathname + '?v=' + t);
    }).catch(function () {});
  }
  look(); setInterval(look, 30000); document.addEventListener('visibilitychange', look);
}());
