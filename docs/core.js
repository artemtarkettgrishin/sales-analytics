/* Shared pure data logic. Browser + Node testable; no credentials or storage. */
(function(root,factory){const api=factory();if(typeof module==='object')module.exports=api;else root.SalesCore=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
 const months=['Январь','Февраль','Март','Апрель','Май','Июнь','Июль','Август','Сентябрь','Октябрь','Ноябрь','Декабрь'];
 const short=['Янв','Фев','Мар','Апр','Май','Июн','Июл','Авг','Сен','Окт','Ноя','Дек'];
 const unit=v=>{const t=String(v??'').trim(),n=t.toLowerCase().replace(/\s/g,'');return ['м²','м2','кв.м','кв.м.','m2','m²'].includes(n)?'м²':['шт','шт.','штук','штука','штуки'].includes(n)?'шт.':t;};
 const norm=v=>String(v??'').trim().toLowerCase().replace(/ё/g,'е').replace(/\s+/g,' ');
 const num=v=>{if(typeof v==='number')return Number.isFinite(v)?v:NaN;let s=String(v??'').trim().replace(/[\s\u00a0\u202f]/g,'').replace(/−/g,'-');if(!s)return NaN;if(s.includes(',')&&s.includes('.')){if(s.lastIndexOf(',')>s.lastIndexOf('.'))s=s.replace(/\./g,'').replace(',','.');else s=s.replace(/,/g,'');}else s=s.replace(',','.');return /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(s)?Number(s):NaN;};
 const round=v=>Number.isFinite(v)&&Math.abs(v)<1e10?Math.round(v*1e6)/1e6:v;
 const fmt=(v,places=2)=>Number.isFinite(v)?new Intl.NumberFormat('ru-RU',{maximumFractionDigits:places}).format(v):'—';
 const pct=(a,b)=>a==null||b==null||b<=0?null:(a-b)/b*100;
 const delta=(a,b)=>a==null||b==null?null:a-b;
 const periodKey=(year,month)=>String(year)+'-'+String(month).padStart(2,'0');
 const dateLabel=k=>{const [y,m]=k.split('-');return short[+m-1]+' '+y;};
 const passes=(name,c)=>{const t=norm(name);const i=String(c?.include||'').split(';').map(norm).filter(Boolean);const e=String(c?.exclude||'').split(';').map(norm).filter(Boolean);return (!i.length||i.some(x=>t.includes(x)))&&!e.some(x=>t.includes(x));};
 function parseDelimited(text){
  let source=String(text).replace(/^\uFEFF/,'').trim();if(!source)return [];
  // Prefer separators outside quoted cells; a product name may contain punctuation.
  const first=source.split(/\r?\n/)[0];let quoted=false;const counts={'\t':0,';':0,',':0};
  for(let i=0;i<first.length;i++){const ch=first[i];if(ch==='"'){if(quoted&&first[i+1]==='"')i++;else quoted=!quoted;}else if(!quoted&&ch in counts)counts[ch]++;}
  const sep=counts['\t']?'\t':counts[';']?';':',';
  const rows=[];let row=[],cell='',quote=false;
  for(let i=0;i<source.length;i++){const ch=source[i];if(ch==='"'&&(quote||cell==='')){if(quote&&source[i+1]==='"'){cell+='"';i++;}else quote=!quote;}else if(!quote&&ch===sep){row.push(cell);cell='';}else if(!quote&&(ch==='\n'||ch==='\r')){if(ch==='\r'&&source[i+1]==='\n')i++;row.push(cell);rows.push(row);row=[];cell='';}else cell+=ch;}
  if(quote)throw Error('Незакрытые кавычки в CSV. Проверьте формат исходного файла.');
  row.push(cell);rows.push(row);
  // CSV с десятичной запятой без кавычек: в двухколоночном формате соединяем B и дробь.
  return rows.map(r=>sep===','&&r.length===3&&/^[-+]?\d+$/.test(r[1].trim())&&/^\d+$/.test(r[2].trim())?[r[0],r[1]+','+r[2]]:r);
 }
 function prepare(rows,category){
  const merged=new Map(),errors=[],excluded=[];let blank=0,duplicates=0;
  rows.forEach((r,index)=>{const name=String(r[0]??'').trim(),q=num(r[1]);if(!name&&!String(r[1]??'').trim()){blank++;return;}
   if(['наименование','товар','название','name','product'].includes(norm(name))&&['количество','кол-во','qty','quantity','объём','объем','продажи',''].includes(norm(r[1]))){blank++;return;}
   if(!name||!Number.isFinite(q)||Math.abs(q)>1e12||name.length>500){errors.push({line:index+1,name,value:r[1],reason:'Нет наименования или корректного количества'});return;}
   if(!passes(name,category)){excluded.push({line:index+1,name,qty:q});return;}
   const k=norm(name),old=merged.get(k),sum=(old?old[1]:0)+q;if(Math.abs(sum)>1e12||!Number.isFinite(sum)){errors.push({line:index+1,name,value:r[1],reason:'Слишком большое суммарное количество'});return;}if(old)duplicates++;merged.set(k,[old?old[0]:name,round(sum)]);
  });return {rows:[...merged.values()],errors,excluded,duplicates,blank,total:round([...merged.values()].reduce((s,r)=>s+r[1],0))};
 }
 // Детерминированное объединение ширин линолеума, без изменения исходного наименования.
 const brandList=['Juteks','Sinteros','Tarkett','Egger','Kastamonu','Kronopol','Kronostar','Kronospan','Swiss Krono','Floorwood','Woodstyle','Dongjia','Taiga by Tarkett','EuroHome','Mixology','Bonkeel','Alta Step','Betta','Blackwood','CronaFloor','Deep House','Element','FloorBee','Ideal','Lexida','Royce','Комфорт','Artens','Quick-Step'];
 const brandPatterns=brandList.map(brand=>({brand,re:new RegExp('(^|[\\s"])'+brand.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'(?=$|[\\s("])','i')}));
 function identify(raw,category,aliases=[]){
  let name=String(raw).trim().replace(/\s+/g,' ');const lin=/линолеум/i.test((category?.name||'')+' '+(category?.previous||[]).join(' '))||/^линолеум\s/i.test(name);
  if(lin)name=name.replace(/\s*\(\s*\d+(?:[.,]\d+)?\s*[мm]\s*\)\s*$/i,'').trim();
  const findAlias=()=>aliases instanceof Map?(aliases.get(norm(raw))||aliases.get(norm(name))):aliases.find(a=>norm(a.match)===norm(raw))||aliases.find(a=>norm(a.match)===norm(name));
  // Для поиска модели SPC/ламината упаковочный объём не определяет артикул.
  if(!lin)name=name.replace(/\s*\(\s*1\s*уп\.?\s*[-–=][^)]*\)?\s*$/i,'').trim();
  const match=findAlias();
  if(match)return {model:match.model,brand:match.brand||'Не определён',collection:match.collection||'Не определена'};
  const stripped=name.replace(/^(?:линолеум|ламинат|виниловая\s+плитка|spc\s+cl|spc|полимерные полы)\s+/i,'');
  const matched=brandPatterns.map(({brand,re})=>({brand,match:re.exec(stripped)})).filter(x=>x.match).sort((a,b)=>a.match.index-b.match.index||b.brand.length-a.brand.length)[0];
  const brand=matched?.brand||'Не определён';
  const idx=norm(stripped).indexOf(norm(brand));let collection='Не определена';
  if(idx>=0&&brand!=='Не определён'){let tail=stripped.slice(idx+brand.length).replace(/^\s*\([^)]*\)\s*/,'').trim();collection=(tail.match(/^[\p{L}\d-]+/u)||[])[0]||collection;}
  return {model:name,brand,collection};
 }
 function pick(rows,period,stores,cats){const p=new Set(period),s=new Set(stores),c=new Set(cats);return rows.filter(r=>p.has(periodKey(r[1],r[2]))&&s.has(r[0])&&c.has(r[3]));}
 function group(rows,keyFn){const map=new Map();rows.forEach(r=>{const k=keyFn(r);const p=map.get(k)||{sum:0,count:0,stores:new Set(),months:new Set()};p.sum=round(p.sum+r[5]);p.count++;p.stores.add(r[0]);p.months.add(periodKey(r[1],r[2]));map.set(k,p);});return map;}
 function compare(rowsA,rowsB,keyFn,labels=[]){
  const a=group(rowsA,keyFn),b=group(rowsB,keyFn);
  return [...new Set([...labels,...a.keys(),...b.keys()])].map(key=>{const x=a.get(key),y=b.get(key),cur=x?x.sum:null,prev=y?y.sum:null;return {key,cur,prev,change:delta(cur,prev),pct:pct(cur,prev),count:x?.count||0,stores:x?.stores.size||0};});
 }
 function models(rows,catalog,level='model'){
  const cats=new Map(catalog.categories.map(c=>[c.id,c])),aliases=new Map((catalog.aliases||[]).map(a=>[norm(a.match),a])),cache=new Map(),map=new Map();for(const r of rows){const c=cats.get(r[3]);if(!c)continue;const ck=r[3]+'|'+r[4];let i=cache.get(ck);if(!i){i=identify(r[4],c,aliases);cache.set(ck,i);}const label=level==='brand'?i.brand:level==='collection'?i.brand+' / '+i.collection:i.model;const k=r[3]+'|'+norm(label);let a=map.get(k);if(!a){a={key:k,label,brand:i.brand,collection:i.collection,cat:c.id,unit:c.unit,qty:0,stores:new Set(),variants:new Set()};map.set(k,a);}a.qty=round(a.qty+r[5]);a.stores.add(r[0]);a.variants.add(r[4]);}
  return [...map.values()];
 }
 function abc(rows,catalog,aLimit=80,bLimit=95,level='model'){
  const list=models(rows,catalog,level),groups=new Map();
  list.forEach(m=>{if(!groups.has(m.cat))groups.set(m.cat,[]);groups.get(m.cat).push(m);});
  const result=[];for(const items of groups.values()){
   const sorted=items.sort((a,b)=>b.qty-a.qty||a.label.localeCompare(b.label,'ru'));
   const total=sorted.reduce((s,x)=>s+Math.max(0,x.qty),0);let run=0;
   sorted.forEach(m=>{const share=total?Math.max(0,m.qty)/total*100:0;const klass=m.qty<=0||!total?'—':run<aLimit-1e-9?'A':run<bLimit-1e-9?'B':'C';run=Math.min(100,run+share);result.push({...m,total,share,cumulative:run,klass,stores:m.stores.size,variants:m.variants.size});});
  }return result;
 }
 function abcComparison(rowsA,rowsB,catalog,aLimit=80,bLimit=95,level='model'){
  const a=abc(rowsA,catalog,aLimit,bLimit,level),b=abc(rowsB,catalog,aLimit,bLimit,level),previous=new Map(b.map(x=>[x.key,x]));
  const keys=new Set(a.map(x=>x.key));
  return [...a.map(x=>({...x,prevClass:previous.get(x.key)?.klass||'—',prevQty:previous.get(x.key)?.qty??null})),
    ...b.filter(x=>!keys.has(x.key)).map(x=>({...x,qty:null,share:null,cumulative:null,klass:'—',stores:0,variants:0,prevClass:x.klass,prevQty:x.qty,previousOnly:true}))];
 }
 function chartScale(values,target=4){
  const valid=values.filter(Number.isFinite);const low=Math.min(0,...valid),high=Math.max(0,...valid);
  if(low===0&&high===0)return {min:0,max:1,ticks:[0,.25,.5,.75,1]};
  const raw=(high-low)/target,base=Math.pow(10,Math.floor(Math.log10(raw))),step=([1,2,2.5,5,10].find(x=>x*base>=raw)||10)*base;
  const min=Math.floor(low/step)*step,max=Math.ceil(high/step)*step,ticks=[];
  for(let i=0;i<Math.round((max-min)/step)+1;i++)ticks.push(+((min+i*step).toPrecision(12)));
  return {min,max,ticks};
 }
 function periodLabel(period){
  const p=[...new Set(period)].sort();if(!p.length)return 'Выберите месяцы';
  if(p.length===1)return dateLabel(p[0]);const a=p[0].split('-').map(Number),b=p.at(-1).split('-').map(Number);
  const consecutive=(b[0]-a[0])*12+b[1]-a[1]+1===p.length;
  if(consecutive)return a[0]===b[0]?short[a[1]-1]+' – '+short[b[1]-1]+' '+a[0]:dateLabel(p[0])+' – '+dateLabel(p.at(-1));
  return p.length<=3?p.map(dateLabel).join(', '):p.length+' мес. · '+a[0]+(a[0]!==b[0]?'–'+b[0]:'');
 }

