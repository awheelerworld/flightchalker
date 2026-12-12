/* Flight Chalker: smart links.
   A link written like <a href="/darts-scorer" data-app="/scorer"> goes to the public page for signed-out visitors
   (so they see what the scorer is), and straight to the app for signed-in players.
   Signed-in is decided by asking the site's own sign-in client (so an expired or stale saved login counts as signed out). */
(function(){
  function swap(){
    var a=document.querySelectorAll('a[data-app]');
    for(var i=0;i<a.length;i++)a[i].setAttribute('href',a[i].getAttribute('data-app'));
  }
  async function check(){
    try{
      if(typeof fcClient==='function'){
        var gs=await fcClient().auth.getSession();
        return !!(gs&&gs.data&&gs.data.session&&gs.data.session.user);
      }
    }catch(e){return false;}
    return false;            // pages without the sign-in client keep the public links
  }
  function run(){ check().then(function(ok){ if(ok)swap(); }); }
  if(document.readyState==='complete')run();else window.addEventListener('load',run);
})();
