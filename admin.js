/* Admin panel for the GitHub Pages site.
   It edits data.js and uploads files straight into this repository through the GitHub API.
   Only someone who has the owner's GitHub token can save anything. */
(function(){
var OWNER='fazalkarimkarim07-stack',REPO='fazalkarimkarim07-stack.github.io',host=location.hostname;
if(/\.github\.io$/i.test(host)){OWNER=host.split('.')[0];REPO=host}
var API='https://api.github.com/repos/'+OWNER+'/'+REPO;
var token='',DATA=null,SHA=null,ov=null,authed=false,show='',busy='',msg='',isErr=false,armed='',keyBlob=null,useToken=false;
try{token=localStorage.getItem('sk-gh')||sessionStorage.getItem('sk-gh')||''}catch(e){}

function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function enc(s){return btoa(unescape(encodeURIComponent(s)))}
function dec(s){return decodeURIComponent(escape(atob(String(s).replace(/\s/g,''))))}
function fmt(n){if(!n)return '';if(n<1024)return n+' B';if(n<1048576)return Math.round(n/1024)+' KB';return (n/1048576).toFixed(1)+' MB'}
function uid(){return Math.random().toString(36).slice(2,8)}
function safeName(n){return String(n||'file').replace(/[^A-Za-z0-9._-]+/g,'-').replace(/^-+/,'')||'file'}
function fileB64(f){return new Promise(function(res,rej){var r=new FileReader();r.onload=function(){res(String(r.result).split(',')[1]||'')};r.onerror=function(){rej(new Error('Could not read the file.'))};r.readAsDataURL(f)})}

/* admin password: the GitHub token is stored encrypted (AES-GCM) in admin-key.json */
function b64e(u){var s='',c=32768;for(var i=0;i<u.length;i+=c)s+=String.fromCharCode.apply(null,u.subarray(i,i+c));return btoa(s)}
function b64d(s){var r=atob(s),u=new Uint8Array(r.length);for(var i=0;i<r.length;i++)u[i]=r.charCodeAt(i);return u}
async function dkey(pw,salt){var b=await crypto.subtle.importKey('raw',new TextEncoder().encode(pw),'PBKDF2',false,['deriveKey']);return crypto.subtle.deriveKey({name:'PBKDF2',salt:salt,iterations:200000,hash:'SHA-256'},b,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])}
async function encBlob(text,pw){var salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12));var k=await dkey(pw,salt);var d=await crypto.subtle.encrypt({name:'AES-GCM',iv:iv},k,new TextEncoder().encode(text));return {s:b64e(salt),i:b64e(iv),d:b64e(new Uint8Array(d))}}
async function decBlob(b,pw){var k=await dkey(pw,b64d(b.s));var o=await crypto.subtle.decrypt({name:'AES-GCM',iv:b64d(b.i)},k,b64d(b.d));return new TextDecoder().decode(o)}
async function loadKey(){try{var r=await fetch('admin-key.json?t='+Date.now(),{cache:'no-store'});if(r.ok){var j=await r.json();if(j&&j.d)keyBlob=j}}catch(e){}}

