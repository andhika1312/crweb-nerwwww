const {db,isAdmin,safe,finHook}=require('./_a');
const out=o=>({statusCode:200,body:JSON.stringify(o)});
exports.handler=safe(async e=>{
 if(!(await isAdmin(e)))return{statusCode:403,body:'{"error":"bukan admin"}'};
 const b=JSON.parse(e.body||'{}'),col=db.collection('finance');
 if(b.act=='delete'){if(!b.id)return out({error:'ID kosong'});const r=col.doc(String(b.id)),o=await r.get();if(!o.exists)return out({error:'Transaksi tidak ditemukan'});
  await r.delete();const x=o.data();await finHook(x,'Dihapus: ',x.orderId?{'Order ID':x.orderId,Pemesan:x.name}:{});return out({ok:true})}
 const total=Math.round(Number(b.total)),ts=Number(b.ts);
 if(!['in','out'].includes(b.type))return out({error:'Jenis harus pemasukan atau pengeluaran'});
 if(!Number.isFinite(total)||total<=0||total>1e12)return out({error:'Jumlah tidak valid'});
 if(!Number.isFinite(ts))return out({error:'Tanggal tidak valid'});
 const note=String(b.note||'').trim().slice(0,200);if(!note)return out({error:'Keterangan wajib diisi'});
 const d={type:b.type,total,ts,note,cat:String(b.cat||'Lainnya').slice(0,40),cur:b.cur=='USD'?'USD':'IDR'};
 if(b.act=='update'){const r=col.doc(String(b.id)),o=await r.get();if(!o.exists)return out({error:'Transaksi tidak ditemukan'});await r.update(d);
  const x=o.data();await finHook(d,'Diubah: ',x.orderId?{'Order ID':x.orderId,Pemesan:x.name}:{});return out({ok:true,id:r.id})}
 if(b.act!='add')return out({error:'Aksi tidak dikenal'});
 const r=await col.add({...d,manual:true});await finHook(d,'',{Kategori:d.cat});return out({ok:true,id:r.id})});
