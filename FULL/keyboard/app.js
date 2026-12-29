'use strict';

const $ = (s, root=document) => root.querySelector(s);
const $$ = (s, root=document) => [...root.querySelectorAll(s)];
const STORAGE_KEY = 'aia_keyboard_challenge_v1';

const state = Object.assign({
  name:'', xp:0, bestWpm:0, bestAccuracy:0, streak:0,
  completedDays:[], drillMode:'finger', target:'', startTime:null,
  errors:0, keystrokes:0, sound:true
}, JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}'));

const days = [
  {day:1,title:'Know Your Keyboard',desc:'Explore keyboard zones, names and functions. Learn posture, home-row position, F/J guide bumps and correct hand placement.',tasks:['Keyboard anatomy','Special keys','Key-function quiz','Home-row setup']},
  {day:2,title:'Home Row Control',desc:'Train A S D F and J K L ; using correct fingers. Build rhythm without looking down.',tasks:['ASDF JKL;','Finger isolation','Accuracy drill','Key Hunter']},
  {day:3,title:'Top Row Reach',desc:'Add Q W E R T and Y U I O P. Learn reach-and-return technique while keeping wrists relaxed.',tasks:['QWERTY row','Reach & return','Short words','Word Sprint']},
  {day:4,title:'Bottom Row & Shift',desc:'Add Z X C V B N M , . / and practise Shift, capitals and punctuation.',tasks:['ZXCV row','BNM,.','Shift pairs','Capitalisation']},
  {day:5,title:'Numbers, Symbols & Editing',desc:'Master number row, common symbols, Backspace, Delete, Enter, Tab, navigation and practical editing.',tasks:['0–9','Symbols','Editing keys','Navigation keys']},
  {day:6,title:'Digital Productivity',desc:'Use shortcuts, sentences, filenames, form entry and realistic school/work typing tasks.',tasks:['Ctrl+C/V/X/Z','Ctrl+S','Sentence drills','Real tasks']},
  {day:7,title:'Mega Challenge & Certification',desc:'Complete accuracy, speed, key knowledge and practical typing checkpoints, then generate a supervised certificate.',tasks:['Key quiz','60-sec test','Practical task','Certificate']}
];

