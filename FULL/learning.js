(()=>{
const $=s=>document.querySelector(s),desk=$('#desk'),panel=$('#panel'),adminPage=desk?.dataset.mode==='admin'
const esc=v=>String(v??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]))
const tracks=['AICTI','3MTT'], initial=location.search.includes('3MTT')?'3MTT':'AICTI'
const regions={graduation:'#graduation',films:'#films',header:'header',welcome:'.hero-copy',programmes:'#programmes',readiness:'#readiness',labs:'#labs',fees:'#fees .shell',registration:'.form-intro',footer:'footer .shell'}
let data,fields={},tab=adminPage?'Applications':'Classes',urls=[]
async function api(action,body={}){
 const res=await fetch('/.netlify/functions/lms',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...body,action})})
 const r=await res.json()
 if(!r.ok)throw Error(r.error||'Service unavailable.')
 if(r.expired){auth();throw Error('Please sign in again.')}
 return r
}
function status(s){if(!desk)return;$('#status').textContent=s;if(s)$('#status').scrollIntoView({block:'nearest'})}
const input=(name,label,v='',type='text',attr='required')=>`<label>${label}<input name="${name}" type="${type}" value="${esc(v)}" ${attr}></label>`
const area=(name,label,v='',attr='required')=>`<label>${label}<textarea name="${name}" ${attr}>${esc(v)}</textarea></label>`
const select=(name,label,options,v)=>`<label>${label}<select name="${name}">${options.map(o=>`<option value="${esc(o)}" ${v===o?'selected':''}>${esc(o)}</option>`).join('')}</select></label>`
const track=v=>select('track','Programme',tracks,v||initial)
const hidden=(k,v)=>`<input type="hidden" name="${k}" value="${esc(v)}">`
const form=(a,content,b)=>`<form data-action="${a}">${content}<button>${b}</button></form>`
const group=(title,body)=>`<details><summary>${esc(title)}</summary>${body}</details>`
const block=s=>`<div class="panel">${s}</div>`
const copy=s=>`<p class="copy">${esc(s)}</p>`
const date=t=>new Date(t).toLocaleString('en-NG')
function media(x,pub=false){
 let video=''
 try{
 const u=new URL(x.video)
 const id=u.hostname==='youtu.be'?u.pathname.slice(1):/^(www\.|m\.)?youtube\.com$/.test(u.hostname)?u.searchParams.get('v')||u.pathname.split('/').pop():''
 if(/^[\w-]{11}$/.test(id))video=`<iframe loading="lazy" title="Video class" allowfullscreen src="https://www.youtube-nocookie.com/embed/${id}"></iframe>`
 else if(u.protocol==='https:')video=`<video controls preload="none" src="${esc(x.video)}"></video>`
 }catch{}
 return `<div class="media">${video} ${x.link?`<a target="_blank" rel="noopener noreferrer" href="${esc(x.link)}">Open resource or join live class ↗</a>`:''}
 ${x.file?`<button data-file="${esc(x.id)}" data-scope="${pub?'publicFile':'file'}">Open ${esc(x.file.type.split('/').pop().toUpperCase())}</button>`:''}</div>`
}
async function loadFile(scope,id){
 const f=await api(scope,{id})
 const url=URL.createObjectURL(new Blob([Uint8Array.from(atob(f.bytes),c=>c.charCodeAt(0))],{type:f.type}))
 urls.push(url);return url
}
document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-file]');if(!b)return
 b.disabled=true
 try{
 const url=await loadFile(b.dataset.scope,b.dataset.file)
 const type=b.textContent.split(' ').pop()
 b.outerHTML=type==='MP4'?`<video controls src="${url}"></video>`:type==='MPEG'?`<audio controls src="${url}"></audio>`:type==='PDF'?`<a download="Academy.pdf" href="${url}">Download PDF</a>`:`<img alt="Course resource" src="${url}">`
 }catch{b.disabled=false;b.title='Retry';status('Could not open this file.')}
})
function indexFields(doc){
 const map={}
 for(const [name,selector] of Object.entries(regions)){
 const root=doc.querySelector(name==='welcome'?'.hero':selector)
 if(!root)continue
 const nodes=root.querySelectorAll('h1,h2,h3,p,span,strong,li,summary,a,img,button')
 ;[...nodes].forEach((el,i)=>{
 if(el.closest('[data-fixed]')||el.children.length||el.closest('form')||el.closest('.media'))return
 const text=el.alt||el.textContent.trim()
 if(text)map[name+'.'+i]={el,label:name+' · '+text.slice(0,78),text}
 })
 }
 return map
}
async function applySite(){
 const map=indexFields(document)
 try{
 const {items}=await api('public')
 for(const x of items.sort((a,b)=>a.order-b.order)){
 const f=map[x.section]
 if(f){
 const el=f.el
 if(el.tagName==='IMG'){
 if(x.file)loadFile('publicFile',x.id).then(url=>el.src=url).catch(()=>{})
 else if(x.link)el.src=x.link
 el.alt=x.text
 }else{
 el.textContent=x.text
 if(el.tagName==='A'&&x.link)el.href=x.link
 }
 }else if(regions[x.section]){
 $(regions[x.section])?.insertAdjacentHTML('beforeend',`<article class="notice shell"><h3>${esc(x.title)}</h3>${copy(x.text)}${media(x,true)}</article>`)
 }
 }
 document.querySelectorAll('.fees-grid strong').forEach((el,i)=>{
 const choices=[...document.querySelectorAll('#ict_category option')].slice(1)
 const choice=choices[i];if(choice)choice.textContent=choice.textContent.split(' (₦')[0]+' ('+el.textContent+')'
 })
 }catch{}
}
if(!desk){applySite();return}
function auth(){
 data=null
 const email=input('email','Email address','','email'),pw=input('password','Password','','password','required minlength="12" maxlength="128"')
 if(adminPage){panel.innerHTML=block(form('admin',pw,'Sign in as administrator'));return}
 panel.innerHTML=`<p>Regular AICTI and 3MTT readiness classes use separate PINs. Request the correct PIN from our registration team.</p><div class="lineup"><a href="tel:+2348135833973">Principal: 08135833973</a><a href="tel:+2348089187116">Julius: 0808 918 7116</a><a href="tel:+2349012382279">Paul: 0901 238 2279</a><a href="mailto:chiatechlibrary@gmail.com">chiatechlibrary@gmail.com</a></div><p> If you already have an account, sign in to add a programme.</p>
 <div class="columns">${block('<h2>Sign in</h2>'+form('login',email+pw,'Open dashboard'))}
 ${block('<h2>Create an account</h2>'+form('signup',select('role','Join as',['student','tutor'],location.search.includes('role=tutor')?'tutor':'student')+track()+input('name','Full name')+email+pw+'<small>Use 12 or more characters. Tutors need approval. Learners under 18 should register with a parent or guardian. Your tutor can view your name, progress and submissions.</small><div id="pin">'+input('pin','Student PIN','','password')+'</div>','Create account'))}</div>`
 $('[name=role]').onchange=e=>{$('#pin').hidden=$('#pin input').disabled=e.target.value==='tutor'}; document.querySelector('[name=role]').dispatchEvent(new Event('change'))
}
function score(person,course,lessons){
 const passed=lessons.filter(l=>data.work.some(w=>w.user===person.id&&w.lesson===l.id&&w.state==='Passed')).length
 return `<p>${esc(course)} · ${passed} of ${lessons.length} passed</p><progress aria-label="${esc(course)}" value="${passed}" max="${lessons.length}"></progress>`
}
function progress(p){
 const ls=data.lessons.filter(l=>!l.hidden&&p.tracks.includes(l.track))
 return [...new Set(ls.map(l=>l.track+' · '+l.course))].map(k=>score(p,k,ls.filter(l=>l.track+' · '+l.course===k))).join('')
}
function classes(){
 const student=data.me.role==='student'
 return data.me.tracks.map(t=>{
 const ls=data.lessons.filter(l=>l.track===t&&!l.hidden).sort((a,b)=>a.order-b.order)
 return '<h2>'+t+(t==='3MTT'?' readiness':' regular')+'</h2>'+[...new Set(ls.map(l=>l.course))].map(c=>{
 const units=ls.filter(l=>l.course===c)
 return group(c+' · '+units.length+' lessons',(student?score(data.me,c,units):'')+units.map(l=>{
 const w=data.work.find(w=>w.lesson===l.id&&w.user===data.me.id)
 return group(l.title+(w?' · '+w.state+(w.score!=null?' · '+w.score+'/100':''):''),media(l)+copy(l.text)+(w?block('Submitted '+date(w.at)+copy(w.text)+(w.feedback?copy(w.by+' · '+w.feedback):'')):'')+(student&&w?.state!=='Passed'?form('submit',hidden('id',l.id)+area('text','Your work or private portfolio link. Omit sensitive details.',w?.text,'required maxlength="3000"'),'Submit for review'):''))
 }).join(''))
 }).join('')
 }).join('')+(student&&data.me.tracks.length<2?block('<h2>Add a programme</h2>'+form('redeem',track(tracks.find(t=>!data.me.tracks.includes(t)))+input('pin','Unused PIN','','password'),'Activate programme')):'')
}
function monitor(){
 return '<h2>Learner progress</h2>'+data.people.filter(p=>p.role==='student').map(p=>group(p.name+' · '+p.tracks.join(', ')+(p.email?' · '+p.email:''),progress(p))).join('')+'<h2>Submissions</h2>'+(data.work.sort((a,b)=>b.at-a.at).map(w=>{
 const l=data.lessons.find(x=>x.id===w.lesson)
 if(!l)return ''
 return group(w.state+(w.score!=null?' · '+w.score+'/100':'')+' · '+data.people.find(p=>p.id===w.user)?.name+' · '+l.title,copy(date(w.at)+'\n'+w.text)+form('review',hidden('id',w.id)+select('state','Decision',['Revise','Passed'],w.state)+input('score','Mark out of 100 (optional)',w.score??'','number','min="0" max="100" step="1"')+area('feedback','Tutor feedback',w.feedback),'Save assessment'))
 }).join('')||'No submissions yet.')
}
function access(){
 return '<h2>Issue a single-use PIN</h2>'+block(form('issue',track(),'Generate PIN'))+'<h2>Tutor approval</h2>'+data.people.filter(p=>p.role==='tutor').map(p=>block(copy(p.name+' · '+p.email+' · requested '+p.requested)+tracks.map(t=>form('access',hidden('id',p.id)+hidden('track',t)+hidden('enable',p.tracks.includes(t)?'':'yes'),(p.tracks.includes(t)?'Remove ':'Approve ')+t)).join(''))).join('')+'<h2>PIN history</h2>'+data.pins.reverse().map(p=>block(copy(p.track+' · '+date(p.created)+' · '+p.ref.slice(0,8))+(p.used?copy('Activated by '+data.people.find(u=>u.id===p.used)?.name):p.revoked?'Revoked':form('revoke',hidden('ref',p.ref),'Revoke unused PIN')))).join('')
}
function editor(x={},pub=false){
 const f=fields[x.section]
 return form('save',hidden('id',x.id)+(pub?(f?hidden('section',x.section)+hidden('title',f.label):select('section','Public section',Object.keys(regions),x.section)):track(x.track)+input('course','Course name',x.course))+(f?'':input('title','Title',x.title)+input('order','Display order',x.order||0,'number'))+
 area('text',f?'Replacement text or image description':'Content',x.text??f?.text,f?'required':'maxlength="16000"')+
 input('link','Resource, meeting or image URL',x.link,'url','')+(!f?input('video','YouTube or direct MP4 URL',x.video,'url',''):'')+
 (!f||f.el.tagName==='IMG'?input('upload','Upload up to 3 MB · '+(pub?'public':'class only'),'','file',f?'accept="image/jpeg,image/png,image/webp"':'accept="image/jpeg,image/png,image/webp,application/pdf,video/mp4,audio/mpeg"'):'')+
 (x.file?input('clear','Remove existing attachment','','checkbox',''):'')+input('hidden',f?'Restore original':'Hide from learners and visitors','','checkbox',x.hidden?'checked':''),'Save changes')
}
function editSite(){
 return '<h2>Website sections</h2><p>Select a field to replace text, a link or an image. Public notices support video and attachments. Only publish approved material.</p>'+select('field','Page field',['Choose a field',...Object.keys(fields).map(k=>k+' | '+fields[k].label)])+'<div id="edit"></div>'+group('Add public notice',editor({},true))+data.items.filter(x=>!fields[x.section]).map(x=>group(x.section+' · '+x.title+(x.hidden?' · hidden':''),editor(x,true))).join('')
}
let filterBy='All',searchTerm=''
function admissions(){
 const apps=data.applications||[]
 const rows=apps.slice().sort((a,b)=>b.at-a.at).map(row=>{
  const f=row.fields
  const info=Object.entries(f).map(([key,value])=>'<dt>'+esc(key.replaceAll('_',' '))+'</dt><dd>'+esc(value)+'</dd>').join('')
  const decision=form('decide',hidden('id',row.id)+select('status','Review decision',['Pending','Approved','Declined'],row.status)+area('note','Internal review note',row.note||'','maxlength="1200"'),'Save decision')
  const issue=form('applicationPin',hidden('id',row.id)+hidden('track',row.track),'Generate '+row.track+' PIN')
  const pin=row.pinState?copy('PIN '+row.pinState.toLowerCase()+' · '+row.ref.slice(0,8))+(row.pinState==='Issued'?form('revoke',hidden('ref',row.ref),'Revoke unused PIN'):''):decision+(row.status==='Approved'?issue:'')
  return '<div data-case="'+row.status+'" data-find="'+esc([f.full_name,f.phone,f.email,row.id,f.programme,row.track].join(' ').toLowerCase())+'">'+group([row.pinState||row.status,row.track,f.full_name,row.id].join(' · '),copy('Received '+date(row.at)+(row.reviewed?' · Reviewed '+date(row.reviewed):''))+'<dl class="application-fields">'+info+'</dl>'+copy('Classroom access · '+row.track)+(row.pinState&&row.note?copy(row.note):'')+pin)+'</div>'
 }).join('')
 return '<h2>Registration applications</h2>'+copy(data.pending+' pending · '+apps.length+' total. Confirm the applicant and programme before issuing a PIN. Share it privately. A group enquiry needs a separate PIN per learner.')+'<div class="columns">'+input('lookup','Find by name, phone, email, programme or ID',searchTerm,'search','')+select('caseFilter','Decision',['All','Pending','Approved','Declined'],filterBy)+'</div><p id="caseCount" role="status"></p>'+rows
}
function filterApplications(){
 searchTerm=$('[name=lookup]').value
 filterBy=$('[name=caseFilter]').value
 let count=0
 for(const el of panel.querySelectorAll('[data-case]')){
  el.hidden=!(filterBy==='All'||filterBy===el.dataset.case)||!el.dataset.find.includes(searchTerm.toLowerCase().trim())
  if(!el.hidden)count++
 }
 $('#caseCount').textContent=count?count+' matching applications':'No matching applications.'
}
function render(){
 const me=data.me
 const views=me.role==='admin'?{Applications:admissions,Classes:classes}:{Classes:classes}
 if(me.role!=='student')views.Progress=monitor
 if(me.role==='admin')Object.assign(views,{'PINs & tutors':access,'Lesson editor':()=>group('Add a lesson or video class',editor())+data.lessons.map(l=>group(l.track+' · '+l.course+' · '+l.title+(l.hidden?' · hidden':''),editor(l))).join(''),Website:editSite})
 if(!views[tab])tab='Classes'
 panel.innerHTML=`<h2>${esc(me.name)} · ${me.role}</h2><div class="lineup">${Object.keys(views).map(k=>`<button class="${tab===k?'':'minor'}" data-tab="${esc(k)}">${esc(k)}</button>`).join('')}<button class="minor" id="refresh">Refresh</button><button id="logout">Sign out</button></div>`+(me.tracks.length?views[tab]():'<p>Your tutor request is awaiting approval. Refresh after approval.</p>')
 if($('[name=lookup]')){
  $('[name=lookup]').oninput=filterApplications
  $('[name=caseFilter]').onchange=filterApplications
  filterApplications()
 }
 if($('[name=field]'))$('[name=field]').onchange=e=>{
 const key=e.target.value.split(' | ')[0]
 $('#edit').innerHTML=fields[key]?block(editor(data.items.find(x=>x.section===key)||{section:key},true)):''
 }
}
async function refresh(){
 data=await api('dashboard')
 if(adminPage&&data.me.role==='admin')data.applications=(await api('applications')).applications
 if(adminPage!==(data.me.role==='admin')){auth();return}
 if(adminPage&&!Object.keys(fields).length)fields=indexFields(new DOMParser().parseFromString(await(await fetch('/')).text(),'text/html'))
 render()
}
panel.onclick=async e=>{
 try{
 if(e.target.dataset.tab){tab=e.target.dataset.tab;status('');render()}
 if(e.target.id==='refresh'){status('');await refresh()}
 if(e.target.id==='logout'){await api('logout');urls.forEach(u=>URL.revokeObjectURL(u));urls=[];status('');auth()}
 }catch(err){status(err.message)}
}
panel.onsubmit=async e=>{
 e.preventDefault()
 const f=e.target,b=f.querySelector('button'),d=Object.fromEntries(new FormData(f)),a=f.dataset.action
 const file=d.upload;delete d.upload;b.disabled=true;status('Saving…')
 try{
 if(file?.size){
 if(file.size>3100000)throw Error('Use a file up to 3 MB or paste a hosted video link.')
 d.type=file.type;d.bytes=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result.split(',')[1]);r.onerror=reject;r.readAsDataURL(file)})
 }
 const result=await api(a,d)
 const msg=result.pin?'Copy now. This PIN is shown once. '+result.pin:result.signed?'':'Saved successfully.'
 status(msg)
 try{await refresh()}catch{status(msg+' Refresh to load your dashboard.')}
 }catch(err){status(err.message||'Please retry.')}finally{b.disabled=false}
}
auth()
panel.inert=true
refresh().catch(e=>status(e.message==='Please sign in again.'?'':e.message)).finally(()=>panel.inert=false)
})()
