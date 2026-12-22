(function(){
var D=window.SITE||{projects:[],apps:[],files:[]};
function el(tag,cls,text){var e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e}
function safeUrl(u){u=String(u||'');return /^(https:\/\/|[a-z0-9_\-\.\/ %]+$)/i.test(u)?u:''}
function slug(n){return (n||'x').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')}
function initials(n){return (n||'?').split(/\s+/).filter(Boolean).slice(0,2).map(function(w){return w[0].toUpperCase()}).join('')}

/* projects */
var pl=document.getElementById('projects-list');
(D.projects||[]).forEach(function(p){
  var a=el('article','project'),top=el('div'),tags=el('div','tags');
  top.appendChild(el('h3',null,p.name));top.appendChild(el('p',null,p.desc));
  (p.tags||[]).forEach(function(t){tags.appendChild(el('span','tag',t))});top.appendChild(tags);a.appendChild(top);
  var ul=el('ul','tree');ul.appendChild(el('li','dir',slug(p.name)+'/'));
  var fs=p.files||[];
  if(!fs.length){ul.appendChild(el('li','dir','└─ (files coming soon)'))}
  fs.forEach(function(f,i){
    var li=el('li');li.appendChild(el('span','dir',i===fs.length-1?'└─':'├─'));
    var l=el('a',null,f.name);var u=safeUrl(f.url);if(u){l.href=u;l.target='_blank';l.rel='noopener'}li.appendChild(l);ul.appendChild(li);
  });
  a.appendChild(ul);pl.appendChild(a);
});
document.getElementById('n-projects').textContent=(D.projects||[]).length+'+';

/* apps */
var al=document.getElementById('apps-list');
(D.apps||[]).forEach(function(p){
  var a=el('article','project app'),top=el('div','app-top');
  top.appendChild(el('div','app-ico',initials(p.name)));
  var h=el('div');h.appendChild(el('h3',null,p.name));top.appendChild(h);a.appendChild(top);
  a.appendChild(el('p',null,p.desc));
  var tags=el('div','tags');tags.appendChild(el('span','tag','Android'));
  if(p.version)tags.appendChild(el('span','tag',p.version));
  if(p.size)tags.appendChild(el('span','tag',p.size));
  a.appendChild(tags);
  var u=safeUrl(p.apk),b;
  if(u){b=el('a','btn','Download APK');b.href=u;b.setAttribute('download','')}
  else{b=el('span','btn off','Coming soon')}
  a.appendChild(b);al.appendChild(a);
});
document.getElementById('n-apps').textContent=(D.apps||[]).length+'+';

/* files */
var fb=document.getElementById('files-body'),files=D.files||[];
if(!files.length){var tr=el('tr'),td=el('td','empty','Files will appear here.');td.colSpan=3;tr.appendChild(td);fb.appendChild(tr)}
files.forEach(function(f){
  var tr=el('tr');tr.appendChild(el('td',null,f.name));tr.appendChild(el('td','num',f.size||''));
  var td=el('td'),l=el('a',null,'Open'),u=safeUrl(f.url);if(u){l.href=u;l.target='_blank';l.rel='noopener'}td.appendChild(l);tr.appendChild(td);fb.appendChild(tr);
});

/* theme */
try{var th=localStorage.getItem('sk-theme');if(th==='light'||th==='dark')document.documentElement.setAttribute('data-theme',th)}catch(e){}
document.getElementById('theme').addEventListener('click',function(){
  var r=document.documentElement,c=r.getAttribute('data-theme');
  if(!c){try{c=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}catch(e){c='dark'}}
  var n=c==='dark'?'light':'dark';r.setAttribute('data-theme',n);try{localStorage.setItem('sk-theme',n)}catch(e){}
});

/* copy email */
document.getElementById('copy').addEventListener('click',function(){
  var b=this,t=document.getElementById('email').textContent;
  function sel(){var r=document.createRange();r.selectNodeContents(document.getElementById('email'));var s=getSelection();s.removeAllRanges();s.addRange(r);b.textContent='Selected'}
  try{navigator.clipboard.writeText(t).then(function(){b.textContent='Copied';setTimeout(function(){b.textContent='Copy email'},1600)},sel)}catch(e){sel()}
});

/* typing headline */
var roles=['Coder','Web Designer','App Developer','APK Creator','Editor'],calm=false,fine=false;
try{calm=matchMedia('(prefers-reduced-motion: reduce)').matches;fine=matchMedia('(pointer: fine)').matches}catch(e){}
var te=document.getElementById('typed');
if(te&&!calm){
  var ri=0,txt=roles[0],del=true;
  setTimeout(function tick(){
    if(del){txt=txt.slice(0,-1);te.textContent=txt;if(!txt){del=false;ri=(ri+1)%roles.length;setTimeout(tick,350);return}setTimeout(tick,45)}
    else{txt=roles[ri].slice(0,txt.length+1);te.textContent=txt;if(txt===roles[ri]){del=true;setTimeout(tick,2200);return}setTimeout(tick,85)}
  },2200);
}
setTimeout(function(){document.body.classList.remove('intro')},2800);

/* 3D tilt and parallax */
if(!calm){
  document.addEventListener('pointermove',function(e){
    if(e.pointerType==='touch')return;
    var c=e.target.closest&&e.target.closest('.skill,.project');if(!c)return;
    var r=c.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;
    c.style.setProperty('--ry',((x-.5)*10).toFixed(2)+'deg');c.style.setProperty('--rx',((.5-y)*8).toFixed(2)+'deg');
    c.style.setProperty('--mx',(x*100).toFixed(1)+'%');c.style.setProperty('--my',(y*100).toFixed(1)+'%');
  });
  document.addEventListener('pointerout',function(e){
    var c=e.target.closest&&e.target.closest('.skill,.project');
    if(c&&!c.contains(e.relatedTarget)){c.style.removeProperty('--rx');c.style.removeProperty('--ry')}
  });
  var tx=0,ty=0,cx=0,cy=0,mouse=false,v=document.querySelector('.visual');
  if(fine)addEventListener('pointermove',function(e){if(e.pointerType==='touch')return;mouse=true;tx=(e.clientX/innerWidth-.5)*2;ty=(e.clientY/innerHeight-.5)*2});
  (function loop(t){
    if(!mouse){tx=Math.sin(t/1600)*.7;ty=Math.cos(t/2100)*.5}
    cx+=(tx-cx)*.08;cy+=(ty-cy)*.08;
    if(v){v.style.setProperty('--px',cx.toFixed(3));v.style.setProperty('--py',cy.toFixed(3))}
    requestAnimationFrame(loop);
  })(0);
}
})();
