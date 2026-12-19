/* Sync policy is deliberately separate from Google APIs and UI. */
(function(root){
 const data=typeof module!=='undefined'?require('./data-model.js'):root.SelangkahData;
 function decide(local,remote,meta,account,heads){
  if(heads.length>1)return 'conflict';
  if(meta.accountId&&meta.accountId!==account&&data.hasRecords(local))return 'conflict';
  if(!remote)return 'upload';
  const l=data.migrate(local),r=data.migrate(remote);
  if(data.equal(l,r))return 'same';
  if(!meta.baseData)return data.hasRecords(l)?'conflict':'download';
  if(meta.accountId!==account)return data.hasRecords(l)?'conflict':'download';
  if(data.equal(l,data.migrate(meta.baseData)))return 'download';
  if(heads.length===1&&heads[0]===meta.revision)return 'upload';
  return 'conflict';
 }
 const api={decide};if(typeof module!=='undefined')module.exports=api;root.SelangkahSync=api;
})(typeof globalThis!=='undefined'?globalThis:this);
