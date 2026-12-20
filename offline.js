// An optional update never interrupts an answer or reloads a live paper.
(function(){
  'use strict';
  const el=document.getElementById('offline-state');
  if(!el)return;
  function show(message,status,version=''){
    el.textContent=message;
    el.dataset.status=status;
    el.dataset.revision=version;
    el.title=version?'离线版本 '+version:message;
    document.querySelectorAll('[data-copy-offline]').forEach(out=>out.textContent=message);
  }
  if(location.protocol==='file:'){show('本机离线版','local');return;}
  if(!('serviceWorker' in navigator)||!window.isSecureContext){
    show('此环境未能安装离线版','unsupported');return;
  }
  function check(reg,repair=false){
    const sw=reg.active;
    if(!sw||sw.state!=='activated')return;
    const channel=new MessageChannel();
    const stop=setTimeout(()=>channel.port1.close(),7500);
    channel.port1.onmessage=e=>{
      clearTimeout(stop);channel.port1.close();
      if(sw!==reg.active)return;
      const {complete,assets,revision}=e.data;
      if(!complete){
        try{localStorage.removeItem('cia_pwa_cached_v7');}catch{}
        show('离线资料未齐，联网后请重新检查','incomplete');return;
      }
      const current=[...document.querySelectorAll('script[src][integrity],link[href][integrity]')].every(tag=>{
        const url=new URL(tag.src||tag.href);
        const id=url.href.slice(reg.scope.length).split('?')[0];
        return assets[id]===tag.integrity;
      });
      show(!current?'有更新，重新载入后生效':navigator.onLine?'离线版已就绪':'正在离线学习',current?'ready':'update',revision);
      try{localStorage.setItem('cia_pwa_cached_v7','1');}catch{}
    };
    sw.postMessage({type:'CIA_CHECK_OFFLINE',repair},[channel.port2]);
  }
  async function init(){
    try{
      const reg=await navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'});
      const attempt=()=>{
        const sw=reg.installing;
        if(sw)sw.addEventListener('statechange',()=>{
          if(sw.state==='activated')check(reg);
          else if(sw.state==='redundant'&&!reg.active)show('离线资料未齐，联网后请重新检查','incomplete');
        });
      };
      const update=()=>{
        check(reg,navigator.onLine);
        if(navigator.onLine)reg.update().catch(()=>{});
      };
      reg.addEventListener('updatefound',attempt);
      navigator.serviceWorker.addEventListener('controllerchange',()=>check(reg));
      window.addEventListener('online',update);
      window.addEventListener('offline',()=>check(reg));
      document.addEventListener('visibilitychange',()=>{if(!document.hidden)update();});
      attempt();
      navigator.serviceWorker.ready.then(()=>check(reg)).catch(()=>{});
      update();
      el.onclick=()=>{
        if(el.dataset.status==='update'&&!window.CIA?.hasActiveStudySession())location.reload();
        else{
          update();
          window.CIA?.toast(el.title||'正在检查离线版');
        }
      };
    }catch{show('离线版未能安装，联网后重试','unavailable');}
  }
  window.addEventListener('load',init);
})();
