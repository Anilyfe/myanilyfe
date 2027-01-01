const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');

function loadTheme(){
  const attributes=new Map();
  const properties=new Map();
  const root={
    dataset:{},
    style:{
      setProperty:(name,value)=>properties.set(name,value),
      removeProperty:name=>properties.delete(name)
    },
    removeAttribute:name=>{attributes.delete(name);delete root.dataset.anilyfeTheme;},
    setAttribute:(name,value)=>attributes.set(name,value)
  };
  const window={addEventListener(){},setInterval(){}};
  const document={documentElement:root,readyState:'complete'};
  const source=fs.readFileSync(path.join(__dirname,'..','js','theme.js'),'utf8');
  vm.runInNewContext(source,{window,document});
  return {theme:window.ANILyfeTheme,root,properties};
}

test('seasonal theme library covers faith, cultural, and awareness celebrations',()=>{
  const {theme}=loadTheme();
  const labels=Object.values(theme.presets).map(preset=>preset.label);
  for(const label of ['Christmas','Christian Celebration','Ramadan','Eid al-Fitr','Eid al-Adha','Boxing Day','International Women’s Day','World Health Day']){
    assert.ok(labels.includes(label),`Missing preset: ${label}`);
  }
});

test('the storefront loads both the theme stylesheet and runtime',()=>{
  const index=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
  assert.match(index,/<base href="\/"\s*\/?>/);
  assert.match(index,/<link rel="stylesheet" href="css\/theme\.css"/);
  assert.match(index,/<script src="js\/theme\.js"><\/script>/);
  assert.ok(!index.includes('js/admin.js'),'admin.js must not load as a public script');
});

test('all theme presets keep the site within a blue and white palette',()=>{
  const {theme}=loadTheme();
  for(const [name,preset] of Object.entries(theme.presets)){
    for(const key of ['primary','secondary','accent']){
      const hex=preset[key].slice(1);
      const rgb=[0,2,4].map(index=>parseInt(hex.slice(index,index+2),16)/255);
      const max=Math.max(...rgb),min=Math.min(...rgb),delta=max-min;
      const hue=delta===0?0:max===rgb[2]?60*((rgb[0]-rgb[1])/delta+4):max===rgb[1]?60*((rgb[2]-rgb[0])/delta+2):60*((rgb[1]-rgb[2])/delta%6);
      assert.ok(hue>=190&&hue<=250,`${name}.${key} should be blue`);
    }
    for(const key of ['wash','surface']){
      const hex=preset[key].slice(1);
      const rgb=[0,2,4].map(index=>parseInt(hex.slice(index,index+2),16));
      assert.ok(rgb.every(channel=>channel>=230),`${name}.${key} should be white or near-white`);
    }
  }
});

test('activating a preset applies its global palette and disabling it clears the palette',()=>{
  const {theme,root,properties}=loadTheme();
  theme.apply({enabled:true,preset:'womensDay'});
  assert.equal(root.dataset.anilyfeTheme,'womensDay');
  assert.equal(properties.get('--season-primary'),'#334EAC');
  assert.equal(properties.get('--season-wash'),'#F3F6FF');

  theme.apply({enabled:false,preset:'womensDay'});
  assert.equal(root.dataset.anilyfeTheme,undefined);
  assert.equal(properties.has('--season-primary'),false);
  assert.equal(properties.has('--season-wash'),false);
});

test('scheduled themes stay inactive before their start and after their end',()=>{
  const {theme,root}=loadTheme();
  theme.apply({enabled:true,preset:'christmas',activeFrom:new Date(Date.now()+60000).toISOString()});
  assert.equal(root.dataset.anilyfeTheme,undefined);

  theme.apply({enabled:true,preset:'christmas',activeUntil:new Date(Date.now()-60000).toISOString()});
  assert.equal(root.dataset.anilyfeTheme,undefined);
});
