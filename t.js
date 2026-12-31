// CarrierPlus first-party counter. Counts only: no cookies, no IDs, no form values.
// Sends page arrivals and a few tool events to /api/t, which adds 1 to daily totals.
(function () {
  'use strict';
  if (navigator.doNotTrack === '1' || window.doNotTrack === '1') return;
  var ss;
  try { ss = window.sessionStorage; ss.setItem('ce_t', '1'); } catch (e) { ss = null; }

  function send(body) {
    try {
      var data = JSON.stringify(body);
      if (navigator.sendBeacon) {
        navigator.sendBeacon('/api/t', new Blob([data], { type: 'text/plain' }));
      } else {
        fetch('/api/t', { method: 'POST', body: data, keepalive: true, headers: { 'Content-Type': 'text/plain' } });
      }
    } catch (e) { /* counting must never break the page */ }
  }
  // true the first time a key is seen in this tab's session
  function once(key) {
    if (!ss) return true;
    if (ss.getItem('ce_' + key)) return false;
    ss.setItem('ce_' + key, '1');
    return true;
  }
  var path = location.pathname;
  var landing = once('landed');
  if (landing && ss) ss.setItem('ce_lp', path);
  var params = new URLSearchParams(location.search);

  send({
    t: 'view',
    p: path,
    l: landing ? 1 : 0,
    r: landing ? document.referrer : '',
    u: landing ? (params.get('utm_source') || params.get('ref') || '') : ''
  });

  if (/^\/pricing/.test(path) && once('s_pricing')) send({ t: 'event', e: 'session_pricing' });

  function event(name, dim) { send({ t: 'event', e: name, d: dim || '' }); }

  // Factoring tools: count the first edit of each calculator per page load
  var seen = {};
  var TOOL = { fi: 'calc_allin', sif: 'calc_sif', ni: 'calc_ni', fd: 'factor_search' };
  document.addEventListener('input', function (ev) {
    var id = ev.target && ev.target.id;
    if (!id) return;
    var name = TOOL[id.split('-')[0]];
    if (!name || seen[name]) return;
    seen[name] = 1;
    event(name);
    if (name !== 'factor_search' && once('s_calc')) event('session_calc');
  }, true);

  // Checkout buttons (LemonSqueezy), credited to the page this visit landed on
  document.addEventListener('click', function (ev) {
    var a = ev.target && ev.target.closest && ev.target.closest('a[href*="lemonsqueezy.com/checkout"]');
    if (!a) return;
    event('checkout_click', (ss && ss.getItem('ce_lp')) || path);
    if (once('s_checkout')) event('session_checkout');
  }, true);

  // Member app: which sections get opened (once per section per load)
  function wrapShowPage() {
    if (typeof window.showPage !== 'function' || window.showPage.__ce) return;
    var orig = window.showPage, opened = {};
    var wrapped = function (name) {
      if (typeof name === 'string' && !opened[name]) { opened[name] = 1; event('app_page', name); }
      return orig.apply(this, arguments);
    };
    wrapped.__ce = true;
    window.showPage = wrapped;
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wrapShowPage);
  else wrapShowPage();
})();
