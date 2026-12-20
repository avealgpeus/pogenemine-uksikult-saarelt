"use strict";
const editor = document.querySelector("#sql");
const completion = setupCompletion(editor);
const run = document.querySelector("#run");
const reset = document.querySelector("#reset");
const results = document.querySelector("#results");
const message = document.querySelector('[role="status"]');
const error = document.querySelector('[role="alert"]');
const stats = document.querySelectorAll(".olek strong");
const empty = results.textContent;
let db;
let SQLite;
let phase = "collect";
let raftCommand = "";
const dock = document.querySelector("#dock");
const ending = document.querySelector("#ending");
ending.oncancel = event => event.preventDefault();
ending.querySelector("button").onclick = start;
const mission = document.querySelector("#mission");
const initialMission = mission.innerHTML;
const trip = document.querySelector("#trip");
let solved = false;
let compared = false;
const surveyed = new Set();
const visited = new Set();
const unlocked = new Set();
const completed = new Set();
const located = new Set();
let search = 0;
let trips = 0;
let collected = false;
const practised = new Set();
const skills = ["SELECT","FROM","DISTINCT","WHERE","võrdlus","AND","OR","IN","LIKE","ORDER BY","LIMIT","INNER JOIN","COUNT","SUM","GROUP BY","INSERT","DELETE","UPDATE"];
const missingSkills = () => skills.slice(0,15).filter(s=>!practised.has(s));

