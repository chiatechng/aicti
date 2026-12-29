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

function makeId(){const d=new Date();const date=d.toISOString().slice(0,10).replaceAll('-','');const rand=Math.random().toString(36).slice(2,7).toUpperCase();return `CACG-${date}-${rand}`}
appId.value=makeId();

function syncConditional(){
 const isICT=programme.value==='Anglican ICT Academy';
 ictFields.classList.toggle('hidden',!isICT);
 ictCategory.required=isICT;
 const under18=['Under 13','13–17'].includes(ageGroup.value);
 guardianName.required=under18; guardianPhone.required=under18;
}
programme.addEventListener('change',syncConditional);ageGroup.addEventListener('change',syncConditional);syncConditional();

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
   const netlify=await fetch('/',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:encode(data)});
   if(!netlify.ok) throw new Error('Registration service returned an error.');
   try{
     await fetch('/.netlify/functions/sync-to-sheet',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(Object.fromEntries(data.entries()))});
   }catch(_e){/* Netlify Forms remains source of truth if optional Sheet sync is unavailable. */}
   const id=appId.value;
   setMessage(`Registration received successfully. Your Application ID is ${id}. Please save it. Our registration team will contact you with the next official step.`,'ok');
   form.reset();appId.value=makeId();submittedAt.value='';syncConditional();updateProgress();
 }catch(err){
   setMessage('We could not submit your registration. Please check your internet connection and try again, or call 08135833973.','err');
 }finally{submitBtn.disabled=false;submitBtn.querySelector('span').textContent='Submit Registration'}
});

if('serviceWorker' in navigator){window.addEventListener('load',()=>navigator.serviceWorker.register('/sw.js').catch(()=>{}))}
