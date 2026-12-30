const form=document.getElementById('registrationForm');
const programme=document.getElementById('programme');
const ictFields=document.getElementById('ictFields');
const ictCategory=document.getElementById('ict_category');
const ageGroup=document.getElementById('age_group');
const guardianName=document.getElementById('guardian_name');
const guardianPhone=document.getElementById('guardian_phone');
const progressBar=document.getElementById('progressBar');
const msg=document.getElementById('formMessage');
const submitBtn=document.getElementById('submitBtn');
const appId=document.getElementById('application_id');
const submittedAt=document.getElementById('submitted_at');

function makeId(){const date=new Date().toISOString().slice(0,10).replaceAll('-','');const rand=Array.from(crypto.getRandomValues(new Uint8Array(8)),n=>n.toString(16).padStart(2,'0')).join('').toUpperCase();return `CACG-${date}-${rand}`}
appId.value=makeId();

const fields=form.elements
fields.applicant.required=fields.admission.required=true
function section(id,active){
 const box=document.getElementById(id)
 box.hidden=!active
 box.classList.toggle('hidden',!active)
 for(const el of box.querySelectorAll('select,input')){
  el.required=active
  el.disabled=!active
 }
}
function syncConditional(){
 const ready=programme.value==='3MTT'
 const regular=programme.value==='Anglican ICT Institute'
 const minor=['Under 13','13–17'].includes(ageGroup.value)
 section('ictFields',regular)
 section('readyInfo',ready)
 section('examInfo',!!programme.value&&!ready&&!regular)
 section('guardianFieldset',minor)
 section('groupInfo',fields.admission.value==='Group training enquiry'||fields.applicant.value==='Organisation or group representative')
 fields.email.required=ready||fields.mode.value==='Online / Remote'
 document.querySelector('label[for=email]').textContent=fields.email.required?'Email *':'Email'
 for(const el of [fields.phone,fields.whatsapp,guardianPhone]){
   const n=el.value.replace(/[ ()-]/g,'')
   el.setCustomValidity(n&&!/^\+?\d{7,15}$/.test(n)?'Enter a phone number with 7 to 15 digits.':'')
 }
}
form.addEventListener('change',syncConditional)
form.addEventListener('input',syncConditional)
document.querySelectorAll('[data-choose]').forEach(a=>a.onclick=()=>{
 programme.selectedIndex=Number(a.dataset.choose)
 programme.dispatchEvent(new Event('change',{bubbles:true}))
})
document.querySelectorAll('.reels video').forEach(v=>v.addEventListener('play',()=>{
 for(const film of document.querySelectorAll('.reels video'))if(film!==v)film.pause()
}))
syncConditional()

function updateProgress(){const required=[...form.querySelectorAll('[required]')];const done=required.filter(el=>el.type==='checkbox'?el.checked:String(el.value).trim()).length;progressBar.style.width=`${Math.max(8,Math.round(done/required.length*100))}%`}
form.addEventListener('input',updateProgress);form.addEventListener('change',updateProgress);updateProgress();

function encode(data){return new URLSearchParams([...data.entries()]).toString()}
function setMessage(text,type){msg.textContent=text;msg.className=`form-message show ${type}`;msg.scrollIntoView({behavior:'smooth',block:'nearest'})}

form.addEventListener('submit',async(e)=>{
 e.preventDefault(); syncConditional();
 if(!form.checkValidity()){form.reportValidity();setMessage('Please complete all required fields before submitting.','err');return}
 submittedAt.value=new Date().toISOString();
 submitBtn.disabled=true;submitBtn.querySelector('span').textContent='Submitting…';
 try{
   const data=new FormData(form);
   const receipt=await fetch('/.netlify/functions/lms',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'apply',fields:Object.fromEntries(data)})}).then(r=>r.json())
   if(!receipt.ok||receipt.id!==appId.value){
     setMessage(receipt.error||'Please check your application and try again.','err')
     return
   }
   try{
   const netlify=await fetch('/',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:encode(data)});
   if(!netlify.ok) throw new Error('Registration service returned an error.');
   }catch{
     setMessage('Your application '+receipt.id+' is saved for review. The email notification could not be submitted. Please retry with these details or contact admissions.','err')
     return
   }
   try{
     await fetch('/.netlify/functions/sync-to-sheet',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(Object.fromEntries(data.entries()))});
   }catch(_e){/* Netlify Forms remains source of truth if optional Sheet sync is unavailable. */}
   const id=appId.value;
   setMessage(`Registration received successfully. Your Application ID is ${id}. Please save it. Our registration team will contact you with the next official step.`,'ok');
   form.reset();appId.value=makeId();submittedAt.value='';syncConditional();updateProgress();
 }catch(err){
   setMessage('We could not submit your registration. Please check your internet connection and try again, or contact the Principal (08135833973), Julius (0808 918 7116) or Paul (0901 238 2279).','err');
 }finally{submitBtn.disabled=false;submitBtn.querySelector('span').textContent='Submit application'}
});

if('serviceWorker' in navigator){window.addEventListener('load',()=>navigator.serviceWorker.register('/sw.js').catch(()=>{}))}