const keyInfo = {
  Escape:{name:'Escape (Esc)',category:'SYSTEM KEY',fn:'Cancels or closes a menu, dialog or current operation in many programs.',finger:'Left little finger',use:'Cancel/exit temporary actions',tip:'Press once; do not repeatedly tap unless needed.'},
  Tab:{name:'Tab',category:'EDITING / NAVIGATION',fn:'Moves the cursor to the next tab stop or the next field in a form.',finger:'Left little finger',use:'Indent text and move between fields',tip:'Use Shift+Tab to move backward through fields.'},
  CapsLock:{name:'Caps Lock',category:'MODIFIER / LOCK KEY',fn:'Locks alphabetic letters in uppercase until turned off.',finger:'Left little finger',use:'Short uppercase sequences',tip:'Use Shift for one capital letter; avoid leaving Caps Lock on accidentally.'},
  Shift:{name:'Shift',category:'MODIFIER KEY',fn:'Hold with another key to type uppercase letters or the upper symbol shown on a key.',finger:'Opposite little finger',use:'Capitals and symbols',tip:'Use the Shift key on the opposite hand from the letter you are typing.'},
  Control:{name:'Ctrl',category:'MODIFIER KEY',fn:'Works with other keys to perform shortcuts such as Ctrl+C, Ctrl+V and Ctrl+S.',finger:'Little finger',use:'Keyboard shortcuts',tip:'Press Ctrl first, then the partner key; release both.'},
  Alt:{name:'Alt',category:'MODIFIER KEY',fn:'Works with other keys to access alternate commands, menus and shortcuts.',finger:'Thumb or little finger depending on technique',use:'Alternative shortcuts and menus',tip:'Use only the required Alt key for the shortcut.'},
  Meta:{name:'Windows key',category:'SYSTEM / MODIFIER KEY',fn:'Opens the Start menu and works with shortcuts such as Win+E for File Explorer.',finger:'Thumb or little finger',use:'Windows shortcuts',tip:'Try Win+E, Win+D and Win+L in a supervised lab.'},
  ' ':{name:'Spacebar',category:'TYPING KEY',fn:'Inserts a space between words or items.',finger:'Either thumb',use:'Separating words',tip:'Use a thumb; do not strike it with a finger from the letter rows.'},
  Enter:{name:'Enter',category:'EDITING / CONFIRM KEY',fn:'Starts a new paragraph/line or confirms a command, form or dialog.',finger:'Right little finger',use:'New lines and confirmations',tip:'In Word, press once for a normal new paragraph.'},
  Backspace:{name:'Backspace',category:'EDITING KEY',fn:'Deletes the character to the left of the insertion point.',finger:'Right little finger',use:'Correcting typing errors',tip:'Correct errors calmly; do not hold Backspace too long.'},
  Delete:{name:'Delete',category:'EDITING KEY',fn:'Deletes the selected item or character to the right of the cursor.',finger:'Right hand reach',use:'Removing text/files/items',tip:'In File Explorer, confirm what you selected before deleting.'},
  ArrowUp:{name:'Up Arrow',category:'NAVIGATION KEY',fn:'Moves the cursor or selection upward.',finger:'Right hand',use:'Navigate text, menus and lists',tip:'Use arrows for precise movement without reaching for the mouse.'},
  ArrowDown:{name:'Down Arrow',category:'NAVIGATION KEY',fn:'Moves the cursor or selection downward.',finger:'Right hand',use:'Navigate text, menus and lists',tip:'Useful for menus and moving line by line.'},
  ArrowLeft:{name:'Left Arrow',category:'NAVIGATION KEY',fn:'Moves the cursor one position to the left.',finger:'Right hand',use:'Precise cursor movement',tip:'Combine with Ctrl in many apps to move by words.'},
  ArrowRight:{name:'Right Arrow',category:'NAVIGATION KEY',fn:'Moves the cursor one position to the right.',finger:'Right hand',use:'Precise cursor movement',tip:'Combine with Shift to extend a selection in many apps.'}
};

const fingerMap = {
  '`':'Left little finger','1':'Left little finger','q':'Left little finger','a':'Left little finger','z':'Left little finger',
  '2':'Left ring finger','w':'Left ring finger','s':'Left ring finger','x':'Left ring finger',
  '3':'Left middle finger','e':'Left middle finger','d':'Left middle finger','c':'Left middle finger',
  '4':'Left index finger','5':'Left index finger','r':'Left index finger','t':'Left index finger','f':'Left index finger','g':'Left index finger','v':'Left index finger','b':'Left index finger',
  '6':'Right index finger','7':'Right index finger','y':'Right index finger','u':'Right index finger','h':'Right index finger','j':'Right index finger','n':'Right index finger','m':'Right index finger',
  '8':'Right middle finger','i':'Right middle finger','k':'Right middle finger',',':'Right middle finger',
  '9':'Right ring finger','o':'Right ring finger','l':'Right ring finger','.':'Right ring finger',
  '0':'Right little finger','-':'Right little finger','=':'Right little finger','p':'Right little finger',';':'Right little finger',"'":'Right little finger','/':'Right little finger','[':'Right little finger',']':'Right little finger','\\':'Right little finger'
};

const fingerClass = (finger='') => {
  const f = finger.toLowerCase();
  if(f.includes('left little')) return 'left-pinky';
  if(f.includes('left ring')) return 'left-ring';
  if(f.includes('left middle')) return 'left-middle';
  if(f.includes('left index')) return 'left-index';
  if(f.includes('right index')) return 'right-index';
  if(f.includes('right middle')) return 'right-middle';
  if(f.includes('right ring')) return 'right-ring';
  if(f.includes('right little')) return 'right-pinky';
  return '';
};

