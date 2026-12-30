import {connectLambda,getStore} from '@netlify/blobs';
import {randomBytes,createHmac,scryptSync} from 'node:crypto';
const random=()=>randomBytes(24).toString('hex');
export const handler=async event=>{
 const respond=(statusCode,data,cookie)=>({statusCode,headers:{'Content-Type':'application/json','Cache-Control':'no-store',...(cookie?{'Set-Cookie':cookie}:{})},body:JSON.stringify(data)});
 const cookie=value=>'__Host-academy='+value+'; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age='+(value?28800:0);
 if(event.httpMethod!=='POST'||event.headers['content-type']?.split(';')[0]!=='application/json'||event.headers['sec-fetch-site']==='cross-site')return respond(403,{error:'Use the academy portal.'});
 try{
 const d=JSON.parse(event.body);

 const {ACADEMY_ENDPOINT:url,ACADEMY_SECRET:key}=process.env;
 if((url&&(!url.startsWith('https://script.google.com/macros/s/')||!url.endsWith('/exec')))||!key||key.length<40)return respond(503,{error:'Online services are awaiting activation. Please contact the academy.'});
 const hash=x=>createHmac('sha256',key).update(x).digest('hex');
 const session=random();
 const req={action:d.action,body:d,secret:key,token:hash(event.headers.cookie?.match(/(?:^|; *)__Host-academy=([a-f0-9]{48})(?:;|$)/)?.[1]||''),next:hash(session),ip:hash(event.headers['x-nf-client-connection-ip']||'local')};
 if(['signup','login','admin'].includes(d.action)){
 if(typeof d.password!=='string'||d.password.length<12||d.password.length>128)return respond(400,{error:'Enter a password of 12 to 128 characters.'});
 if(d.action==='admin'){
 if(!process.env.ACADEMY_ADMIN||process.env.ACADEMY_ADMIN.length<20||hash(d.password)!==hash(process.env.ACADEMY_ADMIN))return respond(403,{error:'Access denied.'});
 }else{
 d.email=String(d.email).trim().toLowerCase();
 req.digest=scryptSync(d.password,hash(d.email),32).toString('hex');
 }
 }
 delete d.password;
 if(['issue','applicationPin'].includes(d.action))req.pin=(d.track==='3MTT'?'3MTT-':'AICTI-')+random().slice(0,20).toUpperCase();
 if(req.pin||d.pin)req.pinHash=hash(req.pin||String(d.pin).trim().toUpperCase());
 delete d.pin;
 let data;
 if(!url){
 if(event.blobs)connectLambda(event);
 const cfg=JSON.parse(Buffer.from(event.blobs,'base64').toString());
 const store=getStore({name:'academy',consistency:'strong',uncachedEdgeURL:cfg.url_uncached});
 data=await nativeRequest(req,store);
 }else{
 const res=await fetch(url,{method:'POST',body:JSON.stringify(req),signal:AbortSignal.timeout(24000)});
 data=await res.json();
 if(!res.ok||!data||typeof data.ok!=='boolean')throw Error();
 }
 if(data.ok&&req.pin)data.pin=req.pin;
 return respond(data.ok?200:400,data,d.action==='logout'?cookie(''):data.ok&&data.signed?cookie(session):null);
 }catch(err){if(err.safe)return respond(400,{error:err.safe}); console.error('LMS service failure',err.name);return respond(503,{error:'Academy storage unavailable. Reference '+(err.constructor.name.replace(/[^A-Za-z]/g,'')||'service')})}
};

