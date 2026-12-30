// Run with: node --test
const test=require('node:test'),assert=require('node:assert');
const Plan=require('../plan.js');

// Plays the plan day by day. works(day) says whether the student studies that day.
function play(total,days,works=()=>true){
  const start='2027-01-10',exam=Plan.add(start,days);let base=null,left=total;const log=[];
  for(let i=0;i<days;i++){
    const today=Plan.add(start,i);let did=0;
    let p=Plan.step(base,{today,exam,left,did,total});base=p.base;
    if(works(i))while(p.todo>0){left--;did++;p=Plan.step(base,{today,exam,left,did,total});base=p.base}
    log.push(did);
  }
  return{left,log};
}
test('everything is finished before the exam and spread evenly',()=>{
  for(const [n,d] of [[3,100],[99,50],[100,50],[1,1],[7,7],[500,133],[40,1]]){
    const {left,log}=play(n,d);assert.equal(left,0,`${n} in ${d}`);
    assert.ok(Math.max(...log)<=Math.ceil(n/d),`${n} in ${d}: ${Math.max(...log)}`);
  }
});
test('few items are spaced out, starting today',()=>{
  const {log}=play(3,99);assert.deepEqual(log.flatMap((x,i)=>x?[i]:[]),[0,33,66]);
});
test('a missed week is spread over the remaining days',()=>{
  const {left,log}=play(100,50,i=>i<10||i>=17);assert.equal(left,0);assert.ok(Math.max(...log)<=3);
});
test('one missed item stays due and does not slip',()=>{
  const {log}=play(3,99,i=>i!==33);assert.equal(log[34],1);
});
test('due days are in order, never past, and before the exam',()=>{
  const p=Plan.step(null,{today:'2027-01-10',exam:'2027-01-20',left:4,did:0,total:4});
  assert.deepEqual([0,1,2,3].map(p.dayOf),['2027-01-10','2027-01-12','2027-01-15','2027-01-17']);
});
test('adding material after today is done does not break the plan',()=>{
  const a=Plan.step(null,{today:'2027-01-10',exam:'2027-01-20',left:9,did:1,total:10});assert.equal(a.todo,0);
  const b=Plan.step(a.base,{today:'2027-01-10',exam:'2027-01-20',left:10,did:1,total:11});assert.equal(b.todo,1);
});
test('no plan on or after the exam day, or for a bad date',()=>{
  for(const exam of ['2027-01-10','2026-12-01','2027-02-31','',undefined])
    assert.equal(Plan.step(null,{today:'2027-01-10',exam,left:4,did:0,total:4}),null);
});
test('days are counted across the clock change',()=>assert.equal(Plan.between('2027-03-20','2027-04-10'),21));
