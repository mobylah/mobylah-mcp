// Original agent-written calculation. This example never starts a build.
// Each row is [name, minutes, deadline, cents, priority].
export function plan(input) {
const jobs=JSON.parse(input.queue),n=jobs.length,budget=Math.min(input.daily,input.total)
if(!Array.isArray(jobs)||n>12||budget<0||!Number.isSafeInteger(budget))throw Error('Use 0–12 jobs and nonnegative budgets.')
const names=new Set()
for(const job of jobs){
 if(!Array.isArray(job)||job.length!==5)throw Error('Expected [name, minutes, deadline, cents, priority].')
 const [name,duration,deadline,price,points]=job
 if(typeof name!=='string'||!name.trim()||name.length>36||names.has(name)||!job.slice(1).every(x=>Number.isInteger(x)&&x>=0&&x<=100000)||duration===0||price>10)throw Error('Check unique names, minutes, deadlines, priority and 0–10 cent costs.')
 names.add(name)
}
const plans=[{minutes:0,cost:0,score:0,order:[]}]
let best=plans[0]
function better(p,q){return p.score>q.score||p.score===q.score&&(p.order.length>q.order.length||p.order.length===q.order.length&&p.cost<q.cost)}
for(let mask=0;mask<(1<<n);mask++){
 const p=plans[mask]
 if(!p)continue
 if(better(p,best))best=p
 if(budget-p.cost<10)continue
 for(let j=0;j<n;j++){
   const next=mask|(1<<j)
   if(next===mask||plans[next])continue
   const [,d,due,c,points]=jobs[j]
   if(p.minutes+d>due)continue
   plans[next]={minutes:p.minutes+d,cost:p.cost+Math.max(c,2),score:p.score+points,order:[...p.order,j]}
 }
}
let elapsed=0,credit=budget
const rows=best.order.map((j,i)=>{
 const [name,d,due,c,score]=jobs[j],start=elapsed
 elapsed+=d;credit-=Math.max(c,2)
 return {step:i+1,build:name,minutes:start+'–'+elapsed,deadline:due,priority:score,centsLeft:credit}
})
const skipped=jobs.filter((t,i)=>!best.order.includes(i)).map(t=>t[0])
return {headline:best.order.length+' of '+n+' builds fit',metrics:{priority:best.score,minutes:best.minutes,costCents:best.cost,leftCents:credit},note:'Forecast only. One simulator, 10¢ reserved at each start. Replan after each receipt.',rows,skipped,score:best.score,cost:best.cost,count:rows.length}
}
