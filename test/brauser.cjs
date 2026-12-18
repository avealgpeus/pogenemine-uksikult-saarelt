// Vajab Playwrighti ja Chrome'i. Käivita käsuga node test/brauser.cjs
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const url = new URL("../index.html", require("node:url").pathToFileURL(__filename)).href;

async function test(browser) {
  const context = await browser.newContext({ viewport: { width: 390, height: 840 } });
  const a = await context.newPage();
  const b = await context.newPage();
  for (const page of [a,b]) {
    page.setDefaultTimeout(4000);
    await page.goto(url);
    await page.waitForSelector("#run:enabled");
  }
  async function query(sql, page = a) {
    await page.fill("#sql", sql);
    await page.click("#run");
    assert.equal(await page.textContent('[role="alert"]'), "");
    return page.locator("#results td").allTextContents();
  }
  assert.deepEqual(await query("SELECT nimi, energiakulu FROM piirkonnad WHERE puit >= 2 ORDER BY energiakulu"),
    ["Palmisalu","4","Mäenõlv","7"]);
  assert.deepEqual(await a.locator("th").allTextContents(), ["nimi","energiakulu"]);
  const choices = a.locator("#trip button");
  const energy = a.locator(".olek strong").first();
  const location = a.locator("figure [aria-current]");
  assert.equal(await choices.count(), 2);
  assert.equal(await energy.textContent(), "20 / 20");
  assert.match(await choices.first().textContent(), /Palmisalu.*4 ⚡/);
  await choices.first().click();
  assert.match(await location.textContent(), /Palmisalu/);
  assert.match(await a.textContent("#mission"), /Mis siin leidub/);
  assert.deepEqual(await query("SELECT piirkond_id,energia FROM mangija"), ["2","16"]);
  await choices.first().click();
  assert.equal(await energy.textContent(), "12 / 20");
  await a.click("#reset");
  assert.equal(await choices.count(), 0);
  assert.match(await a.textContent("#mission"), /Kust leida/);
  const base = "SELECT nimi, energiakulu FROM piirkonnad WHERE puit >= 2 ORDER BY energiakulu";
  for (const [sql,hint] of [[base+" LIMIT 1", /puudub/], [base+" DESC", /kasvavalt/],
    ["SELECT nimi, energiakulu FROM piirkonnad", /Liiga palju/]]) {
    await query(sql);
    assert.match(await a.textContent("#trip"), hint);
    assert.equal(await choices.count(), 0);
    assert.equal(await energy.textContent(), "20 / 20");
  }
  await query("select nimi as paik, energiakulu as kulu from piirkonnad where puit > 1 order by 2");
  await choices.last().click();
  assert.match(await location.textContent(), /Mäenõlv/);
  assert.equal(await energy.textContent(), "13 / 20");
  await choices.first().click();
  assert.equal(await choices.last().isDisabled(), true);
  assert.deepEqual(await query("SELECT piirkond_id,energia FROM mangija"), ["1","6"]);
  await a.click("#reset");
  assert.match(await location.textContent(), /Rand/);
  assert.equal(await choices.count(), 0);
  await query("SELECT * FROM seljakott");
  assert.equal(await a.textContent("caption"), "0 rida.");
  await a.fill("#sql", "SELEC 1");
  await a.click("#run");
  assert.match(await a.textContent('[role="alert"]'), /syntax error/);
  assert.equal(await a.inputValue("#sql"), "SELEC 1");
  assert.deepEqual(await query("SELECT NULL, '<b>test</b>'"), ["NULL","<b>test</b>"]);
  await query(base);
  await choices.first().click();
  await query("SELECT nimi FROM ressursid");
  assert.match(await a.textContent("#trip"), /Kontrolli piirkonda/);
  await query("SELECT r.nimi AS ese,l.kogus AS arv FROM ressursid r INNER JOIN leiud l ON l.ressurss_id=r.id WHERE l.piirkond_id=2 AND l.kogus>0 ORDER BY 1 DESC");
  assert.match(await a.textContent("#mission"), /Kogu varusid/);
  const bag = a.locator("#bag");
  await query("INSERT INTO seljakott(ressurss_id,kogus) VALUES(7,1)");
  await bag.locator("button").click();
  assert.equal(await energy.textContent(),"19 / 20");
  assert.equal(await bag.textContent(),"");
  await query("INSERT INTO seljakott VALUES(1,2,0)");
  assert.deepEqual(await query("SELECT puit FROM piirkonnad WHERE id IN (2,3) ORDER BY id"), ["1","5"]);
  assert.equal(await bag.locator("button").count(),0);
  assert.deepEqual(await query("SELECT kogus FROM seljakott"), ["2"]);
  assert.deepEqual(await query("SELECT kogus FROM seljakott", b), []);
  await query("INSERT INTO seljakott VALUES(1,1,0)");
  await a.fill("#sql","INSERT INTO seljakott VALUES(1,1,0)");
  await a.click("#run");
  assert.match(await a.textContent('[role="alert"]'), /piisavalt/);
  assert.deepEqual(await query("SELECT kogus FROM seljakott"), ["3"]);
  await query("INSERT INTO seljakott VALUES(3,2,0)");
  await bag.locator("button").click();
  assert.equal(await energy.textContent(),"20 / 20");
  assert.equal(await bag.locator("button").isDisabled(),true);
  await choices.first().click();
  assert.match(await bag.textContent(), /Puit × 3/);
  await query("DELETE FROM seljakott WHERE ressurss_id=1");
  assert.deepEqual(await query("SELECT kogus FROM seljakott"), ["1"]);
  await bag.locator("button").click();
  await query("UPDATE mangija SET energia=5,piirkond_id=5; UPDATE parv SET merekolblik=1; INSERT INTO seljakott VALUES(4,1,0)");
  assert.deepEqual(await a.locator(".olek strong").allTextContents(), ["5 / 20","1 ühik","Valmis"]);
  await bag.getByText(/Joo/).click();
  assert.equal(await energy.textContent(),"7 / 20");
  await a.fill("#sql", "SELECT 1; vigane");
  await a.click("#run");
  await a.click("#reset");
  assert.equal(await a.textContent('[role="alert"]'), "");
  assert.equal(await a.locator("#results table").count(), 0);
  assert.deepEqual(await query("SELECT kogus FROM leiud WHERE piirkond_id=2 ORDER BY ressurss_id"),["3","3","2"]);
  assert.deepEqual(await query("SELECT energia,piirkond_id,merekolblik,(SELECT count(*) FROM seljakott) FROM mangija CROSS JOIN parv"), ["20","1","0","0"]);
  assert.equal(await a.evaluate(() => document.body.scrollWidth), 390);
  await b.route("**/algseis.js", route => route.abort());
  await b.reload();
  assert.match(await b.textContent('[role="status"]'), /ebaõnnestus/);
  assert.equal(await b.isDisabled("#run"), true);
  console.log("Brauseri kontrollid läbitud.");
}

chromium.launch({ channel: "chrome" }).then(async browser => {
  try { await test(browser); } finally { await browser.close(); }
});
