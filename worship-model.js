function shiftDate(date,offset){const d=new Date(date+'T12:00:00');d.setDate(d.getDate()+offset);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
function goalMetrics(goal,days,asOf){
 const end=shiftDate(goal.start,goal.duration-1),cutoff=[asOf,end].sort()[0],within=k=>k>=goal.start&&k<=cutoff,readings=goal.readings||{},memory=goal.memorization||{},success=new Set();
 if(goal.kind==='quran')Object.keys(readings).filter(k=>within(k)&&readings[k].length).forEach(k=>success.add(k));
 else if(goal.kind==='memorization')Object.keys(memory).filter(k=>within(k)&&(memory[k].amount>0||memory[k].review)).forEach(k=>success.add(k));
 else Object.keys(days).filter(k=>within(k)&&days[k]?.worship?.[goal.practice]==='done').forEach(k=>success.add(k));
 let run=0,best=0,previous='';for(const date of [...success].sort()){run=shiftDate(date,-1)===previous?run+1:1;best=Math.max(best,run);previous=date}
 let anchor=cutoff;if(!success.has(anchor)&&anchor===asOf)anchor=shiftDate(anchor,-1);let current=0;while(anchor>=goal.start&&success.has(anchor)){current++;anchor=shiftDate(anchor,-1)}
 const juz=new Set(Object.entries(readings).filter(([k])=>within(k)).flatMap(([,v])=>v));
 const value=goal.kind==='quran'?juz.size:goal.kind==='memorization'?Object.entries(memory).filter(([k])=>within(k)).reduce((sum,[,v])=>sum+v.amount,0):goal.mode==='consecutive'?best:success.size,target=goal.kind==='quran'?30:goal.target;
 return{end,cutoff,current,best,days:success.size,value,target,percent:Math.min(100,value/target*100),juz:[...juz],complete:value>=target,notStarted:asOf<goal.start};
}
function validWorshipExtra(s){
 const date=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&!Number.isNaN(new Date(x+'T12:00:00').valueOf())&&shiftDate(x,0)===x;
 return Object.values(s.days).every(d=>d.prayerDetails===undefined||(d.prayerDetails&&typeof d.prayerDetails==='object'&&Object.values(d.prayerDetails).every(p=>p&&typeof p==='object'&&Object.values(p).every(v=>typeof v==='boolean'))))&&(s.worshipGoals===undefined||(Array.isArray(s.worshipGoals)&&s.worshipGoals.every(g=>{
  if(!g||typeof g.id!=='string'||typeof g.title!=='string'||!['practice','quran','memorization'].includes(g.kind)||typeof g.practice!=='string'||!['consecutive','total'].includes(g.mode)||!date(g.start)||!Number.isInteger(g.duration)||g.duration<1||g.duration>3660||!Number.isInteger(g.target)||g.target<1||g.target>100000||!g.readings||typeof g.readings!=='object'||Array.isArray(g.readings))return false;
  if(!Object.entries(g.readings).every(([k,v])=>date(k)&&Array.isArray(v)&&new Set(v).size===v.length&&v.every(n=>Number.isInteger(n)&&n>=1&&n<=30)))return false;
  if(g.kind==='memorization'&&(!['quran','hadith'].includes(g.material)||!['ayat','surah','hadits','bagian'].includes(g.unit)))return false;
  return g.memorization===undefined||(g.memorization&&typeof g.memorization==='object'&&!Array.isArray(g.memorization)&&Object.entries(g.memorization).every(([k,v])=>date(k)&&v&&Number.isInteger(v.amount)&&v.amount>=0&&v.amount<=100000&&typeof v.note==='string'&&typeof v.review==='boolean'));
 })));
}
if(typeof module!=='undefined')module.exports={shiftDate,goalMetrics,validWorshipExtra};
