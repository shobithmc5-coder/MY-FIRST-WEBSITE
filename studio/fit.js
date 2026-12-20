const fields=[
 ['Height','Height',155,185,170,'cm'],['BodyMass','Weight',45,105,75,'kg'],
 ['ChestCircumference','Chest',60,160,98,'cm'],['WaistCircumference','Waist',58,110,84,'cm'],
 ['HipCircumference','Hips',76,124,100,'cm'],['ShoulderWidth','Shoulders',34,50,42,'cm'],
 ['UpperArmVolume','Arms',0,100,50,'%'],['ThighVolume','Thighs',0,100,50,'%'],
 ['Muscularity','Muscle',0,100,50,'%']
];
export function measurements($,on,change){
  const chest=document.querySelector('#chest-input'),values={};
  for(const [key,label,min,max,start,unit] of fields){
    const row=document.createElement('label');
    row.innerHTML=label+' <output></output><input type="range" id="'+key+'" min="'+min+'" max="'+max+'" value="'+start+'">';
    $('#fit-fields').append(row);
    const input=row.querySelector('input');
    function read(){
      const v=input.valueAsNumber;
      row.querySelector('output').value=v+' '+unit;
      values[key]=key==='Height'?v/100:.5+.5*(v-start)/(v>start?max-start:start-min);
    }
    if(key==='ChestCircumference'){
      function sync(){if(chest.value && chest.validity.valid){input.value=chest.value;read();change()}}
      on(chest,'input',sync);sync();
    }
    on(input,'input',()=>{
      read();if(key==='ChestCircumference'){chest.value=input.value;chest.dispatchEvent(new Event('input'))}
      change();
    });read();
  }
  const prefs=[...document.querySelectorAll('[data-fit]')];
  const pref=$('#ease');
  pref.value=prefs.find(b=>b.classList.contains('is-active')).dataset.fit;
  prefs.forEach(b=>on(b,'click',()=>pref.value=b.dataset.fit));
  on(pref,'change',()=>prefs.find(b=>b.dataset.fit===pref.value).click());
  return {height:()=>values.Height,apply(root){
    root.userData.delta=values.Height-(root.getObjectByName('MALE_BODY')?1.73:1.67);
    root.traverse(o=>{
      for(const [name,i] of Object.entries(o.morphTargetDictionary||{}))
        if(name in values)o.morphTargetInfluences[i]=values[name];
    });
  }};
}
