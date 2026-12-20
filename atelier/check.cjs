const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({channel:'msedge'});
  try{
    const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,reducedMotion:'reduce'});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
    await page.goto('http://localhost:3000/',{waitUntil:'domcontentloaded'});
    const canvas=page.locator('#avatar-stage canvas');
    for(const name of ['male','female']){
      await page.locator('[data-model='+name+']').tap();
      await page.waitForSelector('#avatar-stage[data-mode='+name+'] canvas',{timeout:15000});
      const set=async (h,w)=>page.evaluate(([h,w])=>{
        const [height,width]=document.querySelectorAll('#dimensions input');
        height.value=h;
        width.value=w;
        width.dispatchEvent(new Event('input',{bubbles:true}));
        document.querySelector('#avatar-stage').scrollIntoView({block:'center'});
      },[h,w]);
      await set(170,36);
      const narrow=await canvas.screenshot();
      await set(170,48);
      const wide=await canvas.screenshot({path:process.env.TEMP+'/'+name+'wide.png'});
      assert(!wide.equals(narrow));
      await set(195,48);
      assert(!(await canvas.screenshot()).equals(wide));
      await set(150,36);
      await set(170,42);
      const initial=await canvas.screenshot();
      const box=await canvas.boundingBox();
      await page.mouse.move(box.x+90,box.y+130);
      await page.mouse.down();
      await page.mouse.move(box.x+180,box.y+130,{steps:4});
      await page.mouse.up();
      assert(!(await canvas.screenshot()).equals(initial));
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      console.log(name,'390px slider extremes and drag passed');
    }
    assert.deepEqual(errors,[]);
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
