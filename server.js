const express=require('express');
const path=require('path');
const fs=require('fs');

const app=express();
const PORT=process.env.PORT||3000;
const ADMIN_KEY=process.env.ADMIN_KEY||'change-this-admin-key';

app.use(express.json());

const dataDir=path.join(__dirname,'data');
const db=path.join(dataDir,'requests.json');

fs.mkdirSync(dataDir,{recursive:true});
if(!fs.existsSync(db))fs.writeFileSync(db,'[]');

app.get('/',(req,res)=>res.sendFile(path.join(__dirname,'index.html')));
app.get('/admin',(req,res)=>res.sendFile(path.join(__dirname,'admin.html')));

function read(){
  try{return JSON.parse(fs.readFileSync(db,'utf8')||'[]')}
  catch{return []}
}

function write(x){
  fs.writeFileSync(db,JSON.stringify(x,null,2))
}

function admin(req,res,next){
  if(req.headers['x-admin-key']===ADMIN_KEY)return next();
  res.status(401).json({error:'Unauthorized'})
}

app.get('/api/health',(req,res)=>res.json({ok:true}));

app.get('/api/public/requests',(req,res)=>
  res.json(
    read()
      .filter(x=>x.status==='approved')
      .map(({player,uid,mode,amount,prize,createdAt})=>({player,uid,mode,amount,prize,createdAt}))
  )
);

app.get('/api/requests',admin,(req,res)=>res.json(read()));

app.post('/api/requests',(req,res)=>{
  const {player,uid,whatsapp,mode,amount,prize,utr}=req.body||{};

  if(!player||!uid||!whatsapp||!mode||!amount||!utr)
    return res.status(400).json({error:'Missing required fields'});

  const d=read();
  const u=String(utr).trim();

  if(d.some(x=>x.utr===u))
    return res.status(409).json({error:'UTR already submitted'});

  const r={
    id:Date.now().toString(36)+Math.random().toString(36).slice(2,7),
    player:String(player).trim(),
    uid:String(uid).trim(),
    whatsapp:String(whatsapp).trim(),
    mode:String(mode),
    amount:Number(amount),
    prize:Number(prize||0),
    utr:u,
    status:'pending',
    createdAt:new Date().toISOString()
  };

  d.push(r);
  write(d);
  res.status(201).json(r);
});

app.post('/api/requests/:id/status',admin,(req,res)=>{
  const d=read();
  const x=d.find(x=>x.id===req.params.id);

  if(!x)return res.status(404).json({error:'Not found'});

  if(!['approved','rejected'].includes(req.body?.status))
    return res.status(400).json({error:'Invalid status'});

  x.status=req.body.status;
  x.verifiedAt=new Date().toISOString();
  write(d);
  res.json(x);
});

app.listen(PORT,()=>console.log('BGMI backend running on port '+PORT));