const keyboardRows = [
  [
    ['Escape','Esc','wide-125'],['F1','F1'],['F2','F2'],['F3','F3'],['F4','F4'],['F5','F5'],['F6','F6'],['F7','F7'],['F8','F8'],['F9','F9'],['F10','F10'],['F11','F11'],['F12','F12'],['Delete','Del','wide-125']
  ],
  [['`','` ~'],['1','1 !'],['2','2 @'],['3','3 #'],['4','4 $'],['5','5 %'],['6','6 ^'],['7','7 &'],['8','8 *'],['9','9 ('],['0','0 )'],['-','- _'],['=','= +'],['Backspace','Backspace','wide-2']],
  [['Tab','Tab','wide-15'],['q','Q'],['w','W'],['e','E'],['r','R'],['t','T'],['y','Y'],['u','U'],['i','I'],['o','O'],['p','P'],['[','[ {'],[']','] }'],['\\','\\ |','wide-15']],
  [['CapsLock','Caps Lock','wide-175'],['a','A'],['s','S'],['d','D'],['f','F'],['g','G'],['h','H'],['j','J'],['k','K'],['l','L'],[';','; :'],["'","' \""],['Enter','Enter','wide-225']],
  [['Shift','Shift','wide-225'],['z','Z'],['x','X'],['c','C'],['v','V'],['b','B'],['n','N'],['m','M'],[',',', <'],['.','. >'],['/','/ ?'],['Shift','Shift','wide-225']],
  [['Control','Ctrl','wide-125'],['Meta','Win','wide-125'],['Alt','Alt','wide-125'],[' ','Space','space'],['Alt','Alt','wide-125'],['ArrowLeft','←'],['ArrowUp','↑'],['ArrowDown','↓'],['ArrowRight','→']]
];

const wordBank = ['faith','skill','learn','create','digital','school','future','keyboard','practice','focus','service','student','computer','typing','accuracy','science','technology','project','knowledge','excel','document','internet','coding','data','design','research','secure','career','impact','growth'];
const sentenceBank = [
  'Digital skills grow through careful practice and correct technique.',
  'I place my fingers on the home row and keep my eyes on the screen.',
  'Accuracy comes before speed when I learn touch typing.',
  'I save my work regularly and use clear file names.',
  'Technology becomes useful when I apply it to real problems.',
  'Faith, knowledge, discipline and service guide purposeful learning.'
];

function saveState(){ localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); updateDashboard(); }
function toast(msg){ const t=$('#toast'); t.textContent=msg; t.classList.add('show'); clearTimeout(toast.t); toast.t=setTimeout(()=>t.classList.remove('show'),2200); }

function showScreen(id){
  $$('.screen').forEach(s=>s.classList.toggle('active-screen',s.id===id));
  $$('.nav-btn').forEach(b=>b.classList.toggle('active',b.dataset.screen===id));
  window.scrollTo({top:0,behavior:'smooth'});
  if(id==='certificate') updateCertificateEligibility();
}
$$('.nav-btn').forEach(b=>b.addEventListener('click',()=>showScreen(b.dataset.screen)));
$$('[data-go]').forEach(b=>b.addEventListener('click',()=>showScreen(b.dataset.go)));

function renderDays(){
  $('#dayCards').innerHTML=days.map(d=>`<article class="day-card ${state.completedDays.includes(d.day)?'done':''}"><div class="day-number">DAY ${d.day}</div><h3>${d.title}</h3><p>${d.desc}</p><span class="day-check">${state.completedDays.includes(d.day)?'✓':'○'}</span></article>`).join('');
  $('#challengeTimeline').innerHTML=days.map(d=>`<article class="timeline-item"><div class="timeline-day"><small>DAY</small><strong>${d.day}</strong></div><div class="timeline-copy"><h3>${d.title}</h3><p>${d.desc}</p><div class="timeline-tasks">${d.tasks.map(t=>`<span>${t}</span>`).join('')}</div></div><button class="complete-day ${state.completedDays.includes(d.day)?'done':''}" data-day="${d.day}">${state.completedDays.includes(d.day)?'✓ Completed':'Mark Complete'}</button></article>`).join('');
  $$('.complete-day').forEach(btn=>btn.addEventListener('click',()=>{
    const d=+btn.dataset.day; const i=state.completedDays.indexOf(d);
    if(i>=0) state.completedDays.splice(i,1); else {state.completedDays.push(d); state.xp+=100;}
    state.completedDays.sort((a,b)=>a-b); saveState(); renderDays(); toast(i>=0?'Day reopened':'Day completed +100 XP');
  }));
}

