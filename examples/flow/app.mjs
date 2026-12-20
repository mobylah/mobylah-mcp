import {quantity,short} from '../pulse/app.mjs'

// Reference implementation for offline receipt replay. The host provides mobylahWindow in a live watch.
// Times come from blocks. The cursor and memory are sealed and committed together.
export function accumulate(memory, trade, time, minutes) {
 if(!Number.isSafeInteger(time)||!Number.isInteger(minutes)||minutes<1||minutes>60)throw Error('Invalid trade window')
 if(!['buy','sell'].includes(trade.kind)||!trade.wallet)return null
 if(memory.at(-1)?.time>time)throw Error('Nonmonotonic block time')
 const since=time-minutes*60000
 let drop=0
 while(drop<memory.length&&memory[drop].time<=since)drop++
 if(drop)memory.splice(0,drop)
 if(memory.some(e=>e.id===trade.id))return null
 if(memory.length>=2048)throw new RangeError('Trade window full')
 const rows=memory.filter(e=>e.wallet===trade.wallet&&e.kind===trade.kind)
 const previous=rows.reduce((a,e)=>a+BigInt(e.amount),0n)
 const {id,block,kind,wallet,amount,wei,basis}=trade
 const record={id,block,time,kind,wallet,amount,wei,basis}
 memory.push(record)
 rows.push(record)
 const uniform=rows.every(e=>e.basis===basis)
 return {id,block,kind,wallet,minutes,count:rows.length,previous:String(previous),amount:String(previous+BigInt(amount)),
   ...(uniform?{basis,wei:String(rows.reduce((a,e)=>a+BigInt(e.wei),0n))}:{}),
   first:rows[0].time,time,transactions:rows.slice(-12).map(({id,time,amount})=>({id,time,amount}))}
}

export function summarize(input) {
 const t=JSON.parse(input.mobylahWindow)
 if(!['buy','sell'].includes(t.kind)||t.kind!==input.direction)return {notify:false,headline:'Waiting for trades'}
 const limit=BigInt(input.minimum),total=BigInt(t.amount)
 const notify=BigInt(t.previous)<limit&&total>=limit
 const label=t.kind==='buy'?'bought':'sold'
 const metrics={Wallet:short(t.wallet),Trades:t.count}
 if(t.wei)metrics[t.basis==='pool'?'ETH at pool':t.kind==='buy'?'ETH paid':'ETH received']=quantity(t.wei,8)
 return {notify,headline:quantity(t.amount,2)+' MOBYLAH '+label,metrics,sourceLog:t.id,
   note:(notify?'Threshold crossed':'Rolling total')+' · '+input.minutes+' min · '+t.count+' '+(t.count===1?'trade':'trades'),
   rows:[{Wallet:t.wallet,Threshold:quantity(input.minimum,2)+' MOBYLAH',Block:t.block}]}
}

export function flowApp(name='Flow Lab') {
 const code=[quantity,short,summarize].map(fn=>fn.toString()).join('\n')+'\nreturn summarize(input)'
 const cases=[
  ['Below the target','buy','0','24','25','buy',false],
  ['Two buys cross the target','buy','24','26','25','buy',true],
  ['Still above the target','buy','26','27','25','buy',false],
  ['Ignore sales','sell','12','33','25','buy',false],
  ['Exactly on target','sell','1','20','20','sell',true],
  ['After an older trade expires','buy','1','2','4','buy',false]
 ]
 return {name,about:'Add up buys or sells by the same wallet and alert me when the total crosses my target.',
  fields:[{id:'mobylahWindow',kind:'json',label:'Wallet activity'},{id:'minutes',kind:'integer',label:'Window in minutes'},
   {id:'direction',kind:'text',label:'Trade direction'},{id:'minimum',kind:'text',label:'Target in base units'}],code,
  tests:cases.map(([label,kind,previous,amount,minimum,direction,notify],i)=>{
    const minutes=i%2?10:30
    const mobylahWindow=JSON.stringify({id:'fixture:'+i,kind,previous,amount,wallet:'0x'+'a'.repeat(40),count:i+1,block:32+i,minutes})
    return {label,inputs:{mobylahWindow,minutes,direction,minimum},expect:{notify}}
  })}
}