async function gh(path,method,body){
  var h={'Accept':'application/vnd.github+json','Authorization':'Bearer '+token};
  if(body)h['Content-Type']='application/json';
  var r=await fetch(API+path,{method:method||'GET',headers:h,body:body?JSON.stringify(body):undefined,cache:'no-store'});
  var j=null;try{j=await r.json()}catch(e){}
  if(!r.ok){
    var m=(j&&j.message)||('GitHub error '+r.status);
    if(r.status===401)m='The token is not valid. Create a new one and try again.';
    var er=new Error(m);er.status=r.status;throw er;
  }
  return j;
}
async function pathSha(path){
  try{return (await gh('/contents/'+encodeURI(path))).sha}catch(e){if(e.status===404)return null;throw e}
}
async function putFile(path,b64,message){
  var sha=await pathSha(path),body={message:message,content:b64};
  if(sha)body.sha=sha;
  await gh('/contents/'+encodeURI(path),'PUT',body);
}
async function delRepoFile(path){
  if(!path||/^https?:/i.test(path))return;
  try{var sha=await pathSha(path);if(sha)await gh('/contents/'+encodeURI(path),'DELETE',{message:'Delete '+path,sha:sha})}catch(e){}
}
async function loadData(){
  var j=await gh('/contents/data.js?t='+Date.now());
  SHA=j.sha;
  DATA=new Function('var window={};'+dec(j.content)+';return window.SITE;')()||{};
  DATA.projects=DATA.projects||[];DATA.apps=DATA.apps||[];DATA.files=DATA.files||[];
}
async function saveData(message){
  var text='/* Salman Karim website data. Edited from the admin panel. */\nwindow.SITE = '+JSON.stringify(DATA,null,2)+';\n';
  try{
    var r=await gh('/contents/data.js','PUT',{message:message,content:enc(text),sha:SHA});
    SHA=r.content.sha;
  }catch(e){
    if(e.status===409||e.status===422){try{await loadData()}catch(x){}throw new Error('The data changed in the meantime. Please try again.')}
    throw e;
  }
}
async function connect(){
  var j=await gh('');
  if(!(j.permissions&&j.permissions.push))throw new Error('This token cannot write to the repository. Give it "Contents: Read and write" for this repository.');
  await loadData();authed=true;
}

