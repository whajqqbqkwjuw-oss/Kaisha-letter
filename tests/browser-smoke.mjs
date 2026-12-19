import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
const browserRequire=createRequire(resolve(process.env.KAISHA_BROWSER_DEPS || '.', 'package.json'));
const {chromium:driver,devices}=browserRequire('playwright-core');
import assert from 'node:assert/strict';
import {writeFile,unlink} from 'node:fs/promises';
const repo=fileURLToPath(new URL('..',import.meta.url));
const {createApp}=await import('../app.js');
const {letterService}=await import('../services/letterService.js');
const {default:Letter}=await import('../models/Letter.js');
const {serve,memoryModel}=await import('./fixture.js');
const wav=Buffer.alloc(44+64000);wav.write('RIFF');wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8);wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);wav.writeUInt32LE(8000,24);wav.writeUInt32LE(16000,28);wav.writeUInt16LE(2,32);wav.writeUInt16LE(16,34);wav.write('data',36);wav.writeUInt32LE(64000,40);
const files=['studio-test-one','studio-test-two'].map(name=>resolve(repo,`public/music/${name}.wav`));
const created=[];
let browser;
try {
 for(const path of files){await writeFile(path,wav,{flag:'wx'});created.push(path);}
 const shell=process.env.KAISHA_SERVERLESS_CHROMIUM==='1' ? browserRequire('@sparticuz/chromium').default : null;
 browser=await driver.launch({executablePath:shell?await shell.executablePath():process.env.KAISHA_CHROMIUM_PATH,args:shell?.args,headless:true});
 await serve(createApp({ready:()=>true,service:letterService(memoryModel(Letter))}),async base=>{
  const errors=[];
  const paths=['/','/categories','/create','/gallery','/my-letters','/music-library','/scheduled','/manage','/favorites','/recent','/about','/settings','/help','/letter'];
  for(const profile of [devices['iPhone 13'],devices['Pixel 7'],{viewport:{width:320,height:640}},{viewport:{width:1440,height:1000}}]){
   const page=await browser.newPage(profile);page.on('pageerror',e=>errors.push(e.message));
   for(const path of paths){await page.goto(base+path);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth),`${page.viewportSize().width} ${path}`);}
   await page.goto(base);await page.locator('.site-menu summary').click();await page.locator('.site-menu').getByRole('link',{name:'Letter Categories'}).click();await page.waitForURL('**/categories');await page.close();
  }
  const page=await browser.newPage(devices['iPhone 13']);page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base+'/categories');await page.getByLabel('Search categories').fill('Pure Love');await page.getByRole('link',{name:'Pure Love',exact:true}).click();
  const form=page.locator('#wizard');assert.equal(await form.locator('[name=category]').inputValue(),'Pure Love');
  await form.locator('[name=sender]').fill('Aldwin');await form.locator('[name=recipient]').fill('Reader');await form.locator('[name=title]').fill('Browser letter');
  await page.getByRole('button',{name:'Save draft',exact:true}).click();await page.reload();assert.equal(await form.locator('[name=title]').inputValue(),'Browser letter');
  await page.getByRole('button',{name:'Continue'}).click();await form.locator('[name=message]').fill('Personal note <img src=x>');
  await page.getByRole('button',{name:'Preview',exact:true}).click();assert.equal(await page.locator('dialog .message').innerText(),'Personal note <img src=x>');await page.getByRole('button',{name:'Close preview'}).click();
  await page.getByRole('button',{name:'Continue'}).click();await form.locator('[name=alignment]').selectOption('Center');
  await page.getByRole('button',{name:'Continue'}).click();await page.getByRole('button',{name:'Play Studio Test One'}).click();await page.getByText('Playing Studio Test One.').waitFor();
  await page.getByRole('button',{name:'Play Studio Test Two'}).click();await page.getByText('Playing Studio Test Two.').waitFor();
  await page.getByRole('button',{name:'Pause Studio Test Two'}).click();await page.getByText('Paused Studio Test Two.').waitFor();
  await page.locator('.track-row').filter({hasText:'Studio Test Two'}).getByRole('button',{name:'Select',exact:true}).click();
  await page.getByRole('button',{name:'Continue'}).click();await form.locator('[name=privacy]').selectOption('public');await form.locator('[name=gallery]').check();
  const date=new Date(Date.now()+9*3600000).toISOString().slice(0,16);await form.locator('[name=publicationLocal]').fill(date);
  await page.getByRole('button',{name:'Review and publish'}).click();await page.getByRole('button',{name:'Schedule letter',exact:true}).click();await page.getByText('Your letter is scheduled.').waitFor();
  const key=await page.locator('#key').inputValue(),link=await page.getByLabel('Recipient link').inputValue();
  await page.getByRole('link',{name:'Open management'}).click();await page.getByLabel('Management key').fill(key);await page.getByRole('button',{name:'Load letter'}).click();
  await page.getByRole('button',{name:'Cancel schedule and publish now'}).click();await page.getByRole('button',{name:'Publish now',exact:true}).click();await page.getByText('Letter published.',{exact:true}).waitFor();
  await page.goto(link);await page.getByRole('button',{name:'Open envelope'}).click();await page.locator('.paper.center .message').waitFor();
  assert.equal(await page.locator('#audio').evaluate(a=>a.paused),true);await page.locator('#audio').evaluate(a=>a.play());await page.locator('#audio').evaluate(a=>a.pause());
  await page.goto(base+'/my-letters');await page.getByRole('button',{name:'Favorite',exact:true}).click();await page.goto(base+'/favorites');await page.getByRole('heading',{name:'Browser letter'}).waitFor();
  await page.goto(base+'/recent');await page.getByRole('heading',{name:'Browser letter'}).waitFor();
  assert.deepEqual(errors,[]);console.log('Browser smoke passed: 14 pages at four widths, menu, category picker, draft reload, preview, WAV switching, schedule, management, reveal, favorites and history.');
 });
} finally {if(browser)await browser.close();for(const path of created)await unlink(path);}
