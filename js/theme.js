(function(){
  const presets={
    default:{label:'ANILyfe Default',group:'Default',primary:'#2563EB',secondary:'#0B1F52',accent:'#93C5FD',wash:'#F0F7FF',surface:'#FFFFFF'},
    christmas:{label:'Christmas',group:'Christian & Faith Celebrations',primary:'#1D4ED8',secondary:'#0B1F52',accent:'#7DD3FC',wash:'#F0F7FF',surface:'#FFFFFF'},
    christian:{label:'Christian Celebration',group:'Christian & Faith Celebrations',primary:'#334EAC',secondary:'#172554',accent:'#A5B4FC',wash:'#F5F8FF',surface:'#FFFFFF'},
    easter:{label:'Easter',group:'Christian & Faith Celebrations',primary:'#3B82F6',secondary:'#1E3A8A',accent:'#BFDBFE',wash:'#F2F8FF',surface:'#FFFFFF'},
    ramadan:{label:'Ramadan',group:'Muslim & Faith Celebrations',primary:'#1E40AF',secondary:'#0B1F52',accent:'#7DD3FC',wash:'#EFF6FF',surface:'#FFFFFF'},
    eidFitr:{label:'Eid al-Fitr',group:'Muslim & Faith Celebrations',primary:'#2563EB',secondary:'#172554',accent:'#93C5FD',wash:'#F0F7FF',surface:'#FFFFFF'},
    eidAdha:{label:'Eid al-Adha',group:'Muslim & Faith Celebrations',primary:'#1D4ED8',secondary:'#1E3A8A',accent:'#A5D8FF',wash:'#F1F7FF',surface:'#FFFFFF'},
    muslim:{label:'Muslim Celebration',group:'Muslim & Faith Celebrations',primary:'#1E40AF',secondary:'#0B1F52',accent:'#BFDBFE',wash:'#F2F8FF',surface:'#FFFFFF'},
    newYear:{label:'New Year',group:'Seasonal & Cultural',primary:'#304C9B',secondary:'#182653',accent:'#93C5FD',wash:'#F4F7FF',surface:'#FFFFFF'},
    valentines:{label:'Valentine’s Day',group:'Seasonal & Cultural',primary:'#2563EB',secondary:'#1E3A8A',accent:'#C7D2FE',wash:'#F3F6FF',surface:'#FFFFFF'},
    lunarNewYear:{label:'Lunar New Year',group:'Seasonal & Cultural',primary:'#1D4ED8',secondary:'#0B1F52',accent:'#7DD3FC',wash:'#F0F7FF',surface:'#FFFFFF'},
    boxingDay:{label:'Boxing Day',group:'Seasonal & Cultural',primary:'#267A9B',secondary:'#16445C',accent:'#BAE6FD',wash:'#F1F9FC',surface:'#FFFFFF'},
    halloween:{label:'Halloween',group:'Seasonal & Cultural',primary:'#1E40AF',secondary:'#172554',accent:'#93C5FD',wash:'#F3F7FF',surface:'#FFFFFF'},
    blackFriday:{label:'Black Friday',group:'Seasonal & Cultural',primary:'#1E3A8A',secondary:'#0B1F52',accent:'#BFDBFE',wash:'#F4F7FC',surface:'#FFFFFF'},
    nigeriaIndependence:{label:'Nigeria Independence Day',group:'Seasonal & Cultural',primary:'#2563EB',secondary:'#172554',accent:'#A5D8FF',wash:'#F0F7FF',surface:'#FFFFFF'},
    womensDay:{label:'International Women’s Day',group:'Awareness & Community',primary:'#334EAC',secondary:'#1E3A8A',accent:'#BFDBFE',wash:'#F3F6FF',surface:'#FFFFFF'},
    worldHealthDay:{label:'World Health Day',group:'Awareness & Community',primary:'#1D4ED8',secondary:'#0B1F52',accent:'#93C5FD',wash:'#F0F7FF',surface:'#FFFFFF'},
    earthDay:{label:'Earth Day',group:'Awareness & Community',primary:'#2563EB',secondary:'#1E3A8A',accent:'#A5D8FF',wash:'#F1F7FF',surface:'#FFFFFF'},
    childrensDay:{label:'Children’s Day',group:'Awareness & Community',primary:'#2774B8',secondary:'#24527A',accent:'#BFDBFE',wash:'#F2F9FF',surface:'#FFFFFF'},
    mentalHealthDay:{label:'World Mental Health Day',group:'Awareness & Community',primary:'#5B65A8',secondary:'#343D72',accent:'#A5D8FF',wash:'#F4F6FC',surface:'#FFFFFF'},
    community:{label:'Community Celebration',group:'Awareness & Community',primary:'#2563EB',secondary:'#1E3A8A',accent:'#93C5FD',wash:'#F2F8FF',surface:'#FFFFFF'}
  };

  function apply(theme){
    const config=theme||{};
    const now=Date.now();
    const start=config.activeFrom?new Date(config.activeFrom).getTime():0;
    const end=config.activeUntil?new Date(config.activeUntil).getTime():Infinity;
    const active=config.enabled===true&&(!start||start<=now)&&end>=now;
    const presetKey=presets[config.preset]?config.preset:'default';
    const preset=presets[presetKey];
    const root=document.documentElement;
    if(!active){
      root.removeAttribute('data-anilyfe-theme');
      ['primary','secondary','accent','wash','surface'].forEach(name=>root.style.removeProperty(`--season-${name}`));
      return;
    }
    root.dataset.anilyfeTheme=presetKey;
    Object.entries(preset).forEach(([name,value])=>{
      if(['primary','secondary','accent','wash','surface'].includes(name))root.style.setProperty(`--season-${name}`,value);
    });
  }
  function refresh(){
    const settings=window.getMarketplaceSettings?.()||window.ANILyfeAPI?.state?.publicSettings||{};
    apply(settings.globalTheme);
  }
  window.ANILyfeTheme={apply,refresh,presets};
  window.addEventListener('anilyfe:api-ready',refresh);
  window.addEventListener('anilyfe:auth-ready',refresh);
  window.setInterval(refresh,30000);
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',refresh,{once:true});else refresh();
})();
