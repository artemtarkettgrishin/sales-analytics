(()=>{'use strict';
const C=SalesCore,$=s=>document.querySelector(s),esc=v=>String(v??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x])),E=esc,attr=esc;
const memoryStorage=new Map();const today=new Date(),currentYear=today.getFullYear(),GAS=typeof google!=='undefined'&&google.script&&google.script.run;
const NAV=[['dashboard','dashboard','Обзор'],['history','arrowUp','Динамика'],['data','database','Данные продаж'],['abc','pie','ABC-анализ'],['products','box','Товары'],['catalog','layers','Справочники'],['settings','refresh','Синхронизация']];
const ICONS={
 dashboard:'<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
 database:'<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v7c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12v7c0 1.7 3.6 3 8 3s8-1.3 8-3v-7"/>',
 pie:'<path d="M11 3a9 9 0 1 0 10 10H11z"/><path d="M15 3v6h6a6 6 0 0 0-6-6z"/>',
 box:'<path d="m12 3 9 5-9 5-9-5 9-5zm9 5v8l-9 5-9-5V8m9 5v8"/>',
 layers:'<path d="m12 3 9 5-9 5-9-5 9-5zm-9 9 9 5 9-5m-18 4 9 5 9-5"/>',
 refresh:'<path d="M20 11a8 8 0 0 0-14-5L3 9m0 0V3m0 6h6m-5 4a8 8 0 0 0 14 5l3-3m0 0v6m0-6h-6"/>',
 upload:'<path d="M12 16V4m-5 5 5-5 5 5M4 16v4h16v-4"/>',download:'<path d="M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4"/>',
 calendar:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18"/>',
 chevron:'<path d="m9 18 6-6-6-6"/>',down:'<path d="m6 9 6 6 6-6"/>',left:'<path d="m15 18-6-6 6-6"/>',plus:'<path d="M12 5v14M5 12h14"/>',
 more:'<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
 logout:'<path d="M10 4H4v16h6m4-12 4 4-4 4m4-4H9"/>',check:'<path d="m5 12 4 4 10-10"/>',
 warning:'<path d="M12 3 2 21h20L12 3zM12 9v5m0 3h.01"/>', info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10h.01"/>',
 store:'<path d="M4 10V21h16V10M3 10l2-6h14l2 6M3 10c0 2 3 3 5 1 2 2 6 2 8 0 2 2 5 1 5-1M9 21v-6h6v6"/>',filter:'<path d="M4 6h16M7 12h10m-7 6h4"/>',
 arrowUp:'<path d="M5 16 11 10l4 4 6-8m-6 0h6v6"/>',arrowDown:'<path d="m5 8 6 6 4-4 6 8m-6 0h6v-6"/>',
 document:'<path d="M6 3h8l4 4v14H6zM14 3v5h5M9 13h6m-6 4h6"/>',edit:'<path d="m4 16 11-11 4 4L8 20H4zm9-9 4 4"/>',
 target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="1"/>',
 search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>'
};
const icon=(name,cls='')=>'<svg class="ui-icon '+cls+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(ICONS[name]||'')+'</svg>';

