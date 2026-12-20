const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']});
 try{
 const page=await browser.newPage({viewport:{width:1280,height:900},hasTouch:true});
 const errors=[];
 page.on('console',m=>{if(m.type()==='error'||/GL_INVALID|WebGL error/i.test(m.text()))errors.push(m.text())});
 page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>window.__AURYZE_TEST__=s=>window.fit=s);
 await page.goto('http://localhost:3000/#avatar',{waitUntil:'domcontentloaded'});
 await page.locator('#fitting').scrollIntoViewIfNeeded();
 const click=s=>page.locator(s).first().evaluate(b=>b.click());
 const wait=ms=>page.waitForTimeout(ms);
 const time=()=>page.evaluate(()=>fit.current.player.time);
 for(const sex of ['FEMALE','MALE']){
  if(sex==='MALE')await click('[data-model=male]');
  await page.waitForFunction(n=>window.fit?.current.root.getObjectByName(n+'_BODY')!=null,sex);
  assert.equal(await page.locator('#clip option').count(),10);
  const info=await page.evaluate(n=>{
    const b=fit.current.root.getObjectByName(n+'_BODY');
    return [b.skeleton.bones.length,b.material.map.image.width,b.morphTargetInfluences.length];
  },sex);
  console.log(sex,info);assert(info[0]===163&&info[1]>0&&info[2]===8);
  await page.selectOption('#clip','Walk');const start=await time();await wait(1100);assert(await time()>start);
  await click('#pause');await wait(300);const frozen=await time();await wait(350);assert.equal(await time(),frozen);
  await page.selectOption('#clip','NeutralStanding');
  await page.evaluate(()=>document.querySelectorAll('#fit-fields input').forEach(i=>{i.value=Number(i.max)-1;i.dispatchEvent(new Event('input'))}));
  assert.equal(await page.inputValue('#chest-input'),'159');
  await page.fill('#chest-input','110');assert.equal(await page.inputValue('#ChestCircumference'),'110');
  await page.selectOption('#ease','relaxed');assert(await page.locator('[data-fit=relaxed].is-active').count());
  assert(await page.evaluate(()=>{
    let ok=true;fit.current.root.traverse(o=>{if(o.morphTargetInfluences?.some(v=>v<=.5))ok=false});return ok;
  }));
  assert(await page.evaluate(()=>fit.current.root.getObjectByName('Studio pants').visible));
  await click('#pants');
  for(const id of ['base','layer']){
    await click('#'+id);
    assert(await page.evaluate(id=>{const r=fit.current.root;return id==='base'?r.getObjectByName('Training shorts').visible:!r.getObjectByName('Studio knit').visible},id));
  }
  await click('#layer');await click('#base');await click('#pants');
  await page.locator("#avatar-stage").evaluate(e=>e.scrollIntoView({block:"center",behavior:"instant"}));await wait(500);
  for(const angle of [90,180,45,0]){
    await click('[data-angle="'+angle+'"]');
    console.log(angle);await page.waitForFunction(a=>{const p=fit.camera.position;return Math.cos(Math.atan2(p.x,p.z)-a*Math.PI/180)>.999},angle);
  }
  const z=await page.evaluate(()=>fit.camera.position.z);
  await click('[aria-label="Zoom in"]');await page.waitForFunction(z=>fit.camera.position.z<z*.94,z);
  await click('[aria-label="Zoom out"]');await click('#reset');
  await click('#spin');
  for(const quadrant of [1,2,3,4])await page.waitForFunction(q=>{
    const p=fit.camera.position;
    return Math.cos(Math.atan2(p.x,p.z)-q*Math.PI/2)>.995;
  },quadrant);
  await click('#spin');
  await click('#reset');await page.waitForFunction(()=>Math.abs(fit.camera.position.x)<.04);
  const rect=await page.locator('#avatar-stage').boundingBox();
  await page.mouse.move(rect.x+120,rect.y+150);await page.mouse.down();await page.mouse.move(rect.x+200,rect.y+150,{steps:4});await page.mouse.up();
  await page.waitForFunction(()=>Math.abs(fit.camera.position.x)>.2);
  await click('#reset');await click('#pause');await page.selectOption('#clip','IdleBreathing');
  await page.setViewportSize({width:390,height:844});
  await page.locator('#avatar-stage').scrollIntoViewIfNeeded();await wait(1200);
  assert(await page.evaluate(()=>document.querySelector('#fitting').getBoundingClientRect().right<=innerWidth&&fit.camera.aspect<1));
  await page.screenshot({path:process.env.TEMP+'/'+sex+'-studio.jpg'});
  assert(await time()>frozen);
  const touch=await page.context().newCDPSession(page);
  const box=await page.locator('#avatar-stage').boundingBox();
  for(const [type,dx] of [['touchStart',0],['touchMove',65],['touchEnd',0]]){
    await touch.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:box.x+110+dx,y:box.y+150}]});
  }
  await page.waitForFunction(()=>Math.abs(fit.camera.position.x)>.2);
  await click('#reset');
  console.log(sex,'checks passed');
 }
 assert.deepEqual(errors,[]);console.log('No console or WebGL errors');
 }finally{await browser.close()}
})()