/* ---------- panel ---------- */
function css(){
  if(document.getElementById('adm-css'))return;
  var s=document.createElement('style');s.id='adm-css';
  s.textContent='.adminp{max-width:640px}.adminp h4{margin:20px 0 8px;font-family:var(--display);font-size:1.05rem}.adminp .item{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px 12px;padding:9px 12px;border:1px solid var(--line);border-radius:10px;margin-bottom:6px;font-size:.88rem;background:var(--surface2)}.adminp .item span.t{min-width:0;overflow-wrap:anywhere}.adminp .item .row{gap:6px}.adminp .sub{color:var(--muted);font-size:.8rem}.adminp form{display:flex;flex-direction:column;gap:10px;padding:14px;border:1px dashed var(--c2);border-radius:12px;margin:8px 0}.adminp label{display:flex;flex-direction:column;gap:5px;font-size:.84rem;color:var(--muted)}.adminp select{font:inherit;padding:10px 12px;border-radius:10px;border:1px solid var(--line);background:var(--surface2);color:var(--ink)}.adminp ol{margin:6px 0 0;padding-left:20px;color:var(--muted);font-size:.86rem;line-height:1.7}.adminp .busy{padding:14px;border:1px solid var(--c2);border-radius:12px;text-align:center;color:var(--muted)}';
  document.head.appendChild(s);
}
function itemBtn(a,id,label,danger){
  var key=a+':'+id,sure=danger&&armed===key;
  return '<button type="button" class="mini'+(danger?' danger':'')+'" data-a="'+a+'" data-i="'+esc(id)+'">'+(sure?'Tap again to confirm':label)+'</button>';
}
function render(){
  if(!ov)return;
  var h='<div class="modal adminp"><div class="row" style="justify-content:space-between"><h3>Admin panel</h3><span class="row">'+(authed?'<button type="button" class="mini" data-a="logout">Log out</button>':'')+'<button type="button" class="mini" data-a="close">Close</button></span></div>';
  if(busy){
    h+='<div class="busy">'+esc(busy)+'... please wait. Large files can take a minute.</div>';
  }else if(!authed&&keyBlob&&!useToken){
    h+='<form data-f="pwlogin" autocomplete="off"><p class="sub">Enter your admin password.</p><label>Admin password<input id="a_pw" type="password" autocomplete="current-password"></label><button class="btn" type="submit">Unlock admin</button></form><button type="button" class="mini" data-a="usetoken">Use GitHub token instead</button>';
  }else if(!authed){
    h+='<form data-f="login" autocomplete="off"><p class="sub">Enter your GitHub token to unlock the admin panel. Without it, nobody can change anything.</p>'
      +'<label>GitHub token<input id="a_token" type="password" autocomplete="off" placeholder="github_pat_..."></label>'
      +'<label style="flex-direction:row;align-items:center;gap:8px"><input id="a_rem" type="checkbox" style="width:auto"> Remember on this phone</label>'
      +'<button class="btn" type="submit">Connect</button>'+(keyBlob?'<button type="button" class="mini" data-a="usepw">Use my admin password instead</button>':'')+'</form>'
      +'<details><summary class="sub" style="cursor:pointer">How do I get a token?</summary><ol><li>Open github.com/settings/personal-access-tokens/new</li><li>Name: <b>website admin</b>. Expiration: 1 year.</li><li>Repository access: <b>Only select repositories</b>, then pick <b>'+esc(REPO)+'</b>.</li><li>Permissions: <b>Contents</b> = Read and write.</li><li>Generate token, copy it, paste it above.</li></ol></details>';
  }else{
    h+='<p class="sub">Every change is saved to GitHub right away and goes live in about 1 minute.</p>';
    /* apps */
    h+='<h4>Apps</h4>';
    DATA.apps.forEach(function(a,i){
      h+='<div class="item"><span class="t"><b>'+esc(a.name)+'</b><br><span class="sub">'+(a.apk?esc(a.apk)+(a.size?' · '+esc(a.size):''):'No APK yet (shows Coming soon)')+'</span></span><span class="row">'+itemBtn('apk',String(i),a.apk?'Replace APK':'Add APK')+itemBtn('del-app',String(i),'Delete',true)+'</span></div>';
      if(show==='apk:'+i)h+='<form data-f="apk" data-i="'+i+'"><label>APK file<input id="a_file" type="file" accept=".apk,application/vnd.android.package-archive"></label><label>Version (optional)<input id="a_ver" type="text" value="'+esc(a.version||'')+'" placeholder="v1.0"></label><div class="row"><button class="btn" type="submit">Upload APK</button><button class="mini" type="button" data-a="cancel">Cancel</button></div></form>';
    });
    if(show==='app')h+='<form data-f="app"><label>App name<input id="a_name" type="text"></label><label>Short description<textarea id="a_desc" rows="3"></textarea></label><label>Version (optional)<input id="a_ver" type="text" placeholder="v1.0"></label><label>APK file (optional, can be added later)<input id="a_file" type="file" accept=".apk,application/vnd.android.package-archive"></label><div class="row"><button class="btn" type="submit">Add app</button><button class="mini" type="button" data-a="cancel">Cancel</button></div></form>';
    else h+='<button type="button" class="mini" data-a="show-app">+ Add app</button>';
    /* projects */
    h+='<h4>Projects</h4>';
    DATA.projects.forEach(function(p,i){
      h+='<div class="item"><span class="t"><b>'+esc(p.name)+'</b><br><span class="sub">'+((p.files||[]).length)+' file(s)</span></span><span class="row">'+itemBtn('del-project',String(i),'Delete',true)+'</span></div>';
      (p.files||[]).forEach(function(f,k){
        h+='<div class="item" style="margin-left:18px"><span class="t">'+esc(f.name)+'</span><span class="row">'+itemBtn('del-pfile',i+'|'+k,'Delete',true)+'</span></div>';
      });
    });
    if(show==='project')h+='<form data-f="project"><label>Project name<input id="a_name" type="text"></label><label>Short description<textarea id="a_desc" rows="3"></textarea></label><label>Tags, separated by commas<input id="a_tags" type="text"></label><div class="row"><button class="btn" type="submit">Add project</button><button class="mini" type="button" data-a="cancel">Cancel</button></div></form>';
    else h+='<button type="button" class="mini" data-a="show-project">+ Add project</button> ';
    if(show==='pfile'){
      h+='<form data-f="pfile"><label>Project<select id="a_proj">'+DATA.projects.map(function(p,i){return '<option value="'+i+'">'+esc(p.name)+'</option>'}).join('')+'</select></label><label>File<input id="a_file" type="file"></label><div class="row"><button class="btn" type="submit">Upload file</button><button class="mini" type="button" data-a="cancel">Cancel</button></div></form>';
    }else if(DATA.projects.length)h+='<button type="button" class="mini" data-a="show-pfile">+ Add file to a project</button>';
    /* admin password */
    h+='<h4>Admin password</h4>';
    if(show==='pw')h+='<form data-f="setpw"><p class="sub">Choose a strong password (10 or more characters, letters and numbers). Next time you only need this password, not the token.</p><label>New password<input id="a_pw1" type="password" autocomplete="new-password"></label><label>Repeat password<input id="a_pw2" type="password" autocomplete="new-password"></label><div class="row"><button class="btn" type="submit">Save password</button><button class="mini" type="button" data-a="cancel">Cancel</button></div></form>';
    else h+='<p class="sub">'+(keyBlob?'Password login is on.':'Not set yet. Set one so you do not need the token every time.')+'</p><button type="button" class="mini" data-a="show-pw">'+(keyBlob?'Change admin password':'Set admin password')+'</button>';
    /* public files */
    h+='<h4>Public files</h4>';
    DATA.files.forEach(function(f,i){
      h+='<div class="item"><span class="t">'+esc(f.name)+(f.size?' <span class="sub">· '+esc(f.size)+'</span>':'')+'</span><span class="row">'+itemBtn('del-file',String(i),'Delete',true)+'</span></div>';
    });
    if(show==='file')h+='<form data-f="file"><label>File<input id="a_file" type="file"></label><div class="row"><button class="btn" type="submit">Upload file</button><button class="mini" type="button" data-a="cancel">Cancel</button></div></form>';
    else h+='<button type="button" class="mini" data-a="show-file">+ Add file</button>';
  }
  if(msg)h+='<div class="msg'+(isErr?' err':'')+'" role="status" style="margin-top:12px">'+esc(msg)+'</div>';
  ov.innerHTML=h+'</div>';
}
async function run(label,fn){
  busy=label;msg='';isErr=false;armed='';render();
  try{await fn();show='';if(!msg)msg='Done. The change goes live in about 1 minute.'}
  catch(e){msg=e&&e.message||'Something went wrong.';isErr=true}
  busy='';render();
}
function val(id){var e=ov.querySelector('#'+id);return e?e.value.trim():''}
function pick(id){var e=ov.querySelector('#'+id);return e&&e.files&&e.files[0]}