const EMPTY={stores:[],categories:[],years:[],aliases:[],warnings:[]}, storage={get(k){try{return memoryStorage.get(k)||localStorage.getItem(k)||null;}catch{return memoryStorage.get(k)||null;}},set(k,v){memoryStorage.set(k,v);try{localStorage.setItem(k,v);}catch{if(k==='sa-demo-v1')notify('Демо превышает память браузера. Изменения доступны только до закрытия страницы.',true);}}};
const S={mode:GAS?'gas':storage.get('sa-endpoint')?'remote':'demo',endpoint:storage.get('sa-endpoint')||'',token:'',catalog:EMPTY,rows:[],warnings:[],revision:'',busy:false,syncing:false,status:'',page:'dashboard',dialog:null,periodA:[],periodB:[],calYearA:currentYear,calYearB:currentYear-1,storesA:[],storesB:[],categories:[],separate:false,chartUnit:'м²',rankSort:'volume',level:'model',abcA:80,abcB:95,abcSearch:'',productSearch:'',productLevel:'model',productPage:0,abcPage:0,catTab:'stores',dataStore:'',dataYear:currentYear,dataMonth:1,dataCategory:'',dataSearch:'',dataPage:0,draftPage:0,draft:null,paste:'',journal:[],lastSync:null,started:false,scopeKey:'',loading:false,chartFocus:0,mobileMore:false,productUnit:'',lastError:'',draftBusy:false};
try{S.token=sessionStorage.getItem('sa-token')||'';}catch{}
const todayY=()=>new Date().getFullYear();
const fmt=(x,n=3)=>x==null?'—':C.fmt(x,n);
const fPct=x=>x==null?'—':(x>0?'+':'')+fmt(x,1)+'%';
const tone=x=>x>0?'positive':x<0?'negative':'muted';
const trend=x=>x==null?'<span class="muted">нет базы</span>':'<span class="chip '+(x>=0?'green':'red')+'">'+(x>0?'↑ ':x<0?'↓ ':'')+fPct(x)+'</span>';
const notify=(msg,error=false)=>{const div=document.createElement('div');div.className='toast'+(error?' error':'');div.textContent=msg;$('#notifications').append(div);setTimeout(()=>div.remove(),5500);};
const uid=()=>crypto.randomUUID?.()||Math.random().toString(36).slice(2)+Date.now();
function seedDemo(){
 const stores=[{id:'d1',name:'Магазин №1',archived:false},{id:'d2',name:'Магазин №2',archived:false},{id:'d3',name:'Магазин №3',archived:false}];
 const categories=[{id:'c1',name:'Линолеум',unit:'м²',include:'',exclude:''},{id:'c2',name:'Ламинат',unit:'м²',include:'',exclude:''},{id:'c3',name:'Полимерные полы SPC',unit:'м²',include:'',exclude:''},{id:'c4',name:'Плинтус',unit:'шт.',include:'плинтус',exclude:''}];
 const names=[['Линолеум Juteks Motiv Danish OAK 2 (2.0м)','Линолеум Juteks Motiv Danish OAK 2 (3.0м)','Линолеум Juteks Motiv Gent 1 (3.5м)','Линолеум Sinteros Bonus Bolton 1 (3м)','Линолеум Sinteros Bonus Bolton 2 (2.5м)','Линолеум Sinteros Bonus Duart 4 (3м)'],['Ламинат Tarkett Ballet 8/33 4V mini Золушка (1 уп - 2.005 м2)','Ламинат Tarkett Ballet 8/33 4V Жизель (1 уп - 2.005 м2)','Ламинат Kronostar Europe line AquaOut 8/33 Дуб Модестус','Ламинат Egger Classic 10/33 Дуб Сория Серый','Ламинат Kastamonu Universal 8/32 Дуб Палермо'],['Виниловая плитка CronaFloor Промо CP-371 Лукка 4V','Виниловая плитка FloorBee Project 4V Дуб Вельвет','Виниловая плитка Alta Step Gusto Дуб Меренга','Виниловая плитка Betta Shelty Дуб Салсола'],['001 Плинтус Ideal Deconika Белый','002 Плинтус Royce Дуб снежный','003 ПЛИНТУС Royce Дуб шампань','001 ПЛИНТУС Lexida Белый']];
 const years=[],rows=[];for(let si=0;si<stores.length;si++)for(let y of [2025,2026]){years.push({storeId:stores[si].id,year:y});for(let m=1;m<=3;m++)for(let ci=0;ci<categories.length;ci++)names[ci].forEach((n,j)=>{const base=(ci===3?19:22)+((j*29+si*13+m*31+ci*23)%74),factor=y===2026?[1.24,.91,1.35,1.09][ci]*(si===1?.85:1.04):1;rows.push([stores[si].id,y,m,categories[ci].id,n,C.round(ci===3?Math.round(base*factor):base*factor+0.125*(j+1))]);});}
 return {stores,categories,years,aliases:[],rows,warnings:[],revision:uid(),logs:[]};
}
function demoGet(){try{const d=JSON.parse(storage.get('sa-demo-v1'));if(d&&d.rows&&d.categories)return d;}catch{}const d=seedDemo();storage.set('sa-demo-v1',JSON.stringify(d));return d;}
function demoSave(d,action){d.revision=uid();d.logs.unshift([new Date().toISOString(),'Демо',action,'Локальные данные']);storage.set('sa-demo-v1',JSON.stringify(d));}
function demoAPI(action,p={}){
 const d=demoGet();
 if(p.expectedRevision&&p.expectedRevision!==d.revision)throw Error('Повторите проверку.');
 if(action==='monthStatus'){const counts={};for(const [id,y,m,c] of d.rows)if(id===p.storeId&&c===p.categoryId&&p.years.includes(y)){const k=C.periodKey(y,m);counts[k]=(counts[k]||0)+1;}return {counts,revision:d.revision};}
 if(action==='catalog'){const {rows,logs,...c}=d;return c;}if(action==='revision')return {revision:d.revision};if(action==='data')return {rows:d.rows.filter(r=>(!p.storeIds?.length||p.storeIds.includes(r[0]))&&(!p.years?.length||p.years.includes(r[1]))&&(!p.categoryIds?.length||p.categoryIds.includes(r[3]))&&C.passes(r[4],d.categories.find(c=>c.id===r[3]))),revision:d.revision,warnings:[]};
 if(action==='logs')return {rows:d.logs};if(action==='replace'){const c=d.categories.find(c=>c.id===p.categoryId);const prep=C.prepare(p.rows,c);if(prep.errors.length)throw Error('Некорректные данные');d.rows=d.rows.filter(r=>!(r[0]===p.storeId&&r[1]===+p.year&&r[2]===+p.month&&r[3]===p.categoryId));for(const r of prep.rows)d.rows.push([p.storeId,+p.year,+p.month,p.categoryId,...r]);demoSave(d,'Замена данных');return {count:prep.rows.length,revision:d.revision};}
 if(action==='manage'){
  const k=p.kind,arr=d[k];if(!arr)throw Error('Неизвестный справочник');
  if(k==='years'){const i=arr.findIndex(x=>x.storeId===p.storeId&&x.year===+p.year);if(p.mode==='delete'){if(i>=0)arr.splice(i,1);d.rows=d.rows.filter(r=>!(r[0]===p.storeId&&r[1]===+p.year));}else{if(i>=0)throw Error('Год уже существует');arr.push({storeId:p.storeId,year:+p.year});}}
  else if(k==='aliases'){const i=arr.findIndex(x=>C.norm(x.match)===C.norm(p.match));if(p.mode==='delete'){if(i>=0)arr.splice(i,1);}else{const next={match:p.match,model:p.model,brand:p.brand,collection:p.collection};if(i>=0)arr[i]=next;else arr.push(next);}}
  else{const i=arr.findIndex(x=>x.id===p.id);if(p.mode==='delete'){if(k==='stores'&&d.years.some(y=>y.storeId===p.id))throw Error('Сначала удалите годы или архивируйте магазин.');if(k==='categories'&&d.rows.some(r=>r[3]===p.id))throw Error('Сначала удалите продажи в категории.');if(i>=0)arr.splice(i,1);}else{if(arr.some(x=>x.id!==p.id&&C.norm(x.name)===C.norm(p.name)))throw Error('Такое название уже существует');const next=k==='stores'?{id:p.id||uid(),name:p.name,archived:!!p.archived}:{id:p.id||uid(),name:p.name,unit:p.unit,include:p.include||'',exclude:p.exclude||''};if(i>=0)arr[i]=next;else arr.push(next);}}
  demoSave(d,'Изменение справочника');const {rows,logs,...c}=d;return c;
 }
 throw Error('Действие недоступно в демо.');
}
async function request(action,payload={},password){
 if(S.mode==='demo')return demoAPI(action,payload);
 const q={action,payload,token:S.token};if(action==='login')q.password=password;
 let result;
 if(S.mode==='gas'){
  result=await new Promise((resolve,reject)=>google.script.run.withSuccessHandler(resolve).withFailureHandler(x=>reject(Error(x.message||x))).rpc(q));
 }else{
  const res=await fetch(S.endpoint,{method:'POST',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify(q),redirect:'follow',credentials:'omit'});
  if(!res.ok)throw Error('HTTP '+res.status);result=await res.json();
 }
 if(!result.ok){if(result.error==='SESSION_EXPIRED'){logout(false);throw Error('Сеанс истёк. Войдите снова.');}throw Error(result.error||'Ошибка сервера');}return result.data;
}
function defaultFilters(reset=false){
 const c=S.catalog,active=c.stores.filter(x=>!x.archived).map(x=>x.id),all=c.stores.map(x=>x.id),categories=c.categories.map(x=>x.id),ys=[...new Set(c.years.map(x=>x.year))].sort((a,b)=>b-a);
 if(reset||!S.started){S.storesA=active;S.storesB=active.slice();S.categories=categories;const y=ys[0]||todayY(),prev=ys[1]||y-1;const initialMonths=S.mode==='demo'?[1,2,3]:C.months.map((_,i)=>i+1);S.periodA=initialMonths.map(m=>C.periodKey(y,m));S.periodB=initialMonths.map(m=>C.periodKey(prev,m));S.calYearA=y;S.calYearB=prev;S.dataStore=active[0]||all[0]||'';S.dataYear=y;S.dataMonth=1;S.dataCategory=categories[0]||'';S.started=true;}
 else{S.storesA=S.storesA.filter(x=>all.includes(x));S.storesB=S.storesB.filter(x=>all.includes(x));S.categories=S.categories.filter(x=>categories.includes(x));if(!all.includes(S.dataStore))S.dataStore=active[0]||all[0]||'';if(!categories.includes(S.dataCategory))S.dataCategory=categories[0]||'';}
 const dy=c.years.filter(x=>x.storeId===S.dataStore).map(x=>x.year).sort((a,b)=>b-a);if(!dy.includes(+S.dataYear)&&dy.length)S.dataYear=dy[0];
}
function applyCatalog(c,reset=false){
 const old=S.catalog,oldActive=old.stores.filter(x=>!x.archived).map(x=>x.id),oldCat=old.categories.map(x=>x.id);
 const all=(selected,prior)=>prior.length>0&&prior.length===selected.length&&prior.every(x=>selected.includes(x));
 const wasAllA=all(S.storesA,oldActive),wasAllB=all(S.storesB,oldActive),wasAllCat=all(S.categories,oldCat);
 c.categories=c.categories.map(x=>({...x,unit:C.unit(x.unit)}));S.catalog=c;defaultFilters(reset);
 if(reset||!S.history){historyInit();prefs(true)}
 if(!c.categories.some(x=>x.id===S.history.cat)){S.history.cat=c.categories[0]?.id||'';S.history.item='';}
 if(!reset&&wasAllA)S.storesA=c.stores.filter(x=>!x.archived).map(x=>x.id);
 if(!reset&&wasAllB)S.storesB=c.stores.filter(x=>!x.archived).map(x=>x.id);
 if(!reset&&wasAllCat)S.categories=c.categories.map(x=>x.id);
}
function activeDetails(){return document.querySelector('[data-details][open]')?.dataset.details||null;}
function scopeKey(){return JSON.stringify(queryScope());}
function queryScope(){
 if(S.page==='history'&&S.history)return {storeIds:[],years:[...new Set(S.catalog.years.map(x=>+x.year).filter(y=>y>=S.history.from&&y<=S.history.to))]};
 if(S.page==='data')return {storeIds:S.dataStore?[S.dataStore]:['__none__'],years:[+S.dataYear]};
 const stores=[...new Set([...S.storesA,...(S.separate?S.storesB:S.storesA)])],years=[...new Set([...S.periodA,...S.periodB].map(x=>+x.split('-')[0]))];return {storeIds:stores.length?stores.sort():['__none__'],years:years.length?years.sort((a,b)=>a-b):[-1]};
}
async function loadData(renderAfter=true,force=false){
 const thisRequest=++loadData.seq;
 if(!['dashboard','abc','products','data','history'].includes(S.page)){S.loading=false;if(renderAfter)render(activeDetails());return true;}
 const scope=queryScope(),id=JSON.stringify(scope);
 if(!force&&S.scopeKey===id&&!S.status){S.loading=false;if(renderAfter)render(activeDetails());return true;}
 S.loading=true;if(renderAfter)render(activeDetails());
 try{
  const r={rows:[],warnings:[]};
 for(const part of S.page==='history'?scope.years.map(year=>({...scope,years:[year]})):[scope]){
 const chunk=await request('data',part);if(thisRequest!==loadData.seq)return false;
 if(r.revision&&chunk.revision!==r.revision)throw Error('Таблица обновилась во время чтения. Повторите загрузку.');
 r.revision=chunk.revision;for(const row of chunk.rows)r.rows.push(row);r.warnings.push(...(chunk.warnings||[]));
 }
  if(thisRequest!==loadData.seq||id!==scopeKey())return false;
  S.rows=r.rows;S.warnings=r.warnings||[];S.scopeKey=id;S.loading=false;S.lastSync=new Date();S.status='';
  if(renderAfter)render(activeDetails());return true;
 }catch(e){if(thisRequest!==loadData.seq)return false;S.loading=false;S.status=e.message;notify('Не удалось получить данные: '+e.message,true);if(renderAfter)render(activeDetails());return false;}
}loadData.seq=0;
async function sync(force=false){
 if(S.syncing||S.busy)return;S.syncing=true;updateStatus();
 try{
  const r=force?null:await request('revision');
  if(force||r.revision!==S.revision||S.status){
   const c=await request('catalog');applyCatalog(c);S.scopeKey='';
   const ok=await loadData(false,true);
   if(S.page==='settings')S.journal=(await request('logs')).rows;
   if(!ok){render(activeDetails());return;}
   S.revision=c.revision;
   if(S.draft)notify('Таблица обновилась. Проверьте незавершённый импорт перед сохранением.');
   render(activeDetails());
  }
  S.lastSync=new Date();S.status='';
 }catch(e){S.status=e.message;if(force)notify('Ошибка синхронизации: '+e.message,true);render(activeDetails());}
 finally{S.syncing=false;updateStatus();}
}
async function start(reset=false){
 S.busy=true;render();try{const c=await request('catalog');applyCatalog(c,reset);const ok=await loadData(false,true);if(ok){S.revision=c.revision;S.lastSync=new Date();S.status='';}}catch(e){S.status=e.message;notify(e.message,true);}finally{S.busy=false;render();}
}
function logout(message=true){if(message&&S.token)request('logout').catch(()=>{});S.token='';try{sessionStorage.removeItem('sa-token');}catch{}S.batch=null;S.page='dashboard';S.paste='';S.catalog=EMPTY;S.rows=[];S.started=false;S.draft=null;S.scopeKey='';S.revision='';loadData.seq++;render();}
function statusText(){return S.status?'Ошибка связи':S.syncing?'Синхронизация…':S.mode==='demo'?'Демо-режим':'Google Sheets подключён';}
function statusDot(){return '<span class="dot '+(S.status?'fail':S.mode==='demo'?'demo':'')+'"></span>';}
function updateStatus(){document.querySelectorAll('[data-status]').forEach(x=>x.innerHTML=statusDot()+E(statusText()));document.querySelectorAll('[data-last]').forEach(x=>x.textContent=S.lastSync?'Проверено '+S.lastSync.toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'}):'Ожидание синхронизации');}
function navMarkup(mobile=false){
 const items=mobile?NAV.slice(0,4):NAV;
 const entry=([id,ico,label])=>'<button title="'+E(label)+'" data-nav="'+id+'" class="'+(S.page===id?'active':'')+'"'+(S.page===id?' aria-current="page"':'')+'>'+icon(ico)+'<span>'+E(mobile?(id==='data'?'Данные':id==='abc'?'ABC':label):label)+'</span></button>';
 if(mobile)return items.map(entry).join('')+'<button data-act="moreNav" class="'+(['catalog','settings','products'].includes(S.page)?'active':'')+'" aria-expanded="'+S.mobileMore+'">'+icon('more')+'<span>Ещё</span></button>';
 return '<div class="nav-group"><div class="nav-caption">Аналитика</div>'+items.slice(0,5).map(entry).join('')+'</div><div class="nav-group"><div class="nav-caption">Управление</div>'+items.slice(5).map(entry).join('')+'</div>';
}
function loginPage(){return '<div class="login-screen"><form id="loginForm" class="login-card"><div class="brand-logo" role="img" aria-label="Главпол"></div><h1>Аналитика продаж</h1><p class="muted">Войдите, чтобы получить доступ к данным сети.</p>'+(S.mode==='gas'?'':'<div class="field"><label>URL веб-приложения Google Apps Script</label><input name="endpoint" type="url" required placeholder="https://script.google.com/macros/s/…/exec" value="'+E(S.endpoint)+'"></div>')+'<div class="field"><label>Пароль</label><input name="password" type="password" autocomplete="current-password" required placeholder="Пароль из настроек Apps Script"></div>'+(S.status?'<div class="notice error">'+E(S.status)+'</div>':'')+'<button class="btn primary" type="submit">Войти</button><button type="button" class="btn" data-act="demo">Открыть демо без подключения</button><p class="small muted">Пароль проверяется на стороне Apps Script. Реальные продажи не хранятся в GitHub.</p>'+(S.mode!=='gas'&&/^https:\/\/script\.google\.com\/macros\/s\/[^/?]+\/exec\/?$/.test(S.endpoint)?'<a class="btn" href="'+E(S.endpoint)+'" target="_blank" rel="noopener noreferrer">Открыть приложение через Google ↗</a>':'')+'</form></div>';}
function pageHead(title,sub,actions=''){return '<div class="page-head"><div><h1>'+title+'</h1><p>'+sub+'</p></div><div class="row">'+actions+'</div></div>';}
const button=(txt,act,cls='',attrs='')=>{
 const icons={goData:'upload',exportDashboard:'download',exportABC:'download',exportData:'download',exportProducts:'download',sync:'refresh',print:'document',editYear:'plus',editCategory:'plus',editStore:'plus',editAlias:'edit',logout:'logout',connect:'refresh',goSettings:'refresh',goCatalog:'layers',preview:'check',commitImport:'check',rankSort:null};
 const ico=['editStore','editCategory'].includes(act)&&txt==='Изменить'?'edit':icons[act],only=txt==='↻',label=only?'Обновить данные':String(txt).replace(/^[↑↻+]\s*/,'');
 return '<button type="button" class="btn '+cls+'" data-act="'+act+'" '+attrs+(only?' aria-label="'+label+'"':'')+'>'+(ico?icon(ico):'')+(only?'':label)+'</button>';
};

const empty=(title,text)=>'<div class="empty"><b>'+title+'</b><span>'+text+'</span></div>';
const opt=(values,sel,label=x=>x,value=x=>x)=>values.map(v=>'<option value="'+E(value(v))+'" '+(String(value(v))===String(sel)?'selected':'')+'>'+E(label(v))+'</option>').join('');
function table(headers,rows,emptyText='Нет данных за выбранный период.'){return rows.length?'<div class="table-wrap" tabindex="0" role="region" aria-label="Таблица данных"><table class="table"><thead><tr>'+headers.map((h,i)=>'<th scope="col" class="'+(i&&/^(Период|Изменение|Динамика|Продажи|Количество|Доля|Накопл|Магазинов|Вариантов|Годов|Год$|Месяцы|Класс)/.test(h)?'right':'')+'">'+h+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map((v,i)=>'<td class="'+(i&&/^(Период|Изменение|Динамика|Продажи|Количество|Доля|Накопл|Магазинов|Вариантов|Годов|Год$|Месяцы|Класс)/.test(headers[i])?'right':i===0||['Модель','Категория','Наименование','Производитель','Коллекция','Единая модель','Описание'].includes(headers[i])?'wrap':'')+'">'+v+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>':empty('Нет данных',emptyText);}
function calendar(which){
 const p=which==='A'?S.periodA:S.periodB,y=which==='A'?S.calYearA:S.calYearB;
 const label=C.periodLabel(p);
 return '<details class="selector" data-details="period'+which+'"><summary><span class="mini-text">'+icon('calendar')+'<span>'+E(label)+'</span></span></summary><div class="dropdown calendar"><div class="row between"><button class="btn sm" data-act="calendarYear" data-which="'+which+'" data-step="-1">‹</button><select class="year-select" data-field="calendarYear" data-which="'+which+'" aria-label="Выберите год">'+opt([...new Set([y,...S.catalog.years.map(x=>x.year),S.calYearA,S.calYearB,...Array.from({length:7},(_,i)=>currentYear-4+i)])].sort((a,b)=>b-a),y)+'</select><button class="btn sm" data-act="calendarYear" data-which="'+which+'" data-step="1">›</button></div><div class="month-grid">'+C.short.map((m,i)=>'<button data-act="toggleMonth" data-which="'+which+'" data-month="'+(i+1)+'" class="'+(p.includes(C.periodKey(y,i+1))?'selected':'')+'" aria-pressed="'+p.includes(C.periodKey(y,i+1))+'">'+m+'</button>').join('')+'</div><div class="row">'+button('Весь год','wholeYear','sm','data-which="'+which+'"')+button('Сброс','clearPeriod','sm','data-which="'+which+'"')+'</div><div class="row">'+button('I квартал','preset','sm','data-which="'+which+'" data-preset="quarter"')+button('Полугодие','preset','sm','data-which="'+which+'" data-preset="half"')+button('Этот месяц','preset','sm','data-which="'+which+'" data-preset="now"')+button('Прошлый','preset','sm','data-which="'+which+'" data-preset="last"')+'</div>'+button('Готово','closeDetails','primary')+'</div></details>';
}
function checkSelector(which,items,selected,title){
 const selectedNames=items.filter(x=>selected.includes(x.id)).map(x=>x.name),label=selected.length===items.length&&items.length?'Все '+title:selectedNames.length===1?selectedNames[0]:selected.length?selected.length+' выбрано':'Не выбрано';
 return '<details class="selector" data-details="'+which+'"><summary><span class="mini-text">'+E(label)+'</span></summary><div class="dropdown"><div class="row">'+button('Выбрать все','selectAll','sm','data-which="'+which+'"')+button('Снять','selectNone','sm','data-which="'+which+'"')+'</div><div class="checks">'+items.map(x=>'<label><input type="checkbox" data-field="filter" data-which="'+which+'" value="'+E(x.id)+'" '+(selected.includes(x.id)?'checked':'')+'>'+E(x.name)+(x.archived?' <span class="muted">(архив)</span>':'')+'</label>').join('')+'</div>'+button('Готово','closeDetails','primary')+'</div></details>';
}
function filters(){
 return '<section class="panel filter-panel"><div class="row between"><h2>'+icon('filter')+'Сравнение периодов</h2><label class="check filter-toggle"><input type="checkbox" data-field="separate" '+(S.separate?'checked':'')+'>Разные группы магазинов</label></div><div class="filters"><div class="field"><label><i class="period-mark current"></i> Основной период</label>'+calendar('A')+'</div><div class="field"><label><i class="period-mark prior"></i> Период сравнения</label>'+calendar('B')+'</div><div class="field"><label>'+(S.separate?'Магазины А':'Магазины')+'</label>'+checkSelector('storesA',S.catalog.stores,S.storesA,'магазины')+'</div><div class="field"><label>Категории</label>'+checkSelector('categories',S.catalog.categories,S.categories,'категории')+'</div>'+(S.separate?'<div class="field"><label>Магазины Б</label>'+checkSelector('storesB',S.catalog.stores,S.storesB,'магазины')+'</div>':'')+'</div><div class="row between"><span class="small muted">Период А: '+S.periodA.length+' мес. · Период Б: '+S.periodB.length+' мес. · '+S.storesA.length+' магазин(ов)</span><div class="row">'+button('Аналогичный период прошлого года','previous','sm')+''+'</div></div></section>';
}
const visibleRows=()=>S.scopeKey===scopeKey()?S.rows:[];
const chosen=()=>({a:C.pick(visibleRows(),S.periodA,S.storesA,S.categories),b:C.pick(visibleRows(),S.periodB,S.separate?S.storesB:S.storesA,S.categories)});
const catBy=id=>S.catalog.categories.find(x=>x.id===id)||{name:'Неизвестная категория',unit:''};
const storeBy=id=>S.catalog.stores.find(x=>x.id===id)||{name:'Магазин'};
const division=(r,unit)=>r.filter(x=>catBy(x[3]).unit===unit);
const total=r=>r.length?C.round(r.reduce((s,x)=>s+x[5],0)):null;
function comparisonForUnit(a,b,unit){const x=division(a,unit),y=division(b,unit),cur=total(x),prev=total(y);return {cur,prev,change:C.delta(cur,prev),pct:C.pct(cur,prev),a:x,b:y};}
function metric(label,value,unit,foot,accent=false,ico=''){
 return '<div class="metric '+(accent?'accent':'')+'"><div class="metric-heading"><div class="label">'+label+'</div>'+(ico?'<span class="metric-icon">'+icon(ico)+'</span>':'')+'</div><div class="value num">'+value+(unit?'<span class="unit">'+E(unit)+'</span>':'')+'</div><div class="detail">'+foot+'</div></div>';
}
function barChart(a,b,unit){
 const mapA=C.group(division(a,unit),r=>C.periodKey(r[1],r[2])),mapB=C.group(division(b,unit),r=>C.periodKey(r[1],r[2])),pa=S.periodA.slice().sort(),pb=S.periodB.slice().sort(),count=Math.max(pa.length,pb.length);
 if(!count||(!mapA.size&&!mapB.size))return empty('Нет продаж','Для выбранных периодов и единицы нет данных.');
 const data=Array.from({length:count},(_,i)=>({label:pa[i]?C.dateLabel(pa[i]):pb[i]?C.dateLabel(pb[i]):'',a:mapA.get(pa[i])?.sum??null,b:mapB.get(pb[i])?.sum??null,pa:pa[i],pb:pb[i]}));
 const scale=C.chartScale(data.flatMap(x=>[x.a,x.b])),range=scale.max-scale.min,zero=(-scale.min/range)*100,focused=Math.min(S.chartFocus,count-1),point=data[focused];
 const makeBar=(x,i,key,style)=>{const v=x[key];if(v==null)return '<div class="bar-missing" title="Нет данных"></div>';
 const base=v<0?(v-scale.min)/range*100:v===0&&zero>=100?99.3:zero,h=Math.abs(v)/range*100,period=key==='a'?x.pa:x.pb;
 return '<button type="button" class="chart-bar '+style+(v<0?' neg':'')+(focused===i?' focused':'')+'" style="bottom:'+base+'%;height:max(2px,'+h+'%)" data-act="chartPoint" data-index="'+i+'" title="'+E(C.dateLabel(period)+': '+fmt(v)+' '+unit)+'" aria-label="'+E(C.dateLabel(period)+': '+fmt(v)+' '+unit)+'"></button>';};
 return '<div class="chart-top"><div class="legend"><span><i class="cur"></i>Основной период</span><span><i></i>Период сравнения</span></div><span class="small muted">'+E(unit)+'</span></div><div class="chart-container"><div class="chart-inner" style="min-width:'+Math.max(300,count*66)+'px"><div class="chart-area"><div class="axis-labels">'+scale.ticks.map(v=>'<span style="bottom:'+((v-scale.min)/range*100)+'%">'+fmt(v,2)+'</span>').join('')+'</div><div class="plot"><div class="chart-grid">'+scale.ticks.map(v=>'<i class="'+(v===0?'zero':'')+'" style="bottom:'+((v-scale.min)/range*100)+'%"></i>').join('')+'</div><div class="bar-groups">'+data.map((x,i)=>'<div class="bar-group '+(focused===i?'focused-group':'')+'"><div class="bar-slot">'+makeBar(x,i,'a','cur')+'</div><div class="bar-slot">'+makeBar(x,i,'b','prev')+'</div><button type="button" class="bar-label" data-act="chartPoint" data-index="'+i+'">'+E(x.label)+'</button></div>').join('')+'</div></div></div></div></div><div class="chart-detail" aria-live="polite"><div class="chart-detail-item"><i class="period-mark current"></i><div><span>'+E(point.pa?C.dateLabel(point.pa):'Основной период')+'</span><b>'+fmt(point.a)+' '+E(unit)+'</b></div></div><div class="chart-detail-item"><i class="period-mark prior"></i><div><span>'+E(point.pb?C.dateLabel(point.pb):'Период сравнения')+'</span><b>'+fmt(point.b)+' '+E(unit)+'</b></div></div><span class="chart-detail-note">Выберите месяц на графике</span></div>';
}
function availability(rows,period,stores){let count=0;const actual=new Set(rows.map(r=>r[0]+'|'+C.periodKey(r[1],r[2])+'|'+r[3]));for(const s of stores)for(const p of period)for(const c of S.categories)if(actual.has(s+'|'+p+'|'+c))count++;return {count,total:period.length*stores.length*S.categories.length};}
function categoryComparison(cats,unit){
 const entries=cats.filter(x=>catBy(x.key).unit===unit&&(x.cur!=null||x.prev!=null)),max=Math.max(1,...entries.flatMap(x=>[Math.abs(x.cur||0),Math.abs(x.prev||0)]));
 if(!entries.length)return empty('Нет продаж','Для выбранных категорий нет данных.');
 return '<div class="category-compare">'+entries.map(x=>{
  const series=(val,type)=>'<div class="compare-series"><i class="period-mark '+type+'"></i><div class="compare-track"><span class="'+type+(val<0?' negative-bar':'')+'" style="width:'+(val==null?0:Math.abs(val)/max*100)+'%"></span></div><b class="num '+(val<0?'negative':'')+'">'+fmt(val)+'</b></div>';
  return '<div class="compare-category"><div class="compare-name"><button class="text-btn" data-act="drill" data-id="'+E(x.key)+'">'+E(catBy(x.key).name)+'</button>'+trend(x.pct)+'</div>'+series(x.cur,'current')+series(x.prev,'prior')+'</div>';
 }).join('')+'</div>';
}
function dashboard(){
 const {a,b}=chosen(),units=[...new Set(S.catalog.categories.filter(c=>S.categories.includes(c.id)).map(c=>c.unit))];if(!units.includes(S.chartUnit))S.chartUnit=units[0]||'м²';
 const u=S.chartUnit,cmp=comparisonForUnit(a,b,u),covA=availability(a,S.periodA,S.storesA),covB=availability(b,S.periodB,S.separate?S.storesB:S.storesA);
 const cats=C.compare(a,b,r=>r[3],S.categories).sort((x,y)=>catBy(x.key).unit.localeCompare(catBy(y.key).unit,'ru')||(y.cur??-Infinity)-(x.cur??-Infinity)),
 stores=C.compare(division(a,u),division(b,u),r=>r[0],[...new Set([...S.storesA,...(S.separate?S.storesB:S.storesA)])]).sort((x,y)=>S.rankSort==='growth'?(y.pct??-Infinity)-(x.pct??-Infinity):(y.cur??-Infinity)-(x.cur??-Infinity));
 const valid=cats.filter(x=>x.pct!=null),best=valid.slice().sort((x,y)=>y.pct-x.pct)[0],worst=valid.slice().sort((x,y)=>x.pct-y.pct)[0];
 const insights=[];
 if(cmp.pct!=null)insights.push({icon:cmp.pct>0?'arrowUp':cmp.pct<0?'arrowDown':'target',tone:cmp.pct<0?'negative':'positive',title:cmp.pct>0?'Продажи растут':cmp.pct<0?'Продажи снизились':'Без изменений',desc:'По объёму в '+E(u)+' '+fPct(cmp.pct)+' к периоду сравнения.'});
 if(best&&best.pct>0)insights.push({icon:'arrowUp',tone:'positive',title:E(catBy(best.key).name),desc:'Лидер роста: '+fPct(best.pct)+'.'});
 if(worst&&worst.pct<0)insights.push({icon:'arrowDown',tone:'negative',title:E(catBy(worst.key).name),desc:'Наибольшее снижение: '+fPct(worst.pct)+'.'});
 const coverage=covA.total?covA.count/covA.total*100:null,missing=covA.count<covA.total||covB.count<covB.total;
 const avgA=C.group(cmp.a,r=>C.periodKey(r[1],r[2])).size,avgB=C.group(cmp.b,r=>C.periodKey(r[1],r[2])).size;
 const kpi='<div class="cards dashboard-kpis">'+metric('Продажи за период',fmt(cmp.cur),u,trend(cmp.pct)+'<span>к периоду сравнения</span>',true,'dashboard')+
 metric('Продажи за период Б',fmt(cmp.prev),u,'<span>'+E(C.periodLabel(S.periodB))+'</span>',false,'calendar')+
 metric('Абсолютная динамика','<span class="'+tone(cmp.change)+'">'+(cmp.change>0?'+':'')+fmt(cmp.change)+'</span>',u,'<span>Среднее за месяц: '+fmt(avgA?cmp.cur/avgA:null)+' / '+fmt(avgB?cmp.prev/avgB:null)+'</span>',false,cmp.change<0?'arrowDown':'arrowUp')+
 metric('Полнота данных',coverage==null?'—':fmt(coverage,0),'%', '<span>'+covA.count+' из '+covA.total+' сочетаний за период А</span>',false,'check')+'</div>';
 const coverageInfo=missing?'<div class="notice coverage-note">'+icon('warning')+'<div><b>Данные по части периодов отсутствуют</b><p>Период А: '+covA.count+'/'+covA.total+' · Период Б: '+covB.count+'/'+covB.total+'. Продажи без данных не считаются нулевыми. Выводы могут быть неполными.</p></div></div>':'';
 return pageHead('Обзор продаж','Сравнение результатов магазинов и категорий',button('Отчёт Excel','exportDashboard')+button('PDF','print')+button('Загрузить данные','goData','primary'))+filters()+
 '<section class="section-toolbar"><div class="row"><h2>Показатели сети</h2><div class="segmented" role="group" aria-label="Единица измерения">'+units.map(x=>button(E(x),'chartUnit',x===u?'active sm':'sm','data-value="'+E(x)+'" aria-pressed="'+(x===u)+'"')).join('')+'</div></div><span class="small muted">Единицы измерения не смешиваются</span></section>'+
 kpi+coverageInfo+
 '<div class="two-cols"><section class="panel chart-panel"><div class="panel-head"><div><h2>Динамика продаж</h2><p class="small muted">Месяцы сопоставлены по порядку</p></div></div>'+barChart(a,b,u)+'</section><section class="panel category-panel"><div class="panel-head"><div><h2>Продажи по категориям</h2><p class="small muted">Период А и период Б · '+E(u)+'</p></div></div>'+categoryComparison(cats,u)+'</section></div>'+
 (insights.length?'<section class="panel insight-panel"><div class="panel-head"><h2>Что изменилось</h2></div><div class="insights">'+insights.map(x=>'<div class="insight"><div class="symbol '+x.tone+'">'+icon(x.icon)+'</div><div><b>'+x.title+'</b><p>'+x.desc+'</p></div></div>').join('')+'</div></section>':'')+
 '<section class="panel"><div class="panel-head"><h2>Динамика по категориям</h2><span class="small muted">Все единицы измерения</span></div>'+table(['Категория','Период А','Период Б','Изменение','Динамика'],cats.map(x=>['<button class="text-btn" data-act="drill" data-id="'+E(x.key)+'">'+E(catBy(x.key).name)+' '+icon('chevron')+'</button>',fmt(x.cur)+' '+E(catBy(x.key).unit),fmt(x.prev)+' '+E(catBy(x.key).unit),'<span class="'+tone(x.change)+'">'+(x.change>0?'+':'')+fmt(x.change)+'</span>',trend(x.pct)]))+'</section>'+
 '<section class="panel"><div class="panel-head"><div><h2>Рейтинг магазинов</h2><p class="small muted">Выбранная единица · '+E(u)+'</p></div><div class="segmented">'+button('По продажам','rankSort',S.rankSort==='volume'?'sm active':'sm','data-value="volume"')+button('По росту','rankSort',S.rankSort==='growth'?'sm active':'sm','data-value="growth"')+'</div></div>'+table(['Магазин','Период А','Период Б','Динамика'],stores.map(x=>[E(storeBy(x.key).name),fmt(x.cur),fmt(x.prev),trend(x.pct)]))+'</section>'+productDrivers(a,b);
}
function productDrivers(a,b){
 const ma=C.models(a,S.catalog),mb=C.models(b,S.catalog),m=new Map();ma.forEach(x=>m.set(x.key,{...x,cur:x.qty,prev:null}));mb.forEach(x=>{if(m.has(x.key))m.get(x.key).prev=x.qty;else m.set(x.key,{...x,cur:null,prev:x.qty});});
 const list=[...m.values()].filter(x=>x.unit===S.chartUnit&&x.cur!=null&&x.prev!=null).map(x=>({...x,d:x.cur-x.prev,p:C.pct(x.cur,x.prev)}));
 const ups=list.filter(x=>x.d>0).sort((a,b)=>b.d-a.d).slice(0,5),downs=list.filter(x=>x.d<0).sort((a,b)=>a.d-b.d).slice(0,5),top=ma.filter(x=>x.unit===S.chartUnit).sort((x,y)=>y.qty-x.qty).slice(0,5);
 const make=arr=>table(['Модель','Изменение'],arr.map(x=>[E(x.label),'<span class="'+tone(x.d)+'">'+(x.d>0?'+':'')+fmt(x.d)+' '+E(x.unit)+'</span>']));
 return '<div class="driver-grid"><section class="panel"><div class="panel-head"><h2>Топ продаж</h2><button class="text-btn" data-nav="products">Все товары '+icon('chevron')+'</button></div>'+table(['Модель','Продажи'],top.map(x=>[E(x.label),fmt(x.qty)+' '+E(x.unit)]))+'</section><section class="panel"><div class="panel-head"><h2>Лидеры роста</h2></div>'+make(ups)+'</section><section class="panel"><div class="panel-head"><h2>Лидеры снижения</h2></div>'+make(downs)+'</section></div>';
}
function paginate(list,page,size=50){const pages=Math.max(1,Math.ceil(list.length/size)),p=Math.min(page,pages-1);return {items:list.slice(p*size,(p+1)*size),page:p,pages,total:list.length};}
function pagination(p,which){return '<div class="pagination"><span class="small muted">'+p.total+' позиций · '+(p.page+1)+'/'+p.pages+'</span>'+button('‹','paginate','sm','data-which="'+which+'" data-step="-1" '+(p.page===0?'disabled':''))+button('›','paginate','sm','data-which="'+which+'" data-step="1" '+(p.page>=p.pages-1?'disabled':''))+'</div>';}
function abcPage(){
 const {a,b}=chosen(),result=C.abc(a,S.catalog,S.abcA,S.abcB,S.level),comparison=C.abcComparison(a,b,S.catalog,S.abcA,S.abcB,S.level);
 const filtered=comparison.filter(x=>C.norm(x.label+' '+x.brand+' '+x.collection+' '+catBy(x.cat).name).includes(C.norm(S.abcSearch))),p=S.printAll?{items:filtered,page:0,pages:1,total:filtered.length}:paginate(filtered,S.abcPage);
 const sections=S.catalog.categories.filter(c=>S.categories.includes(c.id)).map(c=>{
  const r=result.filter(x=>x.cat===c.id),share=k=>r.filter(x=>x.klass===k).reduce((s,x)=>s+x.share,0);
  return '<div class="metric"><div class="label">'+E(c.name)+'</div>'+(r.length?'':'<p class="small muted" style="margin-top:10px">Нет данных в периоде А</p>')+'<div class="abc-line" aria-label="Распределение объёма по группам">'+['A','B','C'].map((k,i)=>'<div style="width:'+share(k)+'%;background:'+['#20966d','#d5a12d','#c66a65'][i]+'">'+(share(k)>8?k+' '+fmt(share(k),1)+'%':'')+'</div>').join('')+'</div><div class="abc-key">'+['A','B','C'].map(k=>'<span class="chip group-'+k+'">'+k+' · '+fmt(share(k),1)+'% · '+r.filter(x=>x.klass===k).length+' поз.</span>').join('')+(r.some(x=>x.klass==='—')?'<span class="chip group-none">Без класса · '+r.filter(x=>x.klass==='—').length+'</span>':'')+'</div></div>';
 }).join('');
 const cls=k=>'<span class="chip group-'+(k==='—'?'none':k)+'">'+k+'</span>';
 return pageHead('ABC-анализ','Распределение товаров по вкладу в продажи',button('Отчёт Excel','exportABC')+button('PDF','print'))+filters()+
 '<section class="panel"><div class="panel-head"><h2>Настройки классификации</h2>'+button('Сбросить пороги','resetABC','sm')+'</div><div class="toolbar"><div class="field"><label>Уровень анализа</label><select data-field="level">'+opt([['model','Модель товара'],['brand','Производитель'],['collection','Коллекция']],S.level,x=>x[1],x=>x[0])+'</select></div><div class="field"><label>Граница A, %</label><input type="number" min="1" max="98" data-field="abcA" value="'+S.abcA+'"></div><div class="field"><label>Граница B (накопленная), %</label><input type="number" min="2" max="99" data-field="abcB" value="'+S.abcB+'"></div></div><p class="small muted" style="margin-top:12px">Анализ ведётся отдельно по категориям. Модель, пересекающая границу, остаётся в текущей группе. Нулевые и отрицательные итоги показаны без класса.</p></section>'+
 '<div class="cards abc-cards">'+(sections||empty('Нет выбранных категорий','Выберите категорию для анализа.'))+'</div>'+
 '<section class="panel"><div class="panel-head"><h2>ABC по товарам</h2><input class="input search-input" data-field="abcSearch" aria-label="Поиск товара, бренда" placeholder="Поиск товара, бренда..." value="'+E(S.abcSearch)+'"></div>'+table(['Модель / группа','Категория','Продажи А','Доля','Накопл.','ABC · А','ABC · Б','Магазинов'],p.items.map(x=>[E(x.label)+'<div class="small muted">'+E(x.brand)+' · '+E(x.collection)+(x.previousOnly?' · нет в периоде А':'')+'</div>',E(catBy(x.cat).name),fmt(x.qty)+' '+E(x.unit),x.share==null?'—':fmt(x.share,2)+'%',x.cumulative==null?'—':fmt(x.cumulative,2)+'%',cls(x.klass),cls(x.prevClass),x.stores]))+pagination(p,'abc')+'</section>';
}
function productData(){const {a,b}=chosen(),m=new Map();C.models(a,S.catalog,S.productLevel).forEach(x=>m.set(x.key,{...x,cur:x.qty,prev:null}));C.models(b,S.catalog,S.productLevel).forEach(x=>{if(m.has(x.key))m.get(x.key).prev=x.qty;else m.set(x.key,{...x,cur:null,prev:x.qty});});return [...m.values()].sort((x,y)=>x.unit.localeCompare(y.unit,'ru')||(y.cur??-Infinity)-(x.cur??-Infinity));}
function productsPage(){
 const products=productData(),productUnits=[...new Set(products.map(x=>x.unit))],list=products.filter(x=>(!S.productUnit||x.unit===S.productUnit)&&C.norm(x.label+' '+x.brand+' '+x.collection+' '+catBy(x.cat).name).includes(C.norm(S.productSearch))),p=paginate(list,S.productPage);
 return pageHead('Товары','Справочник моделей, коллекций и производителей',button('Добавить объединение','editAlias','primary')+button('Excel','exportProducts'))+filters()+
 '<section class="panel"><div class="toolbar"><div class="field"><label>Группировка</label><select data-field="productLevel">'+opt([['model','Модели'],['brand','Производители'],['collection','Коллекции']],S.productLevel,x=>x[1],x=>x[0])+'</select></div><div class="field"><label>Единица измерения</label><select data-field="productUnit"><option value="">Все (раздельно)</option>'+opt(productUnits,S.productUnit)+'</select></div><div class="field"><label>Поиск</label><input data-field="productSearch" placeholder="Название, бренд, коллекция" value="'+E(S.productSearch)+'"></div></div></section>'+
 '<section class="panel"><div class="panel-head"><h2>Продажи товаров</h2><span class="small muted">'+list.length+' позиций</span></div>'+table(['Название','Категория','Период А','Период Б','Динамика','Магазинов','Вариантов',''],p.items.map(x=>[E(x.label)+'<div class="small muted">'+E(x.brand)+' · '+E(x.collection)+'</div>',E(catBy(x.cat).name),fmt(x.cur)+' '+E(x.unit),fmt(x.prev)+' '+E(x.unit),trend(C.pct(x.cur,x.prev)),x.stores.size,x.variants.size,S.productLevel==='model'?button('Объединить','editAlias','sm','data-match="'+E(x.label)+'"'):'']))+pagination(p,'products')+'</section>';
}
function selectedRows(){return visibleRows().filter(r=>r[0]===S.dataStore&&r[1]===+S.dataYear&&r[2]===+S.dataMonth&&r[3]===S.dataCategory);}
function dataPage(){
 const store=S.catalog.stores.find(x=>x.id===S.dataStore),ys=S.catalog.years.filter(x=>x.storeId===S.dataStore).map(x=>x.year).sort((a,b)=>b-a),cat=catBy(S.dataCategory),group=selectedRows(),found=group.filter(r=>C.norm(r[4]).includes(C.norm(S.dataSearch))),p=paginate(found,S.dataPage),enabled=!!store&&ys.includes(+S.dataYear)&&!!S.catalog.categories.find(x=>x.id===S.dataCategory),monthCounts=new Map();for(const r of visibleRows()){if(r[0]===S.dataStore&&r[1]===+S.dataYear&&r[3]===S.dataCategory)monthCounts.set(r[2],(monthCounts.get(r[2])||0)+1);}
 const draft=S.draft,draftList=draft?paginate(draft.rows,S.draftPage,12):null;const ready=enabled&&!S.busy&&!S.loading&&S.scopeKey===scopeKey();
 return pageHead('Данные продаж','Управление продажами по магазину, году, месяцу и категории',button('Справочники','goCatalog')+button('Синхронизировать','sync'))+
 '<section class="panel context-panel"><div class="panel-head"><h2>Период загрузки</h2></div><div class="toolbar"><div class="field"><label>Магазин</label><select data-field="dataStore">'+opt(S.catalog.stores,S.dataStore,x=>x.name+(x.archived?' (архив)':''),x=>x.id)+'</select></div><div class="field"><label>Год</label><select data-field="dataYear">'+opt(ys,S.dataYear)+'</select></div><div class="field"><label>Категория</label><select data-field="dataCategory">'+opt(S.catalog.categories,S.dataCategory,x=>x.name+' · '+x.unit,x=>x.id)+'</select></div>'+button('+ Год','editYear','sm')+button('+ Категория','editCategory','sm')+'</div><div class="month-grid data-months">'+C.short.map((m,i)=>'<button data-act="dataMonth" data-month="'+(i+1)+'" class="'+(S.dataMonth===i+1?'selected':'')+'">'+m+'<span class="month-count">'+(monthCounts.has(i+1)?monthCounts.get(i+1)+' строк':'—')+'</span></button>').join('')+'</div></section>'+
 (S.batch?batchPanel():!enabled&&store&&S.dataCategory?importBox():!enabled?'<section class="panel empty-onboard">'+empty('Сначала настройте структуру','Создайте магазин, год и категорию, чтобы загрузить продажи.')+'<div class="row center">'+button('Создать магазин','editStore','primary')+button('Создать год','editYear')+button('Создать категорию','editCategory')+'</div></section>':
 '<div class="cards">'+metric('Продажи категории',fmt(total(group)),cat.unit,'<span class="muted">'+C.months[S.dataMonth-1]+' '+S.dataYear+'</span>',true)+metric('Исходные позиции',fmt(group.length), '','<span class="muted">Единицы ширины сохраняются</span>')+metric('Модели',fmt(C.models(group,S.catalog).length),'','<span class="muted">После объединения</span>')+'</div>'+
 '<div class="split import-split"><section class="panel"><div class="panel-head"><div><h2>Загрузить продажи</h2><p class="small muted">A — товар, B — количество. Без дат — выбранный месяц. С датами — до 100 000 товарных строк за несколько лет.</p></div></div><div class="import-area"><label class="drop-zone" id="dropZone" for="files"><div class="drop-icon">'+icon('upload')+'</div><strong>Перетащите файл или выберите</strong><span>Excel, CSV · можно несколько файлов</span><input id="files" type="file" accept=".xlsx,.xls,.csv,.tsv,.txt" multiple></label><div class="small muted">Первый лист каждого Excel-файла. Несколько файлов объединяются.</div><hr class="subtle-rule"><label class="field-label" for="paste">Или вставьте два столбца из Excel</label><textarea id="paste" placeholder="Линолеум Juteks Motiv Danish OAK 2 (3м)&#9;158,250">'+E(S.paste)+'</textarea><div class="row">'+button('Проверить вставку','preview','primary')+button('Добавить вручную','manual','sm',!ready?'disabled':'')+button('Редактировать текущие','editCurrent','sm',!ready?'disabled':'')+'</div></div><p class="small muted" style="margin-top:10px">Подтверждённая загрузка заменит данные только выбранных магазина, года, месяца и категории. Остальные данные не изменятся.</p></section><section class="panel"><div class="panel-head"><div><h2>Предпросмотр импорта</h2><p class="small muted">'+E(store?.name||'')+' · '+E(C.months[S.dataMonth-1])+' '+S.dataYear+' · '+E(cat.name)+'</p></div>'+(draft?button('Очистить','clearDraft','sm'):'')+'</div>'+(draft?'<div class="row"><span class="chip green">Строк: '+draft.rows.length+'</span><span class="chip">Дубли: '+draft.duplicates+'</span><span class="chip gold">Исключено: '+draft.excluded.length+'</span><span class="chip '+(draft.errors.length?'red':'')+'">Ошибки: '+draft.errors.length+'</span></div><p style="margin:12px 0">Итого: <b>'+fmt(draft.total)+' '+E(cat.unit)+'</b></p>'+(draft.errors.length?'<div class="notice error">Исправьте ошибки перед сохранением. '+draft.errors.slice(0,8).map(x=>'<p>Строка '+x.line+': <b>'+E(x.name||'без названия')+'</b> · '+E(x.value??'')+' — '+E(x.reason)+'</p>').join('')+'</div>':'')+(draft.excluded.length?'<details><summary class="small muted">Исключённые позиции (до 15)</summary><p class="small muted">'+draft.excluded.slice(0,15).map(x=>E(x.name)).join('<br>')+'</p></details>':'')+table(['Товар','Количество'],draftList.items.map(x=>[E(x[0]),fmt(x[1])]))+pagination(draftList,'draft')+'<div style="margin-top:12px">'+button('Подтвердить замену','commitImport','primary',(draft.errors.length||!draft.rows.length||!ready||!sameTarget(draft.target,targetGroup()))?'disabled':'')+'</div>':empty('Ожидает данные','Выберите Excel-файл или вставьте строки, чтобы проверить импорт.'))+'</section></div>'+
 '<section class="panel"><div class="panel-head"><h2>Загруженные позиции</h2><div class="row"><input class="input search-input" data-field="dataSearch" value="'+E(S.dataSearch)+'" placeholder="Поиск позиции">'+button('Excel за месяц','exportData','sm')+button('За все годы','allData','sm')+button('Очистить категорию','deleteGroup','danger sm',!ready||!group.length?'disabled':'')+'</div></div>'+table(['Наименование','Количество','Модель','Производитель','Коллекция'],p.items.map(r=>{const i=C.identify(r[4],cat,S.catalog.aliases);return [E(r[4]),fmt(r[5])+' '+E(cat.unit),E(i.model),E(i.brand),E(i.collection)];}))+pagination(p,'data')+'</section>');
}
function catalogPage(){
 const tab=S.catTab,c=S.catalog;
 let content='',action='';
 if(tab==='stores'){action=button('+ Магазин','editStore','primary');content=table(['Название','Статус','Годов','Действия'],c.stores.map(s=>[E(s.name),s.archived?'<span class="chip">Архив</span>':'<span class="chip green">Активный</span>',c.years.filter(y=>y.storeId===s.id).length,'<div class="row" style="justify-content:flex-end">'+button('Изменить','editStore','sm','data-id="'+E(s.id)+'"')+button(s.archived?'Восстановить':'Архивировать','archiveStore','sm','data-id="'+E(s.id)+'"')+button('Удалить','deleteStore','sm danger','data-id="'+E(s.id)+'"')+'</div>']));}
 if(tab==='categories'){action=button('+ Категория','editCategory','primary');content=table(['Название','Единица','Включать','Исключать','Действия'],c.categories.map(x=>[E(x.name),E(x.unit),E(x.include||'—'),E(x.exclude||'—'),'<div class="row" style="justify-content:flex-end">'+button('Изменить','editCategory','sm','data-id="'+E(x.id)+'"')+button('Удалить','deleteCategory','sm danger','data-id="'+E(x.id)+'"')+'</div>']));}
 if(tab==='years'){action=button('+ Год','editYear','primary');content=table(['Магазин','Год','Месяцы','Действия'],c.years.slice().sort((a,b)=>b.year-a.year||storeBy(a.storeId).name.localeCompare(storeBy(b.storeId).name)).map(y=>[E(storeBy(y.storeId).name),y.year,'12',button('Удалить год','deleteYear','sm danger','data-store="'+E(y.storeId)+'" data-year="'+y.year+'"')]));}
 if(tab==='aliases'){action=button('+ Объединение','editAlias','primary');content=table(['Исходная модель','Единая модель','Производитель','Коллекция','Действия'],c.aliases.map(x=>[E(x.match),E(x.model),E(x.brand),E(x.collection),button('Изменить','editAlias','sm','data-match="'+E(x.match)+'"')+' '+button('Удалить','deleteAlias','sm danger','data-match="'+E(x.match)+'"')]));}
 return pageHead('Справочники','Магазины, общие категории, годы и правила объединения',action)+'<div class="tabs">'+[['stores','Магазины'],['categories','Категории'],['years','Годы'],['aliases','Объединения']].map(([id,l])=>'<button data-act="catalogTab" data-tab="'+id+'" class="'+(id===tab?'active':'')+'">'+l+'</button>').join('')+'</div><section class="panel"><div class="panel-head"><h2>'+({stores:'Магазины сети',categories:'Единый справочник категорий',years:'Годы магазинов',aliases:'Ручные правила идентификации'}[tab])+'</h2>'+''+'</div>'+content+'</section>'+(tab==='categories'?'<div class="notice info">Фильтры включения и исключения — через точку с запятой, без учёта регистра. Пустое правило допускает все позиции. Включение: хотя бы одно слово. Исключение: ни одного слова. Категории общие для всех магазинов.</div>':tab==='aliases'?'<div class="notice info">Укажите исходную модель и единую каноническую модель. Например, два разных написания коллекции можно свести к одному названию. Для линолеума ширина убирается автоматически. Производитель и коллекция определяются приблизительно; ручное правило имеет приоритет.</div>':'');
}
function settingsPage(){
 return pageHead('Синхронизация','Подключение Google Sheets и журнал изменений',button('↻ Проверить сейчас','sync','primary'))+
 '<section class="panel settings"><div class="panel-head"><h2>Подключение</h2><span class="chip '+(S.mode==='demo'?'gold':'green')+'">'+E(statusText())+'</span></div><div class="field"><label>Сервер Google Apps Script</label><input id="endpointSetting" type="url" '+(S.mode==='gas'?'disabled':'')+' value="'+E(S.endpoint)+'" placeholder="https://script.google.com/macros/s/…/exec"></div><div class="row" style="margin-top:12px">'+(S.mode==='gas'?'':button('Подключить Google Таблицу','connect','primary'))+(S.catalog.spreadsheetUrl?'<a class="btn" target="_blank" rel="noopener noreferrer" href="'+E(S.catalog.spreadsheetUrl)+'">Открыть таблицу ↗</a>':'')+button('Демо-режим','demo','')+(S.mode!=='demo'?button('Выйти','logout','danger'):'')+'</div><p class="small muted" style="margin-top:14px">Программа проверяет ревизию каждые 30 секунд, пока вкладка открыта. Новые записи Google Таблицы отображаются после обновления. Запись программы применяется сразу после подтверждения. При конфликте действует последняя успешно сохранённая операция.</p>'+'</section>'+
 '<section class="panel"><div class="panel-head"><h2>Журнал изменений</h2><span class="small muted">Последние 200 операций</span></div>'+table(['Дата и время','Источник','Действие','Описание'],S.journal.map(r=>[E(new Date(r[0]).toLocaleString('ru-RU')),E(r[1]),E(r[2]),E(r[3])]))+'</section>';
}
function render(preserve=null){
 const oldChart=$('.chart-container'),chartScroll=oldChart?.scrollLeft||0,active=document.activeElement,field=active?.dataset?.field,action=active?.dataset?.act,activeId=active?.id,activeDataset=active?.dataset?{...active.dataset}:null,selection=typeof active?.selectionStart==='number'?[active.selectionStart,active.selectionEnd]:null;
 if(S.mode!=='demo'&&!S.token){$('#app').innerHTML=loginPage();return;}
 const title=NAV.find(n=>n[0]===S.page)?.[2]||'Аналитика';
 const contents=({dashboard,history:timeline,data:dataPage,abc:abcPage,products:productsPage,catalog:catalogPage,settings:settingsPage}[S.page]||dashboard)();
 const banner=S.mode==='demo'?'<div class="demo-banner"><div>'+icon('info')+'<span><b>Демонстрационный режим</b><span class="demo-hint"> · данные вымышленные</span></span></div>'+button('Подключить таблицу','goSettings','sm')+'</div>':'';
 const warns=[...(S.catalog.warnings||[]),...S.warnings];const warnHtml=warns.length?'<details class="notice warning-list"><summary>'+icon('warning')+' Предупреждения: '+warns.length+'</summary>'+warns.map(x=>'<p>'+E(x)+'</p>').join('')+'</details>':'';
 const more=S.mobileMore?'<div class="mobile-menu-scrim" data-act="moreNav"></div><div class="mobile-menu" role="dialog" aria-label="Дополнительные разделы"><div class="panel-head"><h2>Управление</h2><button class="btn icon" data-act="moreNav" aria-label="Закрыть">×</button></div>'+NAV.slice(4).map(([id,i,l])=>'<button class="mobile-menu-item" data-nav="'+id+'">'+icon(i)+'<span>'+E(l)+'</span>'+icon('chevron')+'</button>').join('')+'</div>':'';
 $('#app').innerHTML='<div class="shell '+(S.collapsed?'compact':'')+'"><aside class="sidebar"><div class="brand"><div class="brand-logo" role="img" aria-label="Главпол — напольные покрытия"></div><div class="brand-caption">Аналитика продаж · 3.0</div></div><nav class="nav" aria-label="Основная навигация">'+navMarkup()+'</nav><div class="sidebar-bottom"><button class="connection-card" data-nav="settings"><div class="connection-icon">'+icon('database')+'</div><div><div class="status-dots" data-status>'+statusDot()+E(statusText())+'</div><div class="status-caption" data-last>Ожидание синхронизации</div></div>'+icon('chevron')+'</button>'+(S.mode!=='demo'?button('Выйти','logout','subtle'):'')+'</div></aside><div class="workspace"><header class="topbar"><div class="topbar-title"><button class="collapse btn icon" aria-label="Свернуть или раскрыть меню" data-act="collapse">'+icon(S.collapsed?'chevron':'left')+'</button><span class="mobile-brand">Главпол</span><span class="desktop-crumb">Аналитика продаж</span>'+icon('chevron')+'<b>'+E(title)+'</b></div><div class="topbar-actions"><div class="topbar-sync"><div class="status-dots" data-status>'+statusDot()+E(statusText())+'</div><span class="status-caption" data-last></span></div>'+button('↻','sync','icon','title="Обновить данные"')+'</div></header><main class="main" aria-busy="'+(S.loading||S.busy)+'">'+banner+warnHtml+(S.status?'<div class="notice error">'+icon('warning')+'<div><b>Не удалось обновить данные</b><p>'+E(S.status)+'</p></div>'+button('Повторить','sync','sm')+'</div>':'')+((S.loading||S.busy)?'<div class="load-status" role="status"><span class="spinner"></span>Загрузка данных…</div>':'')+contents+'</main></div><nav class="mobile-nav" aria-label="Мобильная навигация">'+navMarkup(true)+'</nav>'+more+'</div>';
 updateStatus();
 prefs();decorate();
 if(preserve){const target=document.querySelector('[data-details="'+preserve+'"]');if(target)target.open=true;}
 document.querySelectorAll('.selector').forEach(x=>x.addEventListener('toggle',()=>{if(x.open)document.querySelectorAll('.selector[open]').forEach(y=>{if(y!==x)y.open=false;});}));
 document.querySelectorAll('.field').forEach((el,i)=>{const label=el.querySelector('label'),control=el.querySelector('input,select,textarea');if(label&&control){if(!control.id)control.id='field-'+S.page+'-'+i;label.htmlFor=control.id;}else if(label){const summary=el.querySelector('summary');if(summary)summary.setAttribute('aria-label',label.textContent.trim()+': '+summary.textContent.trim());}});
 const newChart=$('.chart-container');if(newChart)newChart.scrollLeft=chartScroll;
 let focusTarget=null;
 if(activeId&&activeId!=='app')focusTarget=document.getElementById?.(activeId);
 if(!focusTarget&&(field||action)&&activeDataset){focusTarget=[...document.querySelectorAll(field?'[data-field]':'[data-act]')].find(x=>Object.entries(activeDataset).every(([k,v])=>x.dataset[k]===v));}
 if(focusTarget&&!focusTarget.disabled){focusTarget.focus?.({preventScroll:true});if(selection)try{focusTarget.setSelectionRange?.(...selection);}catch{}}
}

function changePage(page){
 if(S.page==='data'&&page!=='data'&&!discardDraft())return;
 S.mobileMore=false;S.page=page;clearTimeout(reloadTimer);
 if(page==='settings'){request('logs').then(r=>{if(S.page==='settings'){S.journal=r.rows;render();}}).catch(e=>notify(e.message,true));}
 render();loadData();window.scrollTo({top:0,behavior:'instant'});
}
let reloadTimer;function refilter(detail){S.chartFocus=0;S.productPage=S.abcPage=0;render(detail);clearTimeout(reloadTimer);if(S.scopeKey!==scopeKey())reloadTimer=setTimeout(()=>loadData(true),160);}
function valueFields(name,label,value='',type='text',extra=''){return '<div class="field"><label>'+label+'</label><input name="'+name+'" type="'+type+'" value="'+E(value)+'" '+extra+'></div>';}
function modal(title,body,save,submitLabel='Сохранить'){
 const dlg=$('#dialog');dlg.innerHTML='<form class="dialog-form" id="modalForm"><div class="row between"><h2>'+title+'</h2><button class="btn sm" type="button" data-act="closeModal" aria-label="Закрыть">×</button></div>'+body+'<div class="row"><button class="btn" type="button" data-act="closeModal">Отмена</button><button class="btn primary" type="submit">'+submitLabel+'</button></div></form>';S.dialog=save;dlg.showModal();
}
function confirmAction(title,message,label='Подтвердить',danger=false){
 const dlg=$('#dialog');if(!dlg?.addEventListener)return Promise.resolve(confirm(title+'\n'+message));
 return new Promise(resolve=>{
  let done=false;const finish=v=>{if(done)return;done=true;resolve(v);};
  dlg.addEventListener('close',()=>finish(false),{once:true});
  modal(title,'<div class="confirm-message">'+icon(danger?'warning':'info')+'<p>'+E(message).replace(/\n/g,'<br>')+'</p></div>',()=>{finish(true);dlg.close();},label);
  if(danger)dlg.querySelector('button[type="submit"]')?.classList.add('danger-solid');
 });
}
async function manage(p){
 if(S.busy)return;S.busy=true;try{
 const c=await request('manage',p),oldStores=S.catalog.stores.map(s=>s.id),oldCats=S.catalog.categories.map(s=>s.id);
 applyCatalog(c);S.scopeKey='';
 if(p.kind==='stores'&&p.mode!=='delete'&&!p.id){const created=c.stores.find(s=>!oldStores.includes(s.id));if(created){S.dataStore=created.id;S.storesA=[...new Set([...S.storesA,created.id])];S.storesB=[...new Set([...S.storesB,created.id])];}}
 if(p.kind==='categories'&&p.mode!=='delete'&&!p.id){const created=c.categories.find(x=>!oldCats.includes(x.id));if(created){S.categories=[...new Set([...S.categories,created.id])];S.dataCategory=created.id;}}
 if(p.kind==='years'&&p.mode!=='delete'){S.dataStore=p.storeId;S.dataYear=+p.year;}
 if($('#dialog').open)$('#dialog').close();const ok=await loadData(false,true);if(ok)S.revision=c.revision;notify('Изменения сохранены.');
 }catch(e){notify(e.message,true);throw e;}finally{S.busy=false;render();}
}
function editStore(id){const x=S.catalog.stores.find(s=>s.id===id);modal(x?'Изменить магазин':'Новый магазин',valueFields('name','Внутреннее название',x?.name,'text','required maxlength="200"')+'<label class="check"><input type="checkbox" name="archived" '+(x?.archived?'checked':'')+'>Архивный магазин</label>',f=>manage({kind:'stores',mode:'save',id:x?.id,name:f.get('name').trim(),archived:f.has('archived')}));}
function editCategory(id){const x=S.catalog.categories.find(s=>s.id===id);modal(x?'Изменить категорию':'Новая категория',valueFields('name','Название категории',x?.name,'text','required maxlength="200"')+valueFields('unit','Единица измерения',x?.unit||'м²','text','required list="units"')+'<datalist id="units"><option value="м²"><option value="шт."><option value="м"><option value="уп."><option value="кг"></datalist>'+valueFields('include','Включать слова (через ;)',x?.include||'')+valueFields('exclude','Исключать слова (через ;)',x?.exclude||'')+'<p class="small muted">Например, для плинтуса: «плинтус». Проверка выполняется и при загрузке, и при чтении таблицы.</p>',f=>manage({kind:'categories',mode:'save',id:x?.id,name:f.get('name').trim(),unit:C.unit(f.get('unit')),include:f.get('include'),exclude:f.get('exclude')}));}
function editYear(){if(!S.catalog.stores.length){notify('Сначала создайте магазин.',true);editStore();return;}modal('Создать год','<div class="field"><label>Магазин</label><select name="storeId">'+opt(S.catalog.stores,S.dataStore,x=>x.name,x=>x.id)+'</select></div>'+valueFields('year','Год',todayY(),'number','required min="1900" max="2200"')+'<p class="small muted">Автоматически появятся 12 месяцев и новая вкладка Google Таблицы. Данные в пустых месяцах не считаются продажами.</p>',f=>manage({kind:'years',mode:'save',storeId:f.get('storeId'),year:+f.get('year')}));}
function editAlias(match=''){const x=S.catalog.aliases.find(a=>C.norm(a.match)===C.norm(match));modal('Объединить модели',valueFields('match','Исходная модель',x?.match||match,'text','required')+valueFields('model','Единое название',x?.model||match,'text','required')+valueFields('brand','Производитель',x?.brand||'')+valueFields('collection','Коллекция',x?.collection||'')+'<p class="small muted">Создайте такое правило для каждого варианта написания, который нужно объединить. Исходные данные не изменятся.</p>',f=>manage({kind:'aliases',mode:'save',match:f.get('match').trim(),model:f.get('model').trim(),brand:f.get('brand'),collection:f.get('collection')}));}
function targetGroup(){return {storeId:S.dataStore,year:+S.dataYear,month:+S.dataMonth,categoryId:S.dataCategory};}
function sameTarget(a,b){return !!a&&!!b&&a.storeId===b.storeId&&a.year===b.year&&a.month===b.month&&a.categoryId===b.categoryId;}
function discardDraft(){if(S.saving)return false;if(S.batch?.groups.some(g=>g.on)||S.draft||S.paste.trim()){if(!confirm('Сменить раздел или период? Несохранённые данные будут очищены.'))return false;S.paste='';S.draft=null;}S.batch=null;return true;}
function previewRows(rows,target=targetGroup()){
 if(S.busy||!sameTarget(target,targetGroup()))return;
 S.draft=null;S.batch=null;render();
 const groups=C.datedImport(rows,catBy(target.categoryId));if(groups)return inspectBatch(groups);
 if(!S.dataCategory||!S.catalog.years.some(y=>y.storeId===target.storeId&&y.year===target.year)||!sameTarget(target,targetGroup())){notify('Выберите магазин, год, месяц и категорию. Период загрузки изменился.',true);return;}
 S.draft={...C.prepare(rows,catBy(target.categoryId)),target,checkedRevision:S.revision};S.draftPage=0;render();
 notify('Предпросмотр: '+S.draft.rows.length+' строк; ошибок '+S.draft.errors.length+'.');
}
let xlsxPromise;async function xlsx(){if(globalThis.XLSX)return globalThis.XLSX;if(!xlsxPromise)xlsxPromise=new Promise((resolve,reject)=>{const s=document.createElement('script');s.src='https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js';s.async=true;s.onload=()=>globalThis.XLSX?resolve(globalThis.XLSX):reject(Error('Библиотека Excel не загрузилась'));s.onerror=()=>reject(Error('Библиотека Excel недоступна. Используйте CSV или вставку столбцов.'));document.head.append(s);});try{return await xlsxPromise;}catch(e){xlsxPromise=null;throw e;}}
async function fileImport(files){
 if(!files.length||S.draftBusy||S.busy)return;
 const target=targetGroup(),all=[];S.draftBusy=true;S.draft=null;S.paste='';render();notify('Чтение '+files.length+' файл(ов)…');
 try{
  for(const f of files){if(/\.(csv|tsv|txt)$/i.test(f.name)){for(const row of C.parseDelimited(await f.text()))all.push(row);}else{const X=await xlsx(),wb=X.read(await f.arrayBuffer(),{type:'array',cellNF:true,cellFormula:false,cellHTML:false});const rows=X.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{header:1,raw:true,defval:''});const sheet=wb.Sheets[wb.SheetNames[0]],base=X.utils.decode_range(sheet['!ref']||'A1').s;
 for(const [i,row] of rows.entries()){
 if(typeof row[0]==='number'){
 const cell=sheet[X.utils.encode_cell({r:base.r+i,c:base.c})];
 if(cell?.z&&X.SSF.is_date(cell.z)){
 const dt=X.SSF.parse_date_code(row[0],{date1904:!!wb.Workbook?.WBProps?.date1904});
 if(!dt)throw Error('Ошибка даты Excel в строке '+(i+1));row[0]=[dt.d,dt.m,dt.y].join('.');
 }}
 all.push(row);
 }}}
  if(S.page!=='data'||!sameTarget(target,targetGroup()))throw Error('Период загрузки изменился. Выберите файл заново.');
  await previewRows(all,target);
 }catch(e){notify(e.message,true);}finally{S.draftBusy=false;}
}
async function commitImport(clear=false){
 if(S.busy||S.draftBusy||S.loading||S.scopeKey!==scopeKey())return;
 const target=targetGroup(),d=clear?{rows:[],errors:[],target}:S.draft;
 if(!d||d.errors.length||(!clear&&!d.rows.length))return;
 if(!sameTarget(d.target,target)){notify('Период изменился. Проверьте импорт заново.',true);return;}
 const title=storeBy(target.storeId).name+' · '+C.months[target.month-1]+' '+target.year+' · '+catBy(target.categoryId).name;
 const replacement=clear?'Удалить все продажи?':'Заменить существующие данные ('+selectedRows().length+' строк) на '+d.rows.length+' строк?';
 if(!await confirmAction(clear?'Удалить продажи?':'Подтвердить замену?',replacement+'\n'+title+(d.checkedRevision&&d.checkedRevision!==S.revision?'\nТаблица обновлялась после предпросмотра; сохраняется последняя операция.':''),clear?'Удалить':'Заменить',true))return;
 S.busy=true;try{const result=await request('replace',{...target,rows:d.rows});S.draft=null;S.paste='';S.scopeKey='';await loadData(false,true);notify('Сохранено '+result.count+' строк.');}catch(e){notify(e.message,true);S.scopeKey='';await loadData(false,true);}finally{S.busy=false;render();}
}
function downloadCSV(name,rows){const cell=v=>{let t=String(v??'');if(typeof v==='number')t=t.replace('.',',');else if(/^[=+@\-]/.test(t))t="'"+t;return '"'+t.replace(/"/g,'""')+'"';};const csv='\uFEFF'+rows.map(r=>r.map(cell).join(';')).join('\r\n');const blob=new Blob([csv],{type:'text/csv;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),4000);}
async function exportRows(name,rows){try{const X=await xlsx(),wb=X.utils.book_new();X.utils.book_append_sheet(wb,X.utils.aoa_to_sheet(rows),'Отчёт');X.writeFile(wb,name+'.xlsx');notify('Отчёт выгружен.');}catch(e){downloadCSV(name,rows);notify('Excel-библиотека недоступна. Отчёт сохранён как CSV.');}}
function exportDashboard(){const {a,b}=chosen(),cats=C.compare(a,b,r=>r[3],S.categories);return exportRows('Аналитика-продаж',[['Основной период',S.periodA.map(C.dateLabel).join(', ')],['Период сравнения',S.periodB.map(C.dateLabel).join(', ')],['Категория','Ед.','Период А','Период Б','Изменение','Динамика %'],...cats.map(x=>[catBy(x.key).name,catBy(x.key).unit,x.cur,x.prev,x.change,x.pct]),[],['Магазин','Ед.','Период А','Период Б','Динамика %'],...[...new Set(S.catalog.categories.map(c=>c.unit))].flatMap(u=>C.compare(division(a,u),division(b,u),r=>r[0]).map(x=>[storeBy(x.key).name,u,x.cur,x.prev,x.pct]))]);}
function exportABC(){const {a,b}=chosen();return exportRows('ABC-анализ',[['Модель','Категория','Производитель','Коллекция','Ед.','Продажи А','Продажи Б','Доля %','Накопленная доля %','ABC период А','ABC период Б','Магазинов'],...C.abcComparison(a,b,S.catalog,S.abcA,S.abcB,S.level).map(x=>[x.label,catBy(x.cat).name,x.brand,x.collection,x.unit,x.qty,x.prevQty,x.share,x.cumulative,x.klass,x.prevClass,x.stores])]);}
function exportProducts(){return exportRows('Товары',[['Модель','Категория','Производитель','Коллекция','Ед.','Период А','Период Б','Динамика %'],...productData().map(x=>[x.label,catBy(x.cat).name,x.brand,x.collection,x.unit,x.cur,x.prev,C.pct(x.cur,x.prev)])]);}
function forceConnection(){const input=$('#endpointSetting'),url=input?.value.trim();if(!url||!/^https:\/\/script\.google\.com\/macros\/s\/[^/?]+\/exec\/?$/.test(url)){notify('Введите URL развёрнутого Apps Script, заканчивающийся /exec.',true);return;}if(S.token)request('logout').catch(()=>{});S.endpoint=url;storage.set('sa-endpoint',url);S.mode='remote';S.token='';S.started=false;S.catalog=EMPTY;S.rows=[];S.scopeKey='';S.status='';try{sessionStorage.removeItem('sa-token');}catch{}render();}
document.addEventListener('submit',async e=>{
 if(e.target.id==='loginForm'){e.preventDefault();const f=new FormData(e.target);if(S.mode!=='gas'){const endpoint=String(f.get('endpoint')||'').trim();if(!/^https:\/\/script\.google\.com\/macros\/s\/[^/?]+\/exec\/?$/.test(endpoint)){notify('Некорректная ссылка Apps Script.',true);return;}S.endpoint=endpoint;storage.set('sa-endpoint',endpoint);}try{const r=await request('login',{},f.get('password'));S.token=r.token;try{sessionStorage.setItem('sa-token',S.token);}catch{}S.status='';S.page='dashboard';await start(true);}catch(err){S.status=err.message;render();notify('Не удалось войти. '+err.message,true);}return;}
 if(e.target.id==='modalForm'){e.preventDefault();try{await S.dialog(new FormData(e.target));}catch{}return;}
});
document.addEventListener('click',async e=>{
 if(S.saving)return;
 const nav=e.target.closest('[data-nav]');if(nav){changePage(nav.dataset.nav);return;}
 const t=e.target.closest('[data-act]');if(!t)return;e.preventDefault();const a=t.dataset.act,d=t.dataset,which=d.which,detail=t.closest('[data-details]')?.dataset.details;
 if(a==='collapse'){S.collapsed=!S.collapsed;render();return;}
 if(a==='allData'){
 if(S.busy)return;const {storeId,categoryId}=targetGroup(),output=[];
 const name=storeBy(storeId).name+' — '+catBy(categoryId).name;S.busy=true;render();
 try{let rev;for(const year of S.catalog.years.filter(x=>x.storeId===storeId).map(x=>x.year).sort((a,b)=>a-b)){
 const part=await request('data',{years:[year],storeIds:[storeId],categoryIds:[categoryId]});
 if(rev&&rev!==part.revision)throw Error('Данные изменились во время выгрузки. Повторите.');
 rev=part.revision;
 for(let m=1;m<=12;m++){const list=part.rows.filter(r=>r[2]===m);if(!list.length)continue;
 output.push([new Date(year,m,0).getDate()+'.'+String(m).padStart(2,'0')+'.'+year+' 23:59:59',total(list)]);
 for(const r of list)output.push([r[4],r[5]]);
 }}
 if(output.length)await exportRows(name,output);else notify('Нет данных');
 }catch(e){notify(e.message,true);}finally{S.busy=false;render();}return;
 }
 if(a==='historyExcel'){if(S.report)exportRows('Динамика',S.report);else notify('Дождитесь загрузки данных');return;}
 if(a==='paginate'&&which==='matrix'){S.history.page=Math.max(0,S.history.page+Number(d.step));render();return;}
 if(['allMonths','commonMonths','histMonth'].includes(a)){
 const h=S.history,m=+d.i;
 const months=a==='allMonths'?C.short.map((_,i)=>i+1):a==='commonMonths'?(S.report&&S.common||[]):h.months.includes(m)?h.months.filter(x=>x!==m):[...h.months,m];
 if(!months.length)return notify(a==='commonMonths'?'Общих месяцев нет':'Оставьте хотя бы один месяц',true);
 h.months=months.slice().sort((x,y)=>x-y);h.page=0;render();return;}
 if(a==='saveBatch'){await saveBatch();return;}
 if(a==='closeBatch'){S.batch=null;S.paste='';render();return;}
 if(['fresh','every','none'].includes(a)){for(const g of S.batch.groups)g.on=!g.done&&!g.blocked&&(a==='every'||a==='fresh'&&!g.old);render();return;}
 if(a==='closeDetails'){t.closest('details').open=false;loadData();return;}
 if(a==='calendarYear'){S['calYear'+which]+=+d.step;render(detail);return;}
 if(a==='toggleMonth'){const key=C.periodKey(S['calYear'+which],+d.month),p='period'+which;S[p]=S[p].includes(key)?S[p].filter(x=>x!==key):[...S[p],key];refilter(detail);return;}
 if(a==='wholeYear'||a==='clearPeriod'||a==='preset'){const k='period'+which,y=S['calYear'+which];if(a==='wholeYear')S[k]=[...new Set([...S[k],...C.months.map((_,i)=>C.periodKey(y,i+1))])];else if(a==='clearPeriod')S[k]=[];else if(d.preset==='quarter'||d.preset==='half')S[k]=Array.from({length:d.preset==='quarter'?3:6},(_,i)=>C.periodKey(y,i+1));else{const date=new Date();if(d.preset==='last')date.setMonth(date.getMonth()-1);S[k]=[C.periodKey(date.getFullYear(),date.getMonth()+1)];S['calYear'+which]=date.getFullYear();}refilter(detail);return;}
 if(a==='selectAll'||a==='selectNone'){const items=which==='categories'?S.catalog.categories:S.catalog.stores;S[which]=a==='selectAll'?items.map(x=>x.id):[];refilter(detail);return;}
 if(a==='previous'){S.periodB=S.periodA.map(x=>{const [y,m]=x.split('-');return C.periodKey(+y-1,+m)});S.calYearB=S.calYearA-1;refilter();return;}
 if(a==='chartPoint'){S.chartFocus=+d.index;render();return;}if(a==='moreNav'){S.mobileMore=!S.mobileMore;render();return;}if(a==='chartUnit'){S.chartUnit=d.value;S.chartFocus=0;render();return;}if(a==='rankSort'){S.rankSort=d.value;render();return;}
 if(a==='drill'){S.categories=[d.id];changePage('products');return;}
 if(a==='goData'){changePage('data');return;}if(a==='goCatalog'){changePage('catalog');return;}if(a==='goSettings'){changePage('settings');return;}
 if(a==='sync'){sync(true);return;}if(a==='connect'){forceConnection();return;}if(a==='logout'){logout();return;}
 if(a==='demo'){if(S.token)request('logout').catch(()=>{});S.mode='demo';S.token='';S.started=false;S.status='';S.scopeKey='';S.rows=[];S.page='dashboard';await start(true);return;}
 if(a==='catalogTab'){S.catTab=d.tab;render();return;}
 if(a==='editStore'){editStore(d.id);return;}if(a==='editCategory'){editCategory(d.id);return;}if(a==='editYear'){editYear();return;}if(a==='editAlias'){editAlias(d.match||'');return;}
 if(a==='archiveStore'){const s=S.catalog.stores.find(x=>x.id===d.id);if(s){try{await manage({kind:'stores',mode:'save',id:s.id,name:s.name,archived:!s.archived});}catch{}}return;}
 if(a==='deleteStore'||a==='deleteCategory'||a==='deleteYear'||a==='deleteAlias'){const label=a==='deleteStore'?storeBy(d.id).name:a==='deleteCategory'?catBy(d.id).name:a==='deleteYear'?storeBy(d.store).name+' · '+d.year:d.match||'';if(!await confirmAction('Точно хотите удалить?',label+(a==='deleteYear'?'\nВсе продажи выбранного года будут удалены без корзины.':'\nУдаление невозможно отменить.'),'Удалить',true))return;const p={kind:{deleteStore:'stores',deleteCategory:'categories',deleteYear:'years',deleteAlias:'aliases'}[a],mode:'delete',id:d.id,storeId:d.store,year:+d.year,match:d.match};try{await manage(p);}catch{}return;}
 if(a==='closeModal'){$('#dialog').close();return;}
 if(a==='dataMonth'){if(!discardDraft())return;S.dataMonth=+d.month;S.dataPage=0;render();return;}
 if(a==='preview'){if(S.draftBusy)return;S.paste=$('#paste')?.value||'';try{await previewRows(C.parseDelimited(S.paste));}catch(e){notify(e.message,true);}return;}
 if(a==='manual'){if(S.loading||S.scopeKey!==scopeKey())return;modal('Добавить позицию',valueFields('name','Наименование','','text','required')+valueFields('qty','Количество','','text','required placeholder="10,250"'),f=>{const qty=C.num(f.get('qty'));if(!Number.isFinite(qty)){notify('Некорректное количество',true);throw Error('qty');}if(S.draft?.errors.length){notify('Исправьте ошибки предпросмотра, прежде чем добавлять строку.',true);throw Error('preview errors');}const rows=S.draft?S.draft.rows:selectedRows().map(r=>[r[4],r[5]]);previewRows([...rows,[f.get('name'),qty]]);$('#dialog').close();},'В предпросмотр');return;}
 if(a==='editCurrent'){S.paste=selectedRows().map(r=>r[4]+'\t'+String(r[5]).replace('.',',')).join('\n');render();return;}
 if(a==='clearDraft'){S.draft=null;S.paste='';render();return;}if(a==='commitImport'){await commitImport();return;}if(a==='deleteGroup'){await commitImport(true);return;}
 if(a==='print'){if(['abc','history'].includes(S.page)){S.printAll=true;render();try{window.print();}finally{S.printAll=false;render();}}else window.print();return;}if(['exportDashboard','exportABC','exportProducts','exportData'].includes(a)&&(S.loading||S.scopeKey!==scopeKey())){notify('Дождитесь загрузки данных для отчёта.',true);return;}if(a==='exportDashboard'){exportDashboard();return;}if(a==='exportABC'){exportABC();return;}if(a==='exportProducts'){exportProducts();return;}if(a==='exportData'){exportRows('Продажи-'+S.dataYear+'-'+S.dataMonth,[['Наименование','Количество'],...selectedRows().map(r=>[r[4],r[5]])]);return;}
 if(a==='resetABC'){S.abcA=80;S.abcB=95;render();return;}if(a==='paginate'){const k={abc:'abcPage',products:'productPage',data:'dataPage',draft:'draftPage'}[which];S[k]=Math.max(0,S[k]+Number(d.step));render();return;}
});
document.addEventListener('change',async e=>{
 const t=e.target,f=t.dataset.field;
 if(S.saving)return;
 if(f==='batch'){
 S.batch.groups[+t.value].on=t.checked;
 const selected=S.batch.groups.filter(g=>g.on&&!g.done);
 const label=$('#batch .batchfoot b'),save=$('#batch [data-act="saveBatch"]');
 if(label&&save){label.textContent=selected.length+' мес. · '+fmt(selected.reduce((n,g)=>n+g.total,0))+' '+catBy(S.batch.categoryId).unit;save.disabled=!selected.length||S.busy;}else render();return;}
 if(t.dataset.h){const h=S.history,k=t.dataset.h;h[k]=['from','to'].includes(k)?+t.value:t.value;
 if(h.from>h.to){if(k==='from')h.to=h.from;else h.from=h.to;}
 if(['level','cat','from','to'].includes(k))h.item='';
 h.page=0;h.search='';refilter();return;}
 if(f==='calendarYear'){S['calYear'+t.dataset.which]=+t.value;render('period'+t.dataset.which);return;}
 if(t.id==='files'){await fileImport([...t.files]);return;}
 if(f==='filter'){const k=t.dataset.which;S[k]=t.checked?[...new Set([...S[k],t.value])]:S[k].filter(x=>x!==t.value);refilter(t.closest('[data-details]')?.dataset.details);return;}
 if(f==='separate'){S.separate=t.checked;if(S.separate)S.storesB=[...S.storesA];refilter();return;}
 if(['dataStore','dataYear','dataCategory'].includes(f)){if(!discardDraft()){render();return;}S[f]=f==='dataYear'?+t.value:t.value;S.dataPage=0;defaultFilters();render();if(f!=='dataCategory')await loadData();return;}
 if(f==='abcA'||f==='abcB'){const n=+t.value;if(n<=0||n>=100||(f==='abcA'&&n>=S.abcB)||(f==='abcB'&&n<=S.abcA)){notify('Границы: 0 < A < B < 100',true);render();return;}S[f]=n;render();return;}
 if(['level','productLevel','productUnit'].includes(f)){S[f]=t.value;S.abcPage=0;S.productPage=0;render();}
});
document.addEventListener('input',e=>{const t=e.target;if(t.dataset?.field==='matrix'){S.history.search=t.value;S.history.page=0;render();return;}if(t.id==='paste'){S.paste=t.value;if(S.draft){S.draft=null;render()}return;}if(['abcSearch','productSearch','dataSearch'].includes(t.dataset.field)){const k=t.dataset.field,pos=t.selectionStart;S[k]=t.value;S.abcPage=S.productPage=S.dataPage=0;render();const i=document.querySelector('[data-field="'+k+'"]');i?.focus();i?.setSelectionRange(pos,pos);}});
document.addEventListener('click',e=>{if(!e.target.closest('.selector')){const open=document.querySelector('.selector[open]');if(open){open.open=false;loadData();}}});
document.addEventListener('dragover',e=>{const zone=e.target.closest('#dropZone');if(zone){e.preventDefault();zone.classList.add('dragging');}});
document.addEventListener('dragleave',e=>{const zone=e.target.closest('#dropZone');if(zone)zone.classList.remove('dragging');});
document.addEventListener('drop',e=>{const zone=e.target.closest('#dropZone');if(zone){e.preventDefault();zone.classList.remove('dragging');fileImport([...e.dataTransfer.files]);}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){const open=document.querySelector('.selector[open]');if(open){open.open=false;open.querySelector('summary')?.focus();loadData();}else if(S.mobileMore){S.mobileMore=false;render();}}});
function sourceTarget(){return S.dataStore+'|'+S.dataCategory}
async function inspectBatch(groups){
 const target=sourceTarget(),storeId=S.dataStore,categoryId=S.dataCategory;
 S.busy=true;S.batch=null;S.draft=null;render();
 try{
 const years=[...new Set(groups.map(g=>g.year))],counts={};let rev;
 for(const year of years){
 const result=await request('monthStatus',{storeId,categoryId,years:[year]});
 if(rev&&result.revision!==rev)throw Error('Таблица обновилась. Повторите проверку.');
 rev=result.revision;Object.assign(counts,result.counts);
 }
 if(target!==sourceTarget()||S.page!=='data')return;
 for(const g of groups){g.old=counts[g.k]||0;g.on=!g.old&&!g.blocked;g.done=false;}
 S.batch={groups,target,storeId,categoryId,rev};
 }catch(e){notify('Не удалось проверить месяцы. Проверьте обновление Code.gs. '+e.message,true);}
 finally{S.busy=false;render();$('#batch')?.scrollIntoView?.({block:'nearest'});}
}
function batchPanel(){
 const b=S.batch;if(!b)return '';
 const selected=b.groups.filter(g=>g.on&&!g.done),warn=b.groups.filter(g=>g.mismatch);
 return '<section class="panel" id="batch"><div class="panel-head"><div><h2>Проверка по месяцам</h2><p>'+E(storeBy(b.storeId).name)+' · '+E(catBy(b.categoryId).name)+' · '+b.groups.length+' мес.</p></div><div class="row">'+button('Только новые','fresh')+button('Выбрать все','every')+button('Снять выбор','none')+button('Закрыть','closeBatch')+'</div></div>'+
 (warn.length?'<p class="notice">Расхождений с итогами или отсутствующих итогов — '+warn.length+'. Сверка сделана до фильтрации. Можно продолжить.</p>':'')+
 table(['Загрузить','Месяц','В базе','Итог из файла','До фильтра','После фильтра','Строк','Проверка'],b.groups.map((g,i)=>[
 '<input id="batch-'+i+'" aria-label="'+C.dateLabel(g.k)+'" type="checkbox" data-field="batch" value="'+i+'" '+(g.on?'checked ':'')+(g.done||g.blocked?'disabled':'')+'>',C.dateLabel(g.k),g.old||'—',fmt(g.expected),fmt(g.raw),fmt(g.total),g.rows.length,
 g.done?'<span class="chip green">Сохранено</span>':g.blocked?'<span class="negative">'+(g.errors.length?'Ошибка в строке '+g.errors[0].line:'Нет товаров')+'</span>':'<span class="chip '+(g.mismatch?'red':g.old?'gold':'green')+'">'+(g.mismatch?'Проверить итог · ':'')+(g.old?'Замена':'Новый')+'</span>']))+
 '<div class="row between batchfoot"><b>'+selected.length+' мес. · '+fmt(selected.reduce((n,g)=>n+g.total,0))+' '+E(catBy(b.categoryId).unit)+'</b>'+button('Записать выбранные месяцы','saveBatch','primary',selected.length&&!S.busy?'':'disabled')+'</div><p role="status" id="progress">'+E(b.message||'')+'</p></section>';
}
async function saveBatch(){
 const b=S.batch;if(!b||S.busy||b.target!==sourceTarget())return;
 const todo=b.groups.filter(x=>x.on&&!x.done&&!x.blocked);if(!todo.length)return;
 const old=todo.filter(x=>x.old),warn=todo.filter(x=>x.mismatch);
 if(!await confirmAction('Записать '+todo.length+' мес.?',storeBy(b.storeId).name+' · '+catBy(b.categoryId).name+'\nЗаменить заполненные месяцы: '+(old.map(x=>C.dateLabel(x.k)).join(', ')||'нет')+'\nИтоги требуют проверки: '+warn.length+'. Остальные месяцы сохранятся.','Записать',!!old.length))return;
 if(S.batch!==b||b.target!==sourceTarget()||S.busy)return;
 S.busy=true;S.saving=true;let n=0;render();
 try{
 let c=await request('catalog');if(c.revision!==b.rev)throw Error('Таблица изменилась. Проверьте выгрузку заново.');
 for(const g of todo){
 const progress=$('#progress');if(progress)progress.textContent='Запись '+(n+1)+' из '+todo.length+' · '+C.dateLabel(g.k);
 if(!c.years.some(y=>y.storeId===b.storeId&&y.year===g.year)){
 c=await request('manage',{kind:'years',mode:'save',storeId:b.storeId,year:g.year,expectedRevision:b.rev});b.rev=c.revision;
 }
 const result=await request('replace',{storeId:b.storeId,categoryId:b.categoryId,year:g.year,month:g.month,rows:g.rows,bulk:true,overwrite:!!g.old,expectedRevision:b.rev});
 b.rev=result.revision;g.done=true;g.on=false;n++;
 }
 S.history.from=Math.min(S.history.from,todo[0].year);S.history.to=Math.max(S.history.to,todo.at(-1).year);b.message='Записано месяцев за этот запуск — '+n+'.';S.dataYear=todo.at(-1).year;S.dataMonth=todo.at(-1).month;S.dataPage=0;S.dataSearch='';S.paste='';
 }catch(e){b.message='Подтверждено '+n+' из '+todo.length+'. '+e.message+' Проверьте последний месяц перед повтором.';notify(b.message,true);}
 finally{S.saving=false;S.busy=false;S.scopeKey='';render();await sync(true);}
}
function importBox(){
 return '<section class="panel"><div class="panel-head"><div><h2>Загрузить продажи</h2><p>Выберите магазин и категорию. Для нескольких лет вставьте блоки с датами или загрузите файл.</p></div></div><div class="import-area"><label class="drop-zone" id="dropZone" for="files">'+icon('upload')+'Выбрать Excel или CSV<input id="files" type="file" accept=".xlsx,.xls,.csv,.tsv,.txt" multiple></label><textarea id="paste" placeholder="30.11.2025 23:59:59&#9;308,662">'+E(S.paste)+'</textarea>'+button('Проверить вставку','preview','primary')+'</div></section>';
}

const prefsKey=()=> 'analytics3:'+S.mode+':'+(S.catalog.spreadsheetUrl||S.endpoint||'local');
const controls=['periodA','periodB','calYearA','calYearB','storesA','storesB','categories','separate','chartUnit','dataYear','dataMonth','dataStore','dataCategory','collapsed','history','abcA','abcB'];
function prefs(load=false){
 if(!S.started||!S.catalog.categories.length||!S.history)return;
 if(load){try{const p=JSON.parse(storage.get(prefsKey()));if(p){for(const k of controls)if(k in p)S[k]=p[k];defaultFilters();}}catch{}}
 else storage.set(prefsKey(),JSON.stringify(Object.fromEntries(controls.map(k=>[k,S[k]]))));
}
function historyInit(){
 const years=S.catalog.years.map(x=>+x.year),max=years.length?Math.max(...years):currentYear;
 S.history={from:years.length?Math.min(...years):max-5,to:max,cat:S.catalog.categories[0]?.id||'',months:C.short.map((_,i)=>i+1),gran:'year',mode:'both',chart:'line',level:'model',item:'',search:'',page:0};
}
function timeline(){
 if(!S.history)historyInit();const h=S.history,cat=catBy(h.cat),years=Array.from({length:h.to-h.from+1},(_,i)=>h.from+i),stores=S.catalog.stores.filter(x=>S.storesA.includes(x.id));
 const pick=(key,label,values)=>'<div class="field"><label>'+label+'</label><select data-h="'+key+'">'+opt(values,h[key],x=>x[1],x=>x[0])+'</select></div>';
 const yopts=[...new Set([...S.catalog.years.map(x=>x.year),h.from,h.to])].sort((a,b)=>a-b).map(y=>[y,y]);
 const rows=visibleRows().filter(r=>r[3]===h.cat),names=new Map(),alias=new Map(S.catalog.aliases.map(x=>[C.norm(x.match),x]));
 function label(r){if(!names.has(r[4])){const m=C.identify(r[4],cat,alias);names.set(r[4],h.level==='collection'?m.brand+' / '+m.collection:m[h.level]);}return names.get(r[4]);}
 const choices=[...new Set(rows.map(label))].sort((a,b)=>a.localeCompare(b,'ru'));
 const head=pageHead('Динамика продаж','История категории и магазинов',button('Excel','historyExcel')+button('PDF','print'))+
 '<section class="panel"><div class="toolbar">'+pick('cat','Категория',S.catalog.categories.map(x=>[x.id,x.name+' · '+x.unit]))+'<div class="field"><label>Магазины</label>'+checkSelector('storesA',S.catalog.stores,S.storesA,'магазины')+'</div>'+pick('from','С года',yopts)+pick('to','По год',yopts)+pick('gran','Шаг',[['year','Год'],['quarter','Квартал'],['month','Месяц']])+'</div><div class="toolbar history-row">'+pick('level','Детализация',[['model','Модель'],['brand','Производитель'],['collection','Коллекция']])+pick('item','Позиция',[['','Вся категория'],...choices.map(x=>[x,x])])+pick('mode','Магазины на графике',[['sum','Общий итог'],['each','По отдельности'],['both','Итог и магазины']])+pick('chart','Вид графика',[['line','Линии'],['bars','Столбцы']])+'</div><div class="row history-row">'+button('Весь год','allMonths','sm')+button('Общие месяцы','commonMonths','sm')+C.short.map((m,i)=>button(m,'histMonth',h.months.includes(i+1)?'sm active':'sm','data-i="'+(i+1)+'"')).join('')+'</div></section>';
 S.report=null;if(S.loading||S.scopeKey!==scopeKey())return head;
 const valid=new Set(stores.map(x=>x.id)),present=new Set(),values=new Map(),abc=new Map(),totals=new Map(),network=new Map(),periods=new Map(),perStore=new Map(),annual=new Map();
 const add=(m,k,v)=>m.set(k,C.round((m.get(k)||0)+v));
 const step=m=>h.gran==='month'?m:h.gran==='quarter'?Math.ceil(m/3):1;
 for(const r of rows){
 const [id,y,m,,,q]=r;present.add([id,y,m].join('|'));if(!h.months.includes(m))continue;
 if(valid.has(id)){if(!annual.has(y))annual.set(y,[]);annual.get(y).push(r);}
 if(h.item&&C.norm(label(r))!==C.norm(h.item))continue;
 add(network,y,q);if(!valid.has(id))continue;
 add(values,y+'-'+m,q);add(totals,y,q);add(perStore,id+'|'+y,q);
 for(const k of ['all',id])add(periods,[k,y,step(m)].join('|'),q);
 }
 S.common=C.short.map((_,i)=>i+1).filter(m=>stores.length&&years.every(y=>stores.every(x=>present.has([x.id,y,m].join('|')))));
 const mask=years.flatMap(y=>stores.map(x=>[x.name,y,...C.short.map((_,i)=>present.has([x.id,y,i+1].join('|'))?'✓':'—')]));
 const partial=mask.some(r=>h.months.some(m=>r[m+1]==='—'));
 const cols=years.flatMap(y=>[...new Set(h.months.map(step))].sort((a,b)=>a-b).map(m=>({y,m,l:(h.gran==='year'?'':h.gran==='month'?C.short[m-1]+' ':'К'+m+' ')+y})));
 const series=[...(h.mode==='each'?[]:[{id:'all',name:'Итого'}]),...(h.mode==='sum'?[]:stores)].map(x=>({...x,v:cols.map(c=>periods.get([x.id,c.y,c.m].join('|'))??null)}));
 const annualTable=years.map(y=>{const n=h.months.filter(m=>values.has(y+'-'+m)).length,t=totals.get(y),prev=totals.get(y-1);return [y,t,n,n?t/n:null,C.delta(t,prev),C.pct(t,prev),C.pct(t,totals.get(h.from))];});
 const season=h.months.slice().sort((a,b)=>a-b).map(m=>[C.months[m-1],...years.map(y=>values.get(y+'-'+m))]);
 const shares=stores.flatMap(x=>years.map(y=>{const v=perStore.get(x.id+'|'+y);return [x.name,y,v,C.pct(v,perStore.get(x.id+'|'+(y-1))),v!=null&&network.get(y)>0?100*v/network.get(y):null];}));
 for(const y of years)for(const m of C.abc(annual.get(y)||[],S.catalog,S.abcA,S.abcB,h.level)){
 if(!abc.has(m.key))abc.set(m.key,[m.label,...years.map(()=> '—')]);abc.get(m.key)[1+y-h.from]=m.klass;
 }
 const matrix=[...abc.values()].filter(r=>C.norm(r[0]).includes(C.norm(h.search))&&(!h.item||C.norm(r[0])===C.norm(h.item)));
 h.page=Math.min(h.page,Math.max(0,Math.ceil(matrix.length/50)-1));const page=S.printAll?{items:matrix,total:matrix.length,page:0,pages:1}:paginate(matrix,h.page);
 const hd=['Год','Продажи, '+cat.unit,'Мес.','Среднее / мес.','Изменение','К прошлому году','К '+h.from],hs=['Магазин','Год','Продажи','Рост за год','Доля сети'],hm=['Месяц',...years],ha=['Позиция',...years],hc=['Магазин','Год',...C.short];
 S.report=[['Категория',cat.name,h.item||'Все позиции',cat.unit],['Месяцы',...h.months],['Магазины',...stores.map(x=>x.name)],['Неполные данные',partial?'Да':'Нет'],hd,...annualTable,[],['Период',...series.map(s=>s.name)],...cols.map((c,i)=>[c.l,...series.map(s=>s.v[i])]),[],hm,...season,[],hs,...shares,[],['ABC',S.abcA,S.abcB],ha,...matrix,[],hc,...mask];
 const panel=(name,body,note='')=>'<section class="panel"><div class="panel-head"><div><h2>'+name+'</h2><p class="small muted">'+note+'</p></div></div>'+body+'</section>';
 const ranked=(list,title)=>{const a=list.filter(x=>Number.isFinite(x[1])).sort((x,y)=>y[1]-x[1]);return a.length?'<div><b>'+title+'</b><p>Максимум · '+E(a[0][0])+' · '+fmt(a[0][1])+'</p><p>Минимум · '+E(a.at(-1)[0])+' · '+fmt(a.at(-1)[1])+'</p></div>':'';};
 const growth=stores.map(x=>[x.name,C.pct(perStore.get(x.id+'|'+h.to),perStore.get(x.id+'|'+h.from))]);
 const cats=S.catalog.categories.map(c=>{const t=visibleRows().filter(r=>r[3]===c.id&&valid.has(r[0])&&h.months.includes(r[2])),sum=y=>{const a=t.filter(r=>r[1]===y);return a.length?total(a):null};return [c.name,C.pct(sum(h.to),sum(h.from))];});
 let streak=0,sign=0;for(let i=annualTable.length-1;i>0;i--){const d=Math.sign(annualTable[i][5]||0);if(!d||sign&&d!==sign)break;sign=d;streak++;}
 return head+'<div class="print-summary">'+E(cat.name)+' · '+E(h.item||'Вся категория')+' · '+h.from+'–'+h.to+' · '+E(stores.map(x=>x.name).join(', '))+' · '+h.months.map(m=>C.short[m-1]).join(', ')+'</div>'+
 (partial?'<p class="notice">Есть пропуски. Сравнение учитывает доступные продажи. «Общие месяцы» оставит только месяцы с данными по категории во всех выбранных магазинах и годах.</p>':'')+
 '<div class="cards">'+metric('Продажи · '+h.to,fmt(totals.get(h.to)),cat.unit,trend(annualTable.at(-1)[5]),true)+metric('Изменение с '+h.from,fPct(annualTable.at(-1)[6]),'',fmt(C.delta(totals.get(h.to),totals.get(h.from)))+' '+E(cat.unit))+metric('Серия '+(sign<0?'снижения':sign>0?'роста':'изменений'),String(streak),'','лет подряд к предыдущему году')+'</div>'+
 panel('Продажи · '+E(cat.unit),plotHistory(cols,series))+panel('Итоги по годам',table(hd.map(E),annualTable.map(r=>r.map((v,i)=>i===0?v:i>=5?trend(v):fmt(v)))),'Среднее по месяцам с продажами или явным нулём')+
 panel('Выводы за период','<div class="insights">'+ranked(annualTable,'Годы')+ranked([...values].map(([k,v])=>[C.dateLabel(k),v]),'Месяцы')+ranked(growth,'Изменение по магазинам, %')+ranked(cats,'Изменение по всем категориям, %')+'</div>','Рост считается от первого до последнего года. Категории оцениваются целиком.')+
 panel('Сезонность',table(hm,season.map(r=>r.map((v,i)=>i?'<span class="heat '+(i>1?tone(C.delta(v,r[i-1])):'')+'">'+fmt(v)+(i>1&&C.pct(v,r[i-1])!=null?' · '+fPct(C.pct(v,r[i-1])):'')+'</span>':v))))+
 panel('Доля в сети',table(hs,shares.map(r=>[E(r[0]),r[1],fmt(r[2]),trend(r[3]),fPct(r[4]).replace('+','')])),'В знаменателе все магазины сети с данными, включая архивные')+
 panel('ABC по годам','<input class="input search-input" data-field="matrix" placeholder="Поиск позиции" value="'+E(h.search)+'">'+table(ha,page.items.map(r=>r.map((v,i)=>i?'<b class="chip group-'+v+'">'+v+'</b>':E(v))))+pagination(page,'matrix'),'Внутри всей категории за выбранные месяцы. Пороги '+S.abcA+' / '+S.abcB+' %')+
 panel('Контроль заполнения',table(hc,mask.map(r=>r.map(E))),'Все месяцы категории · ✓ есть строки, — нет данных');
}
function plotHistory(cols,series){
 const vs=series.flatMap(x=>x.v);if(!vs.some(Number.isFinite))return empty('Нет данных','Проверьте фильтры.');
 const sc=C.chartScale(vs),w=Math.max(780,cols.length*Math.max(84,series.length*11)),dx=w/cols.length,y=v=>235-(v-sc.min)/(sc.max-sc.min)*210;
 const color=i=>['#d1950c','#216aa2','#2a896d','#9158a6','#c56442','#315376','#a44769','#64872e','#437e90','#655bb1','#b68761'][i]||'hsl('+i*137%360+',55%,40%)';
 const line=sc.ticks.map(v=>'<text x="68" y="'+(y(v)+4)+'" text-anchor="end">'+fmt(v)+'</text><path d="M75 '+y(v)+'h'+w+'" stroke="'+(v?'#e1e6eb':'#8893a1')+'"/>').join('');
 const shapes=series.map((s,i)=>s.v.map((v,j)=>{
 if(v==null)return '';const x=75+(j+.5)*dx,bw=dx*.8/series.length,tip='<title>'+E(s.name+' · '+cols[j].l+' · '+fmt(v))+'</title>';
 return '<g fill="'+color(i)+'">'+(S.history.chart==='line'?((s.v[j-1]!=null?'<path stroke="'+color(i)+'" fill="none" stroke-width="2.5" d="M'+(x-dx)+' '+y(s.v[j-1])+'L'+x+' '+y(v)+'"/>':'')+'<circle cx="'+x+'" cy="'+y(v)+'" r="4">'+tip+'</circle>'):'<rect x="'+(x-dx*.4+i*bw)+'" width="'+(bw*.9)+'" y="'+Math.min(y(v),y(0))+'" height="'+Math.max(1,Math.abs(y(v)-y(0)))+'">'+tip+'</rect>')+'</g>';
 }).join('')).join('');
 return '<div class="legend">'+series.map((s,i)=>'<span><i style="background:'+color(i)+'"></i>'+E(s.name)+'</span>').join('')+'</div><div class="plotScroll"><svg width="100%" viewBox="0 0 '+(w+85)+' 270" style="min-width:'+(w+85)+'px" font-size="12" fill="#586779">'+line+shapes+cols.map((c,i)=>'<text x="'+(75+(i+.5)*dx)+'" y="260" text-anchor="middle">'+c.l+'</text>').join('')+'</svg></div>'+table(['Период',...series.map(s=>E(s.name))],cols.map((c,i)=>[c.l,...series.map(s=>fmt(s.v[i]))]));
}

function decorate(){
 document.querySelectorAll('.shell').forEach(el=>el.inert=!!S.saving);
 document.querySelectorAll('.panel').forEach(panel=>{
 const head=panel.querySelector('.panel-head');if(!head||!panel.querySelector('.table-wrap,.plotScroll,.chart-container'))return;
 const full=document.createElement('button');full.type='button';full.className='btn icon expand';full.textContent='⛶';full.title='На весь экран';full.onclick=()=>{const on=panel.classList.toggle('expanded');full.textContent=on?'×':'⛶';full.title=on?'Свернуть':'На весь экран';};head.append(full);
 });
 document.querySelectorAll('.table-wrap table').forEach(table=>{
 const body=table.tBodies[0];if(!body)return;
 [...table.querySelectorAll('thead th')].forEach((th,i)=>{
 if(/Действия|Загрузить/.test(th.textContent))return;
 th.tabIndex=0;th.title='Сортировать строки этой страницы';th.classList.add('sort');
 th.onclick=()=>{
 const order=th.getAttribute('aria-sort')==='ascending'?-1:1;
 table.querySelectorAll('th').forEach(x=>x.removeAttribute('aria-sort'));th.setAttribute('aria-sort',order===1?'ascending':'descending');
 const data=[...body.rows].map(row=>{const t=row.cells[i]?.textContent.trim()||'',n=parseFloat(t.replace(/[\s↑↓]/g,'').replace(',','.'));return {row,t,n};});
 data.sort((a,b)=>order*(Number.isFinite(a.n)&&Number.isFinite(b.n)?a.n-b.n:a.t.localeCompare(b.t,'ru',{numeric:true}))).forEach(x=>body.append(x.row));
 };
 th.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();th.click();}};
 });
 });
}
document.addEventListener('keydown',e=>{if(e.key==='Escape')$('.expanded .expand')?.click();});
window.addEventListener?.('beforeunload',e=>{if(S.saving){e.preventDefault();e.returnValue='';}});

setInterval(()=>{if(!document.hidden&&(S.mode==='demo'||S.token)&&S.started)sync(false);},30000);
if(S.mode==='demo'||S.token)start(true);else render();
})();
