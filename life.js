const worshipRequired=['Subuh','Zuhur','Asar','Magrib','Isya'];
const worshipOptional=['Dhuha','Tahajud','Witir','Tilawah','Dzikir','Puasa sunnah','Sedekah'];
const growthTypes=['Olahraga','Baca buku','Belajar hal baru','Aktivitas positif lainnya'];
const categoriesByType={expense:['Makanan & Minuman','Transportasi','Belanja','Tagihan & Langganan','Tempat Tinggal','Kesehatan','Pendidikan','Hiburan','Sosial & Sedekah','Lainnya'],income:['Gaji','Usaha / Freelance','Hadiah','Lainnya'],activity:['Pribadi','Belajar','Pekerjaan','Kesehatan','Lainnya'],idea:['Pribadi','Belajar','Pekerjaan','Lainnya']};
const categoryBox=document.querySelector('[name="category"]'),categorySelect=document.createElement('select');categorySelect.name='category';categorySelect.required=true;categoryBox.replaceWith(categorySelect);
function fixedCategories(){const type=$('#entryType').value,old=categorySelect.value,editing=editingEntry?state.days[editingEntry.date]?.entries.find(x=>x.id===editingEntry.id):null,options=[...(categoriesByType[type]||categoriesByType.activity)];if(editing?.category&&!options.includes(editing.category))options.push(editing.category);categorySelect.innerHTML=options.map(x=>`<option>${esc(x)}</option>`).join('');if(options.includes(old))categorySelect.value=old;if(editing)categorySelect.value=editing.category}
$('#entryType').addEventListener('change',fixedCategories);$('#entryDialog').addEventListener('toggle',()=>{if($('#entryDialog').open)fixedCategories()});
const originalValid=valid;
valid=function(s){return originalValid(s)&&Object.values(s.days).every(d=>(d.weight===undefined||(Number.isFinite(d.weight)&&d.weight>0&&d.weight<1000))&&(d.growth===undefined||(Array.isArray(d.growth)&&d.growth.every(g=>g&&typeof g.id==='string'&&growthTypes.includes(g.kind)&&typeof g.title==='string'&&typeof g.note==='string'&&Number.isFinite(g.minutes)&&g.minutes>=0)))&&(d.worship===undefined||(d.worship&&typeof d.worship==='object'&&Object.values(d.worship).every(v=>['done','skip',''].includes(v)))))&&(s.privateLedger===undefined||(Array.isArray(s.privateLedger)&&s.privateLedger.every(p=>p&&typeof p.id==='string'&&['debt','saving'].includes(p.kind)&&typeof p.title==='string'&&typeof p.date==='string'&&Number.isFinite(p.target)&&p.target>0&&Number.isFinite(p.current)&&p.current>=0&&p.current<=p.target&&Array.isArray(p.history)&&p.history.every(h=>h&&typeof h.date==='string'&&Number.isFinite(h.amount)&&h.amount>0))))};
// Validate optional fields for existing local data as well as imported backups.
if(!valid(state)){toast('Data tambahan tidak valid. Pulihkan cadangan yang sesuai.');state={days:{},habits:[]}}
const baseRender=render,baseFinance=renderFinance;
let recapMode='month',rangeStart='',rangeEnd='';
document.querySelector('nav').innerHTML='<button data-view="today">◉ <span>Hari ini</span></button><button data-view="finance">↗ <span>Keuangan</span></button><button data-view="growth">✳ <span>Upgrading Diri</span></button><button data-view="worship">☾ <span>Ibadah</span></button><button data-view="review">▥ <span>Rekap & Streak</span></button>';
function commit(change){const previous=JSON.stringify(state);change();if(!save()){state=JSON.parse(previous);return false}return true}
function growth(d){return d?.growth||[]}
function dayLabel(date){return new Date(date+'T12:00:00').toLocaleDateString('id-ID',{day:'numeric',month:'short',year:'numeric'})}
render=function(){if(!['growth','worship','review'].includes(view)){baseRender();return}day();document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('active',b.dataset.view===view));$('#title').textContent=({growth:'Tumbuh dengan caramu sendiri.',worship:'Jaga langkah, rawat ibadah.',review:'Kenali ritme perjalananmu.'})[view];if(view==='growth')renderGrowth();if(view==='worship')renderWorship();if(view==='review')renderRecap()};
function renderGrowth(){const d=day(),records=growth(d),weights=Object.entries(state.days).filter(([date,v])=>date<=$('#date').value&&v.weight).sort(([a],[b])=>a.localeCompare(b)),latest=weights.at(-1),previous=weights.at(-2);$('#content').innerHTML=`<div class="stats">${stat('BERAT TERAKHIR',latest?latest[1].weight+' kg':'—',latest?dayLabel(latest[0]):'Belum ada pengukuran',true)}${stat('PERUBAHAN',latest&&previous?((latest[1].weight-previous[1].weight)>0?'+':'')+(latest[1].weight-previous[1].weight).toFixed(1)+' kg':'—','Dari dua pengukuran terakhir')}${stat('AKTIVITAS POSITIF',records.length,'Pada tanggal terpilih')}${stat('WAKTU INVESTASI DIRI',records.reduce((s,g)=>s+g.minutes,0)+' mnt','Pada tanggal terpilih')}</div><div class="grid"><div class="stack"><section class="card"><h2>Catat perkembanganmu</h2><form id="growthForm" class="life-form"><label>Aktivitas<select name="kind">${growthTypes.map(x=>`<option>${x}</option>`).join('')}</select></label><label>Judul buku / topik / jenis olahraga<input name="title" required maxlength="160" placeholder="Misalnya: membaca Atomic Habits"></label><label>Durasi (menit)<input name="minutes" type="number" min="0" max="1440" value="15" required></label><label>Hasil / halaman / catatan<textarea name="note" maxlength="2000" rows="3" placeholder="Apa yang kamu pelajari atau selesaikan?"></textarea></label><button class="primary">Simpan aktivitas</button></form></section><section class="card"><h2>Langkah hari ini</h2>${records.length?records.slice().reverse().map(g=>`<div class="timeline-item"><span class="entry-icon">✳</span><div class="entry-body"><strong>${esc(g.title)}</strong><p>${esc(g.kind)} · ${g.minutes} menit</p><p>${esc(g.note)}</p></div><button class="delete" data-growth-remove="${esc(g.id)}" aria-label="Hapus aktivitas">×</button></div>`).join(''):empty('Belum ada aktivitas positif.','Mulai dari membaca beberapa halaman atau berjalan sebentar.')}</section><details class="card"><summary>Arsip kegiatan & ide sebelumnya</summary><p class="hint">Catatan lama tetap tersimpan pada tanggal asalnya.</p>${entries(d.entries.filter(e=>['activity','idea'].includes(e.type)))}</details></div><div class="stack"><section class="card"><h2>Berat badan</h2><p class="hint">Isi saat mengukur. Tidak harus setiap hari.</p><form id="weightForm" class="life-form"><label>Berat pada tanggal terpilih (kg)<input name="weight" type="number" min="1" max="999" step="0.1" required value="${d.weight||''}" placeholder="Contoh: 65.5"></label><button class="primary">Simpan pengukuran</button>${d.weight?'<button type="button" class="text-button" data-remove-weight="true">Hapus pengukuran tanggal ini</button>':''}</form></section><section class="card"><h2>Riwayat berat badan</h2><p class="hint">Hingga tanggal terpilih · 12 pengukuran terakhir.</p>${weightChart(weights.slice(-12))}${weights.slice(-12).reverse().map(([date,v])=>`<div class="metric-row"><span>${dayLabel(date)}</span><strong>${v.weight} kg</strong></div>`).join('')||empty('Belum ada pengukuran.','Perubahan akan terlihat setelah kamu mulai mencatat.')}</section></div></div>`}
function weightChart(points){if(points.length<2)return '';const values=points.map(x=>x[1].weight),min=Math.min(...values)-1,max=Math.max(...values)+1;return `<svg class="weight-chart" viewBox="0 0 320 120" role="img" aria-label="Grafik berat badan dari ${values[0]} menjadi ${values.at(-1)} kilogram"><polyline fill="none" stroke="#739064" stroke-width="3" points="${values.map((v,i)=>`${10+i/(values.length-1)*300},${105-(v-min)/(max-min)*90}`).join(' ')}"/>${values.map((v,i)=>`<circle cx="${10+i/(values.length-1)*300}" cy="${105-(v-min)/(max-min)*90}" r="4" fill="#31594b"/>`).join('')}</svg>`}
function renderWorship(){const d=day(),w=d.worship||{},rows=names=>names.map(name=>`<div class="worship-row"><label><input type="checkbox" data-worship="${esc(name)}" ${w[name]==='done'?'checked':''}><span>${esc(name)}</span></label><label class="skip-label"><input type="checkbox" data-worship-skip="${esc(name)}" ${w[name]==='skip'?'checked':''}> Tidak berlaku</label></div>`).join('');$('#content').innerHTML=`<div class="grid"><section class="card"><div class="card-head"><div><h2>Salat wajib</h2><p>Checklist sudah / belum untuk ${dayLabel($('#date').value)}.</p></div><span class="tag">${worshipRequired.filter(n=>w[n]==='done').length} / ${worshipRequired.filter(n=>w[n]!=='skip').length}</span></div>${rows(worshipRequired)}</section><section class="card"><div class="card-head"><div><h2>Ibadah sunnah</h2><p>Catat yang kamu lakukan sesuai kemampuan.</p></div><span>☾</span></div>${rows(worshipOptional)}</section></div><div class="banner"><span>☾</span><p>Ruang untuk mencatat, bukan menilai.<br><small>“Tidak berlaku” dikecualikan dari perhitungan konsistensi.</small></p></div>`}
function recapBounds(mode,date,start,end){if(mode==='custom')return[start,end];if(mode==='year')return[date.slice(0,4)+'-01-01',date.slice(0,4)+'-12-31'];const dt=new Date(date+'T12:00:00');return[date.slice(0,7)+'-01',localDate(new Date(dt.getFullYear(),dt.getMonth()+1,0))]}
function streakFor(days,predicate,end){const keys=Object.keys(days).filter(k=>k<=end).sort(),success=new Set(keys.filter(k=>predicate(days[k])));let best=0,run=0,previous='';for(const key of [...success].sort()){const before=new Date(key+'T12:00:00');before.setDate(before.getDate()-1);run=localDate(before)===previous?run+1:1;best=Math.max(best,run);previous=key}let cursor=new Date(end+'T12:00:00'),current=0;while(success.has(localDate(cursor))){current++;cursor.setDate(cursor.getDate()-1)}return{current,best}}
function recapCategoryCharts(selected, days, step, dateAt) {
  const groups = [
    ['Durasi aktivitas','menit',['Belajar','Olahraga','Membaca','Keterampilan','Pengembangan pribadi']],
    ['Literasi','halaman',['Halaman dibaca']],
    ['Olahraga','km',['Jarak']],
    ['Kesehatan','jam',['Tidur']],
    ['Hidrasi','liter',['Air putih']],
    ['Berat badan','kg',['Pengukuran terakhir']],
    ['Ibadah','catatan',['Salat wajib','Ibadah sunnah']],
    ['Kegiatan & prioritas','catatan',['Kegiatan','Prioritas selesai','Ide']],
    ['Kebiasaan','centang',['Kebiasaan selesai']]
  ].map(([title,unit,names])=>({title,unit,names,values:Array.from({length:Math.ceil(days/step)},()=>names.map(()=>0))}));
  const sorted = selected.slice().sort(([a],[b])=>a.localeCompare(b));
  for (const [date,day] of sorted) {
    const index = Math.floor((Date.parse(date)-Date.parse(dateAt(0)))/86400000/step);
    const values = groups.map(group=>group.values[index]);
    for (const activity of day.growth||[]) {
      const category=Growth.category(activity);
      const durationIndex=[0,2,1,-1,3,4][category];
      if(durationIndex>=0)values[0][durationIndex]+=activity.minutes||0;
      if(category===1)values[1][0]+=Growth.pages(activity);
      if(category===2)values[2][0]+=activity.km||0;
      if(category===3 && activity.sleep)values[3][0]+=(activity.minutes||0)/60;
      if(category===3)values[4][0]+=(activity.ml||0)/1000;
    }
    if(day.weight)values[5][0]=day.weight;
    values[6][0]+=worshipRequired.filter(name=>day.worship?.[name]==='done').length;
    values[6][1]+=worshipOptional.filter(name=>day.worship?.[name]==='done').length;
    values[7][0]+=day.entries.filter(entry=>entry.type==='activity').length;
    values[7][1]+=day.priorities.filter(priority=>priority.done).length;
    values[7][2]+=day.entries.filter(entry=>entry.type==='idea').length;
    values[8][0]+=Object.values(day.checked||{}).filter(Boolean).length;
  }
  const format = value => value.toLocaleString('id-ID',{maximumFractionDigits:2});
  const shortDate = date => new Date(date+'T12:00:00').toLocaleDateString('id-ID',{day:'numeric',month:'short'});
  return groups.map(({title,unit,names,values})=>{
    const active=names.map((_,i)=>i).filter(i=>values.some(row=>row[i]>0));
    if(!active.length)return '<section class="card"><h2>'+title+'</h2><p class="hint">Belum ada data pada periode ini.</p></section>';
    const maximum=Math.max(...values.flat());
    const legend=active.map(i=>'<span class="recap-color-'+i+'">● '+names[i]+'</span>').join('');
    const columns=values.map((row,index)=>{
      const first=dateAt(index*step),last=dateAt(Math.min(days-1,(index+1)*step-1));
      const detail=dayLabel(first)+(first===last?'':' – '+dayLabel(last))+' • '+active.map(i=>names[i]+' '+(title==='Berat badan'&&!row[i]?'belum diukur':format(row[i])+' '+unit)).join(' • ');
      return '<button type="button" class="recap-column" data-chart-detail="'+esc(detail)+'" aria-label="'+esc(detail)+'" title="'+esc(detail)+'"><span class="recap-pair">'+active.map(i=>'<i class="recap-color-'+i+'" style="height:'+row[i]/maximum*100+'%"></i>').join('')+'</span><small>'+shortDate(first)+'</small></button>';
    }).join('');
    return '<section class="card recap-category"><h2>'+title+'</h2><p class="recap-legend">'+legend+'</p><div class="recap-plot"><div class="recap-axis"><small>'+format(maximum)+' '+unit+'</small><small>'+format(maximum/2)+'</small><small>0</small></div><div class="recap-series">'+columns+'</div></div><p class="recap-chart-detail hint" aria-live="polite">Pilih rentang tanggal untuk melihat rinciannya.</p></section>';
  }).join('');
}
const recapCalendarMonths=new Map();
function recapStreakPredicates(){return [...growthTypes.map(name=>({name,test:d=>growth(d).some(g=>g.kind===name)})),{name:'Salat wajib lengkap',test:d=>worshipRequired.some(n=>d.worship?.[n]!=='skip')&&worshipRequired.every(n=>['done','skip'].includes(d.worship?.[n]))}];}
function recapMonthCalendar(start,end,cutoff,predicate,index){
  const {name,test}=predicate;
  const {current,best}=streakFor(state.days,test,cutoff);
  const key=start+'/'+end+'/'+index;
  const firstAllowed=start.slice(0,7)+'-01',lastAllowed=end.slice(0,7)+'-01';
  const selectedDate=$('#date').value;
  const anchor=selectedDate>=start&&selectedDate<=end?selectedDate:cutoff>=start?cutoff:start;
  const first=recapCalendarMonths.get(key)||anchor.slice(0,7)+'-01';
  const [,next]=Growth.bounds(first,'month');
  const previous=Growth.bounds(first,'month',-1)[0];
  const leading=(new Date(first).getUTCDay()+6)%7;
  const count=Math.round((Date.parse(next)-Date.parse(first))/86400000);
  const monthLabel=new Date(first+'T12:00:00').toLocaleDateString('id-ID',{month:'long',year:'numeric'});
  const weekdays=['Sen','Sel','Rab','Kam','Jum','Sab','Min'].map(day=>'<span class="recap-weekday">'+day+'</span>').join('');
  const cells=Array.from({length:count},(_,offset)=>{
    const date=Growth.shift(first,offset);
    const day=state.days[date];
    const enabled=date>=start&&date<=end&&date<=cutoff;
    const active=enabled&&day&&test(day);
    const detail=dayLabel(date)+' · '+name+' · '+(active?'Tercatat':'Belum tercatat');
    return '<button type="button" class="recap-day'+(active?' is-active':'')+'"'+(date===localDate()?' aria-current="date"':'')+
      (enabled?' data-chart-detail="'+esc(detail)+'" aria-pressed="false"':' disabled')+' aria-label="'+esc(enabled?detail:dayLabel(date))+'">'+(offset+1)+'</button>';
  }).join('');
  const nav=(month,label,icon,disabled)=>'<button type="button" class="recap-month-nav" aria-label="'+label+'" data-recap-month="'+month+'"'+(disabled?' disabled':'')+'>'+icon+'</button>';
  return '<details class="recap-calendar" data-calendar-index="'+index+'" data-calendar-start="'+start+'" data-calendar-end="'+end+'" data-calendar-cutoff="'+cutoff+'"><summary>'+esc(name)+' <span>'+current+' hari · Rekor '+best+'</span></summary>'+
    '<div class="recap-month-head">'+nav(previous,'Bulan sebelumnya','‹',first<=firstAllowed)+'<h3>'+esc(monthLabel)+'</h3>'+nav(next,'Bulan berikutnya','›',first>=lastAllowed)+'</div>'+
    '<div class="recap-month-grid">'+weekdays+Array.from({length:leading},()=>'<span aria-hidden="true"></span>').join('')+cells+'</div>'+
    '<p class="recap-calendar-legend"><span>● Tercatat</span><span>○ Belum tercatat</span></p><p class="hint recap-chart-detail" aria-live="polite">Pilih tanggal untuk melihat statusnya.</p></details>';
}
document.addEventListener('click',event=>{
  const button=event.target.closest('[data-recap-month]');
  if(!button)return;
  const calendar=button.closest('.recap-calendar');
  const {calendarStart:start,calendarEnd:end,calendarIndex:index,calendarCutoff:cutoff}=calendar.dataset;
  const month=button.dataset.recapMonth;
  recapCalendarMonths.set(start+'/'+end+'/'+index,month);
  const template=document.createElement('template');
  const predicates=recapStreakPredicates();
  template.innerHTML=recapMonthCalendar(start,end,cutoff,predicates[Number(index)],Number(index));
  const replacement=template.content.firstElementChild;
  calendar.replaceChildren(...replacement.children);
  const nextFocus=calendar.querySelector('[aria-label="'+button.getAttribute('aria-label')+'"]:not([disabled])')||calendar.querySelector('.recap-month-nav:not([disabled])');
  nextFocus?.focus();
});
function recapCharts(selected, start, end, predicates, cutoff) {
  const days = (Date.parse(end) - Date.parse(start)) / 86400000 + 1;
  if (!Number.isFinite(days) || days < 1) return '';
  const step = Math.ceil(days / 12);
  const buckets = Array.from({length: Math.ceil(days / step)}, () => ({income:0, expense:0}));
  const dateAt = offset => new Date(Date.parse(start) + offset * 86400000).toISOString().slice(0,10);
  for (const [date, day] of selected) {
    const index = Math.floor((Date.parse(date) - Date.parse(start)) / (86400000 * step));
    const {income,expense} = totals(day);
    buckets[index].income += income;
    buckets[index].expense += expense;
  }
  const maximum = Math.max(1,...buckets.flatMap(b => [b.income,b.expense]));
  const rangeLabel = date => new Date(date+'T12:00:00').toLocaleDateString('id-ID',{day:'numeric',month:'short'});
  const columns = buckets.map((bucket,index) => {
    const first = dateAt(index*step), last = dateAt(Math.min(days-1,(index+1)*step-1));
    const label = dayLabel(first)+(first===last?'':' – '+dayLabel(last));
    const detail = label+' • Masuk '+rupiah(bucket.income)+' • Keluar '+rupiah(bucket.expense);
    return '<button type="button" class="recap-column" data-chart-detail="'+esc(detail)+'" aria-label="'+esc(detail)+'" title="'+esc(detail)+'"><span class="recap-pair"><i style="height:'+bucket.income/maximum*100+'%"></i><i style="height:'+bucket.expense/maximum*100+'%"></i></span><small>'+rangeLabel(first)+'</small></button>';
  }).join('');
  const rows=predicates.map((predicate,index)=>recapMonthCalendar(start,end,cutoff,predicate,index)).join('');
  return '<div class="recap-charts"><section class="card"><h2>Arus kas dari waktu ke waktu</h2>'+
    (buckets.some(b=>b.income||b.expense)?'<p class="recap-legend"><span>● Pemasukan</span> <span>● Pengeluaran</span></p><div class="recap-plot"><div class="recap-axis"><small>'+rupiah(maximum)+'</small><small>'+rupiah(maximum/2)+'</small><small>Rp0</small></div><div class="recap-series">'+columns+'</div></div><p class="recap-chart-detail hint" aria-live="polite">Pilih batang untuk melihat nominal dan tanggal.</p>':'<p class="hint">Belum ada transaksi pada periode ini.</p>')+
    '</section>'+recapCategoryCharts(selected,days,step,dateAt)+'<section class="card"><h2>Kalender konsistensi</h2>'+
    rows+'</section></div>';
}
document.addEventListener('click',event=>{
  const button=event.target.closest('[data-chart-detail]');
  if(!button)return;
  const panel=button.closest('details, section');
  if(button.matches('.recap-day')){
    panel.querySelector('[aria-pressed="true"]')?.setAttribute('aria-pressed','false');
    button.setAttribute('aria-pressed','true');
  }
  panel.querySelector('.recap-chart-detail').textContent=button.dataset.chartDetail;
});
const recapPanels={chart:0,detail:0,calendar:0};
function bindRecapPicker(label,id,panels,key){
  if(!panels.length)return;
  const field=document.createElement('label');
  field.className='recap-picker';
  field.textContent=label;
  const select=document.createElement('select');
  select.id=id;
  panels.forEach((panel,index)=>{
    const option=document.createElement('option');
    option.value=index;
    option.textContent=panel.querySelector('h2, summary')?.textContent.trim()||String(index+1);
    select.append(option);
  });
  const slot=document.createElement('div');
  const apply=()=>{
    const value=Number(select.value);
    recapPanels[key]=value;
    const panel=panels[value];
    if(panel.tagName==='DETAILS')panel.open=true;
    slot.replaceChildren(panel);
  };
  select.value=Math.min(recapPanels[key],panels.length-1);
  select.addEventListener('change',apply);
  field.append(select);
  panels[0].before(field,slot);
  panels.forEach(panel=>panel.remove());
  apply();
}
function setupRecapPanels(){
  const charts=document.querySelector('#content > .recap-charts');
  if(!charts)return;
  const details=charts.lastElementChild;
  const list=document.querySelector('#content > .grid:last-child');
  const detailPanels=[details,...list.querySelectorAll('.stack > .card')];
  // Move the existing panels so one selector controls the entire detail area.
  const detailArea=document.createElement('div');
  detailArea.className='recap-single';
  charts.after(detailArea);
  detailArea.append(...detailPanels);
  list.remove();
  const calendars=[...details.querySelectorAll('.recap-calendar')];
  bindRecapPicker('Aktivitas streak','recapCalendarChoice',calendars,'calendar');
  bindRecapPicker('Rincian rekap','recapDetailChoice',detailPanels,'detail');
  bindRecapPicker('Kategori grafik','recapChartChoice',[...charts.children],'chart');
}
function renderRecap(){const date=$('#date').value;let [start,end]=recapBounds(recapMode,date,rangeStart||date,rangeEnd||date);const selected=Object.entries(state.days).filter(([k])=>k>=start&&k<=end),all=selected.flatMap(([,d])=>d.entries),t=totals({entries:all}),positive=selected.flatMap(([,d])=>growth(d)),done=selected.reduce((s,[,d])=>s+d.priorities.filter(p=>p.done).length,0);const cutoff=end<localDate()?end:localDate();const predicates=recapStreakPredicates();$('#content').innerHTML=`<section class="card section-space"><div class="finance-toolbar"><div><h2>Rekap perjalananmu</h2><p class="hint">${dayLabel(start)} — ${dayLabel(end)}</p></div><label>Periode<select id="recapMode"><option value="month" ${recapMode==='month'?'selected':''}>Bulanan</option><option value="year" ${recapMode==='year'?'selected':''}>Tahunan</option><option value="custom" ${recapMode==='custom'?'selected':''}>Rentang sendiri</option></select></label></div>${recapMode==='custom'?`<form id="rangeForm" class="range-form"><label>Dari<input type="date" name="start" value="${esc(start)}" required></label><label>Sampai<input type="date" name="end" value="${esc(end)}" required></label><button class="primary">Terapkan</button></form>`:''}<p class="hint">Untuk bulan / tahun lain, ubah tanggal di atas. Hutang dan tabungan tidak disertakan.</p></section><div class="stats">${stat('PRIORITAS SELESAI',done,'Dalam periode terpilih',true)}${stat('AKTIVITAS POSITIF',positive.length,positive.reduce((s,g)=>s+g.minutes,0)+' menit tercatat')}${stat('PEMASUKAN',rupiah(t.income),'Transaksi umum')}${stat('PENGELUARAN',rupiah(t.expense),'Transaksi umum')}</div>${recapCharts(selected,start,end,predicates,cutoff)}<div class="grid"><div class="stack"><section class="card"><h2>Aktivitas positif</h2>${growthTypes.map(name=>{const group=positive.filter(g=>g.kind===name);return `<div class="metric-row"><span>${name}</span><strong>${group.length} kali · ${group.reduce((s,g)=>s+g.minutes,0)} mnt</strong></div>`}).join('')}</section></div><div class="stack"><section class="card"><h2>Rekap ibadah</h2><p class="hint">Wajib dan sunnah yang tercatat dalam periode ini.</p>${[...worshipRequired,...worshipOptional].map(name=>`<div class="metric-row"><span>${name}</span><strong>${selected.filter(([,d])=>d.worship?.[name]==='done').length} kali</strong></div>`).join('')}</section><section class="card"><h2>Refleksi yang kamu simpan</h2>${selected.filter(([,d])=>d.good).reverse().map(([k,d])=>`<div class="timeline-item"><div class="entry-body"><strong>${dayLabel(k)}</strong><p>${esc(d.good)}</p></div></div>`).join('')||empty('Belum ada refleksi.','Tuliskan hal baikmu di halaman Hari Ini.')}</section></div></div>`;setupRecapPanels()}
renderFinance=function(){baseFinance();$('#content').insertAdjacentHTML('beforeend',`<details class="card private-section"><summary>Catatan pribadi <span>· buka bila diperlukan</span></summary><p class="hint">Hutang dan tabungan hanya tampil di ruang ini. Tidak masuk ringkasan, timeline, atau rekap umum. Tertutup secara default; tanpa kunci sandi. Tetap disertakan dalam file cadangan.</p><div id="privateContent">${privateContent()}</div></details>`)};
function privateContent(){const list=state.privateLedger||[];return `<div class="grid private-grid">${['debt','saving'].map(kind=>`<section><h2>${kind==='debt'?'Hutang':'Tabungan'}</h2><p class="hint">${kind==='debt'?'Catat kewajiban dan cicilan yang telah dibayar.':'Catat tujuan, setoran, dan penarikan tabungan.'}</p><form class="life-form" data-private-create="${kind}"><label>${kind==='debt'?'Nama / keperluan':'Tujuan tabungan'}<input name="title" required maxlength="120"></label><label>${kind==='debt'?'Total hutang':'Target tabungan'} (Rp)<input name="target" type="number" min="1" max="1000000000000" required></label><label>${kind==='debt'?'Sudah dibayar':'Saldo awal'} (Rp)<input name="current" type="number" min="0" max="1000000000000" value="0" required></label><button class="primary">Tambah ${kind==='debt'?'hutang':'tabungan'}</button></form>${list.filter(p=>p.kind===kind).map(p=>`<article class="private-item"><h3>${esc(p.title)}</h3><p>${kind==='debt'?'Sisa hutang':'Terkumpul'} <strong>${rupiah(kind==='debt'?p.target-p.current:p.current)}</strong></p><p class="hint">${kind==='debt'?'Dibayar':'Target'}: ${rupiah(kind==='debt'?p.current:p.target)} · ${p.current===p.target?(kind==='debt'?'Lunas':'Target tercapai'):Math.round(p.current/p.target*100)+'%'}</p><progress value="${p.current}" max="${p.target}"></progress><form class="life-form" data-private-adjust="${esc(p.id)}"><label>Nominal (Rp)<input name="amount" type="number" min="1" max="1000000000000" required></label><label>Tindakan<select name="direction"><option value="add">${kind==='debt'?'Bayar cicilan':'Setor'}</option><option value="subtract">${kind==='debt'?'Koreksi pembayaran (kurangi)':'Tarik'}</option></select></label><button class="primary">Simpan perubahan</button></form><details><summary>Riwayat</summary><p class="hint">Dibuat ${esc(p.date)} · ${kind==='debt'?'Pembayaran':'Saldo'} awal ${rupiah(p.current-p.history.reduce((s,h)=>s+(h.direction==='subtract'?-h.amount:h.amount),0))}</p>${p.history.slice().reverse().map(h=>`<div class="metric-row"><span>${esc(h.date)} · ${h.direction==='subtract'?'Kurangi':'Tambah'}</span><span>${rupiah(h.amount)}</span></div>`).join('')||'<p class="hint">Belum ada perubahan.</p>'}</details></article>`).join('')}</section>`).join('')}</div>`}
document.addEventListener('change',e=>{const t=e.target;if(t.dataset.worship||t.dataset.worshipSkip){const name=t.dataset.worship||t.dataset.worshipSkip;if(commit(()=>{day().worship??={};day().worship[name]=t.checked?(t.dataset.worship?'done':'skip'):''}))render()}if(t.id==='recapMode'){recapMode=t.value;render()}});
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.growthRemove){if(confirm('Hapus aktivitas ini?')&&commit(()=>{day().growth=growth(day()).filter(g=>g.id!==b.dataset.growthRemove)}))render()}if(b.dataset.removeWeight&&confirm('Hapus pengukuran tanggal ini?')&&commit(()=>{delete day().weight}))render()});
document.addEventListener('submit',e=>{const f=e.target;if(!['growthForm','weightForm','rangeForm'].includes(f.id)&&!f.dataset.privateCreate&&!f.dataset.privateAdjust)return;e.preventDefault();const v=new FormData(f);if(f.id==='rangeForm'){if(v.get('start')>v.get('end')){toast('Tanggal akhir harus setelah tanggal awal.');return}rangeStart=v.get('start');rangeEnd=v.get('end');render();return}if(f.id==='weightForm'){const weight=Number(v.get('weight'));if(!Number.isFinite(weight)||weight<=0||weight>=1000)return;if(commit(()=>{day().weight=weight}))render();return}if(f.id==='growthForm'){const title=v.get('title').trim(),minutes=Number(v.get('minutes'));if(!title||!Number.isFinite(minutes)||minutes<0||minutes>1440)return;if(commit(()=>{day().growth??=[];day().growth.push({id:id(),kind:v.get('kind'),title,minutes,note:v.get('note').trim()})}))render();return}if(f.dataset.privateCreate){const title=v.get('title').trim(),target=Number(v.get('target')),current=Number(v.get('current'));if(!title||!Number.isFinite(target)||!Number.isFinite(current)||target<=0||current<0||current>target){toast('Nominal awal harus antara 0 dan total / target.');return}if(commit(()=>{state.privateLedger??=[];state.privateLedger.push({id:id(),kind:f.dataset.privateCreate,title,target,current,date:$('#date').value,history:[]})}))$('#privateContent').innerHTML=privateContent();return}if(f.dataset.privateAdjust){const p=state.privateLedger.find(x=>x.id===f.dataset.privateAdjust),amount=Number(v.get('amount')),direction=v.get('direction'),next=p.current+(direction==='subtract'?-amount:amount);if(!Number.isFinite(amount)||amount<=0||next<0||next>p.target){toast('Nominal melebihi saldo, sisa hutang, atau target.');return}if(commit(()=>{p.current=next;p.history.push({date:$('#date').value,amount,direction})}))$('#privateContent').innerHTML=privateContent()}});
const monthlyRecap=renderRecap;
renderRecap=function(){monthlyRecap();const note=$('#content .card .hint:last-child');if(note&&note.textContent.includes('Hutang dan tabungan'))note.textContent='Untuk bulan / tahun lain, ubah tanggal di atas.';};
render();