function updateDashboard(){
  $('#studentName').value=state.name||'';
  $('#learnerDisplay').textContent=state.name || 'Beginner Keyboard Explorer';
  const p=Math.round((state.completedDays.length/7)*100);
  $('#progressText').textContent=p+'%'; $('#progressFill').style.width=p+'%';
  $('#bestWpm').textContent=state.bestWpm||0; $('#bestAccuracy').textContent=(state.bestAccuracy||0)+'%'; $('#xpValue').textContent=state.xp||0;
  state.streak=state.completedDays.length; $('#streakValue').textContent=state.streak;
  $('#levelNum').textContent=Math.max(1,Math.floor((state.xp||0)/300)+1);
}
$('#saveNameBtn').addEventListener('click',()=>{ state.name=$('#studentName').value.trim(); saveState(); toast('Learner name saved'); });

function renderKeyboard(){
  $('#keyboard').innerHTML='';
  keyboardRows.forEach(row=>{
    const rowEl=document.createElement('div'); rowEl.className='key-row';
    row.forEach(([code,label,width=''])=>{
      const key=document.createElement('button'); key.type='button'; key.className=`key ${width} ${fingerClass(fingerMap[String(code).toLowerCase()]||keyInfo[code]?.finger||'')}`;
      key.dataset.key=code; key.innerHTML=`<span>${label}</span>${['f','j'].includes(code)?'<small>HOME</small>':''}`; key.addEventListener('click',()=>inspectKey(code,label)); rowEl.appendChild(key);
    });
    $('#keyboard').appendChild(rowEl);
  });
}

function inferKeyInfo(code,label){
  if(keyInfo[code]) return keyInfo[code];
  const low=String(code).toLowerCase();
  if(/^[a-z]$/.test(low)) return {name:`${low.toUpperCase()} key`,category:'LETTER KEY',fn:`Types the letter ${low.toUpperCase()}. With Shift, it types uppercase ${low.toUpperCase()}.`,finger:fingerMap[low]||'Assigned touch-typing finger',use:'Entering words and text',tip:'Reach from the home row and return immediately.'};
  if(/^[0-9]$/.test(code)) return {name:`${code} key`,category:'NUMBER / SYMBOL KEY',fn:`Types ${code}. With Shift, it types the symbol shown above the number on your keyboard layout.`,finger:fingerMap[code]||'Assigned touch-typing finger',use:'Numbers and symbols',tip:'Keep hands anchored; reach upward from the home row.'};
  if(/^F\d+$/.test(code)) return {name:code,category:'FUNCTION KEY',fn:`A function key. Its action depends on the program. ${code==='F1'?'F1 commonly opens Help.':''}`,finger:'Reach with an appropriate finger',use:'Program-specific commands',tip:'Check the application command before using function keys.'};
  return {name:label||code,category:'SPECIAL / SYMBOL KEY',fn:`Types or activates ${label||code}, depending on the current program and modifier keys.`,finger:fingerMap[low]||'Right little finger / nearest assigned finger',use:'Text, punctuation or command input',tip:'Use the assigned finger and return to home row.'};
}
function inspectKey(code,label=code){
  const info=inferKeyInfo(code,label); $('#inspectorKey').textContent=label==='Space'?'␠':label; $('#inspectorCategory').textContent=info.category; $('#inspectorName').textContent=info.name; $('#inspectorFunction').textContent=info.fn; $('#inspectorFinger').textContent=info.finger; $('#inspectorUse').textContent=info.use; $('#inspectorTip').textContent=info.tip; $('#lastKeyChip').textContent=`Last key: ${info.name}`;
  $$('.key').forEach(k=>k.classList.toggle('pressed',k.dataset.key===code)); setTimeout(()=>$$('.key.pressed').forEach(k=>k.classList.remove('pressed')),180);
}
window.addEventListener('keydown',e=>{
  if(document.activeElement && ['INPUT','TEXTAREA','SELECT'].includes(document.activeElement.tagName) && !$('#typingInput').matches(':focus')) return;
  inspectKey(e.key, e.key===' '?'Space':e.key); handleGameKey(e.key);
});

