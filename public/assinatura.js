/*!
 * Assinatura <vv/> · Victor Venuto
 * Cole antes de </body> no site do cliente:
 *   <script src="https://SEU-PORTFOLIO/assinatura.js" defer></script>
 * Opções (atributos no próprio <script>):
 *   data-position = "bottom-right" (padrão) | "bottom-left" | "top-right" | "top-left"
 *   data-theme    = "dark" (padrão) | "light"
 *   data-href     = outro endereço de destino (padrão: o portfólio de onde este arquivo vem)
 */
(function () {
  var s = document.currentScript;
  if (!s || window.__vvAssinatura) return;
  window.__vvAssinatura = true;

  var d = s.dataset || {};
  var origin;
  try { origin = new URL(s.src, location.href).origin; } catch (e) { origin = ''; }
  var href = d.href || (origin + '/?ref=' + encodeURIComponent(location.hostname || 'site'));
  var pos = /^(top|bottom)-(left|right)$/.test(d.position || '') ? d.position : 'bottom-right';
  var light = d.theme === 'light';
  var v = pos.split('-');

  var start = function () {
    var host = document.createElement('div');
    host.setAttribute('data-vv-assinatura', '');
    host.style.cssText = 'position:fixed;z-index:2147483000;' + v[0] + ':max(14px,env(safe-area-inset-' + v[0] + '));' + v[1] + ':max(14px,env(safe-area-inset-' + v[1] + '));';
    var root = host.attachShadow ? host.attachShadow({ mode: 'closed' }) : host;

    var ink = light ? '#0d1626' : '#ffffff';
    var acc = light ? '#2f63d8' : '#6f9bff';
    var bg = light ? 'rgba(255,255,255,.82)' : 'rgba(11,17,32,.82)';
    var edge = light ? 'rgba(13,22,38,.12)' : 'rgba(156,193,255,.32)';
    var txt = light ? '#3d4757' : '#c9d6ee';
    var rtl = v[1] === 'left' ? 'row' : 'row-reverse';

    root.innerHTML =
      '<style>' +
      ':host,*{box-sizing:border-box}' +
      'a{display:flex;flex-direction:' + rtl + ';align-items:center;gap:0;height:34px;padding:0 10px;border-radius:999px;text-decoration:none;' +
      'background:' + bg + ';border:1px solid ' + edge + ';backdrop-filter:blur(12px) saturate(1.6);-webkit-backdrop-filter:blur(12px) saturate(1.6);' +
      'box-shadow:0 6px 20px -8px rgba(0,0,0,.45),inset 0 1px 0 rgba(255,255,255,' + (light ? '.9' : '.12') + ');' +
      'font:600 12px/1 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:' + txt + ';opacity:.82;transition:opacity .25s,gap .3s,transform .25s;-webkit-tap-highlight-color:transparent}' +
      'a:hover,a:focus-visible{opacity:1;gap:8px;transform:translateY(-1px)}' +
      'a:focus-visible{outline:2px solid ' + acc + ';outline-offset:3px}' +
      'svg{display:block;width:40px;height:16px;flex:none}' +
      'span{max-width:0;overflow:hidden;white-space:nowrap;transition:max-width .35s ease}' +
      'a:hover span,a:focus-visible span{max-width:170px}' +
      '@media print{a{display:none}}' +
      '</style>' +
      '<a target="_blank" rel="noopener" aria-label="Site feito por Victor Venuto, ver portfólio">' +
      '<svg viewBox="0 0 102 40" aria-hidden="true" fill="none" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M14 8 L4 20 L14 32" stroke="' + acc + '"/>' +
      '<path d="M22 12 L30 30 L38 12 M42 12 L50 30 L58 12" stroke="' + ink + '"/>' +
      '<path d="M70 32 L80 8" stroke="' + acc + '"/>' +
      '<path d="M88 8 L98 20 L88 32" stroke="' + acc + '"/>' +
      '</svg><span>feito por Victor Venuto</span></a>';
    root.querySelector('a').setAttribute('href', href);
    document.body.appendChild(host);
  };

  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();
