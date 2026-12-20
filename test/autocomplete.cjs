// Käivita Playwrighti ja Chrome'iga: node test/autocomplete.cjs
const {chromium} = require("playwright");
const assert = require("node:assert/strict");
const url = new URL("../index.html", require("node:url").pathToFileURL(__filename)).href;

async function check(browser,width) {
  const page = await browser.newPage({viewport:{width,height:840},hasTouch:width===390});
  page.setDefaultTimeout(4000);
  page.on("pageerror", e=>console.error(e.message));
  await page.goto(url);
  await page.waitForSelector("#run:enabled");
  const input = page.locator("#sql");
  const initialHeight = await input.evaluate(el=>el.clientHeight);
  assert.ok(initialHeight >= 8*24+28);
  await input.fill(Array(15).fill("SELECT nimi, energiakulu FROM piirkonnad").join("\nUNION ALL\n"));
  assert.ok(await input.evaluate(el=>el.scrollHeight <= el.clientHeight+1 && el.clientHeight > 8*24+28));
  assert.equal(await page.locator("#colors").evaluate(el=>el.clientHeight),await input.evaluate(el=>el.clientHeight));
  await input.fill("");
  assert.equal(await input.evaluate(el=>el.clientHeight),initialHeight);
  const menu = page.locator("#suggestions");
  const options = page.getByRole("option");
  for (const [prefix,expected] of [
    ["FR",null],["WH",null],["se","SELECT"],["SELECT nimi fr","FROM"],
    ["SELECT nimi FROM pi","piirkonnad"],["SELECT * FROM piirkonnad WH","WHERE"],
    ["SELECT nimi FROM piirkonnad WHERE en","energiakulu"],
    ["SELECT nimi FROM piirkonnad ORD","ORDER BY"],
    ["SELECT * FROM mangija WHERE en","energia"],
    ["SELECT * FROM leiud JOIN re","ressursid"],
    ["SELECT * FROM leiud AS l WHERE l.ko","kogus"],
    ["INSERT IN","INTO"],["UPDATE parv SET me","merekolblik"],
    ["DELETE FR","FROM"],["SELECT 1;\nse","SELECT"],
    ["SELECT 'SE",null],["SELECT 1 -- FR",null],["SELECT /* FR",null]
  ]) {
    await input.fill(prefix);
    const list=await options.allTextContents();
    assert.equal(list[0]??null,expected,prefix+" → "+list.join(", "));
    if (prefix.endsWith("WHERE en")) assert.equal(list.length,1);
  }
  await input.fill("SELECT * FROM ");
  assert((await options.allTextContents()).includes("piirkonnad"));
  await input.fill("UPDATE ");
  assert(!(await options.allTextContents()).includes("piirkonnad"));
  await input.fill("SELECT en");
  await input.press("ArrowDown");
  const selected=await menu.locator('[aria-selected=true]').textContent();
  await input.press("Enter");
  assert.equal(await input.inputValue(),"SELECT "+selected);
  await input.fill("SELECT ni FROM piirkonnad");
  await input.press("Home");
  for(let i=0;i<9;i++) await input.press("ArrowRight");
  await input.press("Control+Space");
  await input.press("Tab");
  assert.equal(await input.inputValue(),"SELECT nimi FROM piirkonnad");
  await input.fill("se");
  await input.press("Escape");
  assert.equal(await menu.isVisible(),false);
  await input.fill("");
  await input.pressSequentially("SE");
  if(width===390) await options.first().tap();
  else await options.first().click();
  assert.equal(await input.inputValue(),"SELECT");
  assert.equal(await page.locator("#colors span").textContent(),"SELECT");
  await input.fill("SELECT\n 1 AS en");
  await page.click("#run");
  assert.equal(await page.textContent("#results td"),"1");
  await input.fill("SELECT 2 AS en");
  await input.press("Control+Enter");
  assert.equal(await page.textContent("#results td"),"2");
  await input.fill("SELEC 1");
  await input.press("Control+Enter");
  assert.match(await page.textContent('[role=alert]'),/syntax error/);
  await input.fill("SELECT * FROM pi");
  assert.equal(await page.evaluate(()=>document.body.scrollWidth),width);
  await page.click("#reset");
  assert.equal(await input.inputValue(),"");
  assert.equal(await menu.isVisible(),false);
  console.log(width,"OK");
}

chromium.launch({channel:"chrome"}).then(async browser=>{
  try { for (const width of [1280,390]) await check(browser,width); }
  finally {await browser.close();}
});
