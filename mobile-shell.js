/* Mobile navigation is shared by the browser and APK; desktop keeps its sidebar. */
(() => {
 const sidebar=document.querySelector('aside'),main=document.querySelector('main'),header=document.querySelector('header');
 sidebar.id='appSidebar';sidebar.setAttribute('aria-label','Menu utama');
 const toggle=document.createElement('button');toggle.className='menu-toggle';toggle.type='button';toggle.setAttribute('aria-label','Buka menu');toggle.setAttribute('aria-controls','appSidebar');toggle.setAttribute('aria-expanded','false');toggle.textContent='☰';header.prepend(toggle);
 const close=document.createElement('button');close.type='button';close.className='sidebar-close';close.setAttribute('aria-label','Tutup menu');close.textContent='×';sidebar.prepend(close);
 const backdrop=document.createElement('button');backdrop.className='drawer-backdrop';backdrop.type='button';backdrop.setAttribute('aria-label','Tutup menu');backdrop.hidden=true;document.body.append(backdrop);
 const mobile=window.matchMedia('(max-width:1050px)');
 function setOpen(open){document.body.classList.toggle('drawer-open',open);toggle.setAttribute('aria-expanded',String(open));backdrop.hidden=!open;sidebar.inert=mobile.matches&&!open;if(open){main.inert=true;close.focus()}else{main.inert=false;toggle.focus()}}
 toggle.onclick=()=>setOpen(true);close.onclick=()=>setOpen(false);backdrop.onclick=()=>setOpen(false);
 sidebar.addEventListener('click',e=>{if(e.target.closest('[data-view]')){setOpen(false);window.scrollTo(0,0)}});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body.classList.contains('drawer-open'))setOpen(false);if(e.key==='Tab'&&document.body.classList.contains('drawer-open')){const buttons=[...sidebar.querySelectorAll('button,input:not([hidden]),select,a,summary')].filter(x=>x.offsetParent!==null);if(e.shiftKey&&document.activeElement===buttons[0]){e.preventDefault();buttons.at(-1).focus()}else if(!e.shiftKey&&document.activeElement===buttons.at(-1)){e.preventDefault();buttons[0].focus()}}});
 window.SelangkahDrawer={close:()=>setOpen(false),isOpen:()=>document.body.classList.contains('drawer-open')};
 sidebar.inert=mobile.matches;mobile.addEventListener('change',()=>setOpen(false));
 // Backup controls stay available, but move out of the main navigation.
 const backup=document.querySelector('.backup'),details=document.createElement('details');details.className='backup-settings';details.innerHTML='<summary>Cadangan manual</summary>';backup.before(details);details.append(backup);
})();
