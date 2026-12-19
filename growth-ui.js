(() => {
 const G=Growth,groups=G.groups;
 const colors=[['#275b50','#e1efe5'],['#95521f','#fcebd4'],['#315a99','#e6effc'],['#22747c','#dbf0ef'],['#724b91','#f0e6fa'],['#9a4650','#fbe6e4']];
 const icons=['M2 9l10-5 10 5-10 5zM6 12v5q6 5 12 0v-5M22 9v7','M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14','M3 9v6m3-9v12m12-12v12m3-9v6M6 12h12','M3 12h5l2-5 4 10 2-5h5M12 21C-8 8 5-1 12 6c7-7 20 2 0 15Z','M4 20l1-5L17 3l4 4L9 19zM14 6l4 4M12 20h9','M12 21v-8C10 4 20 3 22 3c0 8-5 10-10 10M12 17C4 17 2 12 2 8c6 0 10 3 10 9'];
 let tab=null,mode='week',draft=null;
 const date=()=>$('#date').value;
 const fmt=n=>Number(n).toLocaleString('id-ID',{maximumFractionDigits:1});
 const btn=(cmd,t,cls='')=>`<button type="button" data-gcmd="${cmd}" class="${cls}">${t}</button>`;
 const metric=(i,n)=>fmt(n)+' '+groups[i][2];
 const color=i=>'--accent:'+colors[i][0]+';--pale:'+colors[i][1];
 const bar=p=>`<span class="trackG"><i style="width:${Math.max(0,Math.min(p,100))}%"></i></span>`;
 const field=(name,title,value='',type='text',attr='')=>`<label>${title}<input name="${name}" type="${type}" value="${esc(value??'')}" ${attr}></label>`;
 const num=(k,t,v,max=100000,step=1,required=false)=>field(k,t,v,'number',`min="${step}" max="${max}" step="${step}" ${required?'required':''}`);
 const setting=()=>state.growthSettings??={};
 const goal=(i,period=mode)=>Number(state.growthSettings?.targets?.[period+'-'+i]||0);
 const set=(change)=>{if(commit(change)){draft=null;render();return true}return false};
 function plot(data,range,i){
  const [start,end]=range,len=(Date.parse(end)-Date.parse(start))/86400000;
  const count=mode==='year'?12:mode==='month'?Math.ceil(len/7):len;
  const bins=Array.from({length:count},(_,j)=>{
   const a=mode==='year'?start.slice(0,5)+String(j+1).padStart(2,'0')+'-01':G.shift(start,j*(mode==='month'?7:1));
   const b=mode==='year'?G.bounds(a,'month')[1]:G.shift(a,mode==='month'?7:1);
   const rows=G.between(data,[a,b]);
   const label=mode==='year'?'JFMAMJJASOND'[j]:mode==='month'?String(j*7+1)+'–'+Math.min(len,j*7+7):new Date(a).toLocaleDateString('id-ID',{weekday:'short'});
   return {label,n:i===null?rows.length:G.value(rows,i)};
  });
  if(!bins.some(x=>x.n))return '<small class="noPlotG">Grafik muncul setelah ada '+(i===null?'catatan':i===1?'halaman yang dibaca':i===2?'sesi latihan':i===3?'catatan air minum':'durasi kegiatan')+'.</small>';
  const max=Math.max(1,...bins.map(x=>x.n));
  return '<div class="plotG" role="img" aria-label="'+bins.map(x=>x.label+' '+x.n).join(', ')+'">'+bins.map(x=>`<span class="barG" title="${x.n}"><span>${x.n>=1000?fmt(x.n/1000)+'k':x.n||''}</span><i style="height:${x.n/max*60}px"></i>${x.label}</span>`).join('')+'</div>';
 }
 function tile(i,items,prior,all){
  const rows=items.filter(r=>r.group===i),n=G.value(rows,i),diff=n-G.value(prior,i),target=goal(i);
  const pct=target?Math.round(n*100/target):0;
  const extra=i===3?'Tidur '+fmt(G.sum(rows.filter(r=>r.sleep),'minutes')/60)+' jam':i===2?fmt(G.sum(rows,'km'))+' km · '+G.sum(rows,'minutes')+' menit':i===1?G.sum(rows,'minutes')+' menit membaca':rows.length+' sesi';
  return `<button class="tileG" data-gcmd="open:${i}" style="${color(i)}"><span class="rowG"><span class="badgeG"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[i]}"/></svg></span><b>${groups[i][0]}</b></span><span class="bigG">${metric(i,n)}</span><small>${extra} · ${G.streak(all.filter(r=>r.group===i),date())} hari beruntun</small>${bar(pct)}<small>${target?pct+'% dari '+metric(i,target):'Atur target →'}</small><small>${diff===0?'Sama dengan periode lalu':(diff>0?'+':'')+metric(i,diff)+' dari periode lalu'}</small></button>`;
 }
 function info(all,rows,i){
  if(i===1){
   const books=G.books(all.filter(r=>r.date<=date())),count=books.filter(b=>b.finished?.slice(0,4)===date().slice(0,4)).length;
   return `<section class="panelG"><h2>Rak bacaan</h2><p class="mutedG">${count} buku selesai tahun ini${goal('books','year')?' dari '+goal('books','year'):''}</p>`+books.map(b=>`<div class="lineG"><strong>${esc(b.title)}</strong><small>Halaman terakhir ${b.last}${b.total?' dari '+b.total+' · '+Math.min(100,Math.round(b.last/b.total*100))+'%':''} · ${b.read} halaman dibaca</small>${b.total?bar(b.last/b.total*100):''}</div>`).join('')+'</section>';
  }
  if(i!==3)return '';
  const measurements=all.filter(r=>r.date<=date()&&r.group===3);
  const w=measurements.filter(r=>r.weight),last=w.at(-1)?.weight,h=measurements.filter(r=>r.height).at(-1)?.height;
  const sleep=rows.filter(r=>r.sleep),n=new Set(sleep.map(r=>r.date)).size;
  const target=goal('weight','all'),sleepGoal=goal('sleep','day'),average=n?G.sum(sleep,'minutes')/60/n:0;
  return `<section class="panelG"><h2>Pengukuran terakhir</h2><p class="lineG">${last?fmt(last)+' kg':'Belum ada berat'}${target?' · Target '+fmt(target)+' kg':''}${h?' · '+fmt(h)+' cm':''}${last&&h?' · BMI '+fmt(last/(h/100)**2):''}</p>
  ${weightChart(w.slice(-30).map(r=>[r.date,r]))}<p class="mutedG">${w.length>1?'Berat dari '+dayLabel(w.slice(-30)[0].date)+' hingga '+dayLabel(w.at(-1).date):'Grafik berat muncul setelah dua pengukuran.'}</p>
  <p class="lineG">Rata-rata tidur ${n?fmt(G.sum(sleep,'minutes')/60/n)+' jam per hari tercatat':'—'} · Air ${fmt(G.sum(rows,'ml')/1000)} L</p>
  ${sleepGoal?'<small>Target tidur '+fmt(sleepGoal)+' jam per hari · '+Math.round(average*100/sleepGoal)+'%</small>'+bar(average*100/sleepGoal):''}</section>`;
 }
 function settings(i){
  const subs=G.choices(state,i);
  return `<details class="panelG"><summary>Target & subkategori</summary>
  <form id="gGoals" class="formG">${num('target','Target '+({day:'harian',week:'mingguan',month:'bulanan',year:'tahunan'})[mode]+' ('+groups[i][2]+')',goal(i)||'',10000000)}
  ${i===1?num('books','Buku selesai per tahun',goal('books','year')||''):i===3?num('weight','Target berat (kg)',goal('weight','all')||'',999,0.1)+num('sleep','Target tidur (jam/hari)',goal('sleep','day')||'',24,0.1):''}
  <button class="solidG wideG">Simpan target</button></form>
  <p class="lineG">Subkategori</p><small>Menghapus pilihan tidak menghapus riwayat. Penggantian nama juga berlaku di riwayat.</small>
  ${subs.map((sub,j)=>`<form class="subG" data-sub-index="${j}"><input aria-label="Nama subkategori" value="${esc(sub)}" maxlength="55" required><button>Simpan</button>${btn('removeSub:'+j,'Hapus','dangerG')}</form>`).join('')}
  <form class="subG" data-sub-index="-1"><input aria-label="Subkategori baru" placeholder="Subkategori baru" maxlength="55" required><button class="softG">Tambah</button></form></details>`;
 }
 function editor(i,r){
  const options=[...new Set([r.sub,...G.choices(state,i)].filter(Boolean))];
  const kind=r.id==='measure'?'measure':r.sleep?'sleep':r.ml?'water':r.healthType||'water';
  let extra='';
  if(i===1)extra=num('startPage','Halaman awal',r.startPage)+num('endPage','Halaman akhir',r.endPage)+num('totalPages','Total halaman buku',r.totalPages)+num('pages','Jumlah jika tanpa rentang',r.pages);
  if(i===2)extra=num('km','Jarak (km)',r.km,5000,0.01)+num('sets','Set',r.sets)+num('reps','Repetisi per set',r.reps)+num('seconds','Durasi (detik)',r.seconds,86400);
  if(i===3)extra=`<label class="wideG">Jenis catatan<select name="healthType">${[['water','Minum air'],['sleep','Tidur'],['measure','Berat dan tinggi'],['other','Lainnya']].map(([v,t])=>`<option value="${v}" ${kind===v?'selected':''}>${t}</option>`).join('')}</select></label><div class="wideG formG" id="healthFields"></div>`;
  return `<form id="gEntry" class="panelG"><div class="rowG"><h2>${r.id?'Edit':'Tambah'} catatan</h2>${btn('cancel','Batal')}</div><div class="formG">
   ${field('date','Tanggal',r.date||date(),'date','required')}
   <label>Subkategori<select name="sub">${options.map(v=>`<option>${esc(v)}</option>`).join('')}</select></label>
   ${extra}
   <label class="wideG" id="gTitle">${i===1?'Judul buku atau bacaan':'Aktivitas atau materi'}<input name="title" value="${esc(r.title||'')}" maxlength="180"></label>
   <label id="gMinutes">Durasi (menit)<input type="number" name="minutes" min="1" max="1440" value="${r.minutes||''}"></label>
   <label class="wideG">${i===1?'Insight bacaan':'Catatan'}<textarea name="note" rows="2" maxlength="2000">${esc(r.note||'')}</textarea></label>
   <button class="solidG wideG">Simpan catatan</button></div></form>`;
 }
 function health(preselect=false){
  const f=$('#gEntry'),r=draft,t=f.elements.healthType.value;
  $('#healthFields').innerHTML=t==='water'?num('ml','Air (ml)',r.ml,100000,1,true):t==='sleep'?field('startTime','Mulai tidur',r.startTime,'time')+field('endTime','Bangun',r.endTime,'time'):t==='measure'?num('weight','Berat (kg)',r.weight,999,0.1)+num('height','Tinggi (cm)',r.height,300,0.1):'';
  $('#gTitle').style.display=t==='other'?'grid':'none';
  $('#gMinutes').style.display=['sleep','other'].includes(t)?'grid':'none';
  const sub=f.elements.sub,match={water:'Air putih',sleep:'Tidur',measure:'Pengukuran'}[t];
  if((!preselect||!r.sub)&&[...sub.options].some(o=>o.value===match))sub.value=match;
 }
 let listed=[];
 renderGrowth=function(){
  const range=G.bounds(date(),mode),all=G.rows(state),items=G.between(all,range),prior=G.between(all,G.bounds(date(),mode,-1));
  const rows=items.filter(r=>tab===null||r.group===tab),prev=prior.filter(r=>tab===null||r.group===tab);
  listed=rows.slice().reverse();
  $('#title').textContent=tab===null?'Upgrading Diri':groups[tab][0];
  const progress=tab!==null&&goal(tab)?' · '+Math.round(G.value(rows,tab)*100/goal(tab))+'% dari '+metric(tab,goal(tab)):'';
  const heading=tab===null?rows.length+' catatan':metric(tab,G.value(rows,tab));
  const old=tab===null?prev.length+' catatan':metric(tab,G.value(prev,tab));
  $('#content').innerHTML=`<div class="grow" style="${color(tab??0)}">
  <div class="rowG">${tab===null?'<h2>Perkembanganmu</h2>':btn('back','← Semua kategori','softG')}
  <div class="periodG">${['day','week','month','year'].map((v,j)=>`<button data-gcmd="mode:${v}" aria-pressed="${mode===v}">${['Harian','Mingguan','Bulanan','Tahunan'][j]}</button>`).join('')}</div></div>
  <div class="heroG"><div><small>${dayLabel(range[0])}${mode==='day'?'':' – '+dayLabel(G.shift(range[1],-1))}</small><strong>${heading}</strong><small>Periode lalu · ${old}</small>${progress?'<br><small>Target periode ini'+progress+'</small>':''}</div>${plot(rows,range,tab)}</div>
  ${tab===null?'<div class="tilesG">'+groups.map((_,i)=>tile(i,items,prior,all)).join('')+'</div>':
  (draft?editor(tab,draft):btn('add','＋ Tambah catatan','solidG'))+settings(tab)+info(all,rows,tab)}
  <section class="panelG"><h2>Riwayat periode ini</h2>${listed.map((r,j)=>`<div class="lineG rowG"><div><small>${dayLabel(r.date)} · ${esc(r.sub||groups[r.group][0])}</small><strong>${esc(r.title)}</strong><small>${esc(G.describe(r))}</small>${r.note?'<p>'+esc(r.note)+'</p>':''}</div><div>${btn('edit:'+j,'Edit')}${btn('delete:'+j,'Hapus','dangerG')}</div></div>`).join('')||'<p class="emptyG">Belum ada catatan. Pilih kategori untuk mulai mencatat.</p>'}</section></div>`;
  if(draft&&tab===3)health(true);
 };
 function remove(r){
  const d=state.days[r.date];
  if(r.id==='measure'){delete d.weight;delete d.height;delete d.measureNote}
  else d.growth=d.growth.filter(x=>x.id!==r.id);
 }
 document.addEventListener('click',e=>{
  const b=e.target.closest('[data-gcmd]');if(e.target.closest('[data-view="growth"]')&&tab!==null){tab=null;draft=null;render();return}
  if(!b||view!=='growth')return;
  const [op,k]=b.dataset.gcmd.split(':'),j=Number(k);
  if(op==='delete'){if(confirm('Hapus catatan ini?'))set(()=>remove(listed[j]));return}
  if(op==='removeSub'){
   const subs=[...G.choices(state,tab)];if(subs.length<2)return toast('Sisakan satu subkategori.');
   if(confirm('Hapus pilihan ini? Riwayat tetap ada.')){subs.splice(j,1);set(()=>{(setting().subs??={})[tab]=subs});$('.grow details').open=true}return;
  }
  draft=null;
  if(op==='mode')mode=k;
  if(op==='open')tab=j;
  if(op==='back')tab=null;
  if(op==='add')draft={};
  if(op==='edit'){draft=listed[j];tab=draft.group}
  render();
  if(draft)$('#gEntry').scrollIntoView({block:'center'});else if(['open','back'].includes(op))window.scrollTo(0,0);
 });
 document.addEventListener('change',e=>{if(e.target.name==='healthType')health()});
 document.addEventListener('submit',e=>{
  const f=e.target;if(!f.closest('.grow'))return;
  e.preventDefault();
  if(f.dataset.subIndex!==undefined){
   const j=Number(f.dataset.subIndex),subs=[...G.choices(state,tab)],name=f.querySelector('input').value.trim();
   if(!name||subs.some((v,k)=>k!==j&&G.norm(v)===G.norm(name)))return toast('Gunakan nama yang belum dipakai.');
   const old=subs[j];subs[j<0?subs.length:j]=name;
   set(()=>{(setting().subs??={})[tab]=subs;if(old)for(const d of Object.values(state.days))for(const r of d.growth||[])if(G.category(r)===tab&&r.sub===old)r.sub=name});
   $('.grow details').open=true;return;
  }
  const v=Object.fromEntries(new FormData(f));
  if(f.id==='gGoals'){
   if(set(()=>{const t=setting().targets??={};t[mode+'-'+tab]=+v.target;if(tab===1)t['year-books']=+v.books;if(tab===3){t['all-weight']=+v.weight;t['day-sleep']=+v.sleep}}))toast('Target diperbarui.');return;
  }
  if(f.id!=='gEntry'||!draft)return;
  const r={id:draft.id&&draft.id!=='measure'?draft.id:id(),group:tab,kind:groups[tab][1],title:v.title.trim()||v.sub,sub:v.sub,note:v.note.trim(),minutes:+v.minutes||0};
  for(const k of ['startPage','endPage','totalPages','pages','km','sets','reps','seconds','ml','weight','height'])if(+v[k])r[k]=+v[k];
  if(tab===1&&(!v.title.trim()||!!r.startPage!==!!r.endPage||r.endPage<r.startPage||r.endPage>r.totalPages||r.pages&&r.endPage||!(r.pages||r.endPage||r.minutes)))return toast('Isi judul dan durasi atau halaman. Gunakan rentang yang benar atau jumlah halaman saja.');
  if(tab===2&&r.sets&&!r.reps)return toast('Isi repetisi per set.');
  if([0,4,5].includes(tab)&&!r.minutes&&!v.title.trim())return toast('Isi aktivitas atau durasi.');
  if(tab===3){
   r.healthType=v.healthType;
   if(v.healthType!=='other')r.title={water:'Minum air',sleep:'Tidur',measure:'Pengukuran'}[v.healthType];
   if(!['other','sleep'].includes(v.healthType))r.minutes=0;
   if(v.healthType==='sleep'){
    r.sleep=true;
    if(v.startTime||v.endTime){
     if(!v.startTime||!v.endTime)return toast('Lengkapi kedua jam tidur dan bangun.');
     r.minutes=G.sleep(v.startTime,v.endTime);r.startTime=v.startTime;r.endTime=v.endTime;
    }
    if(!r.minutes)return toast('Isi durasi tidur atau jam tidur dan bangun.');
   }
   if(v.healthType==='measure'){
    if(!r.weight&&!r.height)return toast('Isi berat atau tinggi.');
    const d=state.days[v.date];
    if((d?.weight||d?.height)&&!(draft.id==='measure'&&draft.date===v.date)&&!confirm('Perbarui pengukuran yang ada di tanggal ini?'))return;
   }
  }
  if(draft.id){
   const current=G.rows(state).find(g=>g.date===draft.date&&g.id===draft.id);
   if(!current||JSON.stringify(current)!==JSON.stringify(draft))return toast('Catatan berubah. Buka ulang sebelum mengedit.');
  }
  if(set(()=>{
   if(draft.id)remove(draft);
   $('#date').value=v.date;const d=day();
   if(v.healthType==='measure'){if(r.weight)d.weight=r.weight;if(r.height)d.height=r.height;d.measureNote=r.note}
   else (d.growth??=[]).push(r);
  }))toast('Catatan tersimpan.');
 });
})();
