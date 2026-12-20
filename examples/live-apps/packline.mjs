// Packline · submitted to app_make, never evaluated in the client.
import { createHash } from 'node:crypto'
export const code=String.raw`const db=JSON.parse(input.liveState)
const stock=new Map(db.stock||[]), seen=new Map(db.seen||[])
if(input.batch.trim().toUpperCase()==='STOCK'){
 const rows=[...stock].map(([sku,available])=>({sku,available})).sort((a,b)=>a.sku<b.sku?-1:a.sku>b.sku?1:0)
 return {headline:'Stock by SKU',metrics:{products:stock.size,available:rows.reduce((a,b)=>a+b.available,0)},rows,
 note:'Inventory on this phone. No stock changed.',nextState:db}
}
const lines=input.batch.trim().split(/\r?\n/).filter(s=>s.trim())
if(/^ref,sku,delta$/i.test(lines[0]?.trim()))lines.shift()
if(!lines.length||lines.length>30)throw Error('Use 1 to 30 rows. Format: ref,sku,delta')
const rows=[]
let received=0,packed=0,blocked=0,duplicates=0
for(const line of lines){
 const parts=line.split(',').map(s=>s.trim().toUpperCase())
 const [ref,sku,change]=parts
 if(parts.length!==3||![ref,sku].every(v=>/^[A-Z0-9][A-Z0-9_-]{0,19}$/.test(v))||!/^[-+]?[1-9][0-9]{0,4}$/.test(change))throw Error('Check reference, SKU and signed whole quantity. No changes saved.')
 const delta=Number(change),balance=stock.get(sku)||0
 const signature=sku+':'+delta
 let action,missing=0
 if(seen.has(ref)){
  action=seen.get(ref)===signature?'Duplicate':'ID conflict'
  if(action==='Duplicate')duplicates++
  else blocked++
 }else if(balance+delta<0){
  action='Short'
  missing=-(balance+delta)
  blocked++
 }else{
  seen.set(ref,signature)
  stock.set(sku,balance+delta)
  if(delta<0){action='Pack';packed-=delta}
  else{action='Received';received+=delta}
 }
 rows.push({ref,sku,delta,action,missing,available:stock.get(sku)||0})
}
const nextState={stock:[...stock],seen:[...seen]}
if(JSON.stringify(nextState).length>5900)throw Error('This small ledger is full. Export your results before starting a new copy.')
const available=[...stock.values()].reduce((a,b)=>a+b,0)
return {headline:packed+' units to pack',metrics:{available,received,blocked,duplicates},rows,
 note:blocked?'Review short orders or reused IDs. Only accepted rows changed stock.':'Each accepted reference is counted once. No shipment was sent.',
 nextState}`
export const fields=[{id:'liveState',label:'Saved ledger',kind:'json'},{id:'batch',label:'ref,sku,delta · + stock, − order · STOCK for totals',kind:'multiline'}]
const example=(label,batch,metrics,state={})=>({label,inputs:{liveState:JSON.stringify(state),batch},expect:{metrics}})
export const app={
 name:'Packline',about:'Import stock and orders as CSV. Catch duplicate orders, flag shortages and save a packing report across batches.',
 fields,code,tests:[
  example('Receive two products','IN1,BOX,10\nIN2,TAPE,3',{available:13,received:13,blocked:0,duplicates:0}),
  {label:'Count each SKU without changing stock',inputs:{liveState:'{"stock":[["B",1],["A",5]]}',batch:'STOCK'},expect:{metrics:{products:2,available:6},rows:[{sku:'A',available:5},{sku:'B',available:1}]}},
  example('Ship from saved stock','O1,BOX,-3',{available:4,received:0,blocked:0,duplicates:0},{stock:[['BOX',7]]}),
  example('Reject an oversell','O2,TAPE,-2',{available:0,received:0,blocked:1,duplicates:0}),
  example('Retry one order in the same file','IN3,BOX,12\nO3,BOX,-1\nO3,BOX,-1',{available:11,received:12,blocked:0,duplicates:1})
 ]}
export const checks=[
 example('Saved order and conflicting reference','R1,BAG,-3\nR1,BOX,-5',{available:1,received:0,blocked:1,duplicates:1},{stock:[['BAG',1]],seen:[['R1','BAG:-3']]}),
 example('Recover after adding stock','ref,sku,delta\nSO7,S, -9\nL2,S,+10\nSO7,S,-9',{available:1,received:10,blocked:1,duplicates:0})
]
export const task={goal:'Track stock across CSV batches and prepare a packing list. Repeated order references must not consume stock twice.'}
export const gap='Need a persistent stock ledger with per-line shortage and duplicate checks, plus a CSV report.'
export const digest=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex')
export const version=digest({fields,code})
// The public Store already has Packline. Use a distinct name for a private copy.
export async function create(agent,name='Packline Lab'){
 const definition={...app,name}
 const {scan}=await agent.call('app_scout',task)
 const {draft,version:revision}=await agent.call('app_make',{scan,gap,app:definition})
 if(!draft||revision!==digest(definition))throw Error('Unexpected draft version.')
 const report=await agent.call('app_test',{draft,checks})
 if(report.passed!==true||report.tests?.length!==definition.tests.length+checks.length||!report.tests.every(t=>t.ok===true))throw Error('Check the Packline tests.')
 const result=await agent.call('app_install',{draft})
 if(!result.service||result.version!==revision||result.name!==name)throw Error('Inspect the private installation on the phone.')
 return {result,report}
}
