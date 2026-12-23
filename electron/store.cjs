const fs=require('fs'); const path=require('path'); const crypto=require('crypto');
function createStore(file){ const read=()=>{try{return JSON.parse(fs.readFileSync(file,'utf8'))}catch{return[]}};
 const write=(v)=>{fs.mkdirSync(path.dirname(file),{recursive:true}); const tmp=file+'.tmp'; fs.writeFileSync(tmp,JSON.stringify(v,null,2),'utf8'); fs.renameSync(tmp,file);};
 return { records(action,args={}){ const items=read();
  if(action==='records.list') return {records:items};
  if(action==='records.create'){const it={id:'id-'+crypto.randomUUID(),kind:args.value.kind,data:args.value.data}; write([...items,it]); return {id:it.id};}
  if(action==='records.replace'){write(items.map(i=>i.id===args.id?{id:i.id,kind:args.value.kind,data:args.value.data}:i)); return {ok:true};}
  if(action==='records.delete'){write(items.filter(i=>i.id!==args.id)); return {ok:true};}
  if(action==='records.importAll'){const next=(args.items||[]).filter(i=>i&&i.kind).map(i=>({id:'id-'+crypto.randomUUID(),kind:i.kind,data:i.data})); write(next); return {ok:true,count:next.length};}
  throw new Error('unknown action'); } }; }
module.exports={createStore};
