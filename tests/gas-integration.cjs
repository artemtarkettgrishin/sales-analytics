/*
 * Integration-like test of the actual Code.gs with in-memory Google Apps Script
 * service doubles. Verifies API dispatch, authorization, catalog, sheet ranges,
 * direct-sheet changes and scoped replacement. No credentials or real Sheets.
 */
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),crypto=require('node:crypto');
let nextId=10,lockCount=0;
class Range{
 constructor(s,r,c,n=1,m=1){this.s=s;this.r=r;this.c=c;this.n=n;this.m=m;}
 getValues(){return Array.from({length:this.n},(_,i)=>Array.from({length:this.m},(_,j)=>this.s.get(this.r+i,this.c+j)));}
 getValue(){return this.getValues()[0][0];}
 setValues(v){assert.equal(v.length,this.n);v.forEach(x=>assert.equal(x.length,this.m));for(let i=0;i<this.n;i++)for(let j=0;j<this.m;j++)this.s.set(this.r+i,this.c+j,v[i][j]);this.s.writes.push({r:this.r,c:this.c,n:this.n,m:this.m});return this;}
 setValue(v){return this.setValues([[v]]);}clearContent(){return this.setValues(Array.from({length:this.n},()=>Array(this.m).fill('')));}
 setFontWeight(){return this;}setBackground(){return this;}setFontColor(){return this;}setNumberFormat(){return this;}
 getSheet(){return this.s;}getColumn(){return this.c;}getLastColumn(){return this.c+this.m-1;}getRow(){return this.r;}getLastRow(){return this.r+this.n-1;}getNumRows(){return this.n;}getNumColumns(){return this.m;}getA1Notation(){return 'R'+this.r+'C'+this.c;}
}
class Sheet{
 constructor(name){this.name=name;this.id=nextId++;this.cells=[];this.writes=[];this.nr=1000;this.nc=26;}
 get(r,c){return this.cells[r-1]?.[c-1]??'';}set(r,c,v){while(this.cells.length<r)this.cells.push([]);this.cells[r-1][c-1]=typeof v==='string'&&v.startsWith("'")?v.slice(1):v;}
 getName(){return this.name;}setName(n){this.name=n;return this;}getSheetId(){return this.id;}
 getLastRow(){let i=this.cells.length;while(i&&!this.cells[i-1].some(v=>v!==''&&v!=null))i--;return i;}
 getLastColumn(){return this.cells.reduce((m,r)=>Math.max(m,r.length),0);}
 getRange(a,b,c=1,d=1){if(typeof a==='string')return new Range(this,2,2,this.nr-1,1);return new Range(this,a,b,c,d);}
 getMaxRows(){return this.nr;}getMaxColumns(){return this.nc;}insertColumnsAfter(n,k){this.nc+=k;}insertRowsAfter(n,k){this.nr+=k;}deleteColumns(n,k){this.nc-=k;}deleteRows(n,k){this.nr-=k;}deleteRow(n){this.cells.splice(n-1,1);}
 setFrozenRows(){}setColumnWidth(){}setHiddenGridlines(){}hideColumns(){}
}
class Spreadsheet{
 constructor(){this.sheets=[new Sheet('Лист1')];}getId(){return 'test-sheet';}getUrl(){return 'https://docs.google.com/spreadsheets/d/test-sheet/edit';}
 getSheets(){return this.sheets;}getSheetByName(n){return this.sheets.find(s=>s.name===n)||null;}
 insertSheet(n){assert.ok(!this.getSheetByName(n),'duplicate sheet');const s=new Sheet(n);this.sheets.push(s);return s;}
 deleteSheet(s){this.sheets=this.sheets.filter(x=>x!==s);}
}
const ss=new Spreadsheet(),props=new Map(),cache=new Map(),prop={getProperty:k=>props.get(k)||null,setProperty:(k,v)=>props.set(k,String(v)),setProperties:o=>Object.entries(o).forEach(([k,v])=>props.set(k,String(v)))};
const context={console,Date,Map,Set,Math,JSON,Number,Array,Object,String,Error,PropertiesService:{getScriptProperties:()=>prop},CacheService:{getScriptCache:()=>({get:k=>cache.get(k)||null,put:(k,v)=>cache.set(k,v),remove:k=>cache.delete(k)})},LockService:{getScriptLock:()=>({waitLock(){lockCount++;},releaseLock(){lockCount--;}})},Utilities:{getUuid:crypto.randomUUID,DigestAlgorithm:{SHA_256:'sha256'},Charset:{UTF_8:'utf8'},computeDigest:(alg,s)=>[...crypto.createHash(alg).update(s,'utf8').digest()]},SpreadsheetApp:{openById:id=>{assert.equal(id,ss.getId());return ss;},getActiveSpreadsheet:()=>ss,getUi:()=>({alert(){},prompt(){return {getSelectedButton:()=>0,getResponseText:()=>''};},Button:{OK:1},ButtonSet:{OK_CANCEL:1}})},ScriptApp:{getProjectTriggers:()=>[],newTrigger:()=>({forSpreadsheet(){return this},onEdit(){return this},onChange(){return this},create(){}})}};
vm.createContext(context);vm.runInContext(fs.readFileSync(require.resolve('../apps-script/Code.gs'),'utf8'),context);
const plain=v=>JSON.parse(JSON.stringify(v));
const rpc=q=>plain(context.rpc(q));
prop.setProperties({SPREADSHEET_ID:ss.getId()});
assert.equal(rpc({action:'catalog',token:'fake'}).error,'SESSION_EXPIRED');
const salt='salt-test',password='not-a-real-password';
prop.setProperties({PASSWORD_SALT:salt,PASSWORD_HASH:crypto.createHash('sha256').update(salt+password).digest('hex'),AUTH_GENERATION:'generation-test'});
context.setupAnalytics();
assert.equal(rpc({action:'login',password:'wrong'}).ok,false);
const login=rpc({action:'login',password});assert.equal(login.ok,true);
const token=login.data.token;
const call=(action,payload={})=>{const r=rpc({action,token,payload});assert.equal(r.ok,true,r.error);return r.data;};
let c=call('catalog');assert.equal(c.categories.length,4);
c=call('manage',{kind:'stores',mode:'save',name:'Тестовый магазин'});const store=c.stores[0].id;
c=call('manage',{kind:'years',mode:'save',storeId:store,year:2026});
const lin=c.categories.find(x=>x.name==='Линолеум').id,lam=c.categories.find(x=>x.name==='Ламинат').id,pl=c.categories.find(x=>x.name==='Плинтус').id;
const target=(categoryId,month=1)=>({storeId:store,year:2026,month,categoryId});
call('replace',{...target(lin),rows:[['Juteks oak (1м)',10.125],['Juteks oak (1м)',-0.125],['Juteks oak (2м)',20]]});
call('replace',{...target(lam),rows:[['Laminate',99]]});
call('replace',{...target(lin,2),rows:[['Feb',15]]});
call('replace',{...target(pl),rows:[['001 Плинтус',4],['угол',100],['007ПЛИНТУС',2]]});
const sh=ss.sheets.find(s=>s.name.startsWith('Тестовый магазин'));
assert.ok(sh);
const otherRows=sh.cells.map((r,i)=>({r:r.slice(),i})).filter(x=>x.r[4]===lam||x.r[2]===2||x.r[4]===pl);
sh.writes=[];
call('replace',{...target(lin),rows:[['new',5]]});
const data=call('data',{storeIds:[store],years:[2026]});
assert.equal(data.rows.filter(r=>r[2]===1&&r[3]===lin).length,1);
assert.equal(data.rows.find(r=>r[2]===1&&r[3]===lin)[5],5);
for(const x of otherRows){assert.deepEqual(sh.cells[x.i],x.r,'non-target row was altered');assert.ok(!sh.writes.some(w=>w.r<=x.i+1&&w.r+w.n-1>=x.i+1),'non-target row was written');}
assert.equal(data.rows.filter(r=>r[3]===pl).length,2);
assert.equal(data.rows.filter(r=>r[3]===pl).reduce((a,r)=>a+r[5],0),6);
const before=call('revision').revision;
const manualRow=sh.getLastRow()+1;sh.getRange(manualRow,1,1,4).setValues([['Manual linoleum','11,270',1,'Линолеум']]);
context.sheetEdited({source:ss,range:sh.getRange(manualRow,1,1,4)});
assert.notEqual(call('revision').revision,before);
assert.equal(call('data',{storeIds:[store],years:[2026]}).rows.find(r=>r[4]==='Manual linoleum')[5],11.27);
assert.equal(sh.get(manualRow,5),lin,'manual category ID resolved');
call('manage',{kind:'categories',mode:'save',id:lin,name:'Рулонные покрытия',unit:'м²',include:'',exclude:''});
assert.equal(sh.get(manualRow,4),'Рулонные покрытия');
call('replace',{...target(lin),rows:[]});
assert.equal(call('data',{storeIds:[store],years:[2026]}).rows.filter(r=>r[2]===1&&r[3]===lin).length,0);
assert.equal(call('data',{storeIds:[store],years:[2026]}).rows.find(r=>r[2]===2&&r[3]===lin)[5],15);
assert.equal(rpc({action:'manage',token,payload:{kind:'stores',mode:'delete',id:store}}).ok,false);
const rev=call('revision').revision;context.sheetChanged({changeType:'OTHER'});assert.equal(call('revision').revision,rev,'forged trigger must not change revision');
call('logout');assert.equal(rpc({action:'catalog',token}).error,'SESSION_EXPIRED');assert.equal(lockCount,0);
console.log('PASS: actual server dispatch + password/token, Google Sheets catalog, exact scoped replacement, other rows untouched, direct edit revision, rename, delete, filtering and logout.');
