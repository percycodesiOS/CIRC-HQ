import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { classroomEntryIntent } from '../src/classroom-start.js';
import { createDevServer } from '../scripts/dev-server.mjs';
import { chromium } from 'playwright-core';

test('school entry chooses grades and preserves explicit annual, supplemental and table lessons',()=>{
  for (const search of ['', '?playbook=a', '?playbook=b']) assert.equal(classroomEntryIntent(search).grade,null);
  assert.deepEqual(classroomEntryIntent('?grade=5'),{grade:5,playbook:'a'});
  assert.deepEqual(classroomEntryIntent('?playbook=b&meeting=10&option=on-track&table=1','#step=3'),
    {grade:null,playbook:'b',meeting:10,option:'on-track',table:true,step:3});
  assert.equal(classroomEntryIntent('?playbook=b&grade=6&meeting=10&option=on-track'),null);
  assert.equal(classroomEntryIntent('?grade=5&visit=4'),null);
  assert.equal(classroomEntryIntent('?table=1'),null);
  assert.equal(classroomEntryIntent('?project=tic-tac-toe'),null);
  assert.equal(classroomEntryIntent('?hub=project2&grade=6'),null);
  assert.equal(classroomEntryIntent('?hub=powerpoint&grade=5'),null);
  assert.equal(classroomEntryIntent('?grade=6&lesson=tank-materials&homeroom=private').target,'student.html?lesson=tank-materials&grade=6');
  assert.equal(classroomEntryIntent('?grade=5&playbook=a&meeting=99').meeting,undefined);
});

const browserPath=[process.env.CIRC_BROWSER_PATH,chromium.executablePath(),
  process.env['ProgramFiles(x86)'] && join(process.env['ProgramFiles(x86)'],'Microsoft','Edge','Application','msedge.exe'),'/usr/bin/chromium','/usr/bin/google-chrome'
].find(p=>p && existsSync(p));

