(function(){
  var main=document.getElementById('sd-main'),cap=document.getElementById('sd-cap');
  var links=document.querySelectorAll('.sd-thumbs a');
  if(!main||!links.length)return;
  links.forEach(function(a){
    a.addEventListener('click',function(e){
      e.preventDefault();
      main.src=a.getAttribute('href');
      main.alt=a.getAttribute('data-alt')||'';
      main.width=+a.getAttribute('data-w');
      main.height=+a.getAttribute('data-h');
      if(cap)cap.textContent=a.getAttribute('data-cap')||'';
      links.forEach(function(l){l.removeAttribute('aria-current');});
      a.setAttribute('aria-current','true');
    });
  });
})();
