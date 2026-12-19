function installPasswordAuth(auth, box) {
 const get=id=>box.querySelector('#'+id);
 const login=get('loginForm'), edit=get('passwordForm'), email=get('ownerEmail');
 const notice=get('authNotice'), recovery=get('recoverPassword');
 let pending=false;
 function message(text){notice.textContent=text;notice.hidden=!text}
 function clear(){
   get('loginPassword').value='';
   edit.reset();
 }
 function failure(error,mode){
   if(error.status===429)return mode==='reset'?'Batas pengiriman email tercapai. Coba lagi nanti atau buat kata sandi di perangkat yang sudah masuk.':'Terlalu banyak percobaan. Tunggu sebelum mencoba lagi.';
   if(error.code==='invalid_credentials')return 'Email atau kata sandi belum cocok. Jika belum punya kata sandi, buat dari website yang sudah masuk.';
   if(error.code==='same_password')return 'Pilih kata sandi yang berbeda dari sebelumnya.';
   if(error.code==='weak_password')return 'Kata sandi terlalu lemah. Gunakan kombinasi yang lebih panjang dan unik.';
   if(error.code==='reauthentication_needed'||error.code==='reauthentication_not_valid')return 'Masuk ulang atau gunakan tautan pemulihan untuk mengganti kata sandi.';
   return 'Permintaan gagal. Periksa koneksi dan coba lagi.';
 }
 async function run(mode,request,success){
   if(pending)return;
   pending=true;
   const controls=box.querySelectorAll('#loginForm button, #passwordForm button');
   controls.forEach(b=>b.disabled=true);
   message('Memproses…');
   try{
     const {error}=await request();
     if(error)throw error;
     clear();message(success);
   }catch(error){message(failure(error,mode))}
   finally{pending=false;controls.forEach(b=>b.disabled=false)}
 }
 login.onsubmit=e=>{
   e.preventDefault();
   return run('login',()=>auth.signInWithPassword({email:email.value.trim(),password:get('loginPassword').value}),'');
 };
 recovery.onclick=()=>{
   if(!email.reportValidity())return;
   return run('reset',()=>auth.resetPasswordForEmail(email.value.trim(),{redirectTo:'https://qurbaabror.github.io/selangkah/'}),
     'Jika email terdaftar, buka tautan pemulihan di browser dan buat kata sandi. Setelah itu, masuk di aplikasi.');
 };
 edit.onsubmit=e=>{
   e.preventDefault();
   const password=get('newPassword').value;
   if(password.length<12||!password.trim())return message('Gunakan minimal 12 karakter.');
   if(password!==get('repeatPassword').value)return message('Kedua kata sandi belum sama.');
   return run('save',()=>auth.updateUser({password}),'Kata sandi tersimpan. Gunakan email dan kata sandi ini di HP atau website.');
 };
 box.addEventListener('close',()=>{clear();if(!pending)message('');get('passwordPanel').open=false});
 return (event,user)=>{
   login.hidden=!!user;
   get('signedIn').hidden=!user;
   if(!user){clear();get('passwordPanel').open=false}
   if(event==='PASSWORD_RECOVERY'&&user){
     get('passwordPanel').open=true;
     if(!box.open)box.showModal();
     message('Buat kata sandi baru untuk akun ini.');
     get('newPassword').focus();
   }
 };
}
if(typeof module!=='undefined')module.exports=installPasswordAuth;