function check(ok,msg){if(!ok)throw {safe:msg||'Access denied.'}}
async function nativeRequest(q,store){
 const state=await store.getWithMetadata('records',{type:'json'})
 const db=state?.data||{}
 let dirty=false
 function table(name){
  const rows=db[name]??=[]
  rows.save=obj=>{
   const i=rows.findIndex(x=>x.id===obj.id)
   if(i<0)rows.push(obj)
   else rows[i]=obj
   dirty=true
  }
  return rows
 }
 const result=await runLms(q,table,store)
 if(dirty){
  const saved=await store.setJSON('records',db,state?{onlyIfMatch:state.etag}:{onlyIfNew:true})
  check(saved.modified,'Another update was saved first. Please retry.')
 }
 return {...result,ok:true}
}
async function runLms(q,table,store){
 const d=q.body,a=q.action,now=Date.now(),uuid=()=>randomBytes(16).toString("hex")
 const str=(v,max=160,min=1)=>{
  const x=String(v||'').trim()
  check(x.length>=min&&x.length<=max,'Check the length of your entries.')
  return x
 }
 const track=()=>{check(['AICTI','3MTT'].includes(d.track),'Choose a programme.');return d.track}
 const url=v=>{const x=str(v,1500,0);check(!x||/^https:\/\/[^\s]+$/i.test(x),'Use an HTTPS link.');return x}

 const applications=table('Applications')
 if(a==='apply'){
  const f=d.fields
  check(f&&typeof f==='object'&&!f['bot-field'],'Invalid application.')
  const programmes=['Anglican ICT Institute','3MTT','JAMB 2027 Expert Lessons & Drill','JSS1-3 BECE Special Lessons & Drill','SS1-3 WAEC/NECO Special Lessons & Drill']
  const keys='programme applicant admission group_size readiness_track fellow subjects exam_year ict_category track full_name gender age_group class_level school_org device phone whatsapp email region area guardian_name guardian_phone guardian_consent mode schedule experience support goals consent_accuracy consent_contact consent_privacy'.split(' ')
  const fields={}
  for(const k of keys)if(typeof f[k]==='string'&&f[k].trim())fields[k]=str(f[k],['experience','goals'].includes(k)?2500:300)
  const id=str(f.application_id,60)
  check(/^CACG-\d{8}-[A-Z0-9]{5,32}$/.test(id)&&programmes.includes(fields.programme),'Reload the form and try again.')
  const required='full_name phone applicant admission age_group region area mode schedule goals'.split(' ')
  const route=fields.programme==='3MTT'?'3MTT':'AICTI'
  required.push(...(route==='3MTT'?['readiness_track','fellow','email']:fields.programme===programmes[0]?['ict_category','track']:['subjects','exam_year']))
  if(fields.mode==='Online / Remote')required.push('email')
  if(['Under 13','13–17'].includes(fields.age_group))required.push('guardian_name','guardian_phone','guardian_consent')
  if(fields.admission==='Group training enquiry'||fields.applicant==='Organisation or group representative')check(Number.isInteger(+fields.group_size)&&+fields.group_size>=2&&+fields.group_size<=100000,'Check your group size.')
  check(required.every(k=>fields[k])&&['consent_accuracy','consent_contact','consent_privacy'].every(k=>fields[k]==='Yes'),'Please complete all required application details.')
  check(!fields.email||/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(fields.email),'Please check your email.')
  check([fields.phone,fields.whatsapp,fields.guardian_phone].every(n=>!n||/^\+?\d{7,15}$/.test(n.replace(/[ ()-]/g,''))),'Check the phone number.')
  const existing=applications.find(x=>x.id===id)
  if(existing){
   check(JSON.stringify(existing.fields)===JSON.stringify(fields),'This reference was already submitted. Reload for a new application.')
   return {id}
  }
  const recent=applications.filter(x=>x.source===q.ip&&now-x.at<600000)
  check(recent.length<20,'Please wait ten minutes before submitting again.')
  applications.save({id,at:now,source:q.ip,fields,track:route,status:'Pending'})
  return {id}
 }
 const site=table('Site')
 async function attachment(item){
  check(item&&item.file)
  const blob=await store.get("upload/"+item.file.id)
  check(blob,'The attachment is unavailable. Please contact your tutor.');return {bytes:blob,type:item.file.type}
 }
 if(a==='publicFile')return attachment(site.find(x=>x.id===d.id&&!x.hidden))
 if(a==='public')return {items:site.filter(x=>!x.hidden)}
 const sessions=table('Sessions')
 function sign(user){
  const old=sessions.find(x=>x.until<now)
  sessions.save({id:old?old.id:uuid(),token:q.next,user,until:now+28800000})
  return {signed:true}
 }
 if(a==='admin')return sign('admin')
 const users=table('Users')
 if(a==='signup'||a==='login'){
  const ip='attempts/'+q.ip
  const attempts=await store.get(ip,{type:'json'})
  const recent=(attempts||[]).filter(time=>now-time<600000)
  check(recent.length<30,'Try again in ten minutes.')
  await store.setJSON(ip,[...recent,now])
  const email=str(d.email,200)
  check(/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email),'Enter a valid email.')
  const existing=users.find(x=>x.email===email)
  if(a==='login'){
   check(existing&&existing.digest===q.digest,'Check your email and password.')
   return sign(existing.id)
  }
  check(!existing,'Email already registered. Sign in instead.')
  const user={id:uuid(),name:str(d.name,90),email,digest:q.digest,role:d.role==='tutor'?'tutor':'student',tracks:[],requested:track()}
  if(user.role==='student')redeem(user)
  users.save(user)
  return sign(user.id)
 }
 function redeem(user){
  const pins=table('Pins'),pin=pins.find(x=>x.id===q.pinHash&&x.track===track()&&!x.used&&!x.revoked)
  check(pin&&!user.tracks.includes(d.track),'Invalid, used or mismatched PIN, or already enrolled.')
  user.tracks.push(d.track)
  pin.used=user.id;pin.date=now;pins.save(pin)
 }
 const session=sessions.find(x=>x.token===q.token&&x.until>now)
 if(a==='logout'){
  if(session)sessions.save({...session,until:0,token:''})
  return {}
 }
 if(!session)return {expired:true}
 const admin=session.user==='admin'
 const me=admin?{id:'admin',name:'AICTI administrator',role:'admin',tracks:['AICTI','3MTT']}:users.find(x=>x.id===session.user)
 check(me)
 const staff=admin||me.role==='tutor',allowed=x=>me.tracks.includes(x.track)
 if(a==='redeem'&&!staff){redeem(me);users.save(me);return {}}
 if(a==='initialise'&&admin){
  check(!table('Lessons').length&&Array.isArray(d.units)&&d.units.length===70)
  d.units.forEach(x=>table('Lessons').save(x))
  return {}
 }

 if(a==='applications'&&admin){
  const pins=table('Pins')
  const list=applications.map(({source,...row})=>{
   const pin=pins.find(x=>x.application===row.id&&!x.revoked)
   return {...row,pinState:pin?(pin.used?'Activated':'Issued'):'',ref:pin?.ref}
  })
  return {applications:list}
 }
 if(['decide','applicationPin'].includes(a)){
  check(admin)
  const app=applications.find(x=>x.id===d.id)
  check(app,'Application not found.')
  const pins=table('Pins')
  check(!pins.some(x=>x.application===app.id&&!x.revoked),'A PIN has already been issued. Revoke the unused PIN first.')
  if(a==='decide'){
   check(['Approved','Declined','Pending'].includes(d.status))
   applications.save({...app,status:d.status,note:str(d.note,1200,0),reviewed:now})
   return {}
  }
  check(app.status==='Approved'&&app.track===track(),'Approve the application and use the matching programme.')
  pins.save({id:q.pinHash,ref:uuid(),application:app.id,track:app.track,created:now})
  return {}
 }
 if(a==='issue'&&admin){table('Pins').save({id:q.pinHash,ref:uuid(),track:track(),created:now});return {}}
 if(a==='revoke'&&admin){
  const pins=table('Pins'),p=pins.find(x=>x.ref===d.ref&&!x.used);check(p);p.revoked=true;pins.save(p);return {}
 }
 if(a==='access'&&admin){
  const u=users.find(x=>x.id===d.id&&x.role==='tutor');check(u)
  u.tracks=d.enable?[...new Set([...u.tracks,track()])]:u.tracks.filter(x=>x!==track())
  users.save(u);return {}
 }
 const lessons=table('Lessons')
 const l=lessons.find(x=>x.id===d.id&&allowed(x)&&!x.hidden)
 if(a==='file')return attachment(l)
 if(a==='save'&&admin){
  const rows=d.section?site:lessons
  const old=rows.find(x=>x.id===d.id)
  check(!d.id||old)
  const item={id:old?old.id:uuid(),title:str(d.title,200),text:str(d.text,16000,0),link:url(d.link),video:url(d.video),hidden:!!d.hidden,order:Math.min(9999,Math.max(0,Number(d.order)||0))}
  if(d.section)item.section=str(d.section,100)
  else {item.track=track();item.course=str(d.course,120);check(!old||old.track===item.track,'Create a new class to change programmes.')}
  if(d.bytes){
   check(['image/jpeg','image/png','image/webp','video/mp4','audio/mpeg','application/pdf'].includes(d.type)&&d.bytes.length<=4200000,'Choose a supported file under 3 MB.')
   const id=uuid()
   await store.set("upload/"+id,d.bytes)
   item.file={id,type:d.type}
  }else if(old&&old.file&&!d.clear)item.file=old.file
  rows.save(item);return {}
 }
 const work=table('Work')
 if(a==='submit'&&!staff){
  check(l)
  const old=work.find(x=>x.lesson===l.id&&x.user===me.id)
  check(!old||old.state!=='Passed','Already passed.')
  work.save({id:old?old.id:uuid(),lesson:l.id,user:me.id,track:l.track,state:'Submitted',score:null,text:str(d.text,3000),at:now,feedback:old?old.feedback||'':''})
  return {}
 }
 if(a==='review'&&staff){
  const w=work.find(x=>x.id===d.id&&allowed(x))
  check(w&&['Passed','Revise'].includes(d.state))
  const score=d.score==null||d.score===''?null:Number(d.score)
  check(score===null||Number.isInteger(score)&&score>=0&&score<=100,'Enter a whole number from 0 to 100.')
  work.save({...w,state:d.state,score,feedback:str(d.feedback,2000),by:me.name,reviewed:now});return {}
 }
 check(a==='dashboard')
 const profile=u=>({id:u.id,name:u.name,tracks:u.tracks.filter(t=>me.tracks.includes(t)),role:u.role,...(admin?{email:u.email,requested:u.requested}:{})})
 return {me:profile(me),people:staff?users.filter(x=>admin||x.role==='student'&&x.tracks.some(t=>me.tracks.includes(t))).map(profile):[],
 lessons:lessons.filter(x=>allowed(x)&&(admin||!x.hidden)),work:work.filter(x=>allowed(x)&&(staff||x.user===me.id)),
 ...(admin?{pending:applications.filter(x=>x.status==='Pending').length,items:site,pins:table('Pins').map(({id,...rest})=>rest)}:{})}
}