let quizAnswer='';
$('#keyQuizBtn').addEventListener('click',()=>{
  const options=['Enter','Backspace','Tab','Shift','Control','Escape',' ']; quizAnswer=options[Math.floor(Math.random()*options.length)]; const inf=inferKeyInfo(quizAnswer,quizAnswer===' '?'Space':quizAnswer); const box=$('#keyQuiz'); box.hidden=false; box.innerHTML=`<strong>Find this key:</strong><br>${inf.fn}<br><small>Press the correct physical key now.</small>`; box.dataset.awaiting='1';
});
window.addEventListener('keydown',e=>{
  const box=$('#keyQuiz'); if(!box || box.hidden || box.dataset.awaiting!=='1') return;
  if(e.key===quizAnswer){box.innerHTML='✅ Correct! Great key recognition.'; box.dataset.awaiting='0'; state.xp+=15; saveState();} else {box.innerHTML='❌ Not yet. Read the function and try again.';}
});

let drillTimer=null, speedTimer=null;
function buildTarget(mode=state.drillMode){
  const focus=$('#drillFocus').value, diff=$('#difficulty').value;
  const sets={home:'asdf jkl;',top:'qwerty uiop',bottom:'zxcv bnm,.',left:'qwert asdfg zxcvb',right:'yuiop hjkl; nm,.',numbers:'12345 67890',mixed:'asdf jkl; qwer uiop zxcv bnm,.'};
  let text='';
  if(mode==='finger'){
    const chars=sets[focus].replace(/ /g,''); const count=diff==='easy'?42:diff==='normal'?70:100;
    for(let i=0;i<count;i++){ if(i&&i%7===0) text+=' '; text+=chars[Math.floor(Math.random()*chars.length)]; }
  } else if(mode==='words'){
    const count=diff==='easy'?10:diff==='normal'?18:28; text=Array.from({length:count},()=>wordBank[Math.floor(Math.random()*wordBank.length)]).join(' ');
  } else if(mode==='sentence'){
    const count=diff==='easy'?2:diff==='normal'?3:5; text=Array.from({length:count},()=>sentenceBank[Math.floor(Math.random()*sentenceBank.length)]).join(' ');
  } else {
    text=Array.from({length:18},()=>sentenceBank[Math.floor(Math.random()*sentenceBank.length)]).join(' ');
  }
  return text;
}
function renderTarget(input=''){
  const t=state.target; let html='';
  for(let i=0;i<t.length;i++){
    const cls=i<input.length?(input[i]===t[i]?'correct':'wrong'):i===input.length?'current':'';
    html+=`<span class="${cls}">${escapeHtml(t[i])}</span>`;
  }
  $('#targetText').innerHTML=html;
}
function safeChar(ch){ if(ch===' ') return ' '; return ({'&':'&amp;','<':'&lt;','>':'&gt;'}[ch]||ch); }
renderTarget = function(input=''){
  const t=state.target; let html='';
  for(let i=0;i<t.length;i++){
    const cls=i<input.length?(input[i]===t[i]?'correct':'wrong'):i===input.length?'current':'';
    html+=`<span class="${cls}">${safeChar(t[i])}</span>`;
  }
  $('#targetText').innerHTML=html;
};
function resetDrill(){
  clearInterval(drillTimer); clearInterval(speedTimer); state.startTime=null; state.errors=0; state.keystrokes=0; $('#typingInput').value=''; $('#metricWpm').textContent='0'; $('#metricAccuracy').textContent='100%'; $('#metricErrors').textContent='0'; $('#metricTime').textContent='0:00'; $('#typingFeedback').textContent='Start slowly. Correct technique matters more than speed.'; state.target=buildTarget(); renderTarget(); updateFingerCoach(state.target[0]);
}
function startClock(){
  if(state.startTime) return; state.startTime=Date.now();
  drillTimer=setInterval(()=>updateTypingMetrics(),250);
  if(state.drillMode==='speed') speedTimer=setTimeout(()=>finishDrill(true),60000);
}
function updateTypingMetrics(){
  const input=$('#typingInput').value, elapsed=Math.max(1,(Date.now()-(state.startTime||Date.now()))/1000), mins=elapsed/60;
  let correct=0, errors=0; for(let i=0;i<input.length;i++){ if(input[i]===state.target[i]) correct++; else errors++; }
  const wpm=Math.max(0,Math.round((correct/5)/mins)); const accuracy=input.length?Math.round((correct/input.length)*100):100;
  $('#metricWpm').textContent=wpm; $('#metricAccuracy').textContent=accuracy+'%'; $('#metricErrors').textContent=errors; $('#metricTime').textContent=`${Math.floor(elapsed/60)}:${String(Math.floor(elapsed%60)).padStart(2,'0')}`;
  state.errors=errors; state.keystrokes=input.length; updateFingerCoach(state.target[input.length]||'');
  return {wpm,accuracy,errors};
}
$('#typingInput').addEventListener('input',()=>{
  startClock(); const input=$('#typingInput').value; renderTarget(input); updateTypingMetrics(); if(state.sound) beep(160+Math.random()*30,.018,.02); if(input.length>=state.target.length && state.drillMode!=='speed') finishDrill();
});
function finishDrill(fromTimer=false){
  if(!state.startTime) return toast('Type something first.'); clearInterval(drillTimer); clearTimeout(speedTimer); const m=updateTypingMetrics(); state.bestWpm=Math.max(state.bestWpm||0,m.wpm); state.bestAccuracy=Math.max(state.bestAccuracy||0,m.accuracy); const gain=Math.max(10,Math.round(m.accuracy/5 + Math.min(m.wpm,60)/3)); state.xp+=gain; saveState(); $('#typingFeedback').textContent=`Score: ${m.wpm} WPM · ${m.accuracy}% accuracy · +${gain} XP${fromTimer?' · 60-second test complete!':''}`; toast('Drill scored and saved');
}
$('#completeDrillBtn').addEventListener('click',()=>finishDrill()); $('#newDrillBtn').addEventListener('click',resetDrill); $('#resetDrillBtn').addEventListener('click',resetDrill); $('#soundToggle').addEventListener('change',e=>{state.sound=e.target.checked;saveState()});
$$('.practice-tab').forEach(b=>b.addEventListener('click',()=>{$$('.practice-tab').forEach(x=>x.classList.remove('active'));b.classList.add('active');state.drillMode=b.dataset.mode;resetDrill()}));
function updateFingerCoach(ch){ if(!ch){$('#coachFinger').textContent='Drill complete';$('#coachMessage').textContent='Finish and score your attempt.';return;} const finger=ch===' '?'Thumb':fingerMap[ch.toLowerCase()]||'Nearest assigned finger'; $('#coachFinger').textContent=finger; $('#coachMessage').textContent=ch===' '?'Press Space with a relaxed thumb.':`Next key: ${ch.toUpperCase()} — reach, press, return.`; }
function beep(freq=220,dur=.03,vol=.025){try{const ac=beep.ac||(beep.ac=new (window.AudioContext||window.webkitAudioContext)()); const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=freq;g.gain.value=vol;o.connect(g);g.connect(ac.destination);o.start();o.stop(ac.currentTime+dur)}catch{}}