test('grade and class UI keeps places separate, saves on request, and retains educator resources', {skip:!browserPath,timeout:90000},async()=>{
  const server=createDevServer({privatePlanPath:null,privateOptionsPath:null});
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  let browser;
  try {
    browser=await chromium.launch({headless:true,executablePath:browserPath,args:['--disable-gpu']});
    const page=await browser.newPage({viewport:{width:390,height:844}});
    page.setDefaultTimeout(6500);
    const notices=[];page.on('pageerror',e=>notices.push(e.message));
    const url='http://127.0.0.1:'+server.address().port;
    const go=async(path)=>{await page.goto(url+'/'+path);};
    const roomId=async(label)=>page.locator('#room-select option').evaluateAll((options,target)=>options.find(o=>o.textContent===target)?.value,label);
    const add=async(label)=>{
      await page.locator('#classroom-start .start-disclosure').first().evaluate(e=>{e.open=true;});
      await page.fill('#new-room-name',label);await page.click('#add-room');return await roomId(label);
    };
    await go('classroom.html?playbook=a');
    await page.waitForSelector('[data-grade="5"]');
    assert.deepEqual(await page.locator('#classroom-start button').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('aria-label'))),['Grade 5','Grade 6']);
    await page.click('[data-grade="6"]');assert.equal(await page.locator('#open-room').isDisabled(),true);
    await page.click('#change-grade');await page.click('[data-grade="5"]');
    assert.equal(await page.locator('a[href*="KidWind-Power-Company-Teacher-Guide"]').count(),0);
    assert.ok(await page.locator('#classroom-start a[href*="KidWind-Power-Company-Student-Binder"]').count());
    const blue=await add('Blue Circle'),yellow=await add('Yellow Circle');
    assert.notEqual(blue,yellow);assert.ok(blue&&yellow);
    await go('classroom-guide.html?grade=5');
    await page.selectOption('#room-select',blue);
    await page.selectOption('#browse-playbook','b');
    assert.equal(await page.locator('#browse-meeting option').count(),36);
    await page.selectOption('#browse-meeting','10');
    await page.selectOption('#browse-option','on-track');await page.selectOption('#browse-step','2');
    await page.fill('#browse-date','2027-02-19');
    assert.ok(await page.locator('#classroom-start a[href*="KidWind-Power-Company-Teacher-Guide"]').count());
    assert.ok(await page.locator('#classroom-start a[href="index.html?view=teacher"]').count());
    await Promise.all([page.waitForURL(/classroom-guide\.html\?.*meeting=10.*#step=2/),page.click('#save-room')]);
    const named=new URL(page.url());
    assert.ok(named.searchParams.get('ctx'));assert.equal(named.searchParams.get('option'),'on-track');
    assert.ok(![blue,yellow,'Circle','2027-02-19'].some(s=>page.url().includes(s)));
    await go('classroom-guide.html?grade=5');await page.selectOption('#room-select',blue);
    assert.match(await page.locator('#room-place').innerText(),/Saved lesson.*B10/s);
    assert.match(await page.locator('#room-place').innerText(),/Step 2|Feb 19, 2027/);
    assert.equal(await page.locator('#browse-date').inputValue(),'2027-02-19');
    await page.selectOption('#browse-playbook','a');await page.selectOption('#browse-meeting','1');
    await Promise.all([page.waitForURL(/classroom-guide\.html\?.*meeting=1.*#step=1/),page.click('#preview-lesson')]);
    assert.equal(new URL(page.url()).searchParams.has('ctx'),false);
    await go('classroom.html?grade=5');await page.selectOption('#room-select',yellow);
    assert.match(await page.locator('#room-place').innerText(),/Suggested lesson/i);
    await page.selectOption('#room-select',blue);const saved=await page.locator('#room-place').innerText();
    assert.match(saved,/Saved lesson.*B10/s);assert.match(saved,/Step 2/);assert.match(saved,/Feb 19, 2027/);
    await Promise.all([page.waitForURL(/classroom\.html\?.*meeting=10.*#step=2/),page.click('#open-room')]);
    await go('classroom.html?playbook=b&meeting=10&option=on-track#step=3');
    await Promise.all([page.waitForURL(/meeting=10&grade=6&option=on-track#step=3/),page.click('[data-grade="6"]')]);
    assert.equal(new URL(page.url()).searchParams.has('ctx'),false);
    // Verify Project #2 Run & Easy Papers hub in both Student and Teacher views.
    await go('classroom.html?hub=project2&grade=6');
    await page.waitForSelector('[role="tablist"]');
    assert.equal(await page.locator('[role="tab"]').count(), 4);
    assert.equal(await page.locator('#hub-tab-project2').getAttribute('aria-selected'), 'true');
    assert.ok(await page.locator('#hub-panel-project2 a[href="circ-tank.html"]').count());
    await page.click('#hub-tab-powerpoint');
    assert.equal(await page.locator('#hub-tab-powerpoint').getAttribute('aria-selected'), 'true');
    assert.match(page.url(), /hub=powerpoint&grade=6/);
    await page.click('#hub-tab-essay');
    assert.equal(await page.locator('#hub-tab-essay').getAttribute('aria-selected'), 'true');
    await page.click('#hub-tab-presentation');
    assert.equal(await page.locator('.hub-pitch-readout').innerText(), '0:45');
    await page.click('button:has-text("60s Pitch")');
    assert.equal(await page.locator('.hub-pitch-readout').innerText(), '1:00');
    await go('classroom-guide.html?hub=powerpoint&grade=5');
    await page.waitForSelector('#hub-panel-powerpoint .hub-teacher-box');
    assert.match(await page.locator('#hub-panel-powerpoint .hub-teacher-box').innerText(), /Teacher Walkthrough/);
    assert.ok(await page.locator('#hub-panel-powerpoint a[href*="KidWind-Power-Company-Presentation.pptx"]').count());
    assert.deepEqual(notices,[]);
  } finally {if(browser)await browser.close();await new Promise(resolve=>server.close(resolve));}
});
