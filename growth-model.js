// The legacy kind is retained so older Selangkah clients can still open a journal.
const Growth = (() => {
 const groups=[
  ['Intelektual','Belajar hal baru','menit',['Bahasa asing','Coding','Akademik','Kursus','Belajar']],
  ['Literasi','Baca buku','halaman',['Baca buku','Artikel','Jurnal ilmiah']],
  ['Fisik','Olahraga','sesi',['Lari','Jogging','Jalan kaki','Bersepeda','Gym','Workout','Push up','Sit up','Plank','Olahraga']],
  ['Kesehatan','Aktivitas positif lainnya','ml',['Air putih','Tidur','Pengukuran']],
  ['Keterampilan','Aktivitas positif lainnya','menit',['Public speaking','Menulis','Desain','Editing video','Fotografi']],
  ['Pengembangan pribadi','Aktivitas positif lainnya','menit',['Podcast','Seminar','Webinar','Video pembelajaran','Journaling','Meditasi','Refleksi diri']]
 ];
 const norm=x=>String(x||'').toLowerCase().trim().replace(/\s+/g,' ');
 const shift=(date,n)=>new Date(Date.parse(date)+n*86400000).toISOString().slice(0,10);
 function bounds(date,mode,offset=0){
  const d=new Date(date),y=d.getUTCFullYear(),m=d.getUTCMonth();
  const first=(a,b)=>new Date(Date.UTC(a,b,1)).toISOString().slice(0,10);
  if(mode==='year')return [first(y+offset,0),first(y+offset+1,0)];
  if(mode==='month')return [first(y,m+offset),first(y,m+offset+1)];
  const n=mode==='week'?7:1;
  const from=shift(date,n*offset-(n===7?(d.getUTCDay()+6)%7:0));
  return [from,shift(from,n)];
 }
 function category(g){return Number.isInteger(g.group)&&groups[g.group]?g.group:({'Olahraga':2,'Baca buku':1,'Belajar hal baru':0}[g.kind]??5)}
 function choices(s,i){return s.growthSettings?.subs?.[i]??groups[i][3]}
 function rows(s){
  const all=[];
  for(const [date,d] of Object.entries(s.days)){
   for(const g of d.growth||[])all.push({...g,group:category(g),date});
   if(d.weight||d.height)all.push({date,id:'measure',group:3,sub:'Pengukuran',title:'Pengukuran',weight:d.weight,height:d.height,minutes:0,note:d.measureNote||''});
  }
  return all.sort((a,b)=>a.date.localeCompare(b.date));
 }
 const between=(items,[a,b])=>items.filter(r=>r.date>=a&&r.date<b);
 const sum=(items,k)=>items.reduce((n,r)=>n+(Number(r[k])||0),0);
 const pages=r=>r.endPage?r.endPage-(r.startPage||1)+1:r.pages||0;
 function books(items){
  const list=new Map();
  for(const r of items.filter(x=>x.group===1)){
   const k=norm(r.title),b=list.get(k)||{title:r.title,last:0,total:0,read:0};
   b.read+=pages(r); b.last=r.endPage||b.last+(r.pages||0);b.total=r.totalPages||b.total;
   if(b.total&&b.last>=b.total&&!b.finished)b.finished=r.date;
   list.set(k,b);
  }
  return [...list.values()];
 }
 function value(items,i){
  const a=items.filter(g=>g.group===i);
  return i===1?a.reduce((n,g)=>n+pages(g),0):i===2?a.length:i===3?sum(a,'ml'):sum(a,'minutes');
 }
 function streak(items,date){
  const days=new Set(items.map(x=>x.date));let count=0;
  while(days.has(shift(date,-count)))count++;
  return count;
 }
 function sleep(start,end){
  const mins=t=>Number(t.slice(0,2))*60+Number(t.slice(3,5));
  return (mins(end)-mins(start)+1440)%1440;
 }
 function describe(r){
  return [r.minutes&&r.minutes+' menit',r.endPage?'hlm. '+r.startPage+'–'+r.endPage:r.pages&&r.pages+' halaman',
   r.km&&r.km+' km',r.sets&&r.reps?r.sets+' × '+r.reps+' repetisi':r.reps&&r.reps+' repetisi',r.seconds&&r.seconds+' detik',
   r.ml&&r.ml+' ml',r.startTime&&r.startTime+'–'+r.endTime,r.weight&&r.weight+' kg',r.height&&r.height+' cm'].filter(Boolean).join(' · ');
 }
 return {groups,norm,shift,bounds,category,choices,rows,between,sum,pages,books,value,streak,sleep,describe};
})();
if(typeof module!=='undefined')module.exports=Growth;
