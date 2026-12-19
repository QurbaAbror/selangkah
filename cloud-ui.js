/* Cloud UI is an adapter over native transport; tokens never enter JavaScript. */
(() => {
 const native=window.AndroidStorage&&typeof AndroidStorage.cloudConnect==='function';
 let busy=false,suppress=false,paused=false,timer,pendingUpload=null,pendingRemote=null,retry=15000;
 let status=native?JSON.parse(AndroidStorage.cloudStatus()):{connected:false};
 let meta=native?JSON.parse(AndroidStorage.cloudGetMeta()||'{}'):{};
 const account=document.createElement('section');account.className='account-card';document.querySelector('nav').after(account);
 function paint(message){account.innerHTML=`<h3>Akun & sinkronisasi</h3><p>${esc(message||status.message||(status.connected?'Siap menyinkronkan':'Data tersimpan di perangkat ini.'))}</p>${status.email?`<small>${esc(status.email)}</small>`:''}${meta.lastSync&&status.connected?`<small>Terakhir: ${esc(new Date(meta.lastSync).toLocaleString('id-ID'))}</small>`:''}<button type="button" class="${status.connected?'text-button':'primary'}" id="cloudConnect" ${busy?'disabled':''}>${status.connected?'Sinkronkan sekarang':'Hubungkan Google Drive'}</button>${status.connected?'<button type="button" class="text-button" id="cloudDisconnect">Putuskan koneksi</button>':''}<small>Otomatis saat aplikasi dibuka dan online.</small>`;const backup=$('.backup-settings');if(backup)backup.hidden=!!(status.connected&&meta.lastSync&&meta.accountId===status.accountId);}
 function schedule(delay=5000){clearTimeout(timer);if(native&&status.connected&&!paused)timer=setTimeout(pull,delay)}
 function pull(){if(!native||busy||paused||!status.connected)return;busy=true;paint('Memeriksa data Google Drive…');AndroidStorage.cloudPull()}
 function persistMeta(data,revision,info){const next={baseData:JSON.parse(JSON.stringify(data)),revision,accountId:info.id,lastSync:new Date().toISOString()};if(!AndroidStorage.cloudSetMeta(JSON.stringify(next)))throw Error('Status sinkronisasi gagal disimpan. Coba lagi.');meta=next;}
 function finish(message){busy=false;retry=15000;paint(message);}
 function upload(remote){const snapshot=SelangkahData.migrate(state);pendingUpload={snapshot,account:remote.account};const envelope={format:'selangkah-drive',formatVersion:1,data:snapshot};busy=true;paint('Menyimpan ke Google Drive…');AndroidStorage.cloudPush(JSON.stringify(envelope),JSON.stringify(remote.heads));}
 function applyRemote(remote,chosen,joinBranches=false){
  const data=SelangkahData.migrate(chosen.data),previous=state;
  if(!valid(data))throw Error('Data Drive tidak didukung oleh versi aplikasi ini.');
  if(!AndroidStorage.cloudArchive(JSON.stringify(previous)))throw Error('Salinan pemulihan lokal gagal disimpan.');
  suppress=true;state=data;const ok=save();suppress=false;
  if(!ok){state=previous;throw Error('Pemulihan dari Drive gagal disimpan di HP.')}
  render();if(joinBranches){upload(remote);return}
  persistMeta(data,chosen.id,remote.account);finish('Data sudah tersinkron.');
 }
 function resolveDialog(remote){
  paused=true;pendingRemote=remote;busy=false;paint('Ada perbedaan data. Pilih versi untuk melanjutkan.');
  let dialog=$('#cloudConflict');if(!dialog){dialog=document.createElement('dialog');dialog.id='cloudConflict';document.body.append(dialog)}
  dialog.innerHTML=`<h2>Pilih data yang ingin dipakai</h2><p>Catatan HP dan Google Drive berbeda. Versi yang dipilih akan digunakan untuk sinkronisasi berikutnya. Versi Drive sebelumnya tetap tersimpan; salinan HP disimpan sebelum pemulihan.</p><p class="hint">Akun: ${esc(remote.account.email||remote.account.name)}</p><label>Versi di Drive<select id="cloudChoice">${remote.choices.map((c,i)=>`<option value="${i}">${esc(new Date(c.createdTime).toLocaleString('id-ID'))}</option>`).join('')}</select></label><div class="life-form"><button type="button" class="primary" id="cloudUseLocal">Gunakan data di HP ini</button><button type="button" class="primary" id="cloudUseRemote" ${remote.choices.length?'':'disabled'}>Gunakan data dari Drive</button><button type="button" class="text-button" id="cloudLater">Nanti saja</button></div>`;dialog.showModal();
 }
 window.SelangkahCloud={
  onEvent(event){try{
   if(event.type==='authorized'){status={...status,...event,connected:true};paused=false;busy=false;paint('Akun terhubung. Memeriksa data…');pull();return}
   if(event.type==='disconnected'){clearTimeout(timer);status={connected:false};busy=false;paused=false;pendingUpload=null;paint('Koneksi diputus. Data di HP tetap tersedia.');return}
   if(event.type==='error'){busy=false;pendingUpload=null;paint(event.message);if(event.retryable&&!paused){schedule(retry);retry=Math.min(retry*2,300000)}return}
   if(event.type==='pushed'){if(!pendingUpload)return;const sent=pendingUpload;pendingUpload=null;persistMeta(sent.snapshot,event.id,event.account);finish('Data sudah tersinkron.');if(!SelangkahData.equal(state,sent.snapshot))schedule();return}
   if(event.type!=='pulled')return;
   status={...status,connected:true,email:event.account.email,accountId:event.account.id};
   for(const choice of event.choices){if(choice.envelope?.format!=='selangkah-drive'||choice.envelope.formatVersion!==1||!valid(choice.envelope.data))throw Error('Format data Drive belum didukung. Perbarui aplikasi sebelum sinkronisasi.');choice.data=SelangkahData.migrate(choice.envelope.data)}
   const remote=event.choices[0]?.data||null,action=SelangkahSync.decide(state,remote,meta,event.account.id,event.heads);
   if(action==='conflict'){resolveDialog(event);return}
   if(action==='upload'){upload(event);return}
   if(action==='same'){persistMeta(state,event.heads[0],event.account);finish('Data sudah tersinkron.');return}
   if(document.querySelector('dialog[open]')||document.activeElement?.matches('textarea,select,input:not([type=checkbox]):not([type=radio])')){busy=false;schedule(15000);paint('Data akun siap. Sinkronisasi dilanjutkan setelah formulir ditutup.');return}
   applyRemote(event,event.choices[0]);
  }catch(error){busy=false;pendingUpload=null;paint(error.message||'Sinkronisasi gagal. Data di HP tetap tersedia.')}}
 };
 document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
  if(b.id==='cloudConnect'){if(!native){toast('Koneksi Google Drive tersedia melalui aplikasi Android.');return}paused=false;if(status.connected)pull();else if(confirm('Hubungkan Google Drive untuk menyimpan dan memulihkan seluruh catatan, termasuk Catatan pribadi, pada folder aplikasi di akun Google pilihanmu?')){busy=true;paint('Membuka pemilihan akun Google…');AndroidStorage.cloudConnect()}}
  if(b.id==='cloudDisconnect'&&confirm('Putuskan sinkronisasi Google Drive? Data di HP dan Drive tidak dihapus.')){clearTimeout(timer);AndroidStorage.cloudDisconnect()}
  if(b.id==='cloudLater'){paused=true;$('#cloudConflict').close();paint('Sinkronisasi dijeda. Pilih Sinkronkan sekarang untuk melanjutkan.')}
  if(b.id==='cloudUseLocal'){const remote=pendingRemote;paused=false;$('#cloudConflict').close();upload(remote)}
  if(b.id==='cloudUseRemote'){const remote=pendingRemote,chosen=remote.choices[Number($('#cloudChoice').value)];paused=false;$('#cloudConflict').close();try{applyRemote(remote,chosen,true)}catch(error){finish(error.message)}}
 });
 window.addEventListener('selangkah:saved',()=>{if(!suppress)schedule()});
 window.addEventListener('online',()=>schedule(1000));document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')schedule(1000)});
 if(native){const recovery=document.createElement('button');recovery.type='button';recovery.textContent='Pulihkan salinan sebelum sinkron';recovery.onclick=()=>{try{const data=SelangkahData.migrate(JSON.parse(AndroidStorage.cloudRecovery()));if(!valid(data))throw Error();if(!confirm('Pulihkan salinan lokal sebelum pemulihan terakhir dari Drive? Catatan saat ini akan diganti.'))return;const previous=state;suppress=true;state=data;const ok=save();suppress=false;if(!ok){state=previous;return}render();schedule();toast('Salinan lokal berhasil dipulihkan.')}catch{suppress=false;toast('Belum ada salinan pemulihan yang valid.')}};document.querySelector('.backup')?.append(recovery);}
 paint();document.addEventListener('DOMContentLoaded',()=>{if(status.connected)schedule(1500)});
})();