function datedImport(rows,cat){
 const groups=new Map();let current=null,first=0,lines=0;
 for(let i=0;i<rows.length;i++){
  const r=rows[i],s=String(r[0]??'').trim(),t=String(r[1]??'').trim();
  if(!s&&!t)continue;
  const m=s.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})(?:\s+(\d{1,2}):(\d{2})(?::(\d{2}))?)?$/);
  if(m){
   const [,day,mo,yr,h=0,mi=0,sec=0]=m;
   if(+yr<1900||+yr>2200||+mo<1||+mo>12||+day<1||+day>new Date(+yr,+mo,0).getDate()||h>23||mi>59||sec>59)throw Error('Неверная дата, строка '+(i+1));
   if(first)throw Error('Товар до первой даты, строка '+first+'. Разделите месячную и многолетнюю загрузку.');
   const k=periodKey(+yr,+mo);
   if(groups.has(k))throw Error('Повтор месяца '+dateLabel(k)+'. Объедините его в один блок, чтобы избежать дублей.');
   current={k,year:+yr,month:+mo,expected:num(t),source:[],offset:i+1,raw:0};groups.set(k,current);continue;
  }
  if(/^\d{1,2}[./-]\d{1,2}[./-]\d{4}(?:\s|$)/.test(s))throw Error('Проверьте дату в строке '+(i+1));
  if(/^(товар|наименование|название)$/i.test(s)&&/^(количество|кол-во)$/i.test(t))continue;
  if(++lines>100000)throw Error('Разделите выгрузку на части до 100 000 товарных строк.');
  if(!current){first ||=i+1;continue;}
  current.source.push(r);if(Number.isFinite(num(t)))current.raw=round(current.raw+num(t));
 }
 if(!groups.size)return null;
 return [...groups.values()].sort((a,b)=>a.k.localeCompare(b.k)).map(g=>{
  const p=prepare(g.source,cat);
  p.errors.forEach(x=>x.line+=g.offset);
  delete g.source;
  return {...g,...p,mismatch:!Number.isFinite(g.expected)||Math.abs(g.raw-g.expected)>.0005,blocked:!!p.errors.length||!p.rows.length};
 });
}

 return {datedImport,unit,abcComparison,chartScale,periodLabel,months,short,norm,num,round,fmt,pct,delta,periodKey,dateLabel,passes,parseDelimited,prepare,identify,pick,group,compare,models,abc};
});
