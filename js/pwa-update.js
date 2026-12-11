export function installSafeUpdates(syncBlocked, saveView){
 if(!('serviceWorker' in navigator))return;
 const serviceWorker=navigator.serviceWorker;
 let registration,controller=serviceWorker.controller,requested=null,available=null;
 let banner,message,button,activationTimeout;
 const blocked=()=>document.hidden||!!document.querySelector('dialog[open],[aria-busy="true"]')||
  !!document.activeElement?.matches('input,textarea,select,[contenteditable="true"]')||syncBlocked();

 function reload(){
  if(blocked()){
   message.textContent='입력과 동기화를 마친 뒤 다시 눌러 주세요.';
   return;
  }
  if(!saveView()){
   message.textContent='현재 화면을 저장할 수 없습니다. 저장소에 접근할 수 있을 때 다시 시도해 주세요.';
   return;
  }
  button.disabled=true;
  location.reload();
 }

 function offer(worker){
  if(!worker||available===worker)return;
  available=worker;
  if(!banner){
   banner=document.createElement('aside');
   banner.id='app-update';
   message=document.createElement('span');
   message.setAttribute('role','status');
   button=document.createElement('button');
   button.type='button';
   button.textContent='새 버전 적용';
   button.addEventListener('click',()=>{
    if(blocked()){
     message.textContent='입력과 동기화를 마친 뒤 다시 눌러 주세요.';
     return;
    }
    const waiting=registration?.waiting;
    if(!waiting&&serviceWorker.controller===available){reload();return;}
    if(!waiting)return;
    requested=waiting;
    button.disabled=true;
    message.textContent='새 버전 적용 중…';
    waiting.postMessage({type:'APPLY_UPDATE'});
    activationTimeout=setTimeout(()=>{
     requested=null;
     button.disabled=false;
     message.textContent='업데이트를 확인한 뒤 다시 눌러 주세요.';
    },10000);
   });
   banner.append(message,button);
   document.body.append(banner);
  }
  message.textContent='새 버전 준비 완료';
 }

 serviceWorker.addEventListener('controllerchange',()=>{
  const previous=controller;
  controller=serviceWorker.controller;
  if(!controller)return;
  clearTimeout(activationTimeout);
  const apply=requested===controller;
  requested=null;
  if(previous||available)offer(controller);
  if(!banner)return;
  button.disabled=false;
  if(apply)reload();
 });

 serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(reg=>{
  registration=reg;
  const watch=worker=>{
   if(!worker)return;
   worker.addEventListener('statechange',()=>offer(reg.waiting));
  };
  reg.addEventListener('updatefound',()=>watch(reg.installing));
  watch(reg.installing);
  offer(reg.waiting);
 }).catch(()=>{});
}
