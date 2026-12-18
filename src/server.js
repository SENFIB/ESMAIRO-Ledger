const SUBS_ON=true;const E=new TextEncoder(),D=new TextDecoder();
const CORS={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'GET,POST,OPTIONS','Access-Control-Allow-Headers':'Content-Type,Authorization,x-sen-dev,x-admin-key','Access-Control-Max-Age':'86400'};
const json=(o,s=200)=>new Response(JSON.stringify(o),{status:s,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store',...CORS}});
const sj=(w,o)=>{try{w.send(JSON.stringify(o))}catch{}};
const b64u=(buf)=>{let s='';for(const c of new Uint8Array(buf))s+=String.fromCharCode(c);return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')};
const unb64u=(s)=>{s=s.replace(/-/g,'+').replace(/_/g,'/');while(s.length%4)s+='=';return Uint8Array.from(atob(s),(c)=>c.charCodeAt(0))};
const safeEq=(a,b)=>{a=String(a);b=String(b);if(a.length!==b.length)return false;let r=0;for(let i=0;i<a.length;i++)r|=a.charCodeAt(i)^b.charCodeAt(i);return r===0};
const randTok=()=>b64u(crypto.getRandomValues(new Uint8Array(12)));
const ipH=async(ip)=>{try{return b64u(await crypto.subtle.digest('SHA-256',E.encode(String(ip)))).slice(0,16)}catch{return 'x'}};;
const hashPw=async(p)=>b64u(await crypto.subtle.digest('SHA-256',E.encode('sen-room|'+String(p))));
const secretOf=(env)=>{const s=env.TOKEN_SECRET||env.ADMIN_KEY;if(!s)throw new Error('no_secret');return s};
const hmacKey=(env)=>crypto.subtle.importKey('raw',E.encode('sen4|'+secretOf(env)),{name:'HMAC',hash:'SHA-256'},false,['sign','verify']);
const edOf=(req)=>{const u=req.headers.get('user-agent')||'';return /SENFREE/.test(u)?'free':/SENPRO/.test(u)?'pro':''};
const isFree=(req)=>edOf(req)==='free';
async function makeToken(env,u,s,d){
  const p=b64u(E.encode(JSON.stringify({u,i:Date.now(),s:s||'',d:d?1:0})));
  return p+'.'+b64u(await crypto.subtle.sign('HMAC',await hmacKey(env),E.encode(p)));
}
async function readToken(env,t){
  try{
    const [p,s]=String(t||'').split('.');
    if(!p||!s||!(await crypto.subtle.verify('HMAC',await hmacKey(env),unb64u(s),E.encode(p))))return null;
    const o=JSON.parse(D.decode(unb64u(p)));
    if(Date.now()-o.i>120*864e5||!o.u)return null;
    return{u:o.u,s:o.s||'',d:!!o.d};
  }catch{return null}
}
const rpc=async(env,body)=>(await env.AUTH.get(env.AUTH.idFromName('auth4')).fetch('https://auth/rpc',{method:'POST',body:JSON.stringify(body)})).json();
/* ESMA2 license codes: ECDSA P-256 offline-verifiable (same public key as the apps) */
const LIC_PUB="MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAEX58jSETzbRhKGe+Iq+XtxsMfPTOHSkHblR/KwnMquuah7TVioYzLZMIliwrYMsINhGSaO7nDC/7op6YebBvoNQ==";const LIC_PUB_OLD="MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAEDLnuoDJ2EybC9alkxlQ4oZmGhl/w+SnLSqspRSA8vGyHOaieeiMyZRkKwrLUDs2UJ9XYyNQtTdDLQu5xCCMXjg==";   // previous keypair: codes issued before rotation stay valid
async function esma2Verify(code){
  try{
    const m=/^ESMA2-([A-Za-z0-9_-]+)\.([A-Za-z0-9_-]+)$/.exec(String(code||"").trim());
    if(!m)return null;
    const payload=unb64u(m[1]),sig=unb64u(m[2]);
    let good=false;
    for(const pub of[LIC_PUB,LIC_PUB_OLD]){   // current key, then the previous one
      try{
        const key=await crypto.subtle.importKey("spki",unb64u(pub),{name:"ECDSA",namedCurve:"P-256"},false,["verify"]);
        if(await crypto.subtle.verify({name:"ECDSA",hash:"SHA-256"},key,sig,payload)){good=true;break}
      }catch(e){}
    }
    if(!good)return null;
    const p=JSON.parse(D.decode(payload));
    if(!p||!p.exp)return null;
    return{exp:String(p.exp)};
  }catch(e){return null}
}
/* sign a license payload with the worker secret LIC_PRIV (PKCS8 base64) → ESMA2 code */
const esma2Sign=async(env,payload)=>{
  const raw=String(env.LIC_PRIV||'').replace(/-----[^-]+-----/g,'').replace(/\s+/g,'');
  if(!raw)return null;
  try{
    const key=await crypto.subtle.importKey('pkcs8',unb64u(raw),{name:'ECDSA',namedCurve:'P-256'},false,['sign']);
    const data=E.encode(JSON.stringify(payload));
    const sig=await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},key,data);
    return'ESMA2-'+b64u(data)+'.'+b64u(sig);
  }catch(e){return null}
};
function ice(env){
  const l=[{urls:['stun:stun.l.google.com:19302','stun:stun1.l.google.com:19302']}];
  if(env.TURN_HOST&&env.TURN_USER&&env.TURN_PASS){
    const h=String(env.TURN_HOST).trim().replace(/^turns?:/i,'').replace(/^\/+/,'').replace(/[:/?].*$/,'');
    l.push({urls:[`turn:${h}:3478`,`turn:${h}:3478?transport=tcp`,`turn:${h}:80`,`turn:${h}:80?transport=tcp`,`turn:${h}:443`,`turns:${h}:443?transport=tcp`],username:String(env.TURN_USER).trim(),credential:String(env.TURN_PASS).trim()});
  }
  return l;
}
const normRoom=(x)=>{const r=String(x||'').trim().toLowerCase().slice(0,32);return /^[\p{L}\p{N}_-]{2,32}$/u.test(r)?r:null};
let CC={t:0,v:null};
const getCfg=async(env)=>{if(CC.v&&Date.now()-CC.t<60000)return CC.v;CC={t:Date.now(),v:(await rpc(env,{op:'cfg'})).cfg||{}};return CC.v};
const USDT_CONTRACT='TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t';
const ORD_MS=3*3600e3;
const DEV_RE=/^[a-f0-9]{64}$/;
const addrOk=(env)=>/^T[1-9A-HJ-NP-Za-km-z]{33}$/.test(String(env.USDT_ADDRESS||''));
const pairs=(s,d)=>String(s||d).split(',').map((x)=>x.split(':').map(Number)).filter(([m,p])=>m>0&&p>0);
const planList=(env)=>{
  const o=pairs(env.PLANS,'1:2.99,3:7.99,6:14.99,9:20.99,12:26.99').map(([m,p])=>({m,usdt:p,days:m===12?365:m*30}));
  return o.length?o:[{m:1,usdt:2.99,days:30}];
};
const irtMap=(env)=>Object.fromEntries(pairs(env.PLANS_IRT,'1:99000,3:265000,6:499000,9:699000,12:890000'));
async function tronIncoming(env,minTs){
  try{
    const h={accept:'application/json'};
    if(env.TRONGRID_KEY)h['TRON-PRO-API-KEY']=env.TRONGRID_KEY;
    const r=await fetch('https://api.trongrid.io/v1/accounts/'+env.USDT_ADDRESS+'/transactions/trc20?only_to=true&only_confirmed=true&limit=100&contract_address='+USDT_CONTRACT+'&min_timestamp='+Math.max(0,Math.floor(minTs)),{headers:h});
    if(!r.ok)return null;
    const j=await r.json();
    return Array.isArray(j.data)?j.data:null;
  }catch{return null}
}
const ADMIN_OPS=['gen','codes','users','addDays','revoke','delUser','createUser','resetPass','delCode','orders','orderOk','delOrder','setCfg','overview','audit','auditClear','userPatch','unsuspend','unlimited','limit','verifyUser','resetSv','exportLic'];
const AUDIT_WRITE=new Set(['gen','addDays','revoke','delUser','createUser','resetPass','delCode','orderOk','delOrder','setCfg','userPatch','unsuspend','unlimited','limit','resetSv','auditClear','exportLic']);
const _cl=(s,n)=>{let t='';for(const c of String(s==null?'':s)){const k=c.charCodeAt(0);if(k<32||c==='<'||c==='>')continue;t+=c}return t.trim().slice(0,n)};
const _mail=(s)=>/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
const _send=async(to,subj,txt)=>{
  try{
    const r=await fetch('https://formsubmit.co/ajax/'+encodeURIComponent(to),{
      method:'POST',headers:{'content-type':'application/json'},
      body:JSON.stringify({_subject:subj,email:'noreply@esmairo-ledger',message:txt,_captcha:'false'})
    });
    const j=await r.json().catch(()=>null);
    return !!(r.ok&&j&&(j.success==='true'||j.success===true||j.success==='1'));
  }catch{return false}
};
async function api(req,env,url){
  if(req.method==='OPTIONS')return new Response(null,{status:204,headers:CORS});
  const p=url.pathname;
  const body=req.method==='POST'?await req.json().catch(()=>({})):{};
  const devH=String(req.headers.get('x-sen-dev')||'');
  const dev=DEV_RE.test(devH)?devH:'';
  const FREE=isFree(req);
  if(p==='/api/config'){let c={};try{c=await getCfg(env)}catch{}return json({contact:c.contact||env.CONTACT_TEXT||'',brand:c.brand||'',brandEn:c.brandEn||'',brandAr:c.brandAr||'',power:c.power||'',powerEn:c.powerEn||'',powerAr:c.powerAr||'',site:c.site||'',plans:c.plans||'',buy:c.buy||'1',pass:c.pass||'0',emailOrdersEnabled:c.emailOrdersEnabled===undefined?1:c.emailOrdersEnabled,usdtAutoEnabled:c.usdtAutoEnabled===undefined?1:c.usdtAutoEnabled,trialMode:c.trialMode||0,trialDays:c.trialDays||3,maintenanceMode:c.maintenanceMode||0,maintenanceMessage:c.maintenanceMessage||'',expiringSoonDays:c.expiringSoonDays||7,sessionTtlHours:c.sessionTtlHours||12,maxLoginAttempts:c.maxLoginAttempts||5,checkRateLimitPerMin:c.checkRateLimitPerMin||60})}
  if(p==='/api/debug')return json({v:4,adminKeySet:!!env.ADMIN_KEY,tokenSecretSet:!!env.TOKEN_SECRET,turnSet:!!(env.TURN_HOST&&env.TURN_USER&&env.TURN_PASS),ed:edOf(req),signKeySet:!!env.LIC_PRIV});
  /* ---- public endpoints (spec A2): /health /meta /check|/verify /order/fa /order/usdt/verify ---- */
  if(p==='/health')return json({ok:true,service:'ESMAIRO Ledger',version:4});
  if(p==='/meta'){
    const c=await getCfg(env);
    let po={};try{po=JSON.parse(String(c.plans||''))||{}}catch(e){}
    const im=irtMap(env),toman={},usdt={};
    for(const x of planList(env)){
      const q=po[x.m]||{};
      usdt[x.m]=isFinite(+q.usdt)&&+q.usdt>0?+q.usdt:x.usdt;
      toman[x.m]=isFinite(+q.irt)&&+q.irt>0?+q.irt:(im[x.m]||0);
    }
    return json({service:'ESMAIRO Ledger',version:4,
      branding:{en:String(c.powerEn||'Powered by ESMAIRO'),fa:String(c.power||'قدرت گرفته از اسمایرو'),ar:String(c.powerAr||'مدعوم من ESMAIRO')},
      pricing:{toman,usdt,network:'TRC20',usdtTrc20Wallet:addrOk(env)?String(env.USDT_ADDRESS):'',
        emailOrdersEnabled:Number(c.emailOrdersEnabled)!==0,usdtAutoEnabled:Number(c.usdtAutoEnabled)!==0,
        purchasesEnabled:c.buy!=='0',trialMode:Number(c.trialMode)===1,trialDays:Math.min(30,Math.max(1,parseInt(c.trialDays)||3))},
      updatedAt:Number(c.updatedAt)||0});
  }
  if(p==='/check'||p==='/verify'){
    const k=String(url.searchParams.get('key')||'').trim();
    if(!k)return json({error:'bad_request'},400);
    const c=await getCfg(env);
    if(Number(c.maintenanceMode)===1)return json({error:'maintenance',msg:String(c.maintenanceMessage||'')},503);
    const ip=req.headers.get('cf-connecting-ip')||'x';
    const lim=Math.min(600,Math.max(1,parseInt(c.checkRateLimitPerMin)||60));
    if((await rpc(env,{op:'mlm',key:'chk:'+await ipH(ip),win:6e4,lim})).err)return json({error:'rate'},429);
    const did=String(url.searchParams.get('did')||dev||'').slice(0,64);
    const reclaim=url.searchParams.get('reclaim')==='1'?1:0;
    await rpc(env,{op:'chkbump'});
    const r=await rpc(env,{op:'codeLocal',code:k,did,reclaim});
    if(r.err==='used_code'&&r.full)return json({error:'DEVICE_SLOT_TAKEN'},409);
    if(r.err)return json({error:r.err},r.err==='expired'?410:400);
    return json({ok:true,plan:'pro',expires:new Date(Number(r.exp)||Date.now()).toISOString().slice(0,10),days:Number(r.days)||0,t:Number(r.t)||Date.now()});
  }
  if(p==='/order/fa'){
    if(req.method!=='POST')return json({error:'method'},405);
    const c=await getCfg(env);
    if(c.buy==='0'||Number(c.emailOrdersEnabled)===0)return json({error:'disabled',msg:'خرید موقتاً غیرفعال است، لطفاً بعداً تلاش کنید.'},503);
    const email=String(body.email||'').trim().toLowerCase();
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return json({error:'bad_email'},400);
    const months=parseInt(body.months)||0;
    let po={};try{po=JSON.parse(String(c.plans||''))||{}}catch(e){}
    const im=irtMap(env);
    let price=0;
    for(const x of planList(env))if(x.m===months){const q=po[x.m]||{};price=isFinite(+q.irt)&&+q.irt>0?+q.irt:(im[x.m]||0)}
    if(!(price>0))return json({error:'bad_plan'},400);
    const ip=req.headers.get('cf-connecting-ip')||'x';
    if((await rpc(env,{op:'mlm',key:'orderfa:'+await ipH(ip),win:864e5,lim:1})).err)return json({error:'rate'},429);
    const admin=String(env.ADMIN_NOTIFY_EMAIL||'');
    if(!admin)return json({error:'no_notify'},503);
    const subj='خرید اشتراک برنامه '+(String(c.brand||'').trim()||'ESMAIRO Ledger')+' - '+months+' ماهه';
    const txt='ایمیل خریدار: '+email+'\nماه: '+months+'\nمبلغ (تومان): '+price+(body.note?'\nیادداشت: '+String(body.note).slice(0,300):'');
    if(!await _send(admin,subj,txt))return json({error:'send_fail'},502);
    return json({ok:1});
  }
  if(p==='/order/usdt/verify'){
    if(req.method!=='POST')return json({error:'method'},405);
    const c=await getCfg(env);
    if(c.buy==='0'||Number(c.usdtAutoEnabled)===0||!addrOk(env))return json({error:'disabled',msg:'خرید موقتاً غیرفعال است.'},503);
    const txid=String(body.txid||'').trim().toLowerCase();
    if(!/^[0-9a-f]{64}$/.test(txid))return json({error:'bad_txid'},400);
    const months=parseInt(body.months)||0;
    let po={};try{po=JSON.parse(String(c.plans||''))||{}}catch(e){}
    let price=0,days=0;
    for(const x of planList(env))if(x.m===months){const q=po[x.m]||{};price=isFinite(+q.usdt)&&+q.usdt>0?+q.usdt:x.usdt;days=x.days}
    if(!(price>0&&days>0))return json({error:'bad_plan'},400);
    const ip=req.headers.get('cf-connecting-ip')||'x';
    if((await rpc(env,{op:'mlm',key:'usdtv:'+await ipH(ip),win:36e5,lim:30})).err)return json({error:'rate'},429);
    const since=Date.now()-72*3600e3;
    const list=await tronIncoming(env,since);
    if(!list)return json({error:'chain'},502);
    const amt=String(Math.round(price*1e6));
    const hit=list.find((x)=>x&&String(x.transaction_id||'').toLowerCase()===txid&&x.to===env.USDT_ADDRESS&&x.type==='Transfer'&&x.token_info&&x.token_info.address===USDT_CONTRACT&&String(x.value)===amt&&Number(x.block_timestamp)>=since);
    if(!hit)return json({error:'tx_not_found'},404);
    const cl=await rpc(env,{op:'txClaim',tx:txid,of:'verify'});
    if(cl.err)return json({error:'used_tx'},409);
    const exp=new Date(Date.now()+days*864e5).toISOString().slice(0,10);
    const code=await esma2Sign(env,{exp,j:randTok()});
    if(!code){await rpc(env,{op:'txDrop',tx:txid});return json({error:'no_key'},503)}
    return json({ok:1,key:code,plan:'pro',months,expires:exp});
  }
  if(p.startsWith('/api/admin/')){
    const aip=req.headers.get('cf-connecting-ip')||'x';
    if((await rpc(env,{op:'arl',ip:aip})).lock)return json({err:'rate'},429);
    if(!env.ADMIN_KEY||!safeEq(req.headers.get('x-admin-key')||'',env.ADMIN_KEY)){
      await rpc(env,{op:'arh',ip:aip});
      return json({err:'unauthorized'},401);
    }
    const op=p.slice(11);
    if(!ADMIN_OPS.includes(op))return json({err:'nf'},404);
    const r=await rpc(env,{...body,op,ip:aip});
    if(AUDIT_WRITE.has(op))await rpc(env,{op:'aud',act:op,tg:String(body.u||body.code||body.id||body.format||'').slice(0,80),ok:!r.err,ip:aip});
    if(op==='setCfg')CC.v=null;
    return json(r);
  }
  if(p==='/api/subscribe-mail'){
    const email=_cl(body.email,120),user=_cl(body.user,64),months=String(body.months||'');
    if(!_mail(email))return json({err:'bad_email'},400);
    if(!/^(1|3|6|9|12)$/.test(months))return json({err:'bad_plan'},400);
    const _sc=await getCfg(env);if(_sc.buy==='0')return json({err:'buy_off'},403);
    const ip=req.headers.get('cf-connecting-ip')||'x';
    if((await rpc(env,{op:'mlm',key:'sml:'+email.toLowerCase(),win:8064e5,lim:1})).err)return json({err:'rate'},429);
    if((await rpc(env,{op:'mlm',key:'smlip:'+ip,win:864e5,lim:2})).err)return json({err:'rate'},429);
    const txt=['درخواست خرید اشتراک پرمیوم — ESMAIRO Ledger','','ایمیل خریدار: '+email,'نام کاربری در برنامه: '+(user||'—'),'پلن: '+months+' ماه','تاریخ (UTC): '+new Date().toISOString(),'IP: '+ip,'','(این درخواست از داخل برنامه ارسال شده است)'].join('\n');
    if(!await _send('efmfib.1373@gmail.com','خرید اشتراک برنامه',txt))return json({err:'send'},502);
    return json({ok:1});
  }
  if(p==='/api/feedback'){
    const email=_cl(body.email,120),msg=_cl(body.msg,2000);
    if(!_mail(email))return json({err:'bad_email'},400);
    if(msg.length<3)return json({err:'bad_msg'},400);
    const ip=req.headers.get('cf-connecting-ip')||'x';
    if((await rpc(env,{op:'mlm',key:'fb:'+email.toLowerCase(),win:864e5,lim:5})).err)return json({err:'rate'},429);
    if((await rpc(env,{op:'mlm',key:'fbip:'+ip,win:864e5,lim:10})).err)return json({err:'rate'},429);
    if(!await _send('efmfib.1373@gmail.com','بازخورد کاربر — ESMAIRO Ledger','ایمیل: '+email+'\n\n'+msg+'\n\nIP: '+ip))return json({err:'send'},502);
    return json({ok:1});
  }
  if(p==='/api/register'||p==='/api/login'){
    const r=await rpc(env,{op:p.slice(5),u:body.username,p:body.password,dev,did:String(body.did||'').slice(0,64),app:!!dev,free:FREE,ip:req.headers.get('cf-connecting-ip')||''});
    if(r.err)return json(r,400);
    return json({token:await makeToken(env,r.user.name,r.sv,!!dev),user:r.user});
  }
  if(p==='/api/code-local'){
    const _mc=await getCfg(env);if(Number(_mc.maintenanceMode)===1)return json({err:'maint',msg:_mc.maintenanceMessage||''},503);
    const ip=req.headers.get('cf-connecting-ip')||'';
    if((await rpc(env,{op:'mlm',key:'clip:'+ip,win:6e5,lim:30})).err)return json({err:'rate'},429);
    const r=await rpc(env,{op:'codeLocal',code:body.code,did:String(body.did||dev||'').slice(0,64)});
    return json(r,r.err?400:200);
  }
  const bearer=(req.headers.get('authorization')||'').replace(/^Bearer\s+/i,'')||url.searchParams.get('token');
  const tk=await readToken(env,bearer);
  if(!tk)return json({err:'relogin'},401);
  const ctx={u:tk.u,s:tk.s,app:tk.d,free:FREE};
  const code=(r)=>(r.err==='relogin'?401:400);
  if(p==='/api/me'){const r=await rpc(env,{op:'me',...ctx});return json(r,r.err?401:200)}
  if(p==='/api/redeem'){const _mc=await getCfg(env);if(Number(_mc.maintenanceMode)===1)return json({err:'maint',msg:_mc.maintenanceMessage||''},503);const r=await rpc(env,{op:'redeem',...ctx,code:body.code});return json(r,r.err?code(r):200)}
  if(p==='/api/nick'){const r=await rpc(env,{op:'setNick',...ctx,nick:body.nick});return json(r,r.err?code(r):200)}
  if(p==='/api/plans'){
    const on=addrOk(env);
    let pl=planList(env);
    try{
      const c=await getCfg(env);
      if(c&&c.plans){
        const o=JSON.parse(c.plans), im=irtMap(env);
        pl=pl.map(x=>{
          const q=o[x.m]||{};
          return {m:x.m,
            usdt:isFinite(+q.usdt)&&+q.usdt>0?+q.usdt:x.usdt,
            irt:isFinite(+q.irt)&&+q.irt>0?+q.irt:(im[x.m]||0),
            days:x.days};
        });
      }
    }catch(e){}
    return json({on,addr:on?env.USDT_ADDRESS:'',plans:pl,irt:irtMap(env)})
  }
  if(p==='/api/order'){const _sc=await getCfg(env);if(_sc.buy==='0')return json({err:'buy_off'},403);
    if(!addrOk(env))return json({err:'pay_off'},400);
    const pl=planList(env).find((x)=>x.m===parseInt(body.months));
    if(!pl)return json({err:'bad_plan'},400);
    const r=await rpc(env,{op:'order',...ctx,months:pl.m,days:pl.days,base:pl.usdt});
    return r.err?json(r,code(r)):json({ok:1,order:r.order,addr:env.USDT_ADDRESS});
  }
  if(p==='/api/order-check'){
    const g=await rpc(env,{op:'orderGet',...ctx,id:body.id});
    if(g.err)return json(g,code(g));
    const o=g.order;
    if(o.st==='paid')return json({ok:1,paid:1,user:g.user});
    if(!addrOk(env))return json({err:'pay_off'},400);
    const list=await tronIncoming(env,o.created-120000);
    if(!list)return json({err:'chain'},502);
    const hits=list.filter((x)=>x&&x.to===env.USDT_ADDRESS&&x.type==='Transfer'&&x.token_info&&x.token_info.address===USDT_CONTRACT&&String(x.value)===String(o.amount)&&x.block_timestamp>=o.created-120000&&x.block_timestamp<=o.created+ORD_MS+600000);
    for(const h of hits){
      const r=await rpc(env,{op:'orderPay',...ctx,id:o.id,tx:h.transaction_id});
      if(r.err==='used_tx')continue;
      return r.err?json(r,code(r)):json({ok:1,paid:1,user:r.user});
    }
    return json({ok:1,paid:0});
  }
  if(p==='/api/ice')return json({iceServers:ice(env)});
  if(p==='/api/room-info'){
    const room=normRoom(body.room);
    if(!room)return json({err:'bad_room'},400);
    return json(await(await env.ROOM.get(env.ROOM.idFromName('r4:'+room)).fetch('https://room/info')).json());
  }
  return json({err:'nf'},404);
}
async function wsEntry(req,env,url){
  if(req.headers.get('Upgrade')!=='websocket')return new Response('websocket only',{status:426});
  const [c,s]=Object.values(new WebSocketPair());
  const fail=(code,n)=>{s.accept();s.send(JSON.stringify({t:'err',code}));s.close(n,code);return new Response(null,{status:101,webSocket:c})};
  const tk=await readToken(env,url.searchParams.get('token'));
  if(!tk)return fail('relogin',4001);
  const FREE=isFree(req);
  const me=await rpc(env,{op:'me',u:tk.u,s:tk.s,app:tk.d,free:FREE});
  if(me.err)return fail(me.why==='other'?'kicked':'relogin',4001);
  const room=normRoom(url.searchParams.get('room'));
  if(!room)return fail('bad_room',4004);
  if(url.searchParams.get('create')==='1'&&(await rpc(env,{op:'rl',u:tk.u})).rate)return fail('rate',4010);
  const du=new URL(req.url);
  du.searchParams.delete('token');
  du.searchParams.set('u',me.user.name);
  du.searchParams.set('pr',me.user.active?'1':'0');
  du.searchParams.set('ap',tk.d?'1':'0');
  du.searchParams.set('fr',FREE?'1':'0');
  du.searchParams.set('nk',me.user.active?String(me.user.nick||'').slice(0,20):'');
  return env.ROOM.get(env.ROOM.idFromName('r4:'+room)).fetch(new Request(du.toString(),req));
}
export default{
  async fetch(req,env){
    const url=new URL(req.url),p=url.pathname;
    try{
      if(p==='/ws')return await wsEntry(req,env,url);
      if(p==='/health'||p==='/check'||p==='/verify'||p==='/meta'||p==='/order/fa'||p==='/order/usdt/verify')return await api(req,env,url);
      if(p.startsWith('/api/'))return await api(req,env,url);
    }catch(e){return json({err:'server',msg:String((e&&e.message)||e)},500)}
    const path=p==='/'?'/app4':(p==='/admin'||p==='/admin/')?'/admin4':p;
    return env.ASSETS.fetch(new Request(new URL(path,url).toString(),req));
  },
};
export class AuthDO{
  constructor(state,env){this.st=state.storage;this.env=env;this.rl=new Map()}
  async fetch(req){return json(await this.op(await req.json()))}
  async hash(p,salt){
    const k=await crypto.subtle.importKey('raw',E.encode(p),'PBKDF2',false,['deriveBits']);
    return b64u(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt,iterations:100000},k,256));
  }
  async op(b){
    const st=this.st,now=Date.now();
    const TRIAL_DAYS=Math.min(60,Math.max(1,parseInt(this.env.TRIAL_DAYS)||7));
    const key=(n)=>'a:'+String(n||'').trim().toLowerCase();
    const rlGet=(k,win)=>{const e=this.rl.get(k);return e&&now-e.t<=win?e:null};
    const over=(k,max,win)=>{const e=rlGet(k,win);return !!e&&e.n>=max};
    const hit=(k,win)=>{
      let e=rlGet(k,win);
      if(!e){e={t:now,n:0};this.rl.set(k,e)}
      e.n++;
      if(this.rl.size>3000)for(const[x,v]of this.rl)if(now-v.t>3600e3)this.rl.delete(x);
    };
    const pub=(u,app)=>{
      if(b.free)return{name:u.name,exp:0,active:false,created:u.created,trial:false,locked:false,paid:false};
      if(!SUBS_ON)return{name:u.name,exp:now+3650*864e5,active:true,created:u.created,trial:false,locked:false,nick:u.nick||'',paid:!!u.paid};
      const locked=!!(u.tr&&!u.paid);
      return{name:u.name,exp:locked?0:u.exp,active:!locked&&u.exp>now,created:u.created,trial:!!(u.tr&&!u.paid),locked,nick:u.nick||'',paid:!!u.paid};
    };
    const adm=(u)=>({name:u.name,exp:u.exp,active:u.exp>now,created:u.created,tr:!!u.tr,paid:!!u.paid});
    const newSv=()=>b64u(crypto.getRandomValues(new Uint8Array(9)));
    /* multi-device: up to 3 live sessions per account (PC / browser / phone).
       same did re-login replaces its own slot; a 4th device evicts the oldest. */
    const sessPush=(u,didRaw)=>{ const d=String(didRaw||'').slice(0,64); const s=newSv();
      let list=Array.isArray(u.svs)?u.svs.filter(x=>x&&x.s&&x.s!==s):[];
      if(!list.length&&u.sv)list=[{s:u.sv,at:now,did:''}];
      if(d)list=list.filter(x=>!(x&&x.did&&x.did===d));
      list.push({s,did:d,at:now});
      const unl=(u.exp||0)>=Date.UTC(2099,0,1);
      while(list.length>(unl?50:3))list.shift();
      u.svs=list;u.sv=s; };
    const other=(u)=>{ const s=String(b.s||''); if(Array.isArray(u.svs)&&u.svs.length)return !u.svs.some(x=>x&&x.s===s); return !!(u.sv&&s!==u.sv); };
    const check=(n,p)=>{
      if(!/^[\p{L}\p{N}_.-]{3,20}$/u.test(String(n||'').trim()))return'bad_username';
      return String(p||'').length<6?'short_pass':null;
    };
    const make=async(n,p,days)=>{
      const salt=crypto.getRandomValues(new Uint8Array(16));
      const u={name:String(n).trim(),salt:b64u(salt),hash:await this.hash(String(p),salt),exp:days>0?now+days*864e5:0,created:now,paid:days>0?1:0};
      await st.put(key(n),u);
      return u;
    };
    const trial=async(u)=>false; // بدون دوره آزمایشی رایگان — همیشه لایسنس لازم است
    const payOrder=async(u,o,tx)=>{
      u.exp=Math.max(u.exp,now)+o.days*864e5;u.paid=1;
      o.st='paid';o.tx=tx;o.paidAt=now;
      await st.put(key(u.name),u);
      await st.put('o:'+o.id,o);
      if(tx&&tx!=='manual')await st.put('t:'+tx,{o:o.id,at:now});
    };
    const getU=async()=>{
      const u=await st.get(key(b.u));
      if(!u)return{e:{err:'relogin'}};
      return other(u)?{e:{err:'relogin',why:'other'}}:{u};
    };
    const cl=(x,n)=>String(x||'').replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,n);
    const sha=async(t)=>b64u(await crypto.subtle.digest('SHA-256',E.encode(String(t))));
    const aud=async(a,tg,d,ok,ip)=>{try{
      const ts=Date.now();
      const ih=ip&&ip!=='x'?(await sha(ip)).slice(0,16):'x';
      await st.put('lg:'+String(ts).padStart(14,'0')+':'+b64u(crypto.getRandomValues(new Uint8Array(3))),
        {a:String(a||'').slice(0,32),tg:String(tg||'').slice(0,80),d:String(d||'').slice(0,160),o:ok?1:0,ip:ih,ts});
      const all=await st.list({prefix:'lg:'});
      if(all.size>600){const ks=[...all.keys()].sort();for(let i=0;i<ks.length-500;i++)await st.delete(ks[i])}
    }catch(e){}};
    switch(b.op){
      case'cfg':return{cfg:(await st.get('cfg'))||{}};
      case'setCfg':{
        const su=cl(b.site,200);
        let pl='';
        try{ const o=JSON.parse(String(b.plans||'')); if(o&&typeof o==='object'&&!Array.isArray(o))pl=JSON.stringify(o).slice(0,600); }catch(e){}
        const prev=(await st.get('cfg'))||{};
        const num=(v,pv,d,lo,hi)=>{const q=parseInt(v,10);if(isFinite(q))return Math.min(hi,Math.max(lo,q));const r=parseInt(pv,10);return isFinite(r)?Math.min(hi,Math.max(lo,r)):d};
        const flag=(v,pv,d)=>{if(v!==undefined)return(v==='1'||v===1||v===true)?1:0;const q=parseInt(pv,10);return isFinite(q)?(q?1:0):d};
        const strf=(v,pv,d,nn)=>v!==undefined?cl(v,nn):(pv||d);
        const bin=(v,pv,d)=>v!==undefined?((v==='1'||v===1||v===true)?'1':'0'):(pv||d);
        const c=Object.assign({},prev,{
          brand:cl(b.brand,30),brandEn:cl(b.brandEn,30),brandAr:cl(b.brandAr,30),
          power:cl(b.power,80),powerEn:cl(b.powerEn,80),powerAr:cl(b.powerAr,80),
          contact:cl(b.contact,300),site:/^https?:\/\/[^\s"']{3,}$/i.test(su)?su:'',plans:pl,
          buy:bin(b.buy,prev.buy,'1'),pass:bin(b.pass,prev.pass,'0'),
          maintenanceMode:flag(b.maintenanceMode,prev.maintenanceMode,0),
          maintenanceMessage:strf(b.maintenanceMessage,prev.maintenanceMessage,'',300),
          emailOrdersEnabled:flag(b.emailOrdersEnabled,prev.emailOrdersEnabled,1),
          usdtAutoEnabled:flag(b.usdtAutoEnabled,prev.usdtAutoEnabled,1),
          trialMode:flag(b.trialMode,prev.trialMode,0),
          trialDays:num(b.trialDays,prev.trialDays,3,1,30),
          expiringSoonDays:num(b.expiringSoonDays,prev.expiringSoonDays,7,1,90),
          sessionTtlHours:num(b.sessionTtlHours,prev.sessionTtlHours,12,1,720),
          maxLoginAttempts:num(b.maxLoginAttempts,prev.maxLoginAttempts,5,1,50),
          checkRateLimitPerMin:num(b.checkRateLimitPerMin,prev.checkRateLimitPerMin,60,1,600),
          updatedAt:Date.now()
        });
        await st.put('cfg',c);
        CC={t:0,v:null};
        return{ok:1,cfg:c};
      }
      case'arl':return{lock:over('adm:'+String(b.ip||'x'),15,900e3)};
      case'arh':hit('adm:'+String(b.ip||'x'),900e3);await aud('login_fail','','',0,b.ip);return{ok:1};
      case'mlm':{
        const k='ml:'+String(b.key||''),win=Math.max(6e4,Number(b.win)||864e5),lim=Math.max(1,Number(b.lim)||1);
        let a=await st.get(k);if(!Array.isArray(a))a=[];
        const t=Date.now();a=a.filter(x=>Number(x)&&t-Number(x)<win);
        if(a.length>=lim)return{err:'rate'};
        a.push(t);await st.put(k,a);return{ok:1};
      }
      case'rl':{
        const k='rc:'+String(b.u||'').toLowerCase();
        if(over(k,10,3600e3))return{rate:1};
        hit(k,3600e3);
        return{ok:1};
      }
      case'register':{
        if(b.ip&&over('reg:'+b.ip,10,3600e3))return{err:'rate'};
        const e=check(b.u,b.p);if(e)return{err:e};
        if(await st.get(key(b.u)))return{err:'taken'};
        const u=await make(b.u,b.p,0);
        if(b.ip)hit('reg:'+b.ip,3600e3);
        sessPush(u,b.did||b.dev);
        const tn=await trial(u);
        await st.put(key(b.u),u);
        const pu=pub(u,!!b.app);if(tn)pu.trialNew=1;
        return{ok:1,user:pu,sv:u.sv};
      }
      case'login':{
        const ln=String(b.u||'').trim().toLowerCase();
        if((b.ip&&over('lg:'+b.ip,30,600e3))||over('lu:'+ln,10,600e3))return{err:'rate'};
        const bad=()=>{if(b.ip)hit('lg:'+b.ip,600e3);hit('lu:'+ln,600e3);return{err:'bad_login'}};
        const u=await st.get(key(b.u));
        if(!u||(await this.hash(String(b.p||''),unb64u(u.salt)))!==u.hash)return bad();
        sessPush(u,b.did||b.dev);
        const tn=await trial(u);
        await st.put(key(b.u),u);
        const pu=pub(u,!!b.app);if(tn)pu.trialNew=1;
        return{ok:1,user:pu,sv:u.sv};
      }
      case'me':{const g=await getU();return g.e||{ok:1,user:pub(g.u,!!b.app)}}
      case'premium':{const u=await st.get(key(b.u));return{premium:u?pub(u,!!b.app).active:false}}
      case'setNick':{
        const g=await getU();if(g.e)return g.e;
        const u=g.u;
        if(!pub(u,!!b.app).active)return{err:'need_prem'};
        u.nick=cl(b.nick,20);
        await st.put(key(b.u),u);
        return{ok:1,user:pub(u,!!b.app)};
      }
      case'nickGet':{
        const u=await st.get(key(b.u));
        return{nick:u&&pub(u,!!b.app).active?(u.nick||''):''};
      }
      case'codeLocal':{
        const code=String(b.code||'').trim().toUpperCase();
        let ck='k:'+code,c=await st.get(ck);
        if(!c&&!code.includes('-')){
          const b2=code.replace(/[^A-Z0-9]/g,'');
          if(b2.length===12){const f=b2.slice(0,4)+'-'+b2.slice(4,8)+'-'+b2.slice(8);
            const k1='k:ESM-'+f,k2='k:SEN-'+f;
            c=await st.get(k1);if(c)ck=k1;else{c=await st.get(k2);if(c)ck=k2}}
        }
        if(!c){
          /* ESMA2 offline codes are not in the DB — verify signature and return
             the signed expiry + server time (anti clock-rollback anchor) */
          if(code.startsWith('ESMA2-')){
            const v=await esma2Verify(code);
            if(!v)return{err:'bad_code'};
            const e=Date.parse(v.exp+'T20:29:59Z');
            if(!isFinite(e))return{err:'bad_code'};
            if(e<now)return{err:'expired'};
            return{ok:1,days:Math.max(1,Math.ceil((e-now)/864e5)),t:now,exp:e};
          }
          return{err:'bad_code'};
        }
        const daysRaw=Math.max(1,parseInt(c.days)||30);
        const unlimited=daysRaw>=36500;
        const days=Math.min(unlimited?365000:3650,daysRaw);
        const did=String(b.did||'').slice(0,64);
        if(c.used||Array.isArray(c.uses)){
          let list=Array.isArray(c.uses)&&c.uses.length?c.uses.slice():(c.used?[{did:'',at:c.used.at||now}]:[]);
          const has=did?list.some(x=>x&&x.did===did):list.some(x=>x&&x.did==='');
          if(!has){
            if(list.length>=3&&!unlimited){
              if(!b.reclaim)return{err:'used_code',full:1};
              list.shift();
            }
            list.push({did,at:now});
          }
          c.uses=list.slice(0,unlimited?49:3);
          c.used={by:'local',at:now};
          await st.put(ck,c);
          const mine=list.filter(x=>x&&x.did===did).map(x=>Number(x.at)||now);
          const expMs=unlimited?(now+days*864e5):(mine.length?(Math.min(...mine)+days*864e5):(now+days*864e5));
          return{ok:1,days,t:now,exp:expMs};
        }
        c.used={by:'local',at:now};
        c.uses=[{did,at:now}];
        await st.put(ck,c);
        return{ok:1,days,t:now,exp:now+days*864e5};
      }
      case'redeem':{
        const raw=String(b.code||'').trim();
        if(raw.startsWith('ESMA2-')){
          const v=await esma2Verify(raw);
          if(!v)return{err:'bad_code'};
          const expMs=Date.parse(v.exp+'T20:29:59Z');
          if(!isFinite(expMs))return{err:'bad_code'};
          if(expMs<now)return{err:'expired'};
          const g=await getU();if(g.e)return g.e;
          const u=g.u;
          u.exp=Math.max(u.exp||0,expMs);u.paid=1;
          await st.put(key(b.u),u);
          return{ok:1,user:pub(u,!!b.app)};
        }
        const code=raw.toUpperCase();
        const g=await getU();if(g.e)return g.e;
        const u=g.u;
        let c=await st.get('k:'+code);
        if(!c&&!code.includes('-')){
          const b2=code.replace(/[^A-Z0-9]/g,'');
          if(b2.length===12){const f=b2.slice(0,4)+'-'+b2.slice(4,8)+'-'+b2.slice(8);c=await st.get('k:ESM-'+f)||await st.get('k:SEN-'+f);}
        }
        if(!c)return{err:'bad_code'};
        if(c.used)return{err:'used_code'};
        u.exp=Math.max(u.exp,now)+c.days*864e5;u.paid=1;
        c.used={by:u.name,at:now};
        await st.put(key(b.u),u);
        await st.put('k:'+code,c);
        return{ok:1,user:pub(u,!!b.app)};
      }
      case'order':{
        const g=await getU();if(g.e)return g.e;
        const u=g.u;
        const months=parseInt(b.months)||0,days=parseInt(b.days)||0,baseM=Math.round(Number(b.base)*1e6);
        if(months<1||days<1||!(baseM>0))return{err:'bad_plan'};
        const me=u.name.toLowerCase(),taken=new Set();
        for(const o of(await st.list({prefix:'o:'})).values()){
          if(o.st!=='pending'||now-o.created>=ORD_MS)continue;
          if(String(o.u).toLowerCase()===me&&o.months===months)return{ok:1,order:o};
          taken.add(o.amount);
        }
        let amount=0;
        const s0=Math.floor(Math.random()*99);
        for(let i=0;i<99;i++){
          const a=baseM+(((s0+i)%99)+1)*1000;
          if(!taken.has(a)){amount=a;break}
        }
        if(!amount)return{err:'busy'};
        const o={id:b64u(crypto.getRandomValues(new Uint8Array(6))),u:u.name,months,days,amount,created:now,st:'pending'};
        await st.put('o:'+o.id,o);
        return{ok:1,order:o};
      }
      case'orderGet':case'orderPay':{
        const g=await getU();if(g.e)return g.e;
        const u=g.u,o=await st.get('o:'+String(b.id||''));
        if(!o||String(o.u).toLowerCase()!==u.name.toLowerCase())return{err:'nf'};
        if(b.op==='orderGet')return{ok:1,order:o,user:pub(u,!!b.app)};
        if(o.st==='paid')return{ok:1,user:pub(u,!!b.app)};
        const tx=String(b.tx||'');
        if(!tx||(await st.get('t:'+tx)))return{err:'used_tx'};
        await payOrder(u,o,tx);
        return{ok:1,user:pub(u,!!b.app)};
      }
      case'orders':return{orders:[...(await st.list({prefix:'o:'})).values()].sort((x,y)=>y.created-x.created).slice(0,300)};
      case'orderOk':{
        const o=await st.get('o:'+String(b.id||''));
        if(!o)return{err:'nf'};
        if(o.st==='paid')return{err:'done'};
        const u=await st.get(key(o.u));
        if(!u)return{err:'nf'};
        await payOrder(u,o,'manual');
        return{ok:1};
      }
      case'delOrder':await st.delete('o:'+String(b.id||''));return{ok:1};
      case'gen':{
        const days=Math.min(365000,Math.max(1,parseInt(b.days)||30));
        const count=Math.min(100,Math.max(1,parseInt(b.count)||1));
        if(b.signed){
          const exp=new Date(now+days*864e5).toISOString().slice(0,10),codes=[];
          for(let i=0;i<count;i++){
            const c=await esma2Sign(this.env,{exp,j:randTok()});
            if(!c)return{err:'no_key'};
            codes.push(c);
          }
          return{ok:1,codes,days,signed:1};
        }
        const A='ABCDEFGHJKLMNPQRSTUVWXYZ23456789',out=[];
        for(let i=0;i<count;i++){
          const r=crypto.getRandomValues(new Uint8Array(12));
          let s='';
          for(let j=0;j<12;j++){s+=A[r[j]%A.length];if(j%4===3&&j<11)s+='-'}
          const code='ESM-'+s;
          await st.put('k:'+code,{code,days,created:now,used:null});
          out.push(code);
        }
        return{ok:1,codes:out,days};
      }
      case'codes':return{codes:[...(await st.list({prefix:'k:'})).values()].sort((x,y)=>y.created-x.created)};
      case'users':return{users:[...(await st.list({prefix:'a:'})).values()].map(u=>Object.assign(adm(u),{holder:u.holder||'',contact:u.contact||'',note:u.note||'',susp:u.expP!=null&&Number(u.exp)===0?1:0})).sort((x,y)=>y.created-x.created)};
      case'addDays':{
        const u=await st.get(key(b.u));if(!u)return{err:'nf'};
        const d=Number(b.days)||0;
        u.exp=Math.max(0,(d>0?Math.max(u.exp,now):u.exp)+d*864e5);
        if(d>0)u.paid=1;
        await st.put(key(b.u),u);
        return{ok:1,user:adm(u)};
      }
      case'revoke':{
        const u=await st.get(key(b.u));if(!u)return{err:'nf'};
        if(Number(u.exp)>0)u.expP=u.exp;
        u.exp=0;u.tr=1;await st.put(key(b.u),u);
        return{ok:1};
      }
      case'delUser':await st.delete(key(b.u));return{ok:1};
      case'createUser':{
        const e=check(b.u,b.p);if(e)return{err:e};
        if(await st.get(key(b.u)))return{err:'taken'};
        const days=Math.max(0,parseInt(b.days)||0),u=await make(b.u,b.p,days);
        if(days>0){u.paid=1;await st.put(key(b.u),u)}
        return{ok:1,user:adm(u)};
      }
      case'resetPass':{
        const u=await st.get(key(b.u));if(!u)return{err:'nf'};
        if(String(b.p||'').length<6)return{err:'short_pass'};
        const salt=crypto.getRandomValues(new Uint8Array(16));
        u.salt=b64u(salt);u.hash=await this.hash(String(b.p),salt);
        await st.put(key(b.u),u);
        return{ok:1};
      }
      case'delCode':await st.delete('k:'+String(b.code||'').trim().toUpperCase());return{ok:1};
      case'chkbump':{
          const d=new Date().toISOString().slice(0,10);
          const last=(await st.get('chk:last'))||'';
          if(last&&last!==d)await st.delete('chk:'+last);
          const c=(await st.get('chk:'+d))||{n:0};
          c.n=(c.n||0)+1;
          await st.put('chk:'+d,c);await st.put('chk:last',d);
          return{ok:1};
        }
        case'chkget':{
          const d=new Date().toISOString().slice(0,10);
          const c=(await st.get('chk:'+d))||{n:0};
          return{ok:1,n:c.n||0};
        }
        case'aud':await aud(b.act||'?',b.tg,b.d||'',b.ok!==false,b.ip);return{ok:1};
      case'txClaim':{const k='t:'+String(b.tx||'');if(await st.get(k))return{err:'used_tx'};await st.put(k,{at:now,of:String(b.of||'').slice(0,20)});return{ok:1}}
      case'txDrop':{await st.delete('t:'+String(b.tx||''));return{ok:1}}
      case'userPatch':{
        const u=await st.get(key(b.u));if(!u)return{err:'nf'};
        if(b.holder!==undefined)u.holder=cl(b.holder,60);
        if(b.contact!==undefined)u.contact=cl(b.contact,120);
        if(b.note!==undefined)u.note=cl(b.note,300);
        await st.put(key(b.u),u);
        return{ok:1,user:Object.assign(adm(u),{holder:u.holder||'',contact:u.contact||'',note:u.note||''})};
      }
      case'unsuspend':{
        const u=await st.get(key(b.u));if(!u)return{err:'nf'};
        if(u.expP){u.exp=u.expP;delete u.expP}
        u.tr=0;await st.put(key(b.u),u);
        return{ok:1,user:adm(u)};
      }
      case'unlimited':{
        const u=await st.get(key(b.u));if(!u)return{err:'nf'};
        u.exp=Date.UTC(2099,0,1);u.paid=1;u.tr=0;delete u.expP;
        await st.put(key(b.u),u);
        return{ok:1,user:adm(u)};
      }
      case'limit':{
        const u=await st.get(key(b.u));if(!u)return{err:'nf'};
        const days=b.months?Math.round(Number(b.months)*30):Number(b.days)||0;
        if(!(days>0))return{err:'bad_plan'};
        u.exp=now+days*864e5;u.paid=1;u.tr=0;delete u.expP;
        await st.put(key(b.u),u);
        return{ok:1,user:adm(u)};
      }
      case'verifyUser':{
        const u=await st.get(key(b.u));if(!u)return{err:'nf'};
        return{ok:1,user:Object.assign(adm(u),{holder:u.holder||'',contact:u.contact||'',note:u.note||''})};
      }
      case'resetSv':{
        const u=await st.get(key(b.u));if(!u)return{err:'nf'};
        u.svs=[];u.sv='';await st.put(key(b.u),u);
        return{ok:1};
      }
      case'overview':{
        const us=[...(await st.list({prefix:'a:'})).values()];
        const cfgo=(await st.get('cfg'))||{};
        const soonD=Math.min(90,Math.max(1,parseInt(cfgo.expiringSoonDays)||7));
        let active=0,soon=0,expired=0,unl=0,tr=0,free=0;
        const expL=[];
        for(const u of us){
          const e=Number(u.exp)||0;
          if(e>=Date.UTC(2099,0,1))unl++;
          else if(e>now){active++;if(e-now<=soonD*864e5){soon++;expL.push({name:u.name,exp:e})}}
          else if(e>0)expired++;
          else if(u.tr)tr++;
          else free++;
        }
        expL.sort((x,y)=>x.exp-y.exp);
        const ks=[...(await st.list({prefix:'k:'})).values()];
        const os=[...(await st.list({prefix:'o:'})).values()];
        const recent=[...(await st.list({prefix:'lg:'})).values()].sort((x,y)=>y.ts-x.ts).slice(0,8);
        let sessions=0;
        const ttlH=Math.min(720,Math.max(1,parseInt(cfgo.sessionTtlHours)||12));
        for(const u of us){
          if(!Array.isArray(u.svs))continue;
          for(const sv of u.svs)if(sv&&sv.at&&now-sv.at<ttlH*3600e3)sessions++;
        }
        const chkDay=new Date(now).toISOString().slice(0,10);
        const chkRec=(await st.get('chk:'+chkDay))||{n:0};
        return{ok:1,stats:{total:us.length,active,soon,expired,unl,trial:tr,free,
          codes:ks.length,codesUsed:ks.filter(c=>c.used||Array.isArray(c.uses)).length,
          orders:os.length,ordersPaid:os.filter(o=>o.st==='paid').length,ordersPending:os.filter(o=>o.st!=='paid').length,
          checks24h:chkRec.n||0,sessions},
          expiring:expL.slice(0,6),recent};
      }
      case'audit':{
        const q=String(b.q||'').toLowerCase(),act=String(b.action||'');
        const rawOut=b.out===undefined||b.out===''?null:String(b.out);
        const out=rawOut===null?null:(rawOut==='ok'||rawOut==='1'?1:rawOut==='fail'||rawOut==='0'?0:rawOut);
        const size=Math.min(100,Math.max(5,parseInt(b.size)||20));
        const page=Math.max(1,parseInt(b.page)||1);
        let items=[...(await st.list({prefix:'lg:'})).values()];
        items=items.filter(e=>(!q||String(e.a).toLowerCase().includes(q)||String(e.tg).toLowerCase().includes(q)||String(e.d||'').toLowerCase().includes(q))&&(!act||e.a===act)&&(out===null||Number(e.o)===out));
        items.sort((x,y)=>y.ts-x.ts);
        const total=items.length,pages=Math.max(1,Math.ceil(total/size));
        return{ok:1,items:items.slice((page-1)*size,page*size),total,page:Math.min(page,pages),totalPages:pages};
      }
      case'auditClear':{
        const all=await st.list({prefix:'lg:'});
        for(const k of all.keys())await st.delete(k);
        return{ok:1};
      }
      case'exportLic':{
        const us=[...(await st.list({prefix:'a:'})).values()].sort((x,y)=>(y.created||0)-(x.created||0));
        const fmt=String(b.format||'json');
        const cfge=(await st.get('cfg'))||{};
        const soonD=Math.min(90,Math.max(1,parseInt(cfge.expiringSoonDays)||7));
        const statusOf=(u)=>{const e=Number(u.exp)||0;
          return e>=Date.UTC(2099,0,1)?'unlimited':e>now?(e-now<=soonD*864e5?'soon':'active'):e>0?'expired':u.tr?'revoked':'free'};
        if(fmt==='csv'){
          const esc=(v)=>{v=v==null?'':String(v);return/^[=+\-@\t\r]/.test(v)?"'"+v:v};
          const q=(v)=>'"'+esc(v).replace(/"/g,'""')+'"';
          const rows=[['name','status','exp','created','paid','trial','holder','contact','note'].join(',')];
          for(const u of us)rows.push([q(u.name),q(statusOf(u)),q(u.exp||0),q(u.created||0),q(u.paid?1:0),q(u.tr?1:0),q(u.holder||''),q(u.contact||''),q(u.note||'')].join(','));
          return{ok:1,csv:'﻿'+rows.join('\r\n')};
        }
        return{ok:1,items:us.map(u=>({name:u.name,status:statusOf(u),exp:u.exp||0,created:u.created||0,paid:u.paid?1:0,tr:u.tr?1:0,holder:u.holder||'',contact:u.contact||'',note:u.note||''}))};
      }
    }
    return{err:'bad_op'};
  }
}
const cm=(m)=>{
  if(!m||typeof m!=='object')return null;
  const mode=['file','url','live'].includes(m.mode)?m.mode:null;
  if(!mode)return null;
  const o={mode,type:m.type==='audio'?'audio':'video',name:String(m.name||'').slice(0,160)};
  if(m.size)o.size=Number(m.size)||0;
  if(m.dur)o.dur=Number(m.dur)||0;
  if(m.key)o.key=String(m.key).slice(0,200);
  if(m.q)o.q=String(m.q).slice(0,12);
  if(mode==='url'){
    const u=String(m.url||'');
    if(!/^https?:\/\//i.test(u)||u.length>1500)return null;
    o.url=u;
  }
  return o;
};
const cleanAct=(a)=>{
  if(!a||typeof a!=='object')return null;
  if(a.type==='seek')return{type:'seek',pos:Math.max(0,Number(a.pos)||0)};
  if(a.type==='media'){const m=cm(a.media);return m&&m.mode!=='live'?{type:'media',media:m}:null}
  return null;
};
const cleanTz=(z)=>{
  if(!z||typeof z!=='object')return null;
  const t=['link','img','aud','vid'].includes(z.t)?z.t:null;
  if(!t)return null;
  if(t==='link'){const u=String(z.url||'').trim();return/^https?:\/\//i.test(u)&&u.length<=500?{t,url:u}:null}
  const key=String(z.key||'');
  return/^tz_[\w-]{4,48}$/.test(key)?{t,key}:null;
};
function cleanOpts(list,cur,by,max){
  const out=[];
  let nz=cur.filter((o)=>o.tz&&o.tz.key).length;
  const ks=new Set(cur.map((o)=>o.k)),ls=new Set(cur.map((o)=>String(o.label).trim().toLowerCase()));
  for(const o of(Array.isArray(list)?list:[])){
    if(cur.length+out.length>=max)break;
    const k=String((o&&o.k)??'').slice(0,40),label=String((o&&o.label)??'').slice(0,100),lk=label.trim().toLowerCase();
    if(!k||!lk||ks.has(k)||ls.has(lk))continue;
    let tz=cleanTz(o&&o.tz);
    if(tz&&tz.key){if(nz>=6)tz=null;else nz++}
    ks.add(k);ls.add(lk);
    out.push({k,label,desc:String((o&&o.desc)??'').slice(0,200),tz,act:cleanAct(o&&o.act),by});
  }
  return out;
}
const isRate=(p)=>!!p&&(p.kind==='pv'||p.kind==='pa');
const rankKey=(k)=>(k==='pv'?'rank_v':k==='pa'?'rank_a':'');
const lastKey=(k)=>(k==='pv'?'rank_lv':k==='pa'?'rank_la':'');
const rateStats=(p)=>p.options.map((o)=>{
  const rs=(p.rates&&p.rates[o.k])||{};
  let s=0,c=0;
  for(const n of Object.keys(rs)){s+=rs[n];c++}
  return{o,s,c,a:c?s/c:0};
}).sort((x,y)=>y.a-x.a||y.c-x.c);
function rankMerge(cur,stats){
  const l=cur&&Array.isArray(cur.l)?cur.l.slice():[];
  for(const x of stats){
    if(!x.c)continue;
    const id=String(x.o.label).trim().toLowerCase();
    let e=l.find((y)=>String(y.n).trim().toLowerCase()===id);
    if(!e){e={n:x.o.label,d:'',w:0,s:0,c:0};l.push(e)}
    e.w=(e.w||0)+1;e.s=(e.s||0)+x.s;e.c=(e.c||0)+x.c;e.ts=Date.now();
    if(x.o.desc)e.d=x.o.desc;
    if(x.o.tz&&x.o.tz.t==='link')e.z=x.o.tz.url;
  }
  const av=(y)=>(y.c?y.s/y.c:0);
  l.sort((a,b)=>av(b)-av(a)||(b.c||0)-(a.c||0)||(b.ts||0)-(a.ts||0));
  return{l:l.slice(0,150)};
}
const lastRes=(stats,by)=>({
  l:stats.map((x)=>{
    const r={n:x.o.label,d:x.o.desc||'',a:Math.round(x.a*100)/100,c:x.c};
    if(x.o.by)r.u=x.o.by;
    if(x.o.tz&&x.o.tz.t==='link')r.z=x.o.tz.url;
    return r;
  }),
  ts:Date.now(),by:by||'',
});
const freshS=()=>({media:null,playing:false,pos:0,at:Date.now(),polls:{},owner:'',ownerName:'',open:false,allow:{},pw:'',rk:'',inv:'',dep:'',depName:'',ban:{},areq:{},nk:{},cl:''});
const RX=['❤️','😂','👏','🔥','😍','🥰','😭','😢','😱','😮','🤯','😡','😴','🥳','🎉','💔','🙏','👍','👎','💯'];
export class RoomDO{
  constructor(ctx,env){
    this.ctx=ctx;this.env=env;this.S=freshS();this.reqs={};this.rt={};
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping','pong'));
    ctx.blockConcurrencyWhile(async()=>{
      const s=await ctx.storage.get('S');
      if(s)this.S=Object.assign(freshS(),s);
      if(!this.S.ban||typeof this.S.ban!=='object')this.S.ban={};
      if(!this.S.areq||typeof this.S.areq!=='object')this.S.areq={};
      if(!this.S.nk||typeof this.S.nk!=='object')this.S.nk={};
    });
  }
  save(){this.ctx.storage.put('S',this.S)}
  cur(){const S=this.S;return S.playing?S.pos+(Date.now()-S.at)/1000:S.pos}
  playObj(){return{playing:this.S.playing,pos:this.cur(),at:Date.now()}}
  live(a){return!!a&&!!a.id&&!a.kicked&&!a.areq}
  socks(){return this.ctx.getWebSockets().map((w)=>[w,w.deserializeAttachment()]).filter(([,a])=>this.live(a))}
  async isPrem(ws,a,f,quiet){
    if(a.pr)return true;
    try{
      const st=this.env.AUTH.get(this.env.AUTH.idFromName('auth4'));
      const r=await(await st.fetch('https://auth/rpc',{method:'POST',body:JSON.stringify({op:'premium',u:a.name,app:!!a.ap,free:!!a.fr})})).json();
      if(r&&r.premium){a.pr=1;try{ws.serializeAttachment(a)}catch{}return true}
    }catch{}
    if(!quiet)sj(ws,{t:'prem',f});
    return false;
  }
  members(ex){return this.socks().filter(([,a])=>a.id!==ex).map(([,a])=>({id:a.id,name:a.name}))}
  callList(ex){return this.socks().filter(([,a])=>a.call&&a.id!==ex).map(([,a])=>({id:a.id,name:a.name,v:a.call===2?1:0}))}
  bcCall(ex,except){this.bc({t:'call',list:this.callList(ex)},except)}
  scrList(ex){return this.socks().filter(([,a])=>a.scr&&a.id!==ex).map(([,a])=>({id:a.id,name:a.name}))}
  bcScr(ex,except){this.bc({t:'scr',list:this.scrList(ex)},except)}
  nicks(){
    const own={};
    for(const[,a]of this.socks())if(a.nk)own[a.name.toLowerCase()]=a.nk;
    return{t:'nicks',own,adm:this.S.nk||{}};
  }
  bcNicks(){this.bc(this.nicks())}
  bc(o,except){
    const m=JSON.stringify(o);
    for(const[w]of this.socks())if(w!==except){try{w.send(m)}catch{}}
  }
  dropTz(p){
    for(const o of(p&&p.options)||[])if(o.tz&&o.tz.key){
      this.ctx.storage.delete('kv:'+o.tz.key);
      this.bc({t:'set',key:o.tz.key,value:null,by:'',id:''});
    }
  }
  async rankAdd(p,stats){
    const key=rankKey(p.kind),lk=lastKey(p.kind);
    if(!key)return;
    const val=rankMerge(await this.ctx.storage.get('kv:'+key),stats),last=lastRes(stats,p.by);
    await this.ctx.storage.put('kv:'+key,val);
    await this.ctx.storage.put('kv:'+lk,last);
    this.bc({t:'set',key,value:val,by:'',id:''});
    this.bc({t:'set',key:lk,value:last,by:'',id:''});
  }
  roomInfo(){const S=this.S;return{owner:S.ownerName||'',dep:S.depName||'',open:!!S.open,allow:Object.keys(S.allow||{}),locked:!!S.pw,cl:S.cl||''}}
  isOwner(a){return!!a&&!!a.name&&!!this.S.owner&&a.name.toLowerCase()===this.S.owner}
  isDep(a){return!!a&&!!a.name&&!!this.S.dep&&a.name.toLowerCase()===this.S.dep}
  priv(a){return this.live(a)&&(this.isOwner(a)||this.isDep(a))}
  infoFor(a){
    const S=this.S,o=this.roomInfo();
    if(this.isOwner(a))o.inv=S.inv;
    if(this.priv(a)){o.ban=Object.values(S.ban).map((x)=>x.name);o.areq=Object.values(S.areq).map((x)=>x.name)}
    return o;
  }
  bcRoom(){for(const[w,b]of this.socks())sj(w,{t:'room',...this.infoFor(b)})}
  ownerOnline(){return this.members().some((x)=>x.name.toLowerCase()===this.S.owner)}
  canPick(a){const S=this.S;return this.isOwner(a)||S.open||!!S.allow[a.name.toLowerCase()]||!S.owner||!this.ownerOnline()}
  findById(id){const h=this.socks().find(([,b])=>b.id===id);return h?h[0]:null}
  sendOwner(o){for(const[w,b]of this.socks())if(this.isOwner(b))sj(w,o)}
  answer(low,ok){
    for(const w of this.ctx.getWebSockets()){
      const b=w.deserializeAttachment();
      if(b&&b.areq&&b.low===low){sj(w,{t:'areq',st:ok?'ok':'no'});try{w.close(1000,'done')}catch{}}
    }
  }
  prune(){const n=Date.now();for(const k of Object.keys(this.reqs))if(n-this.reqs[k].ts>300000)delete this.reqs[k]}
  request(ws,a,o){
    this.prune();
    for(const k of Object.keys(this.reqs))if(this.reqs[k].mid===a.id)delete this.reqs[k];
    const rid=crypto.randomUUID().slice(0,8);
    this.reqs[rid]={rid,by:a.name,mid:a.id,media:o,ts:Date.now()};
    this.sendOwner({t:'perm-req',rid,by:a.name,name:o.name,type:o.type,mode:o.mode});
    sj(ws,{t:'perm',st:'wait',owner:this.S.ownerName});
  }
  async fetch(req){
    const url=new URL(req.url),S=this.S;
    if(url.pathname==='/info')return json({exists:!!S.owner,locked:!!S.pw});
    const name=(url.searchParams.get('u')||'?').slice(0,30),low=name.toLowerCase();
    const cid=(url.searchParams.get('cid')||'').slice(0,40);
    const q=(k,n)=>(url.searchParams.get(k)||'').slice(0,n);
    const pr=q('pr',2)==='1'?1:0,ap=q('ap',2)==='1'?1:0,fr=q('fr',2)==='1'?1:0;
    const nk=q('nk',20).replace(/[\u0000-\u001f<>]/g,'').trim();
    const [c,s]=Object.values(new WebSocketPair());
    const rej=(code,n)=>{s.accept();s.send(JSON.stringify({t:'err',code}));s.close(n,code);return new Response(null,{status:101,webSocket:c})};
    if(q('areq',2)==='1'){
      if(!S.owner)return rej('no_room',4007);
      if(S.owner!==low&&S.ban[low]){
        const old=Object.keys(S.areq);
        if(!S.areq[low]&&old.length>=30)delete S.areq[old[0]];
        S.areq[low]={name,ts:Date.now()};
        this.ctx.acceptWebSocket(s);
        s.serializeAttachment({areq:1,low,name});
        s.send(JSON.stringify({t:'areq',st:'sent'}));
        this.save();this.bcRoom();
        return new Response(null,{status:101,webSocket:c});
      }
      s.accept();
      s.send(JSON.stringify({t:'areq',st:'free'}));
      s.close(1000,'free');
      return new Response(null,{status:101,webSocket:c});
    }
    if(!S.owner){
      if(q('create',2)!=='1')return rej('no_room',4007);
      const rp=q('rp',40).trim();
      S.owner=low;S.ownerName=name;
      S.pw=rp.length>=4&&pr?await hashPw(rp):'';
      S.rk=randTok();S.inv=randTok();
      this.save();
    }else{
      if(S.owner!==low&&S.ban[low])return rej('banned',4009);
      if(!S.rk){S.rk=randTok();S.inv=randTok();this.save()}
      if(S.pw&&S.owner!==low){
        const rp=q('rp',40),rk=q('rk',60),inv=q('inv',60);
        let ok=(rk&&safeEq(rk,S.rk))||(inv&&safeEq(inv,S.inv));
        if(!ok&&rp)ok=safeEq(await hashPw(rp),S.pw);
        if(!ok)return rej(rp?'bad_pw':'need_pw',4008);
      }
    }
    let replaced=false;
    for(const[w,a]of this.socks())if(cid&&a.cid===cid&&a.name===name){replaced=true;try{w.close(4005,'replaced')}catch{}}
    if(!replaced){
      let n=this.members().length;
      if(n>=10){
        const seen=new Set([low]);
        for(const[w,a]of this.socks().reverse()){
          const k=a.name.toLowerCase();
          if(seen.has(k)){try{w.close(4005,'replaced')}catch{}}
          else seen.add(k);
        }
        n=seen.size-1;
      }
      if(n>=10)return rej('full',4003);
    }
    const id=crypto.randomUUID().slice(0,8),rec={id,name,cid,pr,ap,fr,nk};
    this.ctx.acceptWebSocket(s);
    s.serializeAttachment(rec);
    s.send(JSON.stringify({t:'init',you:{id,name},members:this.members(),media:S.media,play:this.playObj(),now:Date.now(),polls:Object.values(S.polls),room:this.infoFor(rec),rk:S.rk}));
    for(const[k,v]of await this.ctx.storage.list({prefix:'kv:'}))s.send(JSON.stringify({t:'set',key:k.slice(3),value:v,init:1}));
    this.bcNicks();
    const cl=this.callList(),sc=this.scrList();
    if(cl.length)sj(s,{t:'call',list:cl});
    if(sc.length)sj(s,{t:'scr',list:sc});
    if(S.owner===low){
      this.prune();
      for(const r of Object.values(this.reqs))sj(s,{t:'perm-req',rid:r.rid,by:r.by,name:r.media.name,type:r.media.type,mode:r.media.mode});
    }
    if(!replaced)this.bc({t:'log',k:'join',name,members:this.members()},s);
    if(this.priv(rec))this.bcRoom();
    return new Response(null,{status:101,webSocket:c});
  }
  setMedia(m,byName,byId){
    const S=this.S,o={...m,id:crypto.randomUUID().slice(0,8),by:byName};
    if(o.mode==='live')o.owner=byId;
    S.media=o;S.playing=false;S.pos=0;S.at=Date.now();
    this.save();
    this.bc({t:'media',media:o,play:this.playObj(),by:byName});
  }
  resolve(id,force,exId){
    const S=this.S,p=S.polls[id];
    if(!p)return;
    if(isRate(p)){
      if(!force)return;
      const st=rateStats(p),has=st.some((x)=>x.c>0);
      this.dropTz(p);
      delete S.polls[id];
      this.save();
      if(!has){this.bc({t:'poll-end',id,k:null});return}
      this.rankAdd(p,st).catch(()=>{});
      this.bc({t:'poll-end',id,k:'rank',kind:p.kind,title:p.title,n:st.length});
      return;
    }
    const names=new Set(this.members(exId).map((x)=>x.name.toLowerCase()));
    const voted=Object.keys(p.votes).filter((n)=>names.has(n));
    if(!force&&(names.size===0||voted.length<names.size))return;
    const cnt={};
    for(const n of voted)cnt[p.votes[n]]=(cnt[p.votes[n]]||0)+1;
    const ent=Object.entries(cnt).sort((x,y)=>y[1]-x[1]);
    if(!ent.length){this.dropTz(p);delete S.polls[id];this.save();this.bc({t:'poll-end',id,k:null});return}
    if(ent.length>1&&ent[0][1]===ent[1][1]){p.votes={};this.save();this.bc({t:'poll-tie',poll:p});return}
    const opt=p.options.find((o)=>o.k===ent[0][0]);
    this.dropTz(p);
    delete S.polls[id];
    this.bc({t:'poll-end',id,k:opt.k,label:opt.label,kind:p.kind,title:p.title});
    if(opt.act&&opt.act.type==='seek'){
      S.pos=opt.act.pos;S.at=Date.now();this.save();
      this.bc({t:'seek',pos:S.pos,playing:S.playing,at:S.at,by:null});
    }else if(opt.act&&opt.act.type==='media')this.setMedia(opt.act.media,p.by,'');
    else this.save();
  }
  async webSocketMessage(ws,raw){
    if(typeof raw!=='string'||raw.length>900000)return;
    let m;try{m=JSON.parse(raw)}catch{return}
    if(!m||typeof m!=='object')return;
    const a=ws.deserializeAttachment();
    if(!this.live(a))return;
    const S=this.S;
    switch(m.t){
      case'time':sj(ws,{t:'time',c:m.c,s:Date.now()});break;
      case'get-state':sj(ws,{t:'state',media:S.media,play:this.playObj()});break;
      case'chat':{
        if(S.cl&&!this.priv(a)){sj(ws,{t:'chat-no',by:S.cl});break}
        const text=String(m.text||'').trim().slice(0,500);
        if(text)this.bc({t:'chat',id:a.id,name:a.name,text,ts:Date.now()});
        break;
      }
      case'chat-lock':{
        if(!this.priv(a))return;
        const on=!!m.on;
        if(on===!!S.cl)break;
        S.cl=on?a.name:'';
        this.save();this.bcRoom();
        this.bc({t:'log',k:on?'clock':'cunlock',name:a.name,by:a.name,members:this.members()});
        break;
      }
      case'nick-set':{
        if(!this.isOwner(a))return;
        if(!(await this.isPrem(ws,a,'nick')))return;
        const n=String(m.name||'').trim().toLowerCase().slice(0,30);
        if(!n)return;
        if(!this.members().some((x)=>x.name.toLowerCase()===n))return;
        const nick=String(m.nick||'').replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,20);
        if(!S.nk)S.nk={};
        if(nick){
          const ks=Object.keys(S.nk);
          if(!S.nk[n]&&ks.length>=60)delete S.nk[ks[0]];
          S.nk[n]=nick;
        }else delete S.nk[n];
        this.save();this.bcNicks();
        break;
      }
      case'nick-me':{
        try{
          const au=this.env.AUTH.get(this.env.AUTH.idFromName('auth4'));
          const r=await(await au.fetch('https://auth/rpc',{method:'POST',body:JSON.stringify({op:'nickGet',u:a.name,app:!!a.ap,free:!!a.fr})})).json();
          const nk=String((r&&r.nick)||'').slice(0,20);
          const low=a.name.toLowerCase();
          for(const[w,b]of this.socks())if(b.name.toLowerCase()===low){try{w.serializeAttachment({...b,nk})}catch{}}
          this.bcNicks();
        }catch{}
        break;
      }
      case'react':{
        const e=RX[Number(m.i)],n=Date.now();
        if(!e||n-(this.rt[a.id]||0)<250)break;
        this.rt[a.id]=n;
        this.bc({t:'react',e,name:a.name,id:a.id});
        break;
      }
      case'call-join':{
        const v=m.v?2:1;
        if(a.call){if(a.call!==v){ws.serializeAttachment({...a,call:v});this.bcCall()}break}
        ws.serializeAttachment({...a,call:v});
        this.bcCall();
        break;
      }
      case'call-cam':{
        if(!a.call)break;
        const v=m.v?2:1;
        if(a.call!==v){ws.serializeAttachment({...a,call:v});this.bcCall()}
        break;
      }
      case'call-leave':
        if(!a.call)break;
        ws.serializeAttachment({...a,call:0});
        this.bcCall();
        break;
      case'csig':{
        if(!a.call)return;
        const w=this.findById(m.to),b=w&&w.deserializeAttachment();
        if(b&&b.call)sj(w,{t:'csig',from:a.id,d:m.d});
        break;
      }
      case'scr-start':{
        if(a.scr){this.bcScr();break}
        if(!(await this.isPrem(ws,a,'host')))break;
        const b2=ws.deserializeAttachment();
        if(!this.live(b2)||b2.scr)break;
        if(this.scrList().length>=4){sj(ws,{t:'scr-no',why:'full'});break}
        ws.serializeAttachment({...b2,scr:1});
        this.bcScr();
        break;
      }
      case'scr-stop':
        if(!a.scr)break;
        ws.serializeAttachment({...a,scr:0});
        this.bcScr();
        break;
      case'ssig':{
        const w=this.findById(m.to);
        if(!w)return;
        const b=w.deserializeAttachment();
        if(!b||!(a.scr||b.scr))return;
        if(m.d&&m.d.k==='want'&&b.scr&&!a.pr&&!(await this.isPrem(ws,a,'scr',true))){
          const a2=ws.deserializeAttachment()||a;
          const old=a2.sw&&a2.sw!==b.id?this.findById(a2.sw):null;
          if(old)sj(old,{t:'ssig',from:a.id,d:{k:'bye',r:'v'}});
          ws.serializeAttachment({...a2,sw:b.id});
        }
        sj(w,{t:'ssig',from:a.id,d:m.d});
        break;
      }
      case'media':{
        const o=cm(m.media);if(!o)break;
        if(o.mode==='live'&&!(await this.isPrem(ws,a,'host')))break;
        if(this.canPick(a))this.setMedia(o,a.name,a.id);else this.request(ws,a,o);
        break;
      }
      case'perm-res':{
        if(!this.isOwner(a))return;
        const r=this.reqs[m.rid];if(!r)return;
        delete this.reqs[m.rid];
        const to=this.findById(r.mid);
        if(m.ok){
          if(m.always){S.allow[r.by.toLowerCase()]=1;this.save();this.bcRoom()}
          if(Date.now()-r.ts<300000)this.setMedia(r.media,r.by,r.mid);
          if(to)sj(to,{t:'perm',st:'ok'});
        }else if(to)sj(to,{t:'perm',st:'no'});
        break;
      }
      case'room-set':{
        if(!this.isOwner(a))return;
        if(((typeof m.pass==='string'&&m.pass.trim())||m.newInv)&&!(await this.isPrem(ws,a,'room'))){delete m.pass;delete m.newInv}
        if(typeof m.open==='boolean')S.open=m.open;
        if(m.clearAllow)S.allow={};
        if(typeof m.revoke==='string')delete S.allow[m.revoke.toLowerCase()];
        if(typeof m.owner==='string'){
          const t=this.members().find((x)=>x.name.toLowerCase()===m.owner.toLowerCase());
          if(t){
            S.owner=t.name.toLowerCase();S.ownerName=t.name;
            if(S.dep===S.owner){S.dep='';S.depName=''}
          }
        }
        if(typeof m.pass==='string'){
          const p=m.pass.trim().slice(0,40);
          if(p===''||p.length>=4){
            S.pw=p?await hashPw(p):'';
            S.rk=randTok();
            this.bc({t:'rk',rk:S.rk});
          }
        }
        if(m.newInv)S.inv=randTok();
        this.save();this.bcRoom();
        break;
      }
      case'dep':{
        if(!this.isOwner(a))return;
        const n=String(m.name||'').trim().toLowerCase();
        if(!n){
          if(S.dep){
            const old=S.depName;
            S.dep='';S.depName='';
            this.save();this.bcRoom();
            this.bc({t:'log',k:'undep',name:old,by:a.name,members:this.members()});
          }
          break;
        }
        if(n===S.owner||!(await this.isPrem(ws,a,'room')))return;
        const t=this.members().find((x)=>x.name.toLowerCase()===n);
        if(!t)return;
        S.dep=n;S.depName=t.name;
        this.save();this.bcRoom();
        this.bc({t:'log',k:'dep',name:t.name,by:a.name,members:this.members()});
        break;
      }
      case'kick':{
        if(!this.priv(a))return;
        if(this.isOwner(a)&&!(await this.isPrem(ws,a,'room')))return;
        const n=String(m.name||'').trim().toLowerCase();
        if(!n||n===a.name.toLowerCase()||n===S.owner)return;
        if(!this.isOwner(a)&&n===S.dep)return;
        const hit=this.socks().filter(([,b])=>b.name.toLowerCase()===n);
        if(!hit.length)return;
        const nm=hit[0][1].name,keys=Object.keys(S.ban);
        if(!S.ban[n]&&keys.length>=100)delete S.ban[keys[0]];
        S.ban[n]={name:nm,ts:Date.now(),by:a.name};
        delete S.areq[n];delete S.allow[n];
        if(S.dep===n){S.dep='';S.depName=''}
        for(const[w,b]of hit){
          try{w.serializeAttachment({...b,kicked:1})}catch{}
          sj(w,{t:'err',code:'banned'});
          try{w.close(4009,'banned')}catch{}
        }
        this.save();
        this.bc({t:'log',k:'kick',name:nm,by:a.name,members:this.members()});
        this.bcRoom();this.bcCall();this.bcScr();
        for(const id of Object.keys(S.polls))this.resolve(id,false);
        break;
      }
      case'unban':case'areq-res':{
        if(!this.priv(a))return;
        const n=String(m.name||'').trim().toLowerCase();
        if(!n)return;
        const ok=m.t==='unban'?true:!!m.ok,had=S.ban[n];
        const nm=(S.areq[n]&&S.areq[n].name)||(had&&had.name)||n;
        delete S.areq[n];
        if(ok&&had){delete S.ban[n];this.bc({t:'log',k:'unban',name:nm,by:a.name,members:this.members()})}
        this.save();this.bcRoom();
        this.answer(n,ok);
        break;
      }
      case'room-delete':{
        if(!this.isOwner(a))return;
        this.bc({t:'room-deleted',by:a.name});
        for(const w of this.ctx.getWebSockets()){try{w.close(4006,'deleted')}catch{}}
        this.S=freshS();this.reqs={};
        await this.ctx.storage.deleteAll();
        break;
      }
      case'play':case'pause':case'seek':{
        const pos=Math.max(0,Number(m.pos)||0);
        if(m.t==='play'){S.playing=true;S.pos=pos}
        else if(m.t==='pause'){S.playing=false;S.pos=pos}
        else S.pos=pos;
        S.at=Date.now();this.save();
        this.bc({t:m.t,pos:S.pos,playing:S.playing,at:S.at,by:a.name,id:a.id});
        break;
      }
      case'ended':{
        if(S.media&&S.media.id===m.mid){
          const nx=cm(m.next);
          if(nx)this.setMedia(nx,a.name,a.id);
          else{S.playing=false;S.at=Date.now();this.save();this.bc({t:'pause',pos:S.pos,playing:false,at:S.at,by:null})}
        }
        break;
      }
      case'sig':{const w=this.findById(m.to);if(w)sj(w,{t:'sig',from:a.id,data:m.data});break}
      case'relay':this.bc({t:'relay',from:a.id,data:m.data},ws);break;
      case'set':{
        const key=String(m.key||'').slice(0,64);
        if(!/^[\w:.-]+$/.test(key)||(key.startsWith('rank_')&&!this.isOwner(a)))return;
        if(m.value===null||m.value===undefined)await this.ctx.storage.delete('kv:'+key);
        else{
          if(JSON.stringify(m.value).length>600000)return;
          await this.ctx.storage.put('kv:'+key,m.value);
        }
        this.bc({t:'set',key,value:m.value===undefined?null:m.value,by:a.name,id:a.id});
        break;
      }
      case'poll-start':{
        const p=m.poll||{},kind=String(p.kind||'').slice(0,20),rk=kind==='pv'||kind==='pa';
        const options=cleanOpts(p.options,[],a.name,20);
        if(options.length<(rk?1:2)||Object.keys(S.polls).length>=5)return;
        if(rk&&Object.values(S.polls).some((x)=>x.kind===kind))return;
        const title=kind==='pv'?'🎬 امشب چی ببینیم؟':kind==='pa'?'🎵 امشب چی گوش بدیم؟':String(p.title||'').slice(0,120);
        const id=crypto.randomUUID().slice(0,8);
        S.polls[id]={id,kind,title,options,votes:{},rates:{},phase:rk?'add':'vote',by:a.name,ts:Date.now()};
        this.save();
        this.bc({t:'poll',poll:S.polls[id],isNew:true});
        break;
      }
      case'poll-add':{
        const p=S.polls[String(m.id)];
        if(!p||!isRate(p)||p.phase!=='add')return;
        const add=cleanOpts(m.options,p.options,a.name,20);
        if(!add.length)return;
        p.options.push(...add);
        this.save();
        this.bc({t:'poll',poll:p});
        break;
      }
      case'poll-lock':{
        if(!this.isOwner(a))return;
        const p=S.polls[String(m.id)];
        if(!p||!isRate(p)||p.phase!=='add')return;
        p.phase='vote';
        this.save();
        this.bc({t:'poll',poll:p});
        break;
      }
      case'poll-rm':{
        const p=S.polls[String(m.id)];
        if(!p||!isRate(p))return;
        const o=p.options.find((x)=>x.k===String(m.k));
        if(!o||!(this.isOwner(a)||(p.phase==='add'&&o.by===a.name)))return;
        this.dropTz({options:[o]});
        p.options=p.options.filter((x)=>x.k!==o.k);
        if(p.rates)delete p.rates[o.k];
        if(!p.options.length){
          delete S.polls[p.id];
          this.save();
          this.bc({t:'poll-end',id:p.id,k:null});
          break;
        }
        this.save();
        this.bc({t:'poll',poll:p});
        break;
      }
      case'vote':{
        const p=S.polls[m.id];
        if(!p||isRate(p)||!p.options.some((o)=>o.k===m.k))return;
        p.votes[a.name.toLowerCase()]=m.k;
        this.save();
        this.bc({t:'poll',poll:p});
        this.resolve(p.id,false);
        break;
      }
      case'rate':{
        const p=S.polls[m.id];
        if(!p||!isRate(p)||!p.options.some((o)=>o.k===m.k))return;
        const v=Math.round(Number(m.v));
        if(!p.rates)p.rates={};
        const r=p.rates[m.k]||(p.rates[m.k]={}),n=a.name.toLowerCase();
        if(v>=1&&v<=5)r[n]=v;else delete r[n];
        this.save();
        this.bc({t:'poll',poll:p});
        break;
      }
      case'poll-end':{
        const p=S.polls[String(m.id)];
        if(!p)break;
        if(!(this.isOwner(a)||(!isRate(p)&&p.by===a.name)))return;
        this.resolve(p.id,true);
        break;
      }
      case'poll-del':{
        if(!this.isOwner(a))return;
        const p=S.polls[String(m.id)];
        if(!p)break;
        this.dropTz(p);
        delete S.polls[p.id];
        this.save();
        this.bc({t:'poll-end',id:p.id,k:null});
        break;
      }
    }
  }
  gone(ws,code){
    const a=ws.deserializeAttachment();
    if(a&&a.id){
      if(a.call)this.bcCall(a.id,ws);
      if(a.scr)this.bcScr(a.id,ws);
    }
    if(!this.live(a)||code===4005||code===4006)return;
    const members=this.members(a.id);
    this.bc({t:'log',k:'leave',name:a.name,members},ws);
    for(const id of Object.keys(this.S.polls))this.resolve(id,false,a.id);
    if(!members.length){
      const S=this.S;
      if(S.playing){S.pos=this.cur();S.playing=false;S.at=Date.now()}
      for(const id of Object.keys(S.polls))if(!isRate(S.polls[id])){this.dropTz(S.polls[id]);delete S.polls[id]}
      this.save();
    }
  }
  async webSocketClose(ws,code){
    this.gone(ws,code);
    try{ws.close(code>=1000&&code<5000&&code!==1005&&code!==1006?code:1000)}catch{}
  }
  async webSocketError(ws){this.gone(ws,1006)}
}

export{b64u,unb64u,esma2Sign,esma2Verify,LIC_PUB};