// Loenda vaid käivitatud päringu SQL-i sõnu, mitte kommentaare, väärtusi ega nimesid.
function sqlWords(statement) {
  return statement.replace(/--[^\n]*|\/\*[\s\S]*?(?:\*\/|$)|'(?:''|[^'])*'|"(?:""|[^"])*"|\x60[^\x60]*\x60|\[[^\]]*\]/g,
    token=>token.startsWith("'") && /[%_]/.test(token) ? " ?pattern " :
      token.startsWith("--") || token.startsWith("/*") ? " " : " ? ")
    .toUpperCase().replace(/\s+/g," ").trim();
}
function readSkills(sql) {
  if (!/^(SELECT|WITH)\b/.test(sql)) return [];
  return skills.slice(0,15).filter(key=>{
    switch (key) {
      case "võrdlus": return /[=<>]/.test(sql);
      case "INNER JOIN": return /\bJOIN\b[^;]*\bON\b/.test(sql.replace(/\b(?:LEFT|RIGHT|FULL|CROSS)(?: OUTER)? JOIN\b/g," "));
      case "LIKE": return /\bLIKE\s*\(?\s*\?PATTERN/.test(sql);
      case "IN": return /\bIN\s*\(/.test(sql);
      case "SUM": case "COUNT": return new RegExp("\\b"+key+"\\s*\\(").test(sql);
      default: return new RegExp("\\b"+key+"\\b").test(sql);
    }
  });
}

const sources = ` FROM kohad k JOIN leiud l ON k.id=l.piirkond_id
  JOIN ressursid r ON r.id=l.ressurss_id WHERE l.kogus>0 AND `;
const summary = {
  title: "Varude kokkuvõte",
  goal: "Võrdle seljakoti sisu vajadustega",
  task: "Rühmita vaate pakkimine read eseme nime järgi (GROUP BY). Kuva eseme nimi, kotis olev kogus (SUM) ja vajalik kogus (COUNT).",
  sql: `SELECT r.nimi,COALESCE(s.kogus,0),COALESCE(v.kogus,1),r.id,r.liik
        FROM ressursid r LEFT JOIN vajadused v ON r.id=v.ressurss_id
        LEFT JOIN seljakott s ON s.ressurss_id=r.id
        WHERE v.ressurss_id IS NOT NULL OR r.id=5`

};
function stockSearch(purpose) {
  const building = purpose === "ehitus";
  const missing = building && phase !== "collect" ? [] : db.exec(`SELECT v.ressurss_id
    FROM vajadused v LEFT JOIN seljakott s USING(ressurss_id)
    WHERE v.otstarve=? AND COALESCE(s.kogus,0)<v.kogus ORDER BY v.ressurss_id`,[purpose])[0]?.values ?? [];
  const title = building ? "Materjalid" : "Reisivarud";
  if (!missing.length) return {
    title, goal: building ? "Kontrolli ehituskoguseid" : "Kontrolli reisivarusid",
    task: building ? "Materjalid on olemas või juba kasutatud. Kontrolli, kui palju puitu ja köit parve ehitamiseks vaja on. Kuva materjali nimi ja vajalik kogus." :
      "Reisivarud on koos. Kontrolli, kui palju iga varu merereisiks vaja on. Kuva eseme nimi ja vajalik kogus.",
    hint: "Ühenda vajadused.ressurss_id ja ressursid.id. Vali ressursid.nimi ja vajadused.kogus, kui vajadused.otstarve = '"+purpose+"'.",
    sql: "SELECT r.nimi,v.kogus FROM vajadused v JOIN ressursid r ON r.id=v.ressurss_id WHERE v.otstarve='"+purpose+"'",
    review: true
  };
  const names = {1:"Puit",2:"Köis",3:"Kookospähkel",4:"Joogivesi",7:"Mango"};
  const forms = {1:"puitu",2:"köit",3:"kookospähkleid",4:"joogivett",7:"mangosid"};
  const multiple = missing.length>1;
  const what = new Intl.ListFormat("et",{type:"disjunction"}).format(missing.map(([id])=>forms[id]));
  const items = missing.map(([id])=>names[id]);
  return {
    title, goal: "Leia "+what,
    task: "Leia paigad, kus leidub "+what+". Kuva paiga nimi, "+(multiple ? "eseme nimi, " : "")+
      "allesolev kogus ja ühe otsa energiakulu. Järjesta tulemused väikseimast energiakulust suurimani. "+
      (building ? "Kasuta DISTINCT, et vältida korduvaid ridu." : "Kasuta IN-loendit."),
    names: items.join(", "),
    ordered: true,
    sql: "SELECT DISTINCT k.nimi,"+(multiple ? "r.nimi," : "")+"l.kogus,k.energiakulu"+sources+
      "r.nimi IN ('"+items.join("','")+"') ORDER BY k.energiakulu"
  };
}
const searches = [
  { title: "Materjalid" },
  {
    title: "Kirves",
    names: "Kirves",
    goal: "Leia kirves",
    task: "Leia väikseima energiakuluga paik, kus on veel mõni kirves. Näita paiga nime, eseme nime ja energiakulu. Kasuta LIKE mustrit '%kirves', ORDER BY ja LIMIT.",
    sql: "SELECT k.nimi,r.nimi,k.energiakulu" + sources +
      "r.nimi LIKE '%kirves' ORDER BY k.energiakulu LIMIT 1"
  },
  { title: "Reisivarud" },
  summary
];

function showSummary(stock, rows, energy) {
  mission.querySelector("aside").textContent =
    "Vaates pakkimine on iga vajaliku ühiku kohta üks rida. Vali nimi, SUM(kotis) AS kotis ja COUNT(*) AS vaja. Kirves on samuti nimekirjas.";
  if (rows) {
    const expected = new Map(stock.map(([name,held,need])=>[name,[held,need]]));
    for (const [name,held,need,...extra] of rows) {
      const pair = expected.get(name);
      if (!pair || extra.length || held!==pair[0] || need!==pair[1]) {
        trip.textContent = "Kontrolli eseme nime ja koguseid. Kasuta kotis oleva koguse jaoks SUM ja vajaduse jaoks COUNT.";
        return;
      }
      expected.delete(name);
    }
    if (expected.size) {
      trip.textContent = "Näita kõiki kuut eset, ka neid, mida kotis veel pole.";
      return;
    }
    completed.add(search);
  }
  if (!completed.has(search)) return;
  const routes = document.createElement("div");
  routes.id = "routes";
  const missing = stock.filter(([,held,need,,type])=>held<need && (phase==="collect" || type!=="materjal"));
  trip.textContent = missing.length ? "Vali puuduv varu, et võrrelda sihtkohti." : "Kõik põgenemiseks vajalikud varud on koos!";
  for (const [name,held,need,id,type] of missing) {
    const button = document.createElement("button");
    button.textContent = name + " · puudu " + (need-held);
    button.onclick = () => {

      routes.replaceChildren();
      const places = db.exec(`SELECT nimi,id,energiakulu,kogus FROM kohad JOIN leiud
        ON id=piirkond_id WHERE ressurss_id=? AND kogus>0 ORDER BY energiakulu`,[id])[0]?.values ?? [];
      const available = places.filter(([place]) => unlocked.has(place));
      const tab = id===5 ? "Kirve kontroll" : type === "materjal" ? "Materjalid" : "Reisivarud";
      routes.textContent = !places.length ? "See varu on saarel otsas." :
        available.length ? name + " · ühe otsa hind" : "Sobiva paiga avamiseks vali otsing „" + tab + "“.";
      for (const [place,key,cost,n] of available) {
        route(1,key,cost,energy,place + " · " + name + " × " + n,routes);
      }
    };
    trip.append(button);
  }
  if (phase==="ready") trip.append(" Ehitusmaterjalid on juba kasutatud.");
  trip.append(routes);
}

function showSearch(energy, rows) {
  searches[0] = stockSearch("ehitus");
  searches[2] = stockSearch("reis");
  // See kontroll toimub ainult rannas. Varude leidmine ja koju toomine on eri sammud.
  function checkDelivery() {
    for (const step of [0,2]) {
      if (located.has(step) && searches[step].review) completed.add(step);
    }
    if (completed.has(2) && !completed.has(3) && !searches[2].review) {
      completed.delete(2);
      if (search===3) search=2;
    }
  }
  const previousCount = completed.size;
  checkDelivery();
  if (previousCount !== completed.size) {
    search = completed.size;
    rows = undefined;
  }
  const current = searches[search];
  const axeInBag = hasAxe();
  const checkBag = current.title === "Kirves" && axeInBag;
  const expected = db.exec(checkBag
    ? "SELECT r.nimi,s.kogus FROM seljakott s JOIN ressursid r ON r.id=s.ressurss_id WHERE r.nimi LIKE 'Kir%' LIMIT 1"
    : current.sql)[0]?.values ?? [];
  const before = unlocked.size;
  // Võrdle ka korduste arvu, kuid mitte veerupealkirju ega ridade järjekorda.
  const key = values => JSON.stringify(values.map(row => JSON.stringify(row)).sort());
  const wrongOrder = current.ordered && rows?.[0]?.length === expected[0]?.length && rows?.some((row,i)=>i>0 && row.at(-1)<rows[i-1].at(-1));
  const match = current !== summary && rows && !wrongOrder && key(rows) === key(expected);
  if (match) {
    if (search===1) completed.add(search);
    else {
      located.add(search);
      checkDelivery();
    }
    if (!checkBag && !current.review) for (const [name] of expected) unlocked.add(name);
  }
  if (match && completed.size > previousCount) {
    // Hoia eelmise päringu tulemus alles, aga ära kontrolli seda uue ülesande vastu.
    search = completed.size;
    showSearch(energy);
    const feedback = current.review ? "Vajalikud kogused on kontrollitud." :
      checkBag ? "Kontroll õnnestus! Ühest kirvest piisab." :
      "Otsing õnnestus! Vali sihtkohaks " + expected[0][0] + " ja võta kirves kaasa.";
    trip.prepend(document.createTextNode(feedback));
    return;
  }
  mission.innerHTML = `<h2>${current.title === "Kirves" ? "Kirve kontroll" : current.title}</h2>
    <div>Vali ülesanded numbrite järjekorras. Tehtud otsinguid saad korrata.</div>
    <p></p>
    <aside>Kasuta ainult leide, mille <code>leiud.kogus &gt; 0</code>.
    <br><code>kohad.id = leiud.piirkond_id</code>
    <br><code>ressursid.id = leiud.ressurss_id</code>
    <br>Paik <code>kohad.nimi</code>, hind <code>kohad.energiakulu</code>,
    ese <code>ressursid.nimi</code>, kogus <code>leiud.kogus</code>.
    <br>Otsitavad varud · ${current.names ?? "Joogivesi, Mango ja Kookospähkel"}</aside>`;
  if (current.hint) mission.querySelector("aside").textContent = current.hint;
  const task = mission.querySelector("p");
  task.textContent = current.task;
  if (current.title === "Kirves") {
    task.textContent = axeInBag
      ? "Leia seljakotist kirves. Kuva selle nimi ja kogus. Kasuta LIKE mustrit 'Kir%' ja LIMIT 1."
      : current.task + " Võta leiukohast kaasa üks kirves.";
    if (axeInBag) mission.querySelector("aside").textContent =
      "Ühenda seljakott.ressurss_id ja ressursid.id. Kuva ressursid.nimi ja seljakott.kogus.";
  }
  if (current === summary) showSummary(expected, rows, energy);
  if (current === summary) return;
  if (match) {
    trip.textContent = current.review ? "Vajalikud kogused on kontrollitud." :
      checkBag ? "Kontroll õnnestus! Ühest kirvest piisab." :
      "Otsing õnnestus! Uusi sihtkohti – " + (unlocked.size - before) + ".";
    if (current.title==="Kirves" && !axeInBag && phase==="collect" && expected.length) {
      trip.textContent += " Vali sihtkohaks " + expected[0][0] + " ja uuri kohapeal, mida seal leidub.";
    }
  } else if (rows) {
    trip.textContent = wrongOrder ? "Järjesta tulemused ühe otsa energiakulu järgi kasvavalt." :
      "Kontrolli veergude järjekorda, kordusi ja allesolevaid koguseid.";
  }
  if (located.has(search) && !completed.has(search) && (!rows || match)) {
    const instruction=search===0
      ? "Too puuduvad ehitusmaterjalid randa. Siis avaneb kirve kontroll."
      : "Too puuduvad reisivarud randa. Siis avaneb varude kokkuvõte.";
    trip.textContent=(match ? "Otsing õnnestus! " : "")+instruction;
    mission.querySelector("p").textContent+=" Too puuduvad varud randa.";
  }
  const heading = document.createElement("strong");
  heading.textContent = "Avatud sihtkohad · ühe otsa hind";
  trip.append(heading);
  const places = db.exec("SELECT nimi,id,energiakulu FROM kohad ORDER BY energiakulu")[0].values;
  for (const [name,id,cost] of places) {
    if (unlocked.has(name)) route(1,id,cost,energy,name);
  }
}

function showTasks(id) {
  const opening = document.querySelector("#opening");
  const later = document.querySelector("#searches");
  const beach = id===1 && phase==="collect";
  const count = !solved ? 0 : !compared ? 1 : !surveyed.size ? 2 : !collected ? 3 :
    4 + completed.size + (phase==="ready" ? 2 : phase==="update" ? 1 : 0);
  const missing = missingSkills();
  document.querySelector("#progress").textContent = "Ülesanded "+count+"/10 · SQL "+practised.size+"/18";
  const receipt = mission.querySelector(".raft-progress");
  if (receipt) receipt.textContent = "Ülesanded "+count+"/10 · SQL-i võimalused "+practised.size+"/18";
  const hint = document.querySelector("#unlockHint");
  hint.textContent = count===8 && missing.length
    ? "Enne ehitamist harjuta veel: "+missing.join(", ")+". Käivita vabalt valitud SELECT-päring. Vajadusel vaata allolevaid näiteid."
    : count===8 && beach ? "Kui materjalid ja kirves on olemas, vali põgenemisplaanist „Alusta ehitamist“."
    : count>=4 && count<8 ? (beach ? (located.has(completed.size) ? "Kogu puuduvad varud ja naase randa." : "Järgi aktiivse ülesande juhist.") : "Jätka ülesannetega rannas.") : "";
  if (count===8 && missing.length) {
    const examples = [
      ["SELECT DISTINCT nimi FROM piirkonnad WHERE puit >= 2 ORDER BY nimi;",["SELECT","DISTINCT","FROM","WHERE","võrdlus","ORDER BY"]],
      ["SELECT nimi FROM piirkonnad WHERE (nimi LIKE 'P%' OR nimi LIKE 'M%') AND id IN (2,3) LIMIT 2;",["LIKE","AND","OR","IN","LIMIT"]],
      ["SELECT r.nimi, COUNT(*), SUM(l.kogus) FROM leiud l INNER JOIN ressursid r ON r.id=l.ressurss_id GROUP BY r.nimi;",["COUNT","SUM","INNER JOIN","GROUP BY"]]
    ];
    for (const [example,keys] of examples) if (keys.some(key=>missing.includes(key))) {
      const code=document.createElement("code");
      code.style.display="block";
      code.textContent=example;
      hint.append(code);
    }
  }
  opening.replaceChildren();
  later.replaceChildren();
  const names=["Kust leida puitu?","Varude võrdlus","Uuri kohalikke varusid","Kogu varusid",
    "Materjalid","Kirve kontroll","Reisivarud","Varude kokkuvõte","Ehita parv","Kontrolli parve"];
  names.forEach((name,n)=>{
    const i=n-4;
    const locked=n>count || (n===8 && missing.length>0) || (n===4 && !trips);
    const selectable=beach && collected && i>=0 && i<4 && !locked;
    const item=document.createElement(selectable ? "button":"div");
    const label=document.createElement("span");
    label.textContent=(n<count?"✓ ":locked?"🔒 ":"")+(n+1)+". "+name;
    item.append(label);
    (n<4?opening:later).append(item);
    if (n<count) item.className="done";
    if (selectable && count<8 ? i===search : n===count && !locked) item.setAttribute("aria-current","step");
    if (!selectable) return;
    const detail=document.createElement("span");
    detail.textContent=i===1 && hasAxe() ? "Kirves olemas" : searches[i].goal;
    item.append(detail);
    item.setAttribute("aria-pressed",i===search);
    item.onclick=()=>{
      search=i;
      results.textContent=empty;
      error.textContent="";
      message.textContent="Valitud otsing – "+name;
      refresh();
    };
  });
}

function consume(id, gain) {
  db.run("SAVEPOINT tarbi");
  try {
    db.run("UPDATE mangija SET energia=min(20,energia+?) WHERE energia<20", [gain]);
    if (!db.getRowsModified()) throw new Error("Energia on juba täis.");
    db.run("DELETE FROM seljakott WHERE ressurss_id=? AND kogus=1", [id]);
    if (!db.getRowsModified()) {
      db.run("UPDATE seljakott SET kogus=kogus-1 WHERE ressurss_id=? AND kogus>1", [id]);
      if (!db.getRowsModified()) throw new Error("Ese puudub.");
    }
    db.run("RELEASE tarbi");
    error.textContent = "";
    message.textContent = "Energia taastatud.";
    results.textContent = empty;
    refresh();
  } catch (e) {
    db.run("ROLLBACK TO tarbi; RELEASE tarbi");
    error.textContent = e.message;
  }
}

const placeNames = {2:"Palmisalu",3:"Mäenõlva",4:"Vraki",5:"Allika",6:"Koopa"};

function checkRows(rows, expected) {
  if (rows.length < expected.length) return "Mõni paik puudub. Kontrolli puidu koguse alampiiri.";
  if (rows.length > expected.length) return "Liiga palju ridu. Kontrolli kogust ja kordusi.";
  if (rows.some(row => row.length !== 2)) return "Vali kaks veergu – nimi ja energiakulu.";
  const names = new Set(rows.map(row => row[0]));
  if (expected.some(([name]) => !names.has(name))) return "Kontrolli, millistes paikades on vähemalt 2 ühikut puitu.";
  if (rows.some(([name], i) => name !== expected[i][0])) return "Järjesta paigad energiakulu järgi kasvavalt.";
  if (rows.some(([,cost], i) => cost !== expected[i][1])) return "Teises veerus näita ühe otsa energiakulu.";
  return "";
}

function route(from, to, cost, energy, label, container = trip) {
  const button = document.createElement("button");
  button.disabled = energy < cost;
  button.textContent = label + " · Kulu " + cost + " ⚡" +
    (button.disabled ? " · Energiat ei jätku" : " · Energiat jääb " + (energy - cost) + " ⚡");
  button.onclick = () => {
    try {
      db.run("UPDATE mangija SET piirkond_id=?, energia=energia-? WHERE id=1 AND piirkond_id=? AND energia>=?",
        [to, cost, from, cost]);
      if (!db.getRowsModified()) throw new Error("Kontrolli asukohta ja energiat.");
      if (to === 1) trips++;
      editor.value = "";
      results.textContent = empty;
      error.textContent = "";
      message.textContent = "Retk kulutas " + cost + " energiapunkti.";
      refresh();
      mission.scrollIntoView({block:"center"});
    } catch (e) {
      error.textContent = e.message;
    }
  };
  container.append(button);
}

function needsLocalStock(id) {
  const missing = db.exec(`SELECT 1 FROM leiud l
    JOIN vajadused v USING (ressurss_id)
    LEFT JOIN seljakott s USING (ressurss_id)
    WHERE l.piirkond_id=? AND l.kogus>0 AND COALESCE(s.kogus,0)<v.kogus
    AND (v.otstarve='reis' OR ?=1) LIMIT 1`, [id, Number(phase==="collect")]);
  if (missing.length) return true;
  return phase==="collect" && !hasAxe() && db.exec(
    "SELECT 1 FROM leiud WHERE piirkond_id=? AND ressurss_id=5 AND kogus>0",[id]).length>0;
}

function showTrip(id, cost, energy, rows) {
  if (id !== 1) {
    mission.innerHTML = `<h2>Mis siin leidub?</h2>
      <p>Leia siin alles olevate esemete nimed ja kogused. Jäta välja nullkogused.</p>
      <aside>Ühenda INNER JOIN … ON abil <code>leiud.ressurss_id</code> ja <code>ressursid.id</code>.
      Vali <code>ressursid.nimi</code> ja <code>leiud.kogus</code>.
      WHERE tingimuses kasuta <code>leiud.piirkond_id = ${id}</code>.</aside>`;
    const local = db.exec(`SELECT nimi,kogus,ressurss_id FROM leiud JOIN ressursid
      ON ressursid.id=ressurss_id WHERE piirkond_id=? AND kogus>0`, [id])[0]?.values ?? [];
    if (!local.length) {
      mission.innerHTML = `<h2>${placeNames[id] || "Selle paiga"} varud on otsas</h2>
        <p>Oled siit kõik kaasa võtnud.</p>`;
      if (energy < 20 && db.exec("SELECT 1 FROM seljakott WHERE pardal=0 AND kogus>0 AND ressurss_id IN (3,4,7)").length) {
        mission.insertAdjacentHTML("beforeend",`<p>Enne tagasiteele asumist vaata üle oma energiavaru ja seljakoti sisu. Võib-olla tasub midagi süüa või juua, et jõudu taastada.</p>
          <em>Pea meeles, et ka merereisiks peab piisavalt varusid alles jääma!</em>`);
      }
    } else {
      const match = rows?.length === local.length && local.every(([name,n]) =>
        rows.some(row => row.length === 2 && row[0] === name && row[1] === n));
      if (match && compared) surveyed.add(id);
      if (surveyed.has(id)) {
        const enough = !needsLocalStock(id);
        mission.innerHTML = enough ? `<h2>Kõik vajalik on siit kaasas</h2>
          <p>Siia jäänud varusid pole sul praegu parve ehitamiseks ega merereisiks vaja.</p>
          <aside></aside>` : `<h2>Kogu varusid</h2>
          <p>Lisa valitud esemed käsuga INSERT tabelisse <code>seljakott</code>.
          Kasuta veerge <code>ressurss_id</code> ja <code>kogus</code>. Mitme eseme lisamiseks eralda ID ja koguse paarid komadega.</p>
          <aside></aside>`;
        mission.querySelector("aside").textContent = local.map(([name,n,key]) =>
          name + " (ID " + key + ") × " + n).join(" · ");
        trip.textContent = "Süüa ja juua saad põgenemisplaani jaotises „Reisivarud“. Jäta reisiks 2 kookospähklit, 2 mangot ja 2 ühikut vett.";
        if (enough) trip.textContent = energy >= cost
          ? "Võid randa tagasi minna. Soovi korral saad veel varusid kaasa võtta."
          : "Tagasiteeks jääb puudu " + (cost-energy) + " energiapunkti. Vaata, kas saad midagi süüa või juua.";
      } else if (rows) {
        trip.textContent = "Kontrolli piirkonda ja vali ainult allesolevate esemete nimed ning kogused.";
      }
    }
    route(id, 1, cost, energy, "Tagasi randa");
    return;
  }
  if (collected && trips) return showSearch(energy, rows);
  mission.innerHTML = initialMission;
  const expected = db.exec("SELECT nimi, energiakulu, id, puit FROM piirkonnad WHERE puit>=2 AND id<>1 ORDER BY energiakulu")[0]?.values ?? [];
  if (!expected.length) {
    trip.textContent = "Sobivaid paiku pole. Algandmete taastamiseks vali „Alusta uuesti“.";
    return;
  }
  if (rows && !solved) {
    const hint = checkRows(rows, expected);
    if (hint) trip.textContent = hint;
    else {
      solved = true;
      rows = null;
    }
  }
  if (!solved) return;
  if (!compared) {
    mission.innerHTML = `<h2>Võrdle kahe paiga varusid</h2>
      <p><b>Puidukohad on leitud!</b> Sihtkoha valimisel arvesta ka teiste ressurssidega, mida saad sealt kaasa võtta. Enne teele asumist võrdle SQL-päringu abil Palmisalu ja Mäenõlva varusid ning retkeks kuluvat energiat.</p>
      <p>Kuva iga leiu kohta järjest paiga nimi, eseme nimi, kogus, ühe otsa energiakulu ja edasi-tagasi energiakulu.</p>
      <aside>Ühenda tabelid käsuga <code>INNER JOIN</code>.<br>
      <code>kohad.id = leiud.piirkond_id</code><br>
      <code>ressursid.id = leiud.ressurss_id</code><br>
      Vali <code>(kohad.nimi = 'Palmisalu' OR kohad.nimi = 'Mäenõlv')</code> ja <code>leiud.kogus &gt; 0</code>.
      Tagasitee maksab sama palju kui minek, seega korruta <code>kohad.energiakulu</code> kahega.</aside>`;
    if (rows) {
      const stock = db.exec("SELECT k.nimi,r.nimi,l.kogus,k.energiakulu,k.energiakulu*2" +
        sources + "k.nimi IN ('Palmisalu','Mäenõlv')")[0]?.values ?? [];
      compared = stock.length > 0 && rows.length === stock.length &&
        stock.every(item => rows.some(row => row.length === item.length && item.every((v,i)=>v===row[i])));
    }
    if (!compared) {
      trip.textContent = !rows ? "Esimene päring õnnestus. Sihtkohad avanevad pärast võrdluspäringut." :
        rows.some(row=>row.length!==5) ? "Vali kõik viis veergu ülesandes antud järjekorras." :
        "Kontrolli, et mõlema paiga kõik leiud oleksid kirjas üks kord ja edasi-tagasi kulu oleks kahekordne.";
      return;
    }
  }
  mission.innerHTML = initialMission;
  mission.querySelector("h2").textContent = "Vali retke sihtkoht";
  mission.querySelector("p").textContent = trips ? "Enne rannaülesandeid uuri kohapealseid leide ja lisa vähemalt üks ese seljakotti." : "Mõlemad päringud õnnestusid! Vali varude ja edasi-tagasi energiakulu põhjal oma esimene sihtkoht.";
  mission.querySelector("aside").remove();
  trip.textContent = "Vajuta sihtkohale, et teele asuda. Hind on ühe otsa eest.";
  for (const [name, price, destination, wood] of expected) {
    unlocked.add(name);
    route(1, destination, price, energy, name + " · " + wood + " puitu");
  }
}

function finish(won, energy) {
  ending.querySelector("#score").hidden = !won;
  if (won) {
    ending.querySelector("#tripCount").textContent = trips;
    ending.querySelector("#finalEnergy").textContent = energy + "/20";
  }
  ending.querySelector("h2").textContent = won ? "🏆 Pääsesid saarelt!" : "Retk lõppes";
  ending.querySelector("p").textContent = won
    ? "Sinu ehitatud parv pidas lainetele vastu ning tänu kogutud reisivarudele jõudsid turvaliselt mandrile."
    : "Energiat ei jätku järgmiseks teekonnaks ja sul pole enam võimalik jõudu taastada. Proovi järgmisel korral jätta varu tagasiteeks.";
  ending.showModal();
}

function hasAxe() {
  return db.exec(`SELECT 1 FROM seljakott s JOIN ressursid r ON r.id=s.ressurss_id
    WHERE r.nimi='Kirves' AND s.kogus>0 AND s.pardal=0`).length > 0;
}

function showDock(id, energy, cost, ready) {
  const [[wood,rope,food,water,mango,loaded,fuel]] = db.exec(`SELECT
    COALESCE(SUM(kogus) FILTER(WHERE ressurss_id=1),0),
    COALESCE(SUM(kogus) FILTER(WHERE ressurss_id=2),0),
    COALESCE(SUM(kogus) FILTER(WHERE ressurss_id=3),0),
    COALESCE(SUM(kogus) FILTER(WHERE ressurss_id=4),0),
    COALESCE(SUM(kogus) FILTER(WHERE ressurss_id=7),0),
    COUNT(*) FILTER(WHERE ressurss_id IN (3,4,7) AND pardal=1 AND kogus>=2),
    COUNT(*) FILTER(WHERE ressurss_id IN (3,4,7) AND pardal=0) FROM seljakott`)[0].values;
  const materials = wood>=4 && rope>=2;
  const axe = hasAxe();
  const supplies = food>=2 && water>=2 && mango>=2;
  const built = phase === "ready" && ready;
  const building = phase === "delete" || phase === "update";
  const beach = id === 1;
  const departure = beach && built && supplies && completed.size === searches.length;
  mission.closest(".too").classList.toggle("departure",departure);
  if (departure) {
    trip.replaceChildren();
    mission.innerHTML = loaded===3
      ? '<h2>Reisivarud on pardal!</h2><p>Sa oled valmis lahkuma. Vajuta põgenemisplaani all nuppu „Asu merele“.</p>'
      : `<h2>Parv on valmis! ✅</h2>
        <p>Kõik ülesanded on lahendatud.</p>
        <aside><strong class="raft-progress"></strong>
          <h3>Viimane SQL-käsk</h3>
          <pre id="raft-command"></pre>
          <b>✓ Käsk edukalt täidetud.</b>
        </aside>
        <p>Laadi reisivarud nüüd pardale. Vajuta põgenemisplaani all nuppu „Laadi reisivarud pardale“.</p>`;
    if (loaded!==3) mission.querySelector("#raft-command").textContent = raftCommand;
  }
  const localFood = db.exec("SELECT 1 FROM leiud WHERE piirkond_id=? AND kogus>0 AND ressurss_id IN (3,4,7)",[id]).length;
  const canTravel = beach ? db.exec(`SELECT nimi FROM kohad WHERE id<>1 AND energiakulu<=?`,[energy])[0]?.values
    .some(([name])=>unlocked.has(name) || (!trips && name==="Palmisalu") ||
      (trips && db.exec("SELECT 1 FROM leiud JOIN kohad ON kohad.id=piirkond_id WHERE nimi=? AND kogus>0",[name]).length)) : energy >= cost;
  if (!canTravel && !fuel && !localFood && !(beach && supplies && ((materials && axe) || phase === "update" || built))) {
    finish(false);
    return;
  }
  dock.innerHTML = "<h2>Põgenemisplaan</h2>";
  function line(text) {
    const p = document.createElement("p");
    p.textContent = text;
    dock.append(p);
  }
  function action(label, fn) {
    const button = document.createElement("button");
    button.textContent = label;
    button.onclick = fn;
    dock.append(button);
  }
  function amount(name,n,need,key=0) {
    n = Number(n);
    const done = n>=need;
    const label = name+" "+n+"/"+need+(done ? " ✓" : " (puudu "+(need-n)+")");
    return `<div class="supply" data-resource="${key}" title="${label}">
      <div>${name} <b>${n}/${need}${done ? " ✓" : ""}</b></div>
      <progress aria-label="${label}" value="${Math.min(n,need)}" max="${need}"></progress>
    </div>`;
  }
  const construction = built ? "🛶 Parv on valmis" : phase==="update" ? "Materjalid kasutatud" :
    amount("Puit",wood,4)+amount("Köis",rope,2)+amount("Kirves",Number(axe),1);
  dock.insertAdjacentHTML("beforeend",`<div class="supplies">
    <div><h3>Parve ehitus</h3>${construction}</div>
    <div id="bag"><h3>${loaded===3 ? "✓ Reisivarud pardal" : supplies ? "✓ Reisivarud kogutud" : "Reisivarud"}</h3>
      ${amount("Kookospähkel",food,2,3)}
      ${amount("Mango",mango,2,7)}
      ${amount("Joogivesi",water,2,4)}
    </div>
  </div>`);
  const items = db.exec(`SELECT r.id,r.nimi,r.energia,s.kogus,s.pardal
    FROM ressursid r LEFT JOIN seljakott s ON s.ressurss_id=r.id
    WHERE r.id IN (3,7,4)`)[0]?.values ?? [];
  items.forEach(([key,name,gain,count,onBoard])=>{
    const active = count>0 && !onBoard;
    const control = document.createElement(active ? "button" : "span");
    if (active) {
      control.disabled = energy>=20;
      control.textContent = control.disabled ? "Energia täis" :
        (key===4 ? "Joo" : "Söö")+" +"+Math.min(gain,20-energy)+" ⚡";
      control.setAttribute("aria-label",control.textContent+" · "+name);
      control.onclick = ()=>consume(key,gain);
    } else {
      control.className = "gain";
      control.textContent = onBoard ? "Pardal" : "+"+gain+" ⚡";
    }
    const supply = dock.querySelector(`#bag [data-resource="${key}"]`);
    const use = {3:"Ühe kookospähkli söömine",7:"Ühe mango söömine",4:"Ühe ühiku vee joomine"};
    const benefit = use[key]+" annab "+gain+" energiapunkti. Energia ülempiir on 20.";
    supply.title += ". " + benefit;
    supply.querySelector("progress").setAttribute("aria-description",benefit);
    supply.querySelector("div").append(control);
  });
  if (!beach) return line("Parve saad ehitada rannas.");
  if (building) {
    const remove = phase === "delete";
    mission.innerHTML = remove
      ? `<h2>Ehita parv</h2><p>Kasuta kirvest, et valmistada puidust parve jaoks sobivad palgid. Seo need köitega kokku. Parve ehitamiseks kulub 4 ühikut puitu ja 2 köit.</p>
        <p>Eemalda käsuga DELETE tabelist <code>seljakott</code> ainult puidu ja köie read. Kirves ja reisivarud jäta alles.</p>
        <p>Kui kogusid rohkem puitu või köit, kui ehituseks vaja, paneb mäng ülejäägi ehituse ajaks kõrvale. Pärast ehitamist saad selle seljakotti tagasi.</p>
        <aside>Tabel <code>seljakott</code> · <code>ressurss_id</code>, <code>kogus</code>, <code>pardal</code>. Puidu ID on 1 ja köie ID 2. Jäta teised read alles.</aside>`
      : `<h2>Kontrolli parve</h2><p>Märgi parv UPDATE-käsuga merekõlblikuks.</p>
        <aside>Tabel <code>parv</code> · vali <code>id = 1</code> ja sea veeru <code>merekolblik</code> väärtuseks 1.</aside>`;
    trip.replaceChildren();
    line("Jätka SQL-i tööalas.");
    if (remove) action("Katkesta ehitus",()=>{ phase="collect"; refresh(); });
  } else if (!built) {
    if (!materials) line("Kogu puuduvad materjalid.");
    else if (!axe) line("Enne ehitamist too kirves randa. Kasuta otsingut „Kirves“.");
    else if (completed.size<4) line("Enne ehitamist lõpeta rannaülesanded.");
    else if (missingSkills().length) line("Vaata ülesannete alt, milliseid SQL-i võimalusi on veel vaja harjutada.");
    else action("Alusta ehitamist",()=>{
      phase="delete";
      editor.value=error.textContent="";
      results.textContent=empty;
      message.textContent="Ehituseks on eraldatud 4 ühikut puitu ja 2 köit.";
      refresh();
      editor.focus();
    });
  } else if (!supplies) line("Too puuduvad reisivarud randa.");
  else if (completed.size < searches.length) {
    line("Enne väljasõitu lõpeta rannas otsingud "+searches.filter((_,i)=>!completed.has(i)).map(s=>s.title).join(", ")+".");
  }
  else if (loaded!==3) action("Laadi reisivarud pardale",()=>{
    db.run("UPDATE seljakott SET pardal=1 WHERE ressurss_id IN (3,4,7)");
    results.textContent=empty;
    refresh();
  });
  else {
    line("Pardal · "+food+" kookospähklit, "+mango+" mangot ja "+water+" ühikut vett");
    action("Asu merele",()=>finish(true, energy));
    action("Tõsta varud tagasi kotti",()=>{ db.run("UPDATE seljakott SET pardal=0"); refresh(); });
  }
}

function refresh(rows) {
  completion.sync();
  dock.replaceChildren();
  trip.replaceChildren();
  // Mängija võib katsetades ka tabelite struktuuri muuta.
  try {
    const [[energy, count, ready, place, id, cost]] = db.exec(`
      SELECT energia, (SELECT sum(kogus) FROM seljakott WHERE pardal=0), merekolblik, nimi, kohad.id, energiakulu
      FROM mangija JOIN kohad ON kohad.id = piirkond_id CROSS JOIN parv
    `)[0].values;
    stats[0].textContent = energy + " / 20";
    stats[1].textContent = count ? count + (count === 1 ? " ühik" : " ühikut") : "Tühi";
    stats[2].textContent = ready && phase==="ready" ? "Valmis" : "Ehitamata";
    document.querySelector(".too small").textContent = (trips + 1) + ". RETK / 📍 " + place.toUpperCase();
    if (id !== 1) visited.add(place);
    for (const pin of document.querySelectorAll("figure b")) {
      pin.dataset.name ??= pin.textContent.replace("📍 ", "");
      const name = pin.dataset.name;
      const seen = name !== place && visited.has(name);
      pin.textContent = (name === place ? "📍 " : seen ? "✓ " : "") + name;
      pin.classList.toggle("visited", seen);
      pin.title = seen ? "Külastatud" : "";
      pin.classList.toggle("siin", name === place);
      if (name === place) pin.setAttribute("aria-current", "location");
      else pin.removeAttribute("aria-current");
    }
    if (phase!=="delete" && phase!=="update") showTrip(id, cost, energy, rows);
    showDock(id, energy, cost, ready);
    showTasks(id);
    document.querySelector("#intro").hidden = solved || trips > 0 || id !== 1;
  } catch {
    for (const item of stats) item.textContent = "—";
    message.textContent += " Mänguseisu taastamiseks vali „Alusta uuesti“.";
  }
}

function addRow(table, values, tag) {
  const row = table.insertRow();
  for (const value of values) {
    const cell = document.createElement(tag);
    cell.textContent = value instanceof Uint8Array
      ? "0x" + Array.from(value, b => b.toString(16).padStart(2, "0")).join("")
      : value ?? "NULL";
    row.append(cell);
  }
}

// Ehituskatse muudab koopiat. Päris varudest kulub ainult plaanis ette nähtud kogus.
function buildingAttempt() {
  const copy = new SQLite.Database(db.export());
  db.run("PRAGMA foreign_keys=ON");
  copy.run("PRAGMA foreign_keys=ON");
  if (phase==="delete") copy.run(`UPDATE seljakott SET kogus=CASE ressurss_id WHEN 1 THEN 4 ELSE 2 END
    WHERE ressurss_id IN (1,2)`);
  const changes = () => copy.exec("SELECT total_changes()")[0].values[0][0];
  const initialChanges = changes();
  const read = table => copy.exec("SELECT * FROM "+table+" ORDER BY rowid")[0]?.values ?? [];
  const snapshot = () => ["kohad","ressursid","leiud","vajadused","mangija","seljakott","parv"].map(read);
  const original = snapshot();
  const expected = structuredClone(original);
  if (phase==="delete") expected[5] = expected[5].filter(([id])=>id!==1 && id!==2);
  else expected[6] = [[1,1]];
  return {copy, validate(hasResult) {
    const actual = JSON.stringify(snapshot());
    if (actual===JSON.stringify(original)) {
      if (!hasResult || changes()!==initialChanges) throw new Error("Vajalik muudatus jäi tegemata. Kontrolli tingimust.");
      return;
    }
    if (actual!==JSON.stringify(expected)) throw new Error(phase==="delete"
      ? "Eemalda ainult puit ja köis. Sinu varud on alles."
      : "Muuda ainult parve merekõlblikkust. Proovi uuesti.");
    if (phase==="delete") {
      db.run(`SAVEPOINT ehita;
        DELETE FROM seljakott WHERE (ressurss_id=1 AND kogus=4) OR (ressurss_id=2 AND kogus=2);
        UPDATE seljakott SET kogus=kogus-CASE ressurss_id WHEN 1 THEN 4 ELSE 2 END WHERE ressurss_id IN (1,2);
        DROP TRIGGER parve_lukk; RELEASE ehita;`);
      phase="update";
      message.textContent="Materjalid kasutatud. Märgi parv merekõlblikuks.";
    } else {
      db.run("UPDATE parv SET merekolblik=1 WHERE id=1");
      phase="ready";
      message.textContent="Parv on valmis! Vaata põgenemisplaani.";
    }
  }};
}

function execute() {
  let rows;
  let attempt;
  error.textContent = "";
  results.replaceChildren();
  message.textContent = "Kirjuta SQL-päring.";
  const used = new Set();
  const previousPhase=phase;
  const practising=completed.size===4 && missingSkills().length>0 && phase==="collect";
  const bagSize=()=>db.exec("SELECT COALESCE(SUM(kogus),0) FROM seljakott")[0].values[0][0];
  try {
    if (phase==="delete" || phase==="update") attempt=buildingAttempt();
    for (const stmt of (attempt?.copy ?? db).iterateStatements(editor.value)) {
      try {
        const statement=sqlWords(stmt.getSQL());
        const insert=/^(?:WITH\b.*? )?INSERT\b/.test(statement) && !collected;
        const place=insert && db.exec("SELECT piirkond_id FROM mangija")[0].values[0][0];
        if (insert && !surveyed.has(place) && /\bINTO (?:MAIN\.)?SELJAKOTT\b/.test(statement))
          throw new Error("Uuri esmalt kohalikke varusid ja seejärel lisa esemed seljakotti.");
        const before=insert && bagSize();
        let more = stmt.step();
        if (insert && surveyed.has(place) && bagSize()>before) {
          collected=true;
          practised.add("INSERT");
        }
        for (const skill of readSkills(statement)) used.add(skill);
        const columns = stmt.getColumnNames();
        if (!columns.length) {
          message.textContent = "Käsk täidetud.";
          results.append(Object.assign(document.createElement("p"), {
            textContent: "Käsk täidetud. Tulemustabel puudub."
          }));
          continue;
        }
        const table = document.createElement("table");
        addRow(table.createTHead(), columns, "th");
        const body = table.createTBody();
        rows = [];
        while (more) {
          const row = stmt.get();
          rows.push(row);
          addRow(body, row, "td");
          more = stmt.step();
        }
        const n = body.rows.length;
        message.textContent = n + " rida.";
        table.createCaption().textContent = message.textContent;
        results.append(table);
      } finally {
        stmt.free();
      }
    }
    attempt?.validate(Boolean(rows));
    if (previousPhase==="delete" && phase==="update") practised.add("DELETE");
    if (previousPhase==="update" && phase==="ready") {
      raftCommand = editor.value.trim();
      practised.add("UPDATE");
    }
    for (const skill of used) practised.add(skill);
  } catch (e) {
    message.textContent = "Paranda päringut ja proovi uuesti.";
    error.textContent = e.message;
  } finally {
    attempt?.copy.close();
  }
  const exercise=practising && db.exec("SELECT piirkond_id FROM mangija")[0]?.values[0][0]===1;
  refresh(error.textContent || exercise ? undefined : rows);
}

async function start() {
  try {
    SQLite = await initSqlJs();
    const next = new SQLite.Database();
    next.run(algseis);
    // Üks rida iga vajaliku ühiku kohta. Kotis olev kogus läheb summasse üks kord.
    next.run(`CREATE VIEW pakkimine AS
      WITH RECURSIVE plaan(id,n) AS (
        SELECT ressurss_id,kogus FROM vajadused UNION ALL SELECT 5,1
        UNION ALL SELECT id,n-1 FROM plaan WHERE n>1
      )
      SELECT r.nimi, CASE WHEN n=1 THEN COALESCE(s.kogus,0) ELSE 0 END AS kotis
      FROM plaan p JOIN ressursid r ON r.id=p.id
      LEFT JOIN seljakott s ON s.ressurss_id=p.id`);
    next.run(`CREATE TRIGGER parve_lukk BEFORE UPDATE ON parv
      BEGIN SELECT RAISE(ABORT,'Esmalt kasuta rannas ehitusmaterjalid.'); END;`);
    ending.close();
    raftCommand = "";
    phase="collect";
    db?.close();
    db = next;
    completion.load(db);
    solved = false;
    compared = false;
    surveyed.clear();
    visited.clear();
    unlocked.clear();
    completed.clear();
    located.clear();
    trips = search = 0;
    collected=false;
    practised.clear();
    editor.value = error.textContent = "";
    results.textContent = empty;
    message.textContent = "Valmis · Ctrl + Enter";
    refresh();
    reset.disabled = run.disabled = false;
  } catch (e) {
    message.textContent = "Andmebaasi laadimine ebaõnnestus.";
    error.textContent = e.message;
  }
}

run.onclick = execute;
reset.onclick = start;
editor.onkeydown = event => {
  if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
    event.preventDefault();
    run.click();
  }
};
start();