async function onClick(e){
  if(e.target===ov){close();return}
  var b=e.target.closest('[data-a]');if(!b)return;
  var a=b.dataset.a,i=b.dataset.i;
  if(a==='close')return close();
  if(a==='logout'){token='';authed=false;DATA=null;try{localStorage.removeItem('sk-gh');sessionStorage.removeItem('sk-gh')}catch(x){}msg='';return render()}
  if(a==='cancel'){show='';return render()}
  if(a==='usetoken'){useToken=true;msg='';return render()}
  if(a==='usepw'){useToken=false;msg='';return render()}
  if(a==='show-app'||a==='show-project'||a==='show-pfile'||a==='show-file'||a==='show-pw'){show=a.slice(5);msg='';return render()}
  if(a==='apk'){show='apk:'+i;msg='';return render()}
  if(/^del-/.test(a)){
    var key=a+':'+i;if(armed!==key){armed=key;return render()}armed='';
    if(a==='del-app')return run('Deleting',async function(){var x=DATA.apps[+i];DATA.apps.splice(+i,1);await saveData('Delete app '+x.name);await delRepoFile(x.apk)});
    if(a==='del-project')return run('Deleting',async function(){var x=DATA.projects[+i];DATA.projects.splice(+i,1);await saveData('Delete project '+x.name);for(var k=0;k<(x.files||[]).length;k++)await delRepoFile(x.files[k].url)});
    if(a==='del-pfile')return run('Deleting',async function(){var p=i.split('|'),pr=DATA.projects[+p[0]],f=pr.files[+p[1]];pr.files.splice(+p[1],1);await saveData('Delete file '+f.name);await delRepoFile(f.url)});
    if(a==='del-file')return run('Deleting',async function(){var f=DATA.files[+i];DATA.files.splice(+i,1);await saveData('Delete file '+f.name);await delRepoFile(f.url)});
  }
}
function onSubmit(e){
  var f=e.target.closest('form[data-f]');if(!f)return;e.preventDefault();
  var t=f.dataset.f;
  if(t==='login'){
    var tk=val('a_token');if(!tk){msg='Paste your token first.';isErr=true;return render()}
    var rem=ov.querySelector('#a_rem').checked;token=tk;
    return run('Connecting',async function(){
      try{await connect()}catch(x){token='';authed=false;throw x}
      try{(rem?localStorage:sessionStorage).setItem('sk-gh',token)}catch(x){}
      msg=' ';
    }).then(function(){if(msg.trim()==='')msg=''});
  }
  if(t==='pwlogin'){
    var pw=val('a_pw');if(!pw){msg='Enter your password.';isErr=true;return render()}
    return run('Unlocking',async function(){
      var tk;try{tk=await decBlob(keyBlob,pw)}catch(x){throw new Error('Wrong password.')}
      token=tk;
      try{await connect()}catch(x){token='';authed=false;throw x}
      try{sessionStorage.setItem('sk-gh',token)}catch(x){}
      msg=' ';
    }).then(function(){if(msg.trim()==='')msg=''});
  }
  if(t==='setpw'){
    var p1=val('a_pw1'),p2=val('a_pw2');
    if(p1.length<10){msg='Use at least 10 characters (mix letters and numbers).';isErr=true;return render()}
    if(p1!==p2){msg='The two passwords do not match.';isErr=true;return render()}
    return run('Saving password',async function(){
      var blob=await encBlob(token,p1);
      await putFile('admin-key.json',enc(JSON.stringify(blob)),'Set admin password');
      keyBlob=blob;
    });
  }
  if(t==='app'){
    var name=val('a_name'),file=pick('a_file');
    if(!name){msg='Give the app a name.';isErr=true;return render()}
    var desc=val('a_desc'),ver=val('a_ver');
    return run('Adding app',async function(){
      var apk='',size='';
      if(file){apk='apps/'+safeName(file.name);size=fmt(file.size);await putFile(apk,await fileB64(file),'Add APK '+file.name)}
      DATA.apps.push({name:name,desc:desc,version:ver,size:size,apk:apk});
      await saveData('Add app '+name);
    });
  }
  if(t==='apk'){
    var ix=+f.dataset.i,file2=pick('a_file'),ver2=val('a_ver');
    if(!file2){msg='Choose the APK file.';isErr=true;return render()}
    return run('Uploading APK',async function(){
      var path='apps/'+safeName(file2.name),old=DATA.apps[ix].apk;
      await putFile(path,await fileB64(file2),'Add APK '+file2.name);
      DATA.apps[ix].apk=path;DATA.apps[ix].size=fmt(file2.size);if(ver2)DATA.apps[ix].version=ver2;
      await saveData('Update APK for '+DATA.apps[ix].name);
      if(old&&old!==path)await delRepoFile(old);
    });
  }
  if(t==='project'){
    var pn=val('a_name');if(!pn){msg='Give the project a name.';isErr=true;return render()}
    var pd=val('a_desc'),tags=val('a_tags').split(',').map(function(x){return x.trim()}).filter(Boolean);
    return run('Adding project',async function(){DATA.projects.push({name:pn,desc:pd,tags:tags,files:[]});await saveData('Add project '+pn)});
  }
  if(t==='pfile'){
    var pi=+val('a_proj'),pf=pick('a_file');
    if(!pf){msg='Choose a file.';isErr=true;return render()}
    return run('Uploading file',async function(){
      var path='projects/'+safeName(DATA.projects[pi].name)+'/'+safeName(pf.name);
      await putFile(path,await fileB64(pf),'Add file '+pf.name);
      DATA.projects[pi].files=DATA.projects[pi].files||[];
      DATA.projects[pi].files.push({name:pf.name,url:path});
      await saveData('Add file to '+DATA.projects[pi].name);
    });
  }
  if(t==='file'){
    var ff=pick('a_file');if(!ff){msg='Choose a file.';isErr=true;return render()}
    return run('Uploading file',async function(){
      var path='files/'+safeName(ff.name);
      await putFile(path,await fileB64(ff),'Add file '+ff.name);
      DATA.files.push({name:ff.name,url:path,size:fmt(ff.size)});
      await saveData('Add file '+ff.name);
    });
  }
}
function onKey(e){if(e.key==='Escape')close()}
function close(){if(!ov)return;document.removeEventListener('keydown',onKey);ov.remove();ov=null}
function open(){
  if(ov)return;
  css();
  ov=document.createElement('div');ov.className='overlay';
  ov.addEventListener('click',onClick);ov.addEventListener('submit',onSubmit);
  document.addEventListener('keydown',onKey);
  document.body.appendChild(ov);
  show='';msg='';isErr=false;armed='';
  loadKey().then(function(){
    if(!ov)return;
    if(token&&!authed){run('Connecting',connect).then(function(){if(isErr&&/token/i.test(msg)){token='';try{localStorage.removeItem('sk-gh');sessionStorage.removeItem('sk-gh')}catch(x){}}})}
    else render();
  });
}

