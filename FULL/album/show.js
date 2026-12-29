const dialog=document.querySelector('#viewer')
const photos=[...document.querySelectorAll('.plate')]
const play=document.querySelector('#play')
let position=0, timer
function display(index){
 position=(index+photos.length)%photos.length
 const photo=photos[position].querySelector('img')
 dialog.querySelector('img').src=photo.src
 dialog.querySelector('img').alt=photo.alt
 dialog.querySelector('p').textContent=(position+1)+' / '+photos.length+'   ·   '+photo.alt
 if(!dialog.open)dialog.showModal()
}
function stop(){clearInterval(timer);timer=null;play.textContent='Play'}
function toggle(){
 if(timer){stop();return}
 timer=setInterval(()=>display(position+1),5000)
 play.textContent='Pause'
}
photos.forEach((button,index)=>button.onclick=()=>display(index))
document.querySelector('#prev').onclick=()=>display(position-1)
document.querySelector('#next').onclick=()=>display(position+1)
play.onclick=toggle
document.querySelector('#start').onclick=()=>{display(0);toggle()}
dialog.addEventListener('keydown',e=>{
 if(e.key==='ArrowRight')display(position+1)
 if(e.key==='ArrowLeft')display(position-1)
})
dialog.onclose=stop
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
