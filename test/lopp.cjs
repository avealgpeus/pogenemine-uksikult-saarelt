// Käivita Chrome'i ja Playwrightiga: node test/lopp.cjs
const {chromium} = require("playwright");
const {pathToFileURL} = require("node:url");

async function test(browser, eatMango) {
  const page = await browser.newPage({viewport:{width:390,height:840}});
  await page.goto(new URL("../index.html",pathToFileURL(__filename)).href);
  await page.waitForSelector("#run:enabled");
  await page.evaluate(async eatMango => {
    const el = selector => document.querySelector(selector);
    function check(ok,reason) {
      if (!ok) throw Error(reason+" / "+el("#dock").innerText+" / "+el("#trip").innerText);
    }
    function click(area,text) {
      const button = [...document.querySelectorAll(area+" button")].find(b=>b.textContent.includes(text));
      check(button && !button.disabled,"Nupp puudub: "+text);
      button.click();
    }
    function sql(text,fail=false) {
      el("#sql").value=text;
      el("#run").click();
      const err=el('[role=alert]').textContent;
      check(Boolean(err)===fail,text+" "+err);
      return [...document.querySelectorAll("#results td")].map(cell=>cell.textContent).join(",");
    }
    const first="SELECT nimi,energiakulu FROM piirkonnad WHERE puit>=2 ORDER BY energiakulu";
    const join=" FROM kohad k JOIN leiud l ON k.id=l.piirkond_id JOIN ressursid r ON r.id=l.ressurss_id WHERE l.kogus>0 AND ";
    function plan() {
      check(el("#progress").textContent.includes("0/10") && !el("#searches button"),"Algseis");
      check(el("#tasks [aria-current]").textContent.includes("Kust leida"),"Puiduotsing aktiivne");
      check(el("#tasks").textContent.split("🔒").length===10,"Üheksa lukku");
      sql(first);
      check(el("#progress").textContent.includes("1/10") && el("#tasks [aria-current]").textContent.includes("võrdlus"),"Võrdlus aktiivne");
      check(!el("#trip button"),"Enne võrdlust ei saa teele asuda");
      sql("SELECT k.nimi,r.nimi,l.kogus,k.energiakulu,k.energiakulu*2"+join+"k.id IN (2,3)");
      check(el("#progress").textContent.includes("2/10") && !el("#searches button"),"Retk veel tegemata");
      check(!el("figure .visited"),"Päring ei ole külastus");
    }
    const materials="SELECT DISTINCT k.nimi,r.nimi,l.kogus,k.energiakulu"+join+"(r.nimi='Puit' OR r.nimi='Köis') ORDER BY 4";
    function collect(name,id,values) {
      click("#trip",name);
      if (id===3 || id===4) {
        const checkSurvey=()=>{
          check(el("#mission h2").textContent==="Mis siin leidub?","Leidude otsing");
          check(!/INSERT|Siin leidub kirves/.test(el("main").innerText),"Enneaegne kogumisjuhis");
          check(el("#dock").textContent.includes("Kirves 0/1"),"Kirve vajadus");
        };
        checkSurvey();
        sql("SELECT r.nimi,l.kogus"+join+"k.id="+id+" LIMIT 1");
        checkSurvey();
      }
      sql("SELECT r.nimi,l.kogus"+join+"k.id="+id);
      check(el("#mission p").textContent.includes("INSERT"),"Kogumisjuhis");
      if (id===3 || id===4) {
        const items=el("#mission aside").textContent;
        check(items.includes("Kirves (ID 5) × 1") && items.includes("Puit (ID 1)") &&
          items.includes(id===3 ? "Mango (ID 7) × 3" : "Köis (ID 2) × 2"),"Kohalikud leiud");
      }
      sql("INSERT INTO seljakott(ressurss_id,kogus) VALUES "+values);
      click("#trip","Tagasi");
    }
    async function restart() {
      click("#ending","Alusta");
      await new Promise(resolve=>setTimeout(resolve,10));
      check(el("#progress").textContent.endsWith("SQL 0/18") && !el("#ending").open && !el("#bag button") && !el("#trip button"),"Algseis");
      check(sql("SELECT energia,piirkond_id,merekolblik FROM mangija CROSS JOIN parv")==="20,1,0","Lähtestamine");
    }
    if (eatMango) {
      plan();
      click("#trip","Mäenõlv");
      sql("SELECT r.nimi,l.kogus"+join+"k.id=3");
      sql("INSERT INTO seljakott(ressurss_id,kogus) VALUES (1,5),(5,1),(7,3)");
      check(el("#mission h2").textContent==="Mäenõlva varud on otsas","Asukoha nimi");
      check(el("#mission em") && el("#mission").textContent.includes("süüa või juua"),"Energiavihje");
      check(el(".olek").textContent.includes("9 ühikut"),"Koguarv");
      check(el("#dock #bag button") && document.body.scrollWidth<=390,"Reisivarude nupp");
      click("#bag","Söö +3");
      check(el("#dock").textContent.includes("Mango 2/2") && el(".olek").textContent.includes("16 / 20"),"Mango kasutamine");
      click("#trip","Tagasi");
      click("#trip","Palmisalu");
      sql("SELECT r.nimi,l.kogus"+join+"k.id=2");
      check(el("#mission h2").textContent==="Kogu varusid","Kookospähkleid napib");
      sql("INSERT INTO seljakott(ressurss_id,kogus) VALUES(3,3),(7,2)");
      click("#bag","Söö +4");
      click("#bag","Söö +3");
      click("#bag","Söö +3");
      check(el("#mission h2").textContent.includes("Kõik vajalik") &&
        el("#mission aside").textContent.includes("Puit (ID 1) × 3") &&
        el("#trip").textContent.includes("Võid randa"),"Üleliigne puit Palmisalus");
      sql("UPDATE mangija SET energia=3");
      check(el("#trip button").disabled && el("#trip").textContent.includes("puudu 1"),"Tagasitee energia");
      check(el("#trip button").textContent.endsWith("Kulu 4 ⚡ · Energiat ei jätku"),"Puuduv energia");
      sql("UPDATE mangija SET piirkond_id=3");
      sql("UPDATE mangija SET energia=20");
      check(!el("#mission em") && el("#bag button").disabled,"Täis energia");
      sql("DELETE FROM seljakott WHERE ressurss_id IN (3,7); UPDATE mangija SET energia=13");
      check(!el("#mission em") && !el("#bag button"),"Toit on otsas");
      el("#reset").click();
      await new Promise(resolve=>setTimeout(resolve,10));
    }
    sql("UPDATE parv SET merekolblik=1",true);
    plan();
    collect("Palmisalu",2,"(1,3),(3,2),(7,2)");
    check(el("figure .visited").textContent==="✓ Palmisalu","Külastatud Palmisalu");
    const progress=n=>check(el("#progress").textContent.includes((n+4)+"/10") &&
      document.querySelectorAll("#tasks .done").length===n+4,"Edenemine "+n);
    progress(0);
    check(!el("#dock > button"),"Materjale napib");
    sql(materials);
    progress(0);
    sql(materials);
    progress(0);
    check(document.querySelectorAll("#searches button").length===1,"Kirves enne koju jõudmist");
    collect("Vrakk",4,"(1,1),(2,2),(5,1)");
    progress(1);
    function active(name) {
      check(el("#searches [aria-current][aria-pressed=true]")?.textContent.includes(name) &&
        el("#mission h2").textContent===name,"Aktiivne ülesanne "+name);
    }
    active("Kirve kontroll");
    sql("SELECT r.nimi,s.kogus FROM seljakott s JOIN ressursid r ON r.id=s.ressurss_id WHERE r.nimi LIKE 'Kir%' LIMIT 1");
    check(el("#searches").textContent.includes("Kirves olemas"),"Kirves olemas");
    progress(2);
    active("Reisivarud");
    check(el("#trip").textContent.includes("Kontroll õnnestus") && el("#results td").textContent==="Kirves","Kirve tagasiside");
    check(el("#searches").textContent.includes("Leia joogivett"),"Ainult joogivesi");
    sql("SELECT k.nimi,l.kogus,k.energiakulu"+join+"r.nimi IN ('Joogivesi') ORDER BY 3");
    progress(2);
    check(document.querySelectorAll("#searches button").length===3,"Kokkuvõte lukus");
    collect("Allikas",5,"(4,2)");
    progress(3);
    active("Varude kokkuvõte");
    click("#searches","Reisivarud");
    active("Reisivarud");
    sql("SELECT r.nimi,v.kogus FROM vajadused v JOIN ressursid r ON r.id=v.ressurss_id WHERE v.otstarve='reis'");
    check(el("#trip").textContent.includes("kontrollitud"),"Reisivarude kontroll");
    progress(3);
    click("#searches","Varude kokkuvõte");
    sql("SELECT nimi,SUM(kotis),COUNT(*) FROM pakkimine GROUP BY nimi");
    check(el("#trip").textContent.includes("varud on koos") && !el("#trip button"),"Kõik koos");
    progress(4);
    check(document.body.scrollWidth<=390,"Otsingute laius");
    click("#dock","Alusta ehitamist");
    sql("DELETE FROM seljakott",true);
    sql("DELETE FROM seljakott WHERE ressurss_id=1",true);
    check(sql("SELECT sum(kogus) FROM seljakott")==="13","Vale kustutamine");
    sql("DELETE FROM seljakott WHERE ressurss_id IN (1,2)");
    sql("UPDATE parv SET merekolblik=1 WHERE id=2",true);
    check(!el("#raft-command"),"Vigase käsu kinnitus");
    const command="UPDATE parv\nSET merekolblik = 1\nWHERE id = 1;";
    sql(command);
    check(el("#raft-command").textContent===command && el(".raft-progress").textContent.includes("10/10 · SQL-i võimalused 18/18"),"Viimane käsk ja loendurid");
    check(sql("SELECT sum(kogus) FROM seljakott")==="7","Varude säilimine");
    check(sql("SELECT kogus FROM seljakott WHERE ressurss_id=5")==="1","Kirves säilib");
    check(el("#mission").textContent.includes("Laadi reisivarud nüüd") && !el("#trip button") && el("#bag").textContent.includes("Reisivarud kogutud"),"Laadimise juhis");
    if (eatMango) {
      click("#bag","Söö +3");
      check(!el("#bag").textContent.includes("Reisivarud kogutud") && !el(".departure"),"Puuduvad varud");
      check(el('#dock progress[aria-label="Mango 1/2 (puudu 1)"]'),"Üks mango puudu");
      check(!el("#dock > button"),"Ühe mangoga ei saa laadida ega väljuda");
      return;
    }
    check(el("#dock").textContent.includes("Mango 2/2 ✓"),"Mango kogus");
    click("#dock","Laadi");
    check(el('#bag [data-resource="7"]').textContent.includes("Pardal"),"Mangod pardal");
    check(!el("#bag button"),"Pardal olevat toitu ei tohi süüa");
    check(el("#mission").textContent.includes("Asu merele") && el("#bag").textContent.includes("Reisivarud pardal"),"Väljumise juhis");
    click("#dock","Tõsta");
    check(el("#raft-command").textContent===command,"Kinnitatud käsk säilib");
    check(el("#mission").textContent.includes("Laadi reisivarud nüüd"),"Uuesti laadimine");
    check(!el("#bag").textContent.includes("Pardal"),"Kõik varud on kotis");
    check(el("#bag button") && !el("#dock").textContent.includes("Asu merele"),"Varud kotis");
    check(el("#dock").textContent.includes("Mango 2/2 ✓"),"Mango kogus");
    click("#dock","Laadi");
    check(document.body.scrollWidth<=390,"Mobiilivaate laius");
    check(el("#progress").textContent.includes("10/10 · SQL 18/18"),"Kõik võtted "+el("#progress").textContent);
    click("#dock","Asu merele");
    check(el("#ending").open && el("#outcome").textContent.includes("Pääsesid"),"Võit");
    check(!el("#score").hidden && el("#tripCount").textContent==="3" &&
      el("#finalEnergy").textContent==="2/20","Võidu tulemused "+el("#score").innerText);
    check(el("#ending").scrollWidth<=el("#ending").clientWidth,"Võiduakna laius");
    await restart();
    plan();
    collect("Mäenõlv",3,"(5,1)");
    check(el("#searches button").textContent.includes("Materjalid") && document.querySelectorAll("#searches button").length===1,"Kirves lukus");
    sql(materials);
    const axeQuery="SELECT r.nimi,s.kogus FROM seljakott s JOIN ressursid r ON r.id=s.ressurss_id WHERE r.nimi LIKE 'Kir%' LIMIT 1";
    click("#trip","Vrakk");
    click("#trip","Tagasi");
    progress(0);
    check(document.querySelectorAll("figure .visited").length===2,"Mäenõlv ja Vrakk on külastatud");
    click("#trip","Vrakk");
    check(el("figure .siin").textContent==="📍 Vrakk" && el("figure .visited").textContent==="✓ Mäenõlv","Korduskülastus");
    check(el("#ending").open && el("#outcome").textContent.includes("lõppes"),"Kaotus");
    check(el("#score").hidden,"Kaotus ei näita võidutulemusi");
    await restart();

    plan();
    collect("Mäenõlv",3,"(1,5),(5,1),(7,3)");
    click("#bag","Söö +3");
    check(el("#searches").textContent.includes("Leia köit") && !/puit/i.test(el("#mission").textContent),"Ainult köis");
    const ropeOnly="SELECT DISTINCT k.nimi,l.kogus,k.energiakulu"+join+"r.nimi='Köis' ORDER BY 3";
    sql(materials);
    progress(0);
    for (const bad of [ropeOnly+" DESC",ropeOnly.replace("l.kogus,","99,"),ropeOnly.replace("l.kogus,","").replace("BY 3","BY 2")]) {
      sql(bad);
      progress(0);
      check(!el("#trip").textContent.includes("Vrakk"),"Vale vastus avas Vraki");
    }
    check(sql(ropeOnly)==="Vrakk,2,2,Koobas,3,5","Köie kogused ja kulu");
    progress(0);
    sql(ropeOnly);
    progress(0);
    check(el("#trip").textContent.includes("Vrakk · Kulu 2 ⚡ · Energiat jääb 7 ⚡"),"Vraki energiakulu");
    click("#trip","Vrakk");
    check(el("#trip button").textContent==="Tagasi randa · Kulu 2 ⚡ · Energiat jääb 5 ⚡","Tagasitee kulu");
    sql("SELECT r.nimi,l.kogus"+join+"k.id=4");
    sql("INSERT INTO seljakott VALUES(2,2,0)");
    progress(0);
    click("#trip","Tagasi");
    progress(1);
    active("Kirve kontroll");
    click("#searches","Materjalid");
    active("Materjalid");
    check(el("#mission p").textContent.includes("Kontrolli"),"Materjalid koos");
    sql("SELECT r.nimi,v.kogus FROM vajadused v JOIN ressursid r ON r.id=v.ressurss_id WHERE v.otstarve='ehitus'");
    check(el("#trip").textContent.includes("kontrollitud"),"Ehituskoguste kontroll");
    sql("DELETE FROM seljakott WHERE ressurss_id=1");
    check(el("#searches").textContent.includes("Leia puitu") && !/köi/i.test(el("#mission").textContent),"Ainult puit");
    sql("SELECT DISTINCT k.nimi,l.kogus,k.energiakulu"+join+"r.nimi='Puit' ORDER BY 3");
    check(el("#trip").textContent.includes("õnnestus"),"Puidu otsing");
    el("#reset").click();
    await new Promise(resolve=>setTimeout(resolve,10));

    for (const [action,item] of [["Söö +3","mangosid"],["Söö +4","kookospähkleid"],["Joo +2","joogivett"]]) {
      plan();
    collect("Palmisalu",2,"(3,2),(7,2)");
    sql(materials);
    sql("UPDATE mangija SET piirkond_id=3; INSERT INTO seljakott VALUES(1,4,0); UPDATE mangija SET piirkond_id=4; INSERT INTO seljakott VALUES(2,2,0); UPDATE mangija SET piirkond_id=1");
    click("#searches","Kirve kontroll");
    sql("SELECT k.nimi,r.nimi,k.energiakulu"+join+"r.nimi LIKE 'Kir%' ORDER BY 3 LIMIT 1");

    sql("UPDATE mangija SET piirkond_id=5; INSERT INTO seljakott VALUES(4,2,0); UPDATE mangija SET piirkond_id=1");
      click("#searches","Reisivarud");
      click("#bag",action);
      check(el("#searches").textContent.includes("Leia "+item),item);
      await restart();
    }
    // Eraldi piirjuhtum: ülejääk ja null energia rannas.
    plan();
    collect("Palmisalu",2,"(7,1)");
    sql("DELETE FROM seljakott WHERE ressurss_id=7");
    sql(`UPDATE mangija SET piirkond_id=3; INSERT INTO seljakott VALUES(1,5,0);
         UPDATE mangija SET piirkond_id=6; INSERT INTO seljakott VALUES(2,3,0);
         UPDATE mangija SET piirkond_id=2; INSERT INTO seljakott VALUES(3,2,0);
         UPDATE mangija SET piirkond_id=5; INSERT INTO seljakott VALUES(4,2,0);
         UPDATE mangija SET piirkond_id=1, energia=0;`);
    check(!el("#ending").open,"Enneaegne kaotus");
    check(!el("#dock > button") && el("#dock").textContent.includes("too kirves"),"Ilma kirveta ehitus");
    sql("UPDATE mangija SET piirkond_id=6; INSERT INTO seljakott VALUES(5,1,0); UPDATE mangija SET piirkond_id=1");
    check(!el("#dock > button"),"Enneaegne ehitus");
    sql("SELECT r.nimi,v.kogus FROM vajadused v JOIN ressursid r ON r.id=v.ressurss_id WHERE v.otstarve='ehitus'");
    click("#searches","Kirve kontroll");
    sql(axeQuery);
    click("#searches","Reisivarud");
    sql("SELECT k.nimi,l.kogus,k.energiakulu"+join+"r.nimi='Mango' ORDER BY 3");
    sql("UPDATE mangija SET piirkond_id=3; INSERT INTO seljakott VALUES(7,2,0); UPDATE mangija SET piirkond_id=1");
    click("#searches","Varude kokkuvõte");
    sql("SELECT nimi,SUM(kotis),COUNT(*) FROM pakkimine GROUP BY nimi");
    sql("SELECT 'DISTINCT' /* OR */");
    sql("SELECT DISTINCT x FROM abc",true);
    check(!el("#dock > button") && el("#unlockHint").innerText.includes("DISTINCT"),"Puuduvad võtted");
    sql("SELECT DISTINCT nimi FROM piirkonnad WHERE id=2 OR id=3");
    sql("DELETE FROM seljakott WHERE ressurss_id=7");
    click("#dock","Alusta ehitamist");
    sql("DELETE FROM seljakott WHERE ressurss_id<3");
    sql("UPDATE parv SET merekolblik=1 WHERE id IN (1)");
    check(sql("SELECT kogus FROM seljakott ORDER BY ressurss_id")==="1,1,2,2,1","Materjalide ülejääk ja kirves");
  }, eatMango);
  console.log(eatMango ? "Üks mango ei luba väljuda." : "Võit, kaotus, lähtestamine ja ülejäägid kontrollitud.");
}

chromium.launch({channel:"chrome"}).then(async browser=>{
  try { await test(browser,true); await test(browser,false); } finally { await browser.close(); }
});
