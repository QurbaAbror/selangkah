/* Shared data contract. Keep migrations independent of screens and Android. */
(function(root){
 const VERSION=2;
 function supported(data){return data&&(!('schemaVersion' in data)||(Number.isInteger(data.schemaVersion)&&data.schemaVersion>=1&&data.schemaVersion<=VERSION))}
 function migrate(input){if(!supported(input))throw Error('Versi data lebih baru dari aplikasi. Perbarui Selangkah terlebih dahulu.');const data=JSON.parse(JSON.stringify(input));data.schemaVersion=VERSION;return data}
 function equal(a,b){function stable(v){if(Array.isArray(v))return v.map(stable);if(v&&typeof v==='object')return Object.fromEntries(Object.keys(v).sort().map(k=>[k,stable(v[k])]));return v}return JSON.stringify(stable(a))===JSON.stringify(stable(b))}
 function hasRecords(data){return !!(data&&((data.privateLedger||[]).length||(data.worshipGoals||[]).length||Object.values(data.days||{}).some(d=>(d.entries||[]).length||(d.priorities||[]).length||(d.growth||[]).length||d.weight||d.good||d.next||d.mood||Object.values(d.checked||{}).some(Boolean)||Object.values(d.worship||{}).includes('done'))))}
 const api={VERSION,supported,migrate,equal,hasRecords};if(typeof module!=='undefined')module.exports=api;root.SelangkahData=api;
})(typeof globalThis!=='undefined'?globalThis:this);
