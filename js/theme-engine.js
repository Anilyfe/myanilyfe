(function(){
  const EFFECTS_KEY='anilyfe-theme-effects';
  function effectsEnabled(){
    try{return localStorage.getItem(EFFECTS_KEY)!=='off';}catch{return true;}
  }
  function setEffects(enabled){
    try{localStorage.setItem(EFFECTS_KEY,enabled?'on':'off');}catch{}
    apply();
  }
  function apply(){
    const params=new URLSearchParams(location.search||'');
    const preview=params.get('theme');
    const preset=preview||window.ANILyfeEvents?.todayEvent(new Date())||'default';
    window.ANILyfeTheme?.apply?.({enabled:preset!=='' ,preset,presetActive:true});
    const root=document.documentElement;
    if(preset==='default'||!effectsEnabled())root.dataset.anilyfeEffects='off';
    else root.dataset.anilyfeEffects='on';
  }
  window.ANILyfeThemeEngine={apply,setEffects,effectsEnabled};
  window.addEventListener('hashchange',apply);
  window.addEventListener('anilyfe:api-ready',apply);
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',apply,{once:true});else apply();
})();
