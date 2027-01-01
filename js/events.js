/* Fixed, movable, and prayer-related event dates used by the theme engine.
   Dates for Easter, Ramadan, Eid al-Fitr and Eid al-Adha must be confirmed yearly.
*/
(function(root){
  const fixed={
    '01-01':'newYear','02-14':'valentines','03-08':'womensDay','05-01':'community',
    '05-27':'childrensDay','06-12':'nigeriaIndependence','10-01':'nigeriaIndependence',
    '11-19':'community'
  };
  const ranges=[
    {from:'12-01',to:'12-26',theme:'christmas'}
  ];
  const confirmed={
    2026:{
      easter:['2026-04-05','2026-04-05'],
      ramadan:['2026-02-18','2026-03-19'],
      eidFitr:['2026-03-20','2026-03-20'],
      eidAdha:['2026-05-27','2026-05-27']
    }
  };
  function nthSunday(year,month,n){
    const date=new Date(year,month-1,1);
    let count=0;
    while(date.getMonth()===(month-1)){
      if(date.getDay()===0&&++count===n)return date;
      date.setDate(date.getDate()+1);
    }
    return null;
  }
  function todayEvent(date=new Date()){
    const year=date.getFullYear();
    const mm=String(date.getMonth()+1).padStart(2,'0'),dd=String(date.getDate()).padStart(2,'0');
    const key=`${mm}-${dd}`;
    if(fixed[key])return fixed[key];
    for(const range of ranges){
      if(key>=range.from&&key<=range.to)return range.theme;
    }
    const mothers=nthSunday(year,5,2),fathers=nthSunday(year,6,3);
    if(mothers&&date.toDateString()===mothers.toDateString())return 'community';
    if(fathers&&date.toDateString()===fathers.toDateString())return 'community';
    const confirmedYear=confirmed[year];
    if(confirmedYear){
      const iso=date.toISOString().slice(0,10);
      for(const [theme,bounds] of Object.entries(confirmedYear)){
        if(iso>=bounds[0]&&iso<=bounds[1])return theme;
      }
    }
    return 'default';
  }
  root.ANILyfeEvents={fixed,ranges,confirmed,todayEvent,nthSunday};
})(window);
