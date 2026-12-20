// Shared by the quick install and an agent creating a private app over MCP.
export function quantity(raw,places){
 const scale=10n**BigInt(18-places),base=10n**BigInt(places)
 const n=BigInt(raw),v=(n+scale/2n)/scale
 if(n>0n&&v===0n)return '<0.'+'0'.repeat(places-1)+'1'
 const whole=String(v/base).replace(/\B(?=(\d{3})+(?!\d))/g,',')
 const tail=String(v%base).padStart(places,'0').replace(/0+$/,'')
 return whole+(tail?'.'+tail:'')
}
export function short(a){return a.slice(0,6)+'…'+a.slice(-4)}
function report(input){
 const p=JSON.parse(input.mobylahPulse)
 if(!['buy','sell','transfer'].includes(p.kind))return {kind:'other',notify:false,headline:'Unclassified transaction',note:'No single trade or direct transfer could be verified.'}
 const title={buy:'Bought',sell:'Sold',transfer:'Sent'}[p.kind]
 const size=quantity(p.amount,2)+' MOBYLAH'
 const who=p.kind==='transfer'?{From:short(p.from),To:short(p.to)}:{
  [p.kind==='buy'?'Buyer':'Seller']:short(p.wallet),
  [p.basis==='input'?'ETH paid':p.basis==='output'?'ETH received':'ETH at pool']:quantity(p.wei,8)}
 const basis={input:'ETH sent with the swap, excluding gas.',output:'Router payout, excluding gas.',pool:'Pool amount. The wallet total may differ.'}
 const notify=BigInt(p.amount)>0n&&BigInt(p.amount)>=BigInt(input.minimum)
 return {kind:p.kind,notify,headline:title+' '+size,metrics:who,sourceLog:p.id,
   note:'Robinhood Chain · Block '+p.block,rows:[p.kind==='transfer'?{From:p.from,To:p.to}:{Wallet:p.wallet,ETH:quantity(p.wei,18),Source:basis[p.basis]}]}
}
const code=[quantity,short,report].map(fn=>fn.toString()).join('\n')+'\nreturn report(input)'
const address=v=>'0x'+v.repeat(40)
function test(label,kind,amount,minimum,expect,basis){
 const p={kind,amount,id:'sample:1',block:42,wallet:address('a'),from:address('b'),to:address('c'),wei:'1530000000000000',basis}
 return {label,inputs:{mobylahPulse:JSON.stringify(p),minimum},expect}
}
export function pulseApp(name='MOBYLAH Pulse'){
 return {name,about:'Follow MOBYLAH buys, sells and direct transfers on Robinhood Chain. Show the wallet and ETH amount where available.',
  fields:[{id:'mobylahPulse',kind:'json',label:'Verified activity'},{id:'minimum',kind:'text',label:'Minimum in base units'}],code,
  tests:[
   test('Buy with ETH input','buy','1234500000000000000000','0',{notify:true,headline:'Bought 1,234.5 MOBYLAH',metrics:{Buyer:'0xaaaa…aaaa','ETH paid':'0.00153'}},'input'),
   test('Sale with payout','sell','1000000000000000000','0',{notify:true,metrics:{Seller:'0xaaaa…aaaa','ETH received':'0.00153'}},'output'),
   test('Direct transfer','transfer','142000000000000000','1',{notify:true,headline:'Sent 0.14 MOBYLAH'}),
   test('Skip ambiguous trades','other','10','0',{notify:false,kind:'other'}),
   test('Below minimum','buy','300','301',{notify:false},'input'),
   test('Show pool value only','sell','500','500',{notify:true,metrics:{Seller:'0xaaaa…aaaa','ETH at pool':'0.00153'}},'pool')
  ]}
}
export { report }
