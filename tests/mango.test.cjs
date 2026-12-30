const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const root = path.resolve(__dirname, '../frontend');
const read = file => fs.readFileSync(path.join(root,file),'utf8');
function client(hostname='localhost') {
  const calls = [];
  const ctx = vm.createContext({ location:{hostname}, FormData, localStorage:{getItem:()=> 'demo'},
    fetch:async (url,options)=>{calls.push({url,...options});return {ok:true,status:200,json:async()=>({})}} });
  ctx.window=ctx;
  for(const file of ['services/config','utils/format','utils/analytics','utils/validation','services/api'])
    vm.runInContext(read('js/'+file+'.js'),ctx);
  ctx.App.mock={catLabel:k=>k};
  return {...ctx.App,calls};
}
test('todos los scripts locales existen y compilan',()=>{
  for (const match of read('index.html').matchAll(/<script src="(js\/.+?)"/g))
    new vm.Script(read(match[1]),{filename:match[1]});
});
test('el mes vigente se calcula según la fecha local',()=>{
  const {analytics,format,validate}=client();
  const today=format.todayISO();
  assert.equal(today.slice(0,4),String(new Date().getFullYear()));
  assert.equal(validate.rules.notFuture(today),true);
  assert.notEqual(validate.rules.notFuture('2999-01-01'),true);
  const result=analytics.compute([{date:today,amount:120,category:'otros',merchant:'Demo'}]);
  assert.equal(result.curKey,today.slice(0,7));
  assert.equal(result.totalThisMonth,120);
  assert.equal(analytics.compute([]).totalAll,0);
});
test('una imagen viaja en el campo file sin forzar el límite multipart',async()=>{
  const {api,calls}=client();
  await api.uploadTicket(new File(['demo'],'demo.png',{type:'image/png'}));
  assert.equal(calls[0].url,'http://localhost:3000/tickets/upload');
  assert.equal(calls[0].body.get('file').name,'demo.png');
  assert.equal(calls[0].headers['Content-Type'],undefined);
});
test('metas y presupuestos usan la API desplegada fuera de localhost',async()=>{
  const {api,calls}=client('demo.example');
  await api.addSavings('a',500);
  await api.getBudgets('2026-09');
  assert.equal(calls[0].method,'PATCH');
  assert.equal(calls[0].headers.Authorization,'Bearer demo');
  assert.deepEqual(JSON.parse(calls[0].body),{amount:500});
  assert.ok(calls[0].url.startsWith('https://'));
  assert.ok(calls[1].url.endsWith('/budgets?month=2026-09'));
});
