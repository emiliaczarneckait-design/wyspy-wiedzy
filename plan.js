'use strict';
// Spreads material evenly over the days left before an exam. Pure functions, no page access.
// A "base" is the point the plan counts from: {day, left, total, exam}.
const Plan=(()=>{
  const isDay=s=>{if(typeof s!=='string'||!/^\d{4}-\d\d-\d\d$/.test(s))return false;const [y,m,d]=s.split('-').map(Number),t=new Date(Date.UTC(y,m-1,d));return t.getUTCMonth()===m-1&&t.getUTCDate()===d};
  const toN=s=>{const [y,m,d]=s.split('-').map(Number);return Date.UTC(y,m-1,d)/864e5};
  const between=(a,b)=>toN(b)-toN(a);
  const add=(s,n)=>new Date((toN(s)+n)*864e5).toISOString().slice(0,10);
  // How many items should be finished by the end of study day k (k = 1 is the base day).
  const target=(b,k)=>{const D=between(b.day,b.exam);return k<=0?0:Math.min(b.left,Math.ceil(b.left*k/D))};
  // left: unfinished now, did: finished today, total: size of the material.
  // Keeps the old base while it still holds. Starts again from today when the material or the exam
  // date changes, or when work was missed, so it is spread out. A plan with less than one item a day
  // lets a single missed item stay due instead, otherwise it could slip forever.
  function step(base,{today,exam,left,did,total}){
    if(!isDay(exam)||between(today,exam)<1)return null;
    const fresh={day:today,left:left+did,total,exam};
    let b=base&&base.exam===exam&&base.total===total&&between(base.day,today)>=0?base:fresh;
    const k=between(b.day,today)+1,before=b.left-left-did;
    if(target(b,k-1)-before>(b.left<between(b.day,exam)?1:0))b=fresh;
    const done=Math.max(0,b.left-left),kNow=between(b.day,today)+1;
    const todo=Math.max(0,Math.min(left,target(b,kNow)-done));
    // Day on which the i-th unfinished item is due, never in the past.
    const dayOf=i=>{const d=add(b.day,Math.floor((done+i)*between(b.day,exam)/b.left));return between(today,d)<0?today:d};
    return{base:b,left,did,todo,dayOf};
  }
  // "2 a day" or "1 every 4 days"
  const pace=(left,days)=>left>=days?Math.ceil(left/days)+' a day':'1 every '+(Math.floor(days/left)===1?'day or two':Math.floor(days/left)+' days');
  return{isDay,between,add,step,pace};
})();
if(typeof module!=='undefined')module.exports=Plan;
