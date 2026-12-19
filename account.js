(() => {
 const button = $('#accountBtn'), box = $('#accountBox'), msg = $('#accountMsg');
 const show = text => {msg.textContent = text};
 button.onclick = () => box.showModal();
 if (!window.supabase) {show('Layanan masuk belum tersedia. Muat ulang halaman.');$('#loginForm').hidden=true;return}
 const client = window.supabase.createClient('https://cjtvdaofcxfgxvhwdwyf.supabase.co',
   'sb_publishable_msMy3QDoMwyS7GUiF6dgEA_5HjdlRWq',
   {auth:{storageKey:'selangkah.auth.v1'}});
 let user, busy=false, paused=true, restoring=false, timer, changed=false;
 const label = text => {button.textContent=text};
 const choose = async (reason,remote) => {
   if (reason==='first') return confirm('Simpan salinan catatan browser ini di akun pribadi Selangkah?')?'upload':'cancel';
   const dialog=$('#chooseVersion');
   $('#versionInfo').textContent='Data berbeda. Versi cloud disimpan '+new Date(remote.created_at).toLocaleString('id-ID')+
     '. Pilihanmu akan menjadi versi aktif. Salinan sebelumnya tetap tersimpan. Pilih Batal jika belum yakin.';
   dialog.returnValue='cancel';
   return new Promise(resolve=>{
     dialog.onclose=()=>resolve(dialog.returnValue);
     dialog.showModal();
   });
 };
 function schedule(delay=1500){
   clearTimeout(timer);
   if(user&&!paused) timer=setTimeout(sync,delay);
 }
 async function sync(){
   if(!user||busy)return;
   const owner=user.id;
   busy=true; changed=false; paused=false;
   $('#syncNow').disabled=$('#logout').disabled=true;
   label('Menyinkronkan…');show('Memeriksa catatan…');
   try{
     const action=await syncJournal({client,owner,storage:localStorage,read:()=>state,validate:valid,choose,
       restore(data){
         if(user?.id!==owner)return false;
         const old=state;
         restoring=true;
         try{state=data;if(!save()){state=old;return false}render();return true}
         finally{restoring=false}
       }});
     if(user?.id!==owner)return;
     paused=action==='cancelled';
     label(paused?'Sinkronisasi dijeda':'Tersinkron ✓');
     show(paused?'Data tidak diubah. Tekan Sinkronkan sekarang untuk melanjutkan.':'Tersinkron pada '+new Date().toLocaleTimeString('id-ID')+'. Perubahan berikutnya disimpan otomatis.');
   }catch(err){
     if(user?.id!==owner)return;
     paused=true;label('Periksa sinkronisasi');
     show(err.code==='23505'?'Perangkat lain baru menyimpan perubahan. Sinkronkan ulang.':'Sinkronisasi tertunda. Periksa koneksi dan akun, lalu coba lagi. Catatan lokal tetap tersedia.');
   }finally{
     busy=false;$('#syncNow').disabled=$('#logout').disabled=false;
     if(changed)schedule();
   }
 }
 $('#loginForm').onsubmit=async e=>{
   e.preventDefault();const submit=e.currentTarget.querySelector('button');submit.disabled=true;
   show('Meminta tautan masuk…');
   try{
     const {error}=await client.auth.signInWithOtp({email:$('#ownerEmail').value.trim(),
       options:{emailRedirectTo:'https://qurbaabror.github.io/selangkah/'}});
     show(error?'Tautan belum terkirim. Periksa alamat email pemilik atau coba lagi nanti.':'Periksa kotak masuk dan folder spam. Buka tautan di perangkat ini.');
   }catch{show('Tidak dapat menghubungi Supabase.')}finally{submit.disabled=false}
 };
 $('#syncNow').onclick=sync;
 $('#logout').onclick=async()=>{
   paused=true;clearTimeout(timer);
   const {error}=await client.auth.signOut({scope:'local'});
   if(error)show('Belum berhasil keluar. Coba lagi.');
 };
 client.auth.onAuthStateChange((event,session)=>{
   const previous=user?.id;user=session?.user;
   $('#loginForm').hidden=!!user;$('#signedIn').hidden=!user;
   $('#identity').textContent=user?.email||'';
   if(!user){
     clearTimeout(timer);paused=true;label('Masuk & sinkronkan');
     if(event==='SIGNED_OUT'){show('Kamu sudah keluar.');$('#ownerEmail').value=''}
   }else if(previous!==user.id){
     paused=false;label('Periksa sinkronisasi');schedule(100);
   }
 });
 window.addEventListener('selangkah:saved',()=>{
   if(!user||restoring)return;
   changed=true;if(!paused){label('Belum tersinkron');schedule()}
 });
 window.addEventListener('online',()=>schedule());
 window.addEventListener('focus',()=>{if(!document.querySelector('dialog[open]'))schedule()});
})();