// Games
let hunter={running:false,score:0,time:30,target:'',timer:null};
function newHunterTarget(){const pool='asdfjkl;qwertyuiopzxcvbnm1234567890';hunter.target=pool[Math.floor(Math.random()*pool.length)];$('#hunterPrompt').textContent=hunter.target.toUpperCase();}
$('#startHunterBtn').addEventListener('click',()=>{clearInterval(hunter.timer);Object.assign(hunter,{running:true,score:0,time:30});$('#hunterScore').textContent='0';$('#hunterTime').textContent='30';newHunterTarget();hunter.timer=setInterval(()=>{hunter.time--;$('#hunterTime').textContent=hunter.time;if(hunter.time<=0){clearInterval(hunter.timer);hunter.running=false;$('#hunterPrompt').textContent=`SCORE ${hunter.score}`;state.xp+=hunter.score*2;saveState();}},1000)});

let falling={running:false,score:0,lives:3,key:'',el:null,timer:null};
function spawnFall(){if(!falling.running)return;const arena=$('#fallingArena'), pool='asdfjkl;qwertyuiopzxcvbnm';falling.key=pool[Math.floor(Math.random()*pool.length)];const el=document.createElement('div');el.className='fall-key';el.textContent=falling.key.toUpperCase();el.style.left=(8+Math.random()*82)+'%';arena.innerHTML='';arena.appendChild(el);falling.el=el;let y=-50;clearInterval(falling.timer);falling.timer=setInterval(()=>{y+=3.4;el.style.transform=`translateY(${y}px)`;if(y>210){clearInterval(falling.timer);falling.lives--;$('#fallLives').textContent=falling.lives;if(falling.lives<=0){falling.running=false;arena.innerHTML='<div class="arena-message">GAME OVER</div>';state.xp+=falling.score*3;saveState();} else spawnFall();}},45)}
$('#startFallingBtn').addEventListener('click',()=>{falling.running=true;falling.score=0;falling.lives=3;$('#fallScore').textContent=0;$('#fallLives').textContent=3;spawnFall()});