/* ---------- hidden ways to open it (nothing visible on the page) ---------- */
function tapper(sel,count,ms){
  var n=0,t=null;
  document.addEventListener('click',function(e){
    if(!e.target.closest(sel))return;
    n++;clearTimeout(t);t=setTimeout(function(){n=0},ms);
    if(n>=count){n=0;open()}
  });
}
tapper('.logo',3,1500);
tapper('footer span:first-child',5,3000);
var lp=null;
document.addEventListener('pointerdown',function(e){if(e.target.closest('.logo')){clearTimeout(lp);lp=setTimeout(open,1500)}});
['pointerup','pointercancel'].forEach(function(t){document.addEventListener(t,function(){clearTimeout(lp)})});
document.addEventListener('keydown',function(e){if(e.ctrlKey&&e.shiftKey&&(e.key==='A'||e.key==='a')){e.preventDefault();open()}});
function viaHash(){if(location.hash==='#admin'){try{history.replaceState(null,'',location.pathname+location.search)}catch(x){}open()}}
viaHash();addEventListener('hashchange',viaHash);

/* side button: anyone can see it, but nothing opens without the password */
(function(){
  var s=document.createElement('style');
  s.textContent='.adm-fab{position:fixed;right:max(12px,env(safe-area-inset-right,0px));bottom:max(20px,calc(env(safe-area-inset-bottom,0px) + 12px));z-index:35;width:46px;height:46px;border-radius:50%;border:1px solid var(--line);background:var(--glass);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);color:var(--ink);display:grid;place-items:center;cursor:pointer;opacity:.8;box-shadow:0 14px 28px -16px var(--c2);transition:transform .25s,opacity .25s,border-color .25s}.adm-fab:hover,.adm-fab:focus-visible{opacity:1;transform:translateY(-3px);border-color:var(--c2)}';
  document.head.appendChild(s);
  var b=document.createElement('button');b.type='button';b.className='adm-fab';b.setAttribute('aria-label','Admin login');b.title='Admin';
  b.innerHTML='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>';
  b.addEventListener('click',open);document.body.appendChild(b);
})();
})();
