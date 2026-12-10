const app=document.querySelector('#app');
const message=document.querySelector('#message');
const sessionKey='cc-account';
const templateData={
 direct:['Jualan Langsung','Produk','Tanya produk','Kuantiti atau produk yang diminati'],
 protection:['Takaful / Insurans','Perkhidmatan','Minta konsultasi','Topik perlindungan yang ingin dibincangkan'],
 property:['Hartanah','Listing','Minta viewing','Masa pilihan untuk viewing'],
 investment:['Unit Amanah','Sesi penerangan','Minta sesi penerangan','Topik yang ingin dibincangkan'],
 freelance:['Freelancer','Pakej & portfolio','Minta sebut harga','Ringkasan projek dan anggaran bajet'],
 general:['Umum','Tawaran','Minta maklumat','Maklumat yang diperlukan']
};
const labels={new:'Baharu',open:'Dalam susulan',won:'Berjaya close',lost:'Tidak berjaya'};
let config;
let session;
try{session=JSON.parse(sessionStorage.getItem(sessionKey));}catch{session=null;}
const safe=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const date=v=>v?new Intl.DateTimeFormat('ms-MY',{dateStyle:'medium',timeStyle:'short'}).format(new Date(v)):'Belum ada';
const pathFor=(serial,offer)=>location.origin+'/c/'+encodeURIComponent(serial)+(offer?'?offer='+encodeURIComponent(offer):'');
function setSession(value){session=value;if(value)sessionStorage.setItem(sessionKey,JSON.stringify(value));else sessionStorage.removeItem(sessionKey);}
async function request(path,{method='GET',body,authenticated=false}={}){
 const headers={apikey:config.key};
 if(authenticated) headers.Authorization='Bearer '+session.access_token;
 if(body) headers['Content-Type']='application/json';
 const response=await fetch(config.url.replace(/\/$/,'')+path,{method,headers,body:body?JSON.stringify(body):undefined});
 if(!response.ok){const error=new Error('Tindakan tidak berjaya. Cuba semula.');error.status=response.status;throw error;}
 return response.status===204 || response.headers.get('content-length')==='0' ? null : await response.text().then(t=>t?JSON.parse(t):null);
}
const db=(table,query='',opts={})=>request('/rest/v1/'+table+query,opts);
function phone(value){
 const normalized=String(value).trim().replace(/[\s()-]/g,'').replace(/^(?:\+?60|0)/,'60');
 if(!/^601\d{8,9}$/.test(normalized))throw new Error('Masukkan nombor telefon bimbit Malaysia yang sah.');
 return normalized;
}
function rowForm(form,handler){
 form.addEventListener('submit',async event=>{
  event.preventDefault();
  const button=form.querySelector('button[type="submit"],button');
  if(button)button.disabled=true;
  try{await handler(new FormData(form));}catch(error){message.textContent=error.message;}
  finally{if(button)button.disabled=false;}
 });
}
function neutral(){app.innerHTML='<article class="panel narrow"><h1>Profil belum tersedia</h1><p>Kad ini belum mempunyai profil awam.</p></article>';}
function whatsapp(number,text){return 'https://wa.me/'+number+'?text='+encodeURIComponent(text);}
function shareButton(title,id){return '<button class="secondary" data-share="'+safe(id||'')+'">'+title+'</button>';}
function contactForm(id,detailsLabel){
 return '<form data-contact="'+safe(id||'')+'"><label>Nama<input name="name" maxlength="80" required></label><label>Nombor WhatsApp<input name="phone" type="tel" maxlength="22" required></label>'+
 (detailsLabel?'<label>'+safe(detailsLabel)+'<textarea name="details" maxlength="400" required></textarea></label>':'')+
 '<p class="muted">Pemilik profil akan menerima nombor anda untuk membalas permintaan ini.</p><button type="submit">Hantar</button></form>';
}
async function publicProfile(serial){
 if(!/^CC-\d{4,10}$/.test(serial)){neutral();return;}
 const [p]=await db('cc_profiles','?select=serial,name,bio,whatsapp,social_url,extra,template&serial=eq.'+serial);
 if(!p){neutral();return;}
 const offers=p.extra?await db('cc_offers','?select=id,title,description&serial=eq.'+serial+'&order=created_at.desc'):[];
 const selected=new URLSearchParams(location.search).get('offer');
 const ordered=[...offers].sort((a,b)=>Number(b.id===selected)-Number(a.id===selected));
 const template=templateData[p.template]||templateData.general;
 app.innerHTML='<article class="narrow"><section class="panel"><h1>'+safe(p.name)+'</h1><p>'+safe(p.bio)+'</p><div class="row">'+
 (p.whatsapp?'<a class="button" href="'+safe(whatsapp(p.whatsapp,'Hi '+p.name+', saya jumpa profil anda: '+pathFor(serial)))+'">WhatsApp</a>':'')+
 '<button class="secondary" id="vcard">Simpan Kontak</button>'+shareButton('Kongsi Profil')+(p.social_url?'<a class="button secondary" href="'+safe(p.social_url)+'" target="_blank" rel="noopener noreferrer">Pautan sosial</a>':'')+'</div></section>'+
 '<section class="panel"><details><summary>Kongsi Kontak Saya</summary>'+contactForm()+'</details></section>'+
 (ordered.length?'<h2>'+template[1]+'</h2>'+ordered.map(o=>'<section class="panel"><h3>'+safe(o.title)+'</h3><p>'+safe(o.description)+'</p><div class="row">'+shareButton('Kongsi tawaran',o.id)+'</div><details><summary>'+template[2]+'</summary>'+contactForm(o.id,template[3])+'</details></section>').join(''):'')+'</article>';
 app.querySelectorAll('[data-share]').forEach(button=>button.onclick=async()=>{
  const url=pathFor(serial,button.dataset.share);
  try{if(navigator.share){await navigator.share({url,title:p.name});}else{await navigator.clipboard.writeText(url);message.textContent='Pautan disalin.';}}
  catch(error){if(error.name!=='AbortError')window.prompt('Salin pautan',url);}
 });
 document.querySelector('#vcard').onclick=()=>{
  const esc=value=>String(value).replace(/\\/g,'\\\\').replace(/[\r\n]+/g,' ').replace(/[,;]/g,'\\$&');
  const lines=['BEGIN:VCARD','VERSION:3.0','FN:'+esc(p.name),'N:'+esc(p.name)+';;;;',...(p.whatsapp?['TEL;TYPE=CELL:+'+p.whatsapp]:[]),'URL:'+pathFor(serial),'END:VCARD',''];
  const url=URL.createObjectURL(new Blob([lines.join('\r\n')],{type:'text/vcard;charset=utf-8'}));
  const link=document.createElement('a');link.href=url;link.download=serial+'.vcf';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 };
 app.querySelectorAll('[data-contact]').forEach(form=>rowForm(form,async data=>{
  const name=String(data.get('name')).trim();
  if(!name)throw new Error('Masukkan nama.');
  await db('cc_leads','',{method:'POST',body:{serial,name,phone:phone(data.get('phone')),offer_id:form.dataset.contact||null,details:String(data.get('details')||'').trim()}});
  form.reset();
  form.closest('details').open=false;
  message.textContent='Butiran anda sudah dikongsi.';
 }));
}
function login(){
 app.innerHTML='<section class="panel narrow"><h1>Dashboard</h1><form><label>E-mel<input name="email" type="email" autocomplete="username" required></label><label>Kata laluan<input name="password" type="password" autocomplete="current-password" required></label><button type="submit">Log masuk</button></form></section>';
 rowForm(app.querySelector('form'),async data=>{
  const result=await request('/auth/v1/token?grant_type=password',{method:'POST',body:{email:data.get('email'),password:data.get('password')}}).catch(()=>{throw new Error('Log masuk gagal. Semak e-mel dan kata laluan.');});
  setSession(result);
  await dashboard();
 });
}
function followupLocal(value){
 if(!value)return '';
 const d=new Date(value);
 return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,16);
}
async function dashboard(){
 if(!session){login();return;}
 if(session.expires_at && session.expires_at<Date.now()/1000+30){
  try{setSession(await request('/auth/v1/token?grant_type=refresh_token',{method:'POST',body:{refresh_token:session.refresh_token}}));}
  catch{setSession(null);login();return;}
 }
 const auth={authenticated:true};
 let profiles;
 try{profiles=await db('cc_profiles','?select=*&owner_id=eq.'+encodeURIComponent(session.user.id),auth);}
 catch(error){if(error.status!==401)throw error;setSession(null);login();return;}
 const p=profiles[0];
 if(!p){app.innerHTML='<section class="panel"><h1>Kad belum ditetapkan</h1><p>Hubungi BinaLab untuk tetapkan kad pada akaun ini.</p><button id="logout">Log keluar</button></section>';logout();return;}
 const [leads,offers]=await Promise.all([
  db('cc_leads','?select=*&serial=eq.'+p.serial+'&order=created_at.desc',auth),
  p.extra?db('cc_offers','?select=*&serial=eq.'+p.serial+'&order=created_at.desc',auth):[]
 ]);
 const active=l=>l.status==='new'||l.status==='open';
 const due=l=>active(l)&&l.next_followup&&Date.parse(l.next_followup)<=Date.now();
 const won=leads.filter(l=>l.status==='won').length,lost=leads.filter(l=>l.status==='lost').length;
 const rate=won+lost?Math.round(won/(won+lost)*100)+'%':'—';
 const metrics=[['Prospek',leads.length],['Perlu susulan',leads.filter(due).length],['Berjaya close',won],['Tidak berjaya',lost],['Kadar close',rate]];
 app.innerHTML='<div class="row"><p class="eyebrow">'+(p.extra?'Extra':'Essential')+' · '+safe(p.serial)+'</p><button class="secondary" id="logout">Log keluar</button></div><h1>Dashboard</h1>'+
 '<div class="row"><a href="#profil">Profil</a><a href="#prospek">Kontak</a>'+(p.extra?'<a href="#katalog">Katalog</a>':'')+'<a href="#billing">Billing</a></div><br>'+
 (p.extra?'<div class="grid">'+metrics.map(([name,value])=>'<section class="panel"><div class="metric">'+value+'</div>'+name+'</section>').join('')+'</div><p class="muted">Kadar close dikira daripada prospek yang sudah ada keputusan.</p>':'')+
 '<section class="panel" id="prospek"><h2>'+(p.extra?'Prospek & susulan':'Kontak diterima')+'</h2>'+
 ([...leads].sort((a,b)=>Number(Boolean(due(b)))-Number(Boolean(due(a)))).map(l=>{
 const offer=offers.find(o=>o.id===l.offer_id);
 const url=pathFor(p.serial,offer?.id);
 const sent='Hi '+l.name+', terima kasih kerana berkongsi kontak tadi.'+(offer?' Tentang '+offer.title+': ':' Ini profil saya: ')+url;
 return '<article class="panel'+(due(l)?' emphasis':'')+'"><h3>'+safe(l.name)+'</h3><p>+'+safe(l.phone)+(offer?' · '+safe(offer.title):'')+'</p>'+
 (p.extra?'<p>'+labels[l.status]+' · Terakhir dihubungi: '+date(l.last_followup)+'<br>Susulan seterusnya: '+date(l.next_followup)+'</p><p>'+safe(l.details)+'</p>':'')+
 '<a class="button" target="_blank" rel="noopener noreferrer" href="'+safe(whatsapp(l.phone,sent))+'">Follow Up di WhatsApp</a>'+
 (p.extra?'<button class="secondary" data-log="'+l.id+'">Tandakan sudah dihubungi</button><details><summary>Kemas kini prospek</summary><form data-lead="'+l.id+'"><label>Status<select name="status">'+Object.entries(labels).map(([k,v])=>'<option value="'+k+'" '+(l.status===k?'selected':'')+'>'+v+'</option>').join('')+'</select></label><label>Susulan seterusnya<input type="datetime-local" name="next" value="'+followupLocal(l.next_followup)+'"></label><label>Nota<textarea name="note" maxlength="500">'+safe(l.note)+'</textarea></label><button type="submit">Simpan rekod</button></form></details>':'')+'</article>';
 }).join('')||'<p>Belum ada kontak diterima.</p>')+'</section>'+
 '<section class="panel" id="profil"><h2>Profil awam</h2><p><a href="'+pathFor(p.serial)+'">Buka pautan profil</a></p><form id="profile"><label>Nama paparan<input name="name" maxlength="100" value="'+safe(p.name)+'" required></label><label>Bio<textarea name="bio" maxlength="240">'+safe(p.bio)+'</textarea></label><label>WhatsApp<input name="whatsapp" type="tel" value="'+safe(p.whatsapp)+'"></label><label>Pautan sosial atau portfolio<input name="social_url" type="url" maxlength="250" value="'+safe(p.social_url)+'"></label>'+
 (p.extra?'<label>Templat<select name="template">'+Object.entries(templateData).map(([k,v])=>'<option value="'+k+'" '+(p.template===k?'selected':'')+'>'+v[0]+'</option>').join('')+'</select></label>':'')+
 '<label>Visibiliti<select name="published"><option value="no">Draf</option><option value="yes" '+(p.published?'selected':'')+'>Terbitkan</option></select></label><button type="submit">Simpan profil</button></form></section>'+
 (p.extra?'<section class="panel" id="katalog"><h2>Katalog</h2>'+offers.map(o=>'<p><a href="'+pathFor(p.serial,o.id)+'">'+safe(o.title)+'</a></p>').join('')+'<form id="offer"><label>Nama tawaran<input name="title" maxlength="100" required></label><label>Butiran<textarea name="description" maxlength="400"></textarea></label><button type="submit">Tambah tawaran</button></form></section>':'')+
 '<section class="panel" id="billing"><h2>Billing</h2><p>Pelan semasa: '+(p.extra?'Extra':'Essential · RM0/bulan')+'</p><p>Langganan Extra akan dibuka selepas harga diumumkan.</p></section>';
 logout();
 const patchLead=async(id,body)=>{await db('cc_leads','?id=eq.'+id,{...auth,method:'PATCH',body});message.textContent='Rekod dikemas kini.';await dashboard();};
 app.querySelectorAll('[data-log]').forEach(button=>button.onclick=async()=>{
  button.disabled=true;
  const lead=leads.find(l=>l.id===button.dataset.log);
  try{await patchLead(lead.id,{last_followup:new Date().toISOString(),status:lead.status==='new'?'open':lead.status,next_followup:due(lead)?null:lead.next_followup});}
  catch(error){message.textContent=error.message;}finally{button.disabled=false;}
 });
 app.querySelectorAll('[data-lead]').forEach(form=>rowForm(form,data=>patchLead(form.dataset.lead,{status:data.get('status'),note:data.get('note'),next_followup:data.get('next')?new Date(data.get('next')).toISOString():null})));
 rowForm(app.querySelector('#profile'),async data=>{
  const name=String(data.get('name')).trim();
  if(!name)throw new Error('Masukkan nama paparan.');
  await db('cc_profiles','?serial=eq.'+p.serial,{...auth,method:'PATCH',body:{name,bio:data.get('bio'),whatsapp:data.get('whatsapp')?phone(data.get('whatsapp')):'',social_url:String(data.get('social_url')||'').trim(),published:data.get('published')==='yes',...(p.extra?{template:data.get('template')}:{})}});
  message.textContent='Profil disimpan.';await dashboard();
 });
 const offerForm=app.querySelector('#offer');
 if(offerForm)rowForm(offerForm,async data=>{
  const title=String(data.get('title')).trim();
  if(!title)throw new Error('Masukkan nama tawaran.');
  await db('cc_offers','',{...auth,method:'POST',body:{serial:p.serial,title,description:data.get('description')}});
  message.textContent='Tawaran ditambah.';await dashboard();
 });
}
function logout(){app.querySelector('#logout').onclick=async()=>{try{await request('/auth/v1/logout',{method:'POST',authenticated:true});}catch{}finally{setSession(null);message.textContent='Anda sudah log keluar.';login();}};}
(async()=>{
 const serial=location.pathname.startsWith('/c/')?location.pathname.split('/')[2].toUpperCase():null;
 try{
  const response=await fetch('/api/connect-config');
  if(!response.ok){message.textContent='';if(serial){neutral();return;}app.innerHTML='<section class="panel narrow"><h1>Dashboard belum dibuka</h1><p>Akaun Connect Card sedang disediakan.</p><a class="button" href="/extra">Cuba demo Extra</a></section>';return;}
  config=await response.json();message.textContent='';
  if(serial)await publicProfile(serial);else await dashboard();
 }catch{message.textContent='Paparan tidak dapat dimuatkan. Cuba semula.';}
})();
