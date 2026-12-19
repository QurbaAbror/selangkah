// Append only. A competing write to the same revision fails instead of overwriting it.
function planJournalSync(base, local, remote) {
  if (!remote) return base ? 'missing' : 'first';
  if (remote.hash === local) return 'equal';
  if (!base || remote.revision < base.revision) return 'conflict';
  if (remote.revision === base.revision && remote.hash === base.hash) return 'upload';
  return local === base.hash ? 'download' : 'conflict';
}

function journalJSON(value) {
  return JSON.stringify(value, (_, item) =>
    item && typeof item === 'object' && !Array.isArray(item)
      ? Object.fromEntries(Object.keys(item).sort().map(k => [k, item[k]]))
      : item);
}

async function syncJournal({client, owner, read, validate, restore, choose, storage}) {
  const key = 'selangkah.sync.' + owner;
  const base = JSON.parse(storage.getItem(key) || 'null');
  const snapshot = journalJSON(read());
  const digest = async text => Array.from(new Uint8Array(await crypto.subtle.digest(
    'SHA-256', new TextEncoder().encode(text)))).join('.');
  const local = await digest(snapshot);
  const table = client.from('journal_versions');
  const {data, error} = await table.select('revision,payload,created_at')
    .eq('owner_id', owner).order('revision', {ascending:false}).limit(1).maybeSingle();
  if (error) throw error;
  if (data && !validate(data.payload)) throw Error('Versi cloud tidak dapat dibaca.');
  const remote = data && {...data, hash:await digest(journalJSON(data.payload))};
  let action = planJournalSync(base, local, remote);
  if (action === 'missing') throw Error('Riwayat cloud tidak ditemukan. Periksa akun.');
  if (action === 'first' || action === 'conflict') action = await choose(action, remote);
  if (snapshot !== journalJSON(read())) throw Error('Data berubah. Ulangi sinkronisasi.');
  if (!['upload','download','equal'].includes(action)) return 'cancelled';
  let revision = remote?.revision || 0;
  if (action === 'upload') {
    const result = await table.insert({revision:++revision, payload:JSON.parse(snapshot)});
    if (result.error) throw result.error;
  } else if (action === 'download') {
    if (!remote) throw Error('Belum ada data cloud.');
    storage.setItem(key + '.backup', snapshot);
    if (!restore(remote.payload)) throw Error('Gagal menyimpan data di perangkat.');
  }
  storage.setItem(key, JSON.stringify({revision,hash:action === 'download' ? remote.hash : local}));
  return action;
}
if (typeof module !== 'undefined') module.exports = {planJournalSync,journalJSON,syncJournal};
