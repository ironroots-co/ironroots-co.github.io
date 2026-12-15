(function(){
  var main=document.getElementById('tk-main'),cap=document.getElementById('tk-cap');
  var links=document.querySelectorAll('.tk-thumbs a');
  if(!main||!links.length)return;
  links.forEach(function(a){
    a.addEventListener('click',function(e){
      e.preventDefault();
      main.src=a.getAttribute('href');
      main.alt=a.getAttribute('data-alt')||'';
      if(cap)cap.textContent=a.getAttribute('data-cap')||'';
      links.forEach(function(l){l.removeAttribute('aria-current');});
      a.setAttribute('aria-current','true');
    });
  });
})();
