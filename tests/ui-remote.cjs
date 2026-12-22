/* Run the UI code against a simulated HTTP service to test loading/revision failures. */
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),C=require('../docs/core.js');
const handlers={},elements={'#app':{innerHTML:''},'#notifications':{append(){}},'#dialog':{innerHTML:'',open:false,close(){this.open=false;},showModal(){this.open=true;}}};
let revision='r1',fail=false,qty=123,dataCalls=0;
const store={id:'s',name:'Тест',archived:false},cat={id:'c',name:'Линолеум',unit:'м²',include:'',exclude:''};
const catalog=()=>({stores:[store],categories:[cat],years:[{storeId:'s',year:2026},{storeId:'s',year:2025}],aliases:[],warnings:[],revision});
const context={SalesCore:C,console,Date,Map,Set,Math,Promise,crypto:require('node:crypto').webcrypto,localStorage:{getItem:k=>k==='sa-endpoint'?'https://script.google.com/macros/s/test/exec':null,setItem(){}},sessionStorage:{getItem:()=> 'demo-session-test',setItem(){},removeItem(){}},fetch:async(url,input)=>{const q=JSON.parse(input.body);let result;
 if(q.action==='catalog')result={ok:true,data:catalog()};else if(q.action==='data'){dataCalls++;result=fail?{ok:false,error:'Тестовый сбой чтения'}:{ok:true,data:{rows:[['s',2026,1,'c','Linoleum',qty],['s',2025,1,'c','Linoleum',100]],revision,warnings:[]}};}else if(q.action==='revision')result={ok:true,data:{revision}};else if(q.action==='logs')result={ok:true,data:{rows:[]}};else result={ok:true,data:{}};return {ok:true,json:async()=>result};},
 window:{scrollTo(){},print(){}},document:{hidden:false,querySelector:s=>elements[s]||null,querySelectorAll:()=>[],addEventListener:(k,fn)=>(handlers[k]??=[]).push(fn),createElement:()=>({remove(){},append(){}}),head:{append(){}}},setTimeout:()=>0,clearTimeout(){},setInterval(){},confirm:()=>true};
vm.createContext(context);vm.runInContext(fs.readFileSync(require.resolve('../docs/app.js'),'utf8'),context);
const idle=()=>new Promise(r=>setImmediate(r));
async function click(dataset){const t={dataset,closest(s){if(s==='[data-nav]')return dataset.nav?t:null;if(s==='[data-act]')return dataset.act?t:null;return null;}};await handlers.click[0]({target:t,preventDefault(){}});await idle();await idle();}
(async()=>{
 await idle();await idle();assert.match(elements['#app'].innerHTML,/Обзор продаж/);assert.match(elements['#app'].innerHTML,/123/);
 fail=true;revision='r2';await click({act:'sync'});assert.match(elements['#app'].innerHTML,/Не удалось обновить данные/);assert.match(elements['#app'].innerHTML,/Тестовый сбой чтения/);
 fail=false;qty=456;await click({act:'sync'});assert.doesNotMatch(elements['#app'].innerHTML,/Тестовый сбой чтения/);assert.match(elements['#app'].innerHTML,/456/);
 await click({nav:'settings'});revision='r3';qty=-222;await click({act:'sync'});const num=dataCalls;await click({nav:'dashboard'});assert.ok(dataCalls>num,'cached dashboard must reload when remote revision changes on settings page');assert.match(elements['#app'].innerHTML,/chart-bar cur neg/);assert.match(elements['#app'].innerHTML,/−?\-?222/);
 await click({act:'chartPoint',index:'0'});assert.match(elements['#app'].innerHTML,/chart-detail/);
 console.log('PASS: remote startup, failed sync preserves error, forced recovery, catalog revision invalidates stale results, negative graph bar, chart point detail.');
})().catch(err=>{console.error(err);process.exitCode=1;});
