/**
 * Аналитика продаж — Google Apps Script, V8.
 * Запустите setupAnalytics из таблицы один раз. Пароль не хранится в GitHub.
 */
const META = {
 stores: ['Магазины',['Название','Архив (TRUE/FALSE)','ID']],
 categories: ['Категории',['Название','Единица','Включать (через ;)','Исключать (через ;)','ID','Прежние названия']],
 years: ['Годы',['Магазин','Год','ID магазина','ID листа']],
 aliases: ['Объединения',['Исходная модель','Единая модель','Производитель','Коллекция']],
 log: ['Журнал',['Время','Источник','Действие','Описание']]
};
const DATA_HEADER=['Наименование','Количество','Месяц (1–12)','Категория','ID категории'];
const PROP=()=>PropertiesService.getScriptProperties();
const clean=v=>String(v==null?'':v).trim();
const key=v=>clean(v).toLowerCase().replace(/ё/g,'е').replace(/\s+/g,' ');
const now=()=>new Date().toISOString();
const uid=()=>Utilities.getUuid();
const safeText=v=>/^[=+\-@]/.test(clean(v))?"'"+clean(v):clean(v);
function spreadsheet_(){const id=PROP().getProperty('SPREADSHEET_ID');if(!id)throw Error('Сначала запустите setupAnalytics в редакторе Apps Script.');return SpreadsheetApp.openById(id);}
function withLock_(fn){const l=LockService.getScriptLock();l.waitLock(28000);try{return fn();}finally{l.releaseLock();}}
function stamp_(source,action,detail){PROP().setProperty('REVISION',now()+'-'+uid());if(action){const sh=meta_('log');append_(sh,[[new Date(),source,action,safeText(detail||'')]]);}}
function rev_(){return PROP().getProperty('REVISION')||'0';}
function size_(sh,rows,cols){
 if(sh.getMaxColumns()<cols)sh.insertColumnsAfter(sh.getMaxColumns(),cols-sh.getMaxColumns());
 if(sh.getMaxRows()<rows)sh.insertRowsAfter(sh.getMaxRows(),Math.max(rows-sh.getMaxRows(),100));
}
function writeSparse_(sh,col,width,changes){
 if(!changes.length)return;
 let start=changes[0][0],last=start,block=[changes[0][1]];
 const flush=()=>sh.getRange(start,col,block.length,width).setValues(block);
 for(const change of changes.slice(1)){if(change[0]===last+1){last=change[0];block.push(change[1]);}else{flush();start=last=change[0];block=[change[1]];}}
 flush();
}
function clearSparse_(sh,indices,col,width){
 if(!indices.length)return;let start=indices[0],last=start;
 const flush=()=>sh.getRange(start,col,last-start+1,width).clearContent();
 for(const n of indices.slice(1)){if(n===last+1)last=n;else{flush();start=last=n;}}flush();
}
function append_(sh,rows){if(!rows.length)return;const start=sh.getLastRow()+1;size_(sh,start+rows.length-1,rows[0].length);sh.getRange(start,1,rows.length,rows[0].length).setValues(rows);}
function header_(sh,headers){
 size_(sh,2,headers.length);sh.getRange(1,1,1,headers.length).setValues([headers]).setFontWeight('bold').setBackground('#fff1df').setFontColor('#24282f');sh.setFrozenRows(1);
 if(sh.getMaxColumns()>headers.length)sh.deleteColumns(headers.length+1,sh.getMaxColumns()-headers.length);
 if(sh.getMaxRows()>Math.max(sh.getLastRow()+100,150))sh.deleteRows(Math.max(sh.getLastRow()+100,150)+1,sh.getMaxRows()-Math.max(sh.getLastRow()+100,150));
 sh.setHiddenGridlines(true);sh.setColumnWidth(1,320);
}
function meta_(name){const [title,headers]=META[name];const ss=spreadsheet_();let s=ss.getSheetByName(title);if(!s){s=ss.insertSheet(title);header_(s,headers);if(name==='stores')s.hideColumns(3);if(name==='categories')s.hideColumns(5,2);if(name==='years')s.hideColumns(3,2);}return s;}
function rows_(sh,n){const last=sh.getLastRow();return last>1?sh.getRange(2,1,last-1,n).getValues():[];}
function parseQty_(x){if(typeof x==='number')return Number.isFinite(x)?x:NaN;let s=clean(x).replace(/[\s\u00a0\u202f]/g,'').replace(/−/g,'-');if(!s)return NaN;if(s.includes(',')&&s.includes('.')){if(s.lastIndexOf(',')>s.lastIndexOf('.'))s=s.replace(/\./g,'').replace(',','.');else s=s.replace(/,/g,'');}else s=s.replace(',','.');return /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(s)?Number(s):NaN;}
function month_(x){const m=['январь','февраль','март','апрель','май','июнь','июль','август','сентябрь','октябрь','ноябрь','декабрь'];const n=Number(x);return Number.isInteger(n)&&n>=1&&n<=12?n:m.indexOf(key(x))+1;}
function validYear_(y){return Number.isInteger(+y)&&+y>=1900&&+y<=2200;}
function passes_(name,c){const t=key(name),inc=clean(c.include).split(';').map(key).filter(Boolean),exc=clean(c.exclude).split(';').map(key).filter(Boolean);return (!inc.length||inc.some(x=>t.includes(x)))&&!exc.some(x=>t.includes(x));}
function sheetName_(store,year,id){return (store.name.replace(/[\[\]*?/\\:]/g,' ').slice(0,65)+' · '+year+' · '+id.slice(0,5)).slice(0,99);}
function makeDataSheet_(store,year){const ss=spreadsheet_(),name=sheetName_(store,year,store.id);const existing=ss.getSheetByName(name);if(existing)return existing;const s=ss.insertSheet(name);header_(s,DATA_HEADER);s.setColumnWidth(1,540);s.setColumnWidth(2,125);s.setColumnWidth(3,110);s.setColumnWidth(4,225);s.hideColumns(5);s.getRange('B2:B').setNumberFormat('0.###');return s;}
function sheetById_(id){return spreadsheet_().getSheets().find(s=>s.getSheetId()===Number(id))||null;}
function findCategory_(cats,name,id){return cats.find(c=>c.id===clean(id))||cats.find(c=>key(c.name)===key(name)||(c.previous||[]).some(a=>key(a)===key(name)));}
function catalog_(createSheets){
 const ss=spreadsheet_(),ms=meta_('stores'),cs=meta_('categories'),ys=meta_('years'),as=meta_('aliases');
 const stores=[],categories=[],years=[],warnings=[],aliases=[];
 const seen=new Set(),ids=new Set();
 rows_(ms,3).forEach((r,i)=>{
  const name=clean(r[0]);if(!name)return;if(seen.has(key(name))){warnings.push('Повтор магазина: '+name);return;}seen.add(key(name));
  let id=clean(r[2]);if(!id||ids.has(id)){id=uid();ms.getRange(i+2,3).setValue(id);}ids.add(id);stores.push({id,name,archived:r[1]===true||['true','да','1','архив'].includes(key(r[1])),row:i+2});
 });
 seen.clear();ids.clear();
 rows_(cs,6).forEach((r,i)=>{
  const name=clean(r[0]),unit=unit_(r[1]);if(!name||!unit)return;if(seen.has(key(name))){warnings.push('Повтор категории: '+name);return;}seen.add(key(name));
  let id=clean(r[4]);if(!id||ids.has(id)){id=uid();cs.getRange(i+2,5).setValue(id);}ids.add(id);
  categories.push({id,name,unit,include:clean(r[2]),exclude:clean(r[3]),previous:clean(r[5]).split(';').filter(Boolean),row:i+2});
 });
 seen.clear();const usedSheetIds=new Set();
 rows_(ys,4).forEach((r,i)=>{
  const store=stores.find(s=>s.id===clean(r[2]))||stores.find(s=>key(s.name)===key(r[0]));const year=+r[1];if(!store||!validYear_(year)){if(r[0]||r[1])warnings.push('Некорректная запись года, строка '+(i+2));return;}
  const pair=store.id+'|'+year;if(seen.has(pair)){warnings.push('Дубликат года '+store.name+' '+year);return;}seen.add(pair);
  let sh=sheetById_(r[3]);if(sh&&(Object.values(META).some(v=>v[0]===sh.getName())||usedSheetIds.has(sh.getSheetId()))){warnings.push('Неверная или повторная привязка листа: '+store.name+' '+year);sh=null;}
  if(!sh&&createSheets)sh=makeDataSheet_(store,year);if(sh&&createSheets){const title=sheetName_(store,year,store.id);if(sh.getName()!==title&&!ss.getSheetByName(title))sh.setName(title);}
  if(clean(r[0])!==store.name||clean(r[2])!==store.id||(sh&&+r[3]!==sh.getSheetId()))ys.getRange(i+2,1,1,4).setValues([[safeText(store.name),year,store.id,sh?sh.getSheetId():'']]);
  if(sh)usedSheetIds.add(sh.getSheetId());years.push({storeId:store.id,year,sheetId:sh?sh.getSheetId():null,row:i+2});
 });
 rows_(as,4).forEach((r,i)=>{if(clean(r[0])&&clean(r[1]))aliases.push({match:clean(r[0]),model:clean(r[1]),brand:clean(r[2]),collection:clean(r[3]),row:i+2});});
 return {stores,categories,years,aliases,warnings,revision:rev_(),spreadsheetUrl:ss.getUrl()};
}
function publicCatalog_(c){return JSON.parse(JSON.stringify(c,(k,v)=>['row','sheetId'].includes(k)?undefined:v));}
function readData_(c,p){
 const yearSet=new Set((p.years||[]).map(Number)),storeSet=new Set(p.storeIds||[]),catSet=new Set(p.categoryIds||[]);
 const out=[],warnings=[];for(const y of c.years){if(yearSet.size&&!yearSet.has(y.year)||storeSet.size&&!storeSet.has(y.storeId))continue;if(!y.sheetId)continue;
  const sh=sheetById_(y.sheetId);if(!sh)continue;const data=rows_(sh,5),links=[],bad=[],excluded=[];
  data.forEach((r,i)=>{let id=clean(r[4]);const name=clean(r[0]);if(!name&&!clean(r[1]))return;
   const q=parseQty_(r[1]),month=month_(r[2]),cat=findCategory_(c.categories,r[3],id);
   if(!name||!Number.isFinite(q)||Math.abs(q)>1e12||!month||!cat){bad.push(i+2);return;}
   if(id!==cat.id||clean(r[3])!==cat.name)links.push([i+2,[safeText(cat.name),cat.id]]);if(!passes_(name,cat)){excluded.push(i+2);return;}if(!catSet.size||catSet.has(cat.id))out.push([y.storeId,y.year,month,cat.id,name,q]);
  });
  writeSparse_(sh,4,2,links);
  if(bad.length)warnings.push(sh.getName()+': пропущено некорректных строк '+bad.length+' (например '+bad.slice(0,5).join(', ')+')');
  if(excluded.length)warnings.push(sh.getName()+': исключено по правилам категории '+excluded.length+' строк.');
 }
 return {rows:out,warnings,revision:rev_()};
}
function categoryRename_(c,item,newName){
 if(!item||key(item.name)===key(newName))return;
 for(const y of c.years){if(!y.sheetId)continue;const sh=sheetById_(y.sheetId);if(!sh)continue;
  const changed=[];rows_(sh,5).forEach((r,i)=>{const matched=findCategory_(c.categories,r[3],r[4]);if(matched&&matched.id===item.id&&(clean(r[3])!==newName||clean(r[4])!==item.id))changed.push([i+2,[safeText(newName),item.id]]);});writeSparse_(sh,4,2,changed);
 }
}
function unit_(x){const t=clean(x),n=t.toLowerCase().replace(/\s/g,'');return ['м²','м2','кв.м','кв.м.','m2','m²'].includes(n)?'м²':['шт','шт.','штук','штука','штуки'].includes(n)?'шт.':t;}
function requireName_(x){const name=clean(x);if(!name||name.length>200)throw Error('Введите название (до 200 символов).');return name;}
function updateCatalog_(p,c){
 const mode=p.mode;if(!['stores','categories','years','aliases'].includes(p.kind)||!['save','delete'].includes(mode))throw Error('Неизвестная операция справочника.');const sh=meta_(p.kind);
 if(p.kind==='stores'){
  const item=c.stores.find(s=>s.id===p.id);if(mode==='delete'){if(!item)throw Error('Магазин не найден');if(c.years.some(y=>y.storeId===item.id))throw Error('Сначала удалите годы магазина или архивируйте магазин.');sh.deleteRow(item.row);}
  else{const name=requireName_(p.name);if(c.stores.some(s=>s.id!==p.id&&key(s.name)===key(name)))throw Error('Магазин с таким названием уже есть.');const data=[[safeText(name),!!p.archived,item?item.id:uid()]];if(item)sh.getRange(item.row,1,1,3).setValues(data);else append_(sh,data);}
 }else if(p.kind==='categories'){
  const item=c.categories.find(s=>s.id===p.id);if(mode==='delete'){if(!item)throw Error('Категория не найдена');const has=c.years.some(y=>y.sheetId&&rows_(sheetById_(y.sheetId),5).some(r=>{const linked=findCategory_(c.categories,r[3],r[4]);return linked&&linked.id===item.id&&clean(r[0]);}));if(has)throw Error('Категория содержит продажи. Сначала удалите данные категории в соответствующих месяцах.');sh.deleteRow(item.row);}
  else{const name=requireName_(p.name),unit=unit_(requireName_(p.unit));if(c.categories.some(s=>s.id!==p.id&&key(s.name)===key(name)))throw Error('Такая категория уже существует.');const prev=item?item.previous.slice():[];if(item&&key(item.name)!==key(name))prev.push(item.name);const data=[[safeText(name),safeText(unit),safeText(p.include),safeText(p.exclude),item?item.id:uid(),safeText(prev.join(';'))]];if(item){sh.getRange(item.row,1,1,6).setValues(data);categoryRename_(c,item,name);}else append_(sh,data);}
 }else if(p.kind==='years'){
  const store=c.stores.find(s=>s.id===p.storeId),year=Number(p.year),item=c.years.find(y=>y.storeId===p.storeId&&y.year===year);if(!store||!validYear_(year))throw Error('Выберите магазин и корректный год.');
  if(mode==='delete'){if(!item)throw Error('Год не найден');if(item.sheetId){const dataSheet=sheetById_(item.sheetId);if(dataSheet)spreadsheet_().deleteSheet(dataSheet);}sh.deleteRow(item.row);}
  else{if(item)throw Error('Этот год уже существует.');const dataSheet=makeDataSheet_(store,year);append_(sh,[[safeText(store.name),year,store.id,dataSheet.getSheetId()]]);}
 }else if(p.kind==='aliases'){
  const existing=c.aliases.find(x=>key(x.match)===key(p.match));
  if(mode==='delete'){if(existing)sh.deleteRow(existing.row);}
  else{const r=[[safeText(requireName_(p.match)),safeText(requireName_(p.model)),safeText(p.brand),safeText(p.collection)]];if(existing)sh.getRange(existing.row,1,1,4).setValues(r);else append_(sh,r);}
 }else throw Error('Неизвестный справочник.');
 stamp_('Программа',mode==='delete'?'Удаление':'Изменение справочника',p.kind+' '+(p.name||p.year||p.match||''));
 return publicCatalog_(catalog_(true));
}
function replaceGroup_(p,c){
 const y=c.years.find(y=>y.storeId===p.storeId&&y.year===Number(p.year)),cat=c.categories.find(x=>x.id===p.categoryId),month=month_(p.month);
 if(!y||!cat||!month||!y.sheetId)throw Error('Выберите магазин, год, месяц и категорию.');
 if(!Array.isArray(p.rows)||p.rows.length>25000)throw Error('Некорректный объём импорта (максимум 25 000 строк за операцию).');
 const merged=new Map();p.rows.forEach(r=>{const name=clean(r[0]),q=parseQty_(r[1]);if(!name||name.length>500||!Number.isFinite(q)||Math.abs(q)>1e12)throw Error('Некорректная товарная строка: '+name);if(!passes_(name,cat))return;const k=key(name),old=merged.get(k),sum=(old?old[1]:0)+q;if(!Number.isFinite(sum)||Math.abs(sum)>1e12)throw Error('Слишком большое количество для '+name);merged.set(k,[old?old[0]:name,sum]);});
 const sh=sheetById_(y.sheetId),old=rows_(sh,5),slots=[];
 old.forEach((r,i)=>{const c0=findCategory_(c.categories,r[3],r[4]);if(month_(r[2])===month&&c0&&c0.id===cat.id)slots.push(i+2);});
 const fresh=[...merged.values()].map(r=>[safeText(r[0]),Math.round(r[1]*1e6)/1e6,month,safeText(cat.name),cat.id]);
 // Replace only rows belonging to this target. Other groups (including manual
 // formulas/formatting) are not rewritten. Append any new excess rows first.
 const reused=Math.min(slots.length,fresh.length);
 try{
  if(fresh.length>reused)append_(sh,fresh.slice(reused));
  writeSparse_(sh,1,5,slots.slice(0,reused).map((row,i)=>[row,fresh[i]]));
  clearSparse_(sh,slots.slice(reused),1,5);
 }catch(e){try{stamp_('Программа','Незавершённая замена',cat.name+' / '+month);}catch{}throw Error('Запись могла быть частичной. Проверьте текущие данные и повторите замену. '+String(e.message||e));}
 stamp_('Программа','Замена данных',y.year+' / '+month+' / '+cat.name+' / '+fresh.length+' строк');
 return {count:fresh.length,revision:rev_()};
}
function hash_(s){return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,s,Utilities.Charset.UTF_8).map(x=>('0'+((x+256)%256).toString(16)).slice(-2)).join('');}
function setAnalyticsPassword(){
 const active=SpreadsheetApp.getActiveSpreadsheet();if(!active||active.getId()!==PROP().getProperty('SPREADSHEET_ID'))throw Error('Смена пароля доступна только из Google Таблицы владельца.');
 const ui=SpreadsheetApp.getUi(),r=ui.prompt('Пароль приложения','Введите новый пароль, не менее 10 символов. Он будет сохранён только в свойствах скрипта в виде хэша.',ui.ButtonSet.OK_CANCEL);if(r.getSelectedButton()!==ui.Button.OK)return;
 const password=r.getResponseText();if(password.length<10)throw Error('Минимум 10 символов.');
 const salt=uid()+uid();PROP().setProperties({PASSWORD_SALT:salt,PASSWORD_HASH:hash_(salt+password),AUTH_GENERATION:uid()});ui.alert('Пароль установлен.');
}
function login_(password){
 const p=PROP(),cache=CacheService.getScriptCache(),fails=+(cache.get('login-fails')||0);if(fails>=8)throw Error('Слишком много попыток. Повторите через 10 минут.');
 const salt=p.getProperty('PASSWORD_SALT'),expected=p.getProperty('PASSWORD_HASH');if(!salt||!expected)throw Error('Пароль ещё не настроен. Запустите setupAnalytics.');
 if(hash_(salt+String(password||''))!==expected){cache.put('login-fails',String(fails+1),600);throw Error('Неверный пароль.');}
 cache.remove('login-fails');const token=uid()+uid();cache.put('session:'+hash_(token),p.getProperty('AUTH_GENERATION'),21600);return {token,expiresIn:21600};
}
function authenticate_(token){const generation=PROP().getProperty('AUTH_GENERATION');if(!generation||!token||CacheService.getScriptCache().get('session:'+hash_(String(token)))!==generation)throw Error('SESSION_EXPIRED');}
function dispatch_(q){
 if(!q||typeof q!=='object')throw Error('Некорректный запрос.');
 if(q.action==='login')return withLock_(()=>login_(q.password));authenticate_(q.token);
 if(q.action==='logout'){CacheService.getScriptCache().remove('session:'+hash_(q.token));return {};}
 if(q.action==='revision')return {revision:rev_()};
 return withLock_(()=>{
  const c=catalog_(true),p=q.payload||{};
  if(q.action==='catalog')return publicCatalog_(c);
  if(q.action==='data')return readData_(c,p);
  if(q.action==='manage')return updateCatalog_(p,c);
  if(q.action==='replace')return replaceGroup_(p,c);
  if(q.action==='logs')return {rows:rows_(meta_('log'),4).slice(-200).reverse().map(r=>[r[0] instanceof Date?r[0].toISOString():String(r[0]),...r.slice(1).map(String)])};
  throw Error('Неизвестное действие.');
 });
}
function rpc(q){try{return {ok:true,data:dispatch_(q)};}catch(e){return {ok:false,error:String(e.message||e)};}}
function doPost(e){let result;try{result=rpc(JSON.parse(e.postData.contents));}catch(e){result={ok:false,error:'Неверный формат запроса.'};}return ContentService.createTextOutput(JSON.stringify(result)).setMimeType(ContentService.MimeType.JSON);}
function doGet(){return HtmlService.createHtmlOutputFromFile('Index').setTitle('Аналитика продаж').addMetaTag('viewport','width=device-width, initial-scale=1');}
function onOpen(){SpreadsheetApp.getUi().createMenu('Аналитика продаж').addItem('Инициализация','setupAnalytics').addItem('Сменить пароль','setAnalyticsPassword').addToUi();}
function setupAnalytics(){
 const ss=SpreadsheetApp.getActiveSpreadsheet();if(!ss)throw Error('Откройте Apps Script из Google Таблицы.');
 PROP().setProperty('SPREADSHEET_ID',ss.getId());Object.keys(META).forEach(meta_);
 const sh=meta_('categories');if(sh.getLastRow()===1)append_(sh,[['Линолеум','м²','','',uid(),''],['Ламинат','м²','','',uid(),''],['Полимерные полы SPC','м²','','',uid(),''],['Плинтус','шт.','плинтус','',uid(),'']]);
 ScriptApp.getProjectTriggers().filter(t=>['sheetEdited','sheetChanged'].includes(t.getHandlerFunction())).forEach(t=>ScriptApp.deleteTrigger(t));
 ScriptApp.newTrigger('sheetEdited').forSpreadsheet(ss).onEdit().create();ScriptApp.newTrigger('sheetChanged').forSpreadsheet(ss).onChange().create();
 stamp_('Google Таблицы','Настройка','Созданы справочники и триггеры');
 if(!PROP().getProperty('PASSWORD_HASH'))setAnalyticsPassword();else SpreadsheetApp.getUi().alert('Готово. Триггеры обновлены.');
}
function sheetEdited(e){
 if(!e||!e.range||!e.source||typeof e.source.getId!=='function'||e.source.getId()!==PROP().getProperty('SPREADSHEET_ID'))return;const sh=e.range.getSheet(),n=sh.getName(),r=e.range; if(n===META.log[0])return;
 try{withLock_(()=>{
  // Если вручную изменили категорию продажи, пересвязываем технический ID.
  if(!Object.values(META).some(v=>v[0]===n)&&sh.getLastColumn()>=4&&r.getColumn()<=4&&r.getLastColumn()>=4&&r.getLastRow()>=2){const start=Math.max(2,r.getRow());sh.getRange(start,5,r.getLastRow()-start+1,1).clearContent();}
  if(n===META.years[0]&&r.getColumn()<=2&&r.getLastColumn()>=1&&r.getLastRow()>=2){const start=Math.max(2,r.getRow());sh.getRange(start,3,r.getLastRow()-start+1,2).clearContent();}
  if(n===META.categories[0]&&r.getColumn()===1&&r.getNumRows()===1&&r.getNumColumns()===1&&r.getRow()>1&&e.oldValue&&e.value){const c=sh.getRange(r.getRow(),6),prev=clean(c.getValue());c.setValue(safeText([prev,e.oldValue].filter(Boolean).join(';')));const catalog=catalog_(false),item=catalog.categories.find(x=>x.row===r.getRow());if(item)categoryRename_(catalog,{...item,name:String(e.oldValue)},String(e.value));}
  stamp_('Google Таблицы','Редактирование',n+' '+r.getA1Notation());
 });}catch(err){PROP().setProperty('REVISION',now()+'-'+uid());}
}
function sheetChanged(e){if(e&&e.source&&typeof e.source.getId==='function'&&e.source.getId()===PROP().getProperty('SPREADSHEET_ID')&&['INSERT_ROW','REMOVE_ROW','INSERT_GRID','REMOVE_GRID','OTHER'].includes(e.changeType))try{withLock_(()=>stamp_('Google Таблицы','Изменение структуры',e.changeType));}catch(err){PROP().setProperty('REVISION',now()+'-'+uid());}}
