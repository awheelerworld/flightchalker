/* Flight Chalker: app install support. Registers the service worker and offers "Install" on the homepage. */
(function(){
  try{ if('serviceWorker' in navigator) window.addEventListener('load',function(){ navigator.serviceWorker.register('/sw.js').catch(function(){}); }); }catch(e){}
  var standalone=false;
  try{ standalone=(window.matchMedia&&matchMedia('(display-mode: standalone)').matches)||window.navigator.standalone===true; }catch(e){}
  if(standalone)return;
  var path=location.pathname.replace(/\/index\.html$/,'/');
  if(path!=='/')return;                                   // only ever offer the banner on the homepage
  try{ var d=parseInt(localStorage.getItem('fc_pwa_dismiss')||'0',10); if(d&&Date.now()-d<30*864e5)return; }catch(e){}
  var deferred=null,shown=false;
  function hide(remember){ var b=document.getElementById('fc-pwa-bar'); if(b)b.remove(); if(remember){try{localStorage.setItem('fc_pwa_dismiss',String(Date.now()));}catch(e){}} }
  function show(html,onInstall){
    if(shown||document.getElementById('fc-pwa-bar'))return; shown=true;
    var b=document.createElement('div'); b.id='fc-pwa-bar'; b.setAttribute('role','region'); b.setAttribute('aria-label','Install Flight Chalker');
    b.style.cssText='position:fixed;left:0;right:0;bottom:0;z-index:9999;display:flex;gap:.7rem;align-items:center;flex-wrap:wrap;justify-content:center;background:#182018;border-top:1px solid #4a7c59;color:#f1efe4;font:14px/1.4 system-ui,sans-serif;padding:.7rem 1rem calc(.7rem + env(safe-area-inset-bottom,0px))';
    b.innerHTML='<span style="flex:1 1 15rem;min-width:0">'+html+'</span>'
      +(onInstall?'<button id="fc-pwa-go" style="min-height:44px;padding:.4rem 1.1rem;border:0;border-radius:8px;background:#e8c840;color:#141814;font-weight:700;font-size:15px">Install</button>':'')
      +'<button id="fc-pwa-no" style="min-height:44px;padding:.4rem .9rem;border:1px solid #3a4a3a;border-radius:8px;background:none;color:#9aa592;font-size:14px">Not now</button>';
    document.body.appendChild(b);
    document.getElementById('fc-pwa-no').onclick=function(){hide(true);};
    var go=document.getElementById('fc-pwa-go'); if(go)go.onclick=onInstall;
  }
  window.addEventListener('beforeinstallprompt',function(e){
    e.preventDefault(); deferred=e;
    setTimeout(function(){ show('📲 <b>Install Flight Chalker</b> on your phone for one-tap access to scoring and your league.',function(){
      if(!deferred)return; deferred.prompt(); deferred.userChoice.then(function(){deferred=null;hide(false);}); }); },2500);
  });
  window.addEventListener('appinstalled',function(){hide(false);});
  var ua=navigator.userAgent||'', ios=/iphone|ipad|ipod/i.test(ua)&&!/crios|fxios|edgios/i.test(ua);
  if(ios) setTimeout(function(){ show('📲 <b>Add Flight Chalker to your Home Screen:</b> tap the Share button, then “Add to Home Screen”.',null); },4000);
})();
