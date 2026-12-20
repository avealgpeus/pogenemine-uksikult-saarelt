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
  const compare = "SELECT k.nimi,r.nimi,l.kogus,k.energiakulu,2*k.energiakulu FROM kohad k JOIN leiud l ON k.id=l.piirkond_id JOIN ressursid r ON r.id=l.ressurss_id WHERE k.nimi IN ('Palmisalu','Mäenõlv') AND l.kogus>0 ORDER BY 1 DESC";
  assert.match(await a.innerText("#mission"), /Puidukohad on leitud! Sihtkoha valimisel arvesta ka teiste ressurssidega/);
  assert.match(await a.innerText("#mission"), /võrdle SQL-päringu abil Palmisalu ja Mäenõlva varusid ning retkeks kuluvat energiat/);
  assert.equal(await choices.count(),0);
  await query(compare+" LIMIT 5");
  assert.equal(await choices.count(),0);
  await query(compare.replace("2*k.","3*k."));
  assert.equal(await choices.count(),0);
  await query(compare);
  assert.equal(await a.locator("#results tbody tr").count(),6);
  assert.ok(await a.locator("#results").evaluate(el=>el.scrollHeight<=el.clientHeight));
  assert.equal(await choices.count(), 2);
  assert.equal(await energy.textContent(), "20 / 20");
  assert.match(await choices.first().textContent(), /Palmisalu.*4 ⚡/);
  await choices.first().click();
  assert.match(await location.textContent(), /Palmisalu/);
  assert.match(await a.textContent("#mission"), /Mis siin leidub/);
  assert.deepEqual(await query("SELECT piirkond_id,energia FROM mangija"), ["2","16"]);
  await choices.first().click();
  assert.equal(await energy.textContent(), "12 / 20");
  const report = `SELECT nimi AS ese, COUNT(piirkond_id) AS paiku, SUM(kogus) AS kokku
    FROM leiud JOIN ressursid ON ressursid.id=leiud.ressurss_id
    WHERE kogus>0 AND ressurss_id IN (SELECT ressurss_id FROM vajadused)
    GROUP BY nimi ORDER BY nimi`;
  await a.getByText("Varude kokkuvõte",{exact:true}).click();
  await query(report.replace("SUM(kogus)", "COUNT(*)"));
  assert.match(await a.textContent("#trip"), /liida/);
  assert.equal(await choices.count(),0);
  assert.deepEqual(await query(report),["Joogivesi","1","4","Kookospähkel","1","3","Köis","2","5","Mango","3","6","Puit","3","9"]);
  await choices.filter({hasText:"Joogivesi"}).click();
  assert.match(await a.textContent("#routes"), /Reisivarud/);
  await choices.filter({hasText:"Puit"}).click();
  assert.equal(await a.locator("#routes button").count(),2);
  assert.equal(await energy.textContent(), "12 / 20");
  await a.locator("#routes button").first().click();
  assert.equal(await energy.textContent(), "8 / 20");
  await query("INSERT INTO seljakott VALUES(1,2,0),(3,1,0)");
  await choices.first().click();
  assert.deepEqual((await query(report+" DESC")).slice(0,3),["Puit","3","7"]);
  assert.match(await a.textContent("#trip"), /Puit · kotis 2\/4 · puudu 2/);
  await a.locator("#bag button").click();
  assert.match(await a.textContent("#trip"), /Kookospähkel · kotis 0\/2/);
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
  assert.equal(await choices.count(),0);
  await query(compare);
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
  await query(compare);
  await choices.first().click();
  await query("SELECT nimi FROM ressursid");
  assert.match(await a.textContent("#trip"), /Kontrolli piirkonda/);
  await query("SELECT r.nimi AS ese,l.kogus AS arv FROM ressursid r INNER JOIN leiud l ON l.ressurss_id=r.id WHERE l.piirkond_id=2 AND l.kogus>0 ORDER BY 1 DESC");
  assert.match(await a.textContent("#mission"), /Kogu varusid/);
  const bag = a.locator("#bag");
  assert.deepEqual(await a.locator("#dock .gain").allTextContents(),["+4 ⚡","+3 ⚡","+2 ⚡"]);
  assert.equal(await a.getByRole("progressbar",{name:"Mango 0/2 (puudu 2)"}).count(),1);
  await query("INSERT INTO seljakott(ressurss_id,kogus) VALUES(7,1)");
  assert.equal(await a.getByRole("progressbar",{name:"Mango 1/2 (puudu 1)"}).count(),1);
  await bag.locator("button").click();
  assert.match(await a.textContent("#dock"), /Mango 0\/2/);
  assert.deepEqual(await a.locator("#dock .gain").allTextContents(),["+4 ⚡","+3 ⚡","+2 ⚡"]);
  assert.equal(await energy.textContent(),"19 / 20");
  assert.equal(await bag.locator("button").count(),0);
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
  assert.match(await a.textContent("#dock"), /Puit 3\/4/);
  await query("DELETE FROM seljakott WHERE ressurss_id=1");
  assert.deepEqual(await query("SELECT kogus FROM seljakott"), ["1"]);
  await bag.locator("button").click();
  const search = a.locator("#searches button");
  assert.equal(await search.count(),4);
  await search.last().click();
  assert.deepEqual((await query(report)).slice(-3),["Puit","2","6"]);
  assert.match(await a.textContent("#trip"), /Kokkuvõte valmis/);
  await search.first().click();
  assert.equal(await choices.filter({hasText:"Palmisalu"}).count(),1);
  const join = " FROM leiud l JOIN ressursid r ON r.id=l.ressurss_id JOIN kohad k ON k.id=l.piirkond_id WHERE l.kogus>0 AND ";
  const materials = join + "(r.nimi='Puit' OR r.nimi='Köis') ORDER BY k.energiakulu";
  await query("SELECT k.nimi"+materials);
  assert.match(await a.textContent("#trip"), /kordusi/);
  assert.equal(await choices.count(),2);
  await query("SELECT DISTINCT k.nimi AS paik,r.nimi,l.kogus,k.energiakulu"+materials);
  assert.equal(await choices.count(),4);
  assert.equal(await choices.filter({hasText:"Vrakk"}).count(),1);
  await search.nth(1).click();
  const axe = "SELECT k.nimi,r.nimi,k.energiakulu"+join+"r.nimi LIKE '%kirves' ORDER BY 3 LIMIT 1";
  assert.deepEqual(await query(axe),["Vrakk","Kirves","2"]);
  assert.match(await a.textContent("#trip"), /õnnestus/);
  async function visit(name,id,item,remaining) {
    await choices.filter({hasText:name}).click();
    assert.equal(await location.textContent(),"📍 "+name);
    assert.equal(await energy.textContent(),remaining+" / 20");
    await query("SELECT r.nimi,l.kogus"+join+"k.id="+id);
    assert.match(await a.textContent("#mission"),/Kogu varusid/);
    await query("INSERT INTO seljakott(ressurss_id,kogus) VALUES("+item+",1)");
  }
  await visit("Vrakk",4,5,18);
  await choices.first().click();
  assert.deepEqual(await query("SELECT r.nimi,s.kogus FROM seljakott s JOIN ressursid r ON r.id=s.ressurss_id WHERE r.nimi LIKE 'Kir%' LIMIT 1"),["Kirves","1"]);
  assert.match(await a.textContent("#trip"), /õnnestus/);
  await search.nth(2).click();
  await query("SELECT k.nimi,r.nimi,l.kogus,k.energiakulu"+join+"r.nimi IN ('Kookospähkel','Joogivesi','Mango' ) ORDER BY 4");
  await visit("Allikas",5,4,13);
  await bag.getByText(/Joo/).click();
  assert.equal(await energy.textContent(),"15 / 20");
  await choices.first().click();
  await visit("Koobas",6,2,7);
  await choices.first().click();
  assert.equal(await energy.textContent(),"2 / 20");
  assert.equal(await choices.filter({hasText:"Koobas"}).isDisabled(),true);
  await a.fill("#sql", "SELECT 1; vigane");
  await a.click("#run");
  await a.click("#reset");
  assert.equal(await search.count(),0);
  assert.equal(await choices.count(),0);
  assert.equal(await a.textContent('[role="alert"]'), "");
  assert.equal(await a.locator("#results table").count(), 0);
  assert.deepEqual(await query("SELECT kogus FROM leiud WHERE piirkond_id=2 ORDER BY ressurss_id"),["3","3","2"]);
  assert.deepEqual(await query("SELECT energia,piirkond_id,merekolblik,(SELECT count(*) FROM seljakott) FROM mangija CROSS JOIN parv"), ["20","1","0","0"]);
  assert.equal(await a.evaluate(() => document.body.scrollWidth), 390);
  await b.route("**/algseis.js*", route => route.abort());
  await b.reload();
  assert.match(await b.textContent('[role="status"]'), /ebaõnnestus/);
  assert.equal(await b.isDisabled("#run"), true);
  console.log("Brauseri kontrollid läbitud.");
}

chromium.launch({ channel: "chrome" }).then(async browser => {
  try { await test(browser); } finally { await browser.close(); }
});
