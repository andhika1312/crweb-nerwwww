let admin,db,initErr;
try{admin=require('firebase-admin');
 if(!admin.apps.length)admin.initializeApp({credential:admin.credential.cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT))});
 db=admin.firestore()}catch(x){initErr=new Error('Firebase admin gagal start: '+x.message+' (cek FIREBASE_SERVICE_ACCOUNT di Netlify)')}
const chk=()=>{if(initErr)throw initErr};
async function isAdmin(e){chk();try{const u=await admin.auth().verifyIdToken((e.headers.authorization||'').slice(7));return (await db.doc('admins/'+u.uid).get()).exists}catch{return false}}
async function hook(title,fields){try{const s=await db.doc('secrets/orders').get();if(!s.exists)return;
 await fetch(s.data().webhook,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({embeds:[{title,color:0x8b5cf6,timestamp:new Date().toISOString(),fields:Object.entries(fields).map(([k,v])=>({name:k,value:String(v||'-').slice(0,1000)}))}]})})}catch{}}
const safe=f=>async e=>{try{chk();return await f(e)}catch(x){return{statusCode:200,body:JSON.stringify({error:x.message,msg:x.message})}}};
const mny=(v,c)=>c=='USD'?'$'+Number(v).toLocaleString('en-US'):'Rp'+Number(v).toLocaleString('id-ID');
async function kas(){const k={IDR:0,USD:0};(await db.collection('finance').get()).forEach(d=>{const x=d.data(),c=x.cur=='USD'?'USD':'IDR';k[c]+=((x.type||'in')=='in'?1:-1)*(+x.total||0)});return k}
async function finHook(f,label,extra){try{const s=await db.doc('secrets/finance').get();if(!s.exists||!s.data().webhook)return;const k=await kas(),i=(f.type||'in')=='in',c=f.cur=='USD'?'USD':'IDR';
 const F=[['Jenis',i?'Uang masuk':'Uang keluar'],['Kas',c=='USD'?'Dolar':'Rupiah'],['Jumlah',mny(f.total,c)],['Keterangan',f.note||'-'],...Object.entries(extra||{}),['Kas Rupiah',mny(k.IDR,'IDR')],['Kas Dolar',mny(k.USD,'USD')]];
 await fetch(s.data().webhook,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({embeds:[{title:(label||'')+(i?'Uang masuk':'Uang keluar'),color:i?0x22c55e:0xef4444,timestamp:new Date().toISOString(),fields:F.map(([n,v])=>({name:n,value:String(v==null||v===''?'-':v).slice(0,1000),inline:true}))}]})})}catch{}}
module.exports={admin,get db(){chk();return db},isAdmin,hook,safe,finHook};
