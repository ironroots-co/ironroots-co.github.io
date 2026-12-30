(function(){
  var d=document,root=d.documentElement;root.classList.add('js');
  var reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var io=('IntersectionObserver' in window)?new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target);}});},{rootMargin:'0px 0px -8% 0px',threshold:.12}):null;
  d.querySelectorAll('.reveal,.kb-tile,.season-media').forEach(function(el){if(io&&!reduce){io.observe(el);}else{el.classList.add('in');}});
  // featured rail: rotate order for returning visitors (#1453)
  var rail=d.getElementById('finds');
  if(rail){
    var findItems=Array.prototype.slice.call(rail.querySelectorAll(':scope > .find'));
    if(findItems.length>1){
      var visitOffset=0;
      try{
        var rawVisit=window.localStorage.getItem('ir_featured_visit');
        visitOffset=rawVisit?parseInt(rawVisit,10)||0:0;
        window.localStorage.setItem('ir_featured_visit',String((visitOffset+1)%findItems.length));
      }catch(_e){visitOffset=0;}
      var shift=visitOffset%findItems.length;
      if(shift>0){
        var frag=d.createDocumentFragment();
        for(var fi=0;fi<shift;fi++){frag.appendChild(findItems[fi]);}
        rail.appendChild(frag);
      }
    }
  }
  // featured rail buttons
  d.querySelectorAll('[data-rail]').forEach(function(b){b.addEventListener('click',function(){if(!rail)return;var c=rail.querySelector('.find');var w=c?c.getBoundingClientRect().width+24:300;rail.scrollBy({left:(b.getAttribute('data-rail')==='next'?1:-1)*w*2,behavior:reduce?'auto':'smooth'});});});
  // reels: play only while visible, never when reduced motion is on
  var vids=d.querySelectorAll('.reel-video');
  if(!reduce&&'IntersectionObserver' in window){
    var vo=new IntersectionObserver(function(es){es.forEach(function(e){var v=e.target;if(e.isIntersecting){v.removeAttribute('controls');v.preload='auto';var p=v.play();if(p&&p.catch)p.catch(function(){v.setAttribute('controls','');});}else{v.pause();}});},{threshold:.35});
    vids.forEach(function(v){vo.observe(v);});
  }
  // nav: show where you are
  var links={};d.querySelectorAll('.nav a[href^="/#"]').forEach(function(a){links[a.getAttribute('href').slice(2)]=a;});
  if('IntersectionObserver' in window){var so=new IntersectionObserver(function(es){es.forEach(function(e){var a=links[e.target.id];if(!a)return;if(e.isIntersecting){Object.keys(links).forEach(function(k){links[k].classList.remove('is-active');links[k].removeAttribute('aria-current');});a.classList.add('is-active');a.setAttribute('aria-current','true');}});},{rootMargin:'-45% 0px -50% 0px'});
  Object.keys(links).forEach(function(id){var s=d.getElementById(id);if(s)so.observe(s);});}

  // mobile navigation drawer toggle
  var hdr=d.querySelector('.top');
  var tog=d.querySelector('.nav-toggle');
  if(hdr&&tog){
    var closeNav=function(){hdr.classList.remove('is-open');tog.setAttribute('aria-expanded','false');tog.textContent='Menu';};
    tog.addEventListener('click',function(){
      var open=hdr.classList.toggle('is-open');
      tog.setAttribute('aria-expanded',open?'true':'false');
      tog.textContent=open?'Close':'Menu';
    });
    d.querySelectorAll('#site-nav a').forEach(function(a){a.addEventListener('click',closeNav);});
    d.addEventListener('keydown',function(e){if(e.key==='Escape'&&hdr.classList.contains('is-open')){closeNav();tog.focus();}});
  }
})();
