/* Persistence seam shared by feature screens. Saves are observable by sync. */
(() => {
 const previousValid=valid;valid=s=>SelangkahData.supported(s)&&previousValid(s);
 if(valid(state))state=SelangkahData.migrate(state);
 document.addEventListener('DOMContentLoaded',()=>{
  const persist=save;
  save=function(){if(!valid(state)){toast('Format data tidak didukung. Data belum disimpan.');return false}state.schemaVersion=SelangkahData.VERSION;const success=persist();if(success)window.dispatchEvent(new Event('selangkah:saved'));return success};
 });
})();