let sprint={running:false,score:0,correct:0,total:0,target:'',timer:null};
function nextSprint(){sprint.target=wordBank[Math.floor(Math.random()*wordBank.length)];$('#sprintWord').textContent=sprint.target.toUpperCase();$('#sprintInput').value='';}
$('#startSprintBtn').addEventListener('click',()=>{clearTimeout(sprint.timer);Object.assign(sprint,{running:true,score:0,correct:0,total:0});$('#sprintScore').textContent='0';$('#sprintAccuracy').textContent='100%';nextSprint();$('#sprintInput').focus();sprint.timer=setTimeout(()=>{sprint.running=false;$('#sprintWord').textContent=`${sprint.score} WORDS`;state.xp+=sprint.score*4;saveState();},60000)});
$('#sprintInput').addEventListener('keydown',e=>{if(!sprint.running)return;if(e.key===' '||e.key==='Enter'){e.preventDefault();sprint.total++;if(e.currentTarget.value.trim().toLowerCase()===sprint.target){sprint.score++;sprint.correct++;beep(420,.05,.03)}else beep(110,.06,.025);$('#sprintScore').textContent=sprint.score;$('#sprintAccuracy').textContent=Math.round((sprint.correct/sprint.total)*100)+'%';nextSprint();}});
function handleGameKey(key){
  if(hunter.running && key.toLowerCase()===hunter.target){hunter.score++;$('#hunterScore').textContent=hunter.score;beep(430,.04,.03);newHunterTarget();}
  if(falling.running && key.toLowerCase()===falling.key){clearInterval(falling.timer);falling.score++;$('#fallScore').textContent=falling.score;beep(520,.04,.03);spawnFall();}
}

function updateCertificateEligibility(){const n=state.completedDays.length;$('#eligibilityBox').textContent=`${n} of 7 days completed.${n===7?' Certificate pathway unlocked.':''}`;$('#certName').value=state.name||'';}
$('#unlockCertBtn').addEventListener('click',()=>{
  const name=$('#certName').value.trim(); if(!name) return toast('Enter the learner name.'); if(state.completedDays.length<7){ if(!confirm('All 7 day checkpoints are not marked complete. Generate a facilitator-supervised certificate anyway?')) return; }
  state.name=name;saveState();$('#certLearner').textContent=name;$('#certTutorName').textContent=$('#certTutor').value.trim()||'Engr. Chia S.K.';$('#certWpm').textContent=state.bestWpm||0;$('#certAccuracy').textContent=(state.bestAccuracy||0)+'%';$('#certDate').textContent=new Date().toLocaleDateString('en-GB',{day:'2-digit',month:'long',year:'numeric'});$('#printCertBtn').disabled=false;toast('Certificate generated');
});
$('#printCertBtn').addEventListener('click',()=>window.print());

// PWA install
let deferredPrompt=null;window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredPrompt=e;$('#installBtn').hidden=false});$('#installBtn').addEventListener('click',async()=>{if(!deferredPrompt)return;deferredPrompt.prompt();await deferredPrompt.userChoice;deferredPrompt=null;$('#installBtn').hidden=true});


renderDays();renderKeyboard();updateDashboard();state.sound=state.sound!==false;$('#soundToggle').checked=state.sound;resetDrill();inspectKey('a','A');
