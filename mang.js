"use strict";
const editor = document.querySelector("#sql");
const run = document.querySelector("#run");
const reset = document.querySelector("#reset");
const results = document.querySelector("#results");
const message = document.querySelector('[role="status"]');
const error = document.querySelector('[role="alert"]');
const stats = document.querySelectorAll(".olek strong");
const empty = results.textContent;
let db;
const mission = document.querySelector("#mission");
const initialMission = mission.innerHTML;
const trip = document.querySelector("#trip");
let solved = false;
const bag = document.querySelector("#bag");
const surveyed = new Set();
const unlocked = new Set();
const completed = new Set();
let search = 0;
let trips = 0;

const sources = ` FROM kohad k JOIN leiud l ON k.id=l.piirkond_id
  JOIN ressursid r ON r.id=l.ressurss_id WHERE l.kogus>0 AND `;
const summary = {
  title: "Varude kokkuvõte",
  task: "Rühmita põgenemiseks vajalikud varud GROUP BY abil. Näita ressursi nime, positiivse varuga leiukohtade arvu (COUNT) ja kogust kokku (SUM). Seljakoti sisu ära liida.",
  sql: `SELECT r.nimi, COUNT(l.piirkond_id), COALESCE(SUM(l.kogus),0),
               r.id, v.vaja, COALESCE(s.kogus,0), r.liik
        FROM (SELECT ressurss_id, SUM(kogus) vaja FROM vajadused GROUP BY ressurss_id) v
        JOIN ressursid r ON r.id=v.ressurss_id
        LEFT JOIN leiud l ON l.ressurss_id=r.id AND l.kogus>0
        LEFT JOIN seljakott s ON s.ressurss_id=r.id
        GROUP BY r.id ORDER BY r.id`
};
const searches = [
  {
    title: "Materjalid",
    task: "Leia puitu või köit pakkuvate paikade nimed kordusteta. Kasuta DISTINCT ja OR. Pane OR-tingimused sulgudesse.",
    sql: "SELECT DISTINCT k.nimi" + sources + "(r.nimi='Puit' OR r.nimi='Köis')"
  },
  {
    title: "Kirves",
    task: "Leia väikseima energiakuluga paik, kus leidub kirves. Näita paiga nime, eseme nime ja energiakulu. Kasuta LIKE mustrit '%kirves', ORDER BY ja LIMIT.",
    sql: "SELECT k.nimi,r.nimi,k.energiakulu" + sources +
      "r.nimi LIKE '%kirves' ORDER BY k.energiakulu LIMIT 1"
  },
  {
    title: "Reisivarud",
    task: "Leia IN-loendi abil joogivesi ja kookospähklid. Näita paiga nime, eseme nime ja allesolevat kogust.",
    sql: "SELECT k.nimi,r.nimi,l.kogus" + sources + "r.nimi IN ('Joogivesi','Kookospähkel')"
  },
  summary
];

function showSummary(stock, rows, energy) {
  mission.querySelector("aside").innerHTML = `Ühenda <code>ressursid.id</code>,
    <code>vajadused.ressurss_id</code> ja <code>leiud.ressurss_id</code>.
    Kasuta <code>ressursid.nimi</code>, <code>leiud.piirkond_id</code> ja
    <code>leiud.kogus &gt; 0</code>. Ammendunud varu võib välja jätta või näidata kahe nulliga.`;
  if (rows) {
    const remaining = new Map(stock.map(row => [row[0], row]));
    for (const [name, places, total, ...extra] of rows) {
      const item = remaining.get(name);
      if (!item || extra.length) {
        trip.textContent = "Näita iga vajalikku ressurssi üks kord ja kasuta kolme veergu.";
        return;
      }
      if (places !== item[1] || total !== item[2]) {
        trip.textContent = places !== item[1]
          ? name + " – loenda ainult neid paiku, kus varu on alles."
          : name + " – liida leiukohtade kogused, mitte seljakoti sisu.";
        return;
      }
      remaining.delete(name);
    }
    if ([...remaining.values()].some(item => item[2] > 0)) {
      trip.textContent = "Mõni vajalik varu puudub. Kontrolli tabelit vajadused.";
      return;
    }
    completed.add(search);
    mission.querySelector('[aria-pressed=true]').textContent = "✓ " + summary.title;
  }
  if (!completed.has(search)) return;
  trip.textContent = "Kokkuvõte valmis. Vali puuduv varu, et võrrelda sihtkohti.";
  const routes = document.createElement("div");
  routes.id = "routes";
  let missing = false;
  for (const [name,,total,id,need,held,type] of stock) {
    const deficit = Math.max(0,need-held);
    missing ||= deficit > 0;
    const button = document.createElement("button");
    button.disabled = !deficit;
    button.textContent = name + " · kotis " + held + "/" + need + " · puudu " + deficit + " · saarel " + total;
    button.onclick = () => {
      routes.replaceChildren();
      const places = db.exec(`SELECT nimi,id,energiakulu,kogus FROM kohad JOIN leiud
        ON id=piirkond_id WHERE ressurss_id=? AND kogus>0 ORDER BY energiakulu`,[id])[0]?.values ?? [];
      const available = places.filter(([place]) => unlocked.has(place));
      const tab = type === "materjal" ? "Materjalid" : "Reisivarud";
      routes.textContent = !places.length ? "See varu on saarel otsas." :
        available.length ? name + " · ühe otsa hind" : "Sobiva paiga avamiseks vali otsing „" + tab + "“.";
      for (const [place,key,cost,n] of available) {
        route(1,key,cost,energy,place + " · " + name + " × " + n,routes);
      }
    };
    trip.append(button);
  }
  if (!missing) routes.textContent = "Kõik põgenemiseks vajalikud varud on koos.";
  trip.append(routes);
}

function showSearch(energy, rows) {
  const current = searches[search];
  const expected = db.exec(current.sql)[0]?.values ?? [];
  const before = unlocked.size;
  // Võrdle ka korduste arvu, kuid mitte veerupealkirju ega ridade järjekorda.
  const key = values => JSON.stringify(values.map(row => JSON.stringify(row)).sort());
  const match = current !== summary && rows && key(rows) === key(expected);
  if (match) {
    completed.add(search);
    for (const [name] of expected) unlocked.add(name);
  }
  mission.innerHTML = `<h2>Planeeri järgmine retk</h2>
    <div id="searches"></div><p></p>
    <aside>Kasuta ainult leide, mille <code>leiud.kogus &gt; 0</code>.
    <br><code>kohad.id = leiud.piirkond_id</code>
    <br><code>ressursid.id = leiud.ressurss_id</code>
    <br>Paik <code>kohad.nimi</code>, hind <code>kohad.energiakulu</code>,
    ese <code>ressursid.nimi</code>.
    <br>Varude nimed on Puit, Köis, Joogivesi ja Kookospähkel.</aside>`;
  mission.querySelector("p").textContent = current.task;
  searches.forEach(({title}, i) => {
    const button = document.createElement("button");
    button.textContent = (completed.has(i) ? "✓ " : "") + title;
    button.setAttribute("aria-pressed", i === search);
    button.onclick = () => {
      search = i;
      results.textContent = empty;
      error.textContent = "";
      message.textContent = "Valitud otsing – " + title;
      refresh();
    };
    mission.querySelector("#searches").append(button);
  });
  if (current === summary) return showSummary(expected, rows, energy);
  if (match) {
    trip.textContent = "Otsing õnnestus! Uusi sihtkohti – " + (unlocked.size - before) + ".";
  } else if (rows) {
    trip.textContent = "Kontrolli veergude järjekorda, kordusi ja allesolevaid koguseid.";
  }
  const heading = document.createElement("strong");
  heading.textContent = "Avatud sihtkohad · ühe otsa hind";
  trip.append(heading);
  const places = db.exec("SELECT nimi,id,energiakulu FROM kohad ORDER BY energiakulu")[0].values;
  for (const [name,id,cost] of places) {
    if (unlocked.has(name)) route(1,id,cost,energy,name);
  }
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

function showBag(energy) {
  const items = db.exec(`SELECT r.id,nimi,kogus,liik,energia FROM seljakott s
    JOIN ressursid r ON r.id=s.ressurss_id ORDER BY nimi`)[0]?.values ?? [];
  for (const [id,name,count,type,gain] of items) {
    const row = document.createElement("div");
    row.textContent = name + " × " + count;
    if (type === "toit" || type === "vesi") {
      const button = document.createElement("button");
      button.disabled = energy >= 20;
      button.textContent = button.disabled ? "Energia täis" :
        (type === "vesi" ? "Joo" : "Söö") + " +" + Math.min(gain,20-energy) + " ⚡";
      button.onclick = () => consume(id, gain);
      row.append(button);
    }
    bag.append(row);
  }
}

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
  button.textContent = label + " · " + cost + " ⚡" +
    (button.disabled ? " · energiat ei jätku" : " · alles " + (energy - cost));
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
      mission.innerHTML = "<h2>Varud on otsas</h2><p>Siit on kõik kaasa võetud.</p>";
    } else {
      const match = rows?.length === local.length && local.every(([name,n]) =>
        rows.some(row => row.length === 2 && row[0] === name && row[1] === n));
      if (match) surveyed.add(id);
      if (surveyed.has(id)) {
        mission.innerHTML = `<h2>Kogu varusid</h2>
          <p>Lisa valitud ese käsuga INSERT tabelisse <code>seljakott</code>.
          Märgi veerud <code>ressurss_id</code> ja <code>kogus</code>. Sama eset saad juurde lisada.</p>
          <aside></aside>`;
        mission.querySelector("aside").textContent = local.map(([name,n,key]) =>
          name + " (ID " + key + ") × " + n).join(" · ");
        trip.textContent = "Varud leitud! Seljakotis saad süüa ja juua. Jäta reisiks 2 kookospähklit ja 2 ühikut vett.";
      } else if (rows) {
        trip.textContent = "Kontrolli piirkonda ja vali ainult allesolevate esemete nimed ning kogused.";
      }
    }
    route(id, 1, cost, energy, "Tagasi randa");
    return;
  }
  if (trips) return showSearch(energy, rows);
  mission.innerHTML = initialMission;
  const expected = db.exec("SELECT nimi, energiakulu, id, puit FROM piirkonnad WHERE puit>=2 AND id<>1 ORDER BY energiakulu")[0]?.values ?? [];
  if (!expected.length) {
    trip.textContent = "Sobivaid paiku pole. Algandmete taastamiseks vali „Alusta uuesti“.";
    return;
  }
  if (rows) {
    const hint = checkRows(rows, expected);
    if (!hint) solved = true;
    else if (!solved) trip.textContent = hint;
  }
  if (!solved) return;
  mission.querySelector("h2").textContent = "Vali retke sihtkoht";
  mission.querySelector("p").textContent = "Puidukohad leitud! Võrdle varusid ja energiakulu. Tagasisõit maksab sama palju kui minek.";
  mission.querySelector("aside").remove();
  trip.textContent = "Vajuta sihtkohale, et teele asuda. Hind on ühe otsa eest.";
  for (const [name, price, destination, wood] of expected) {
    unlocked.add(name);
    route(1, destination, price, energy, name + " · " + wood + " puitu");
  }
}

function refresh(rows) {
  trip.replaceChildren();
  bag.replaceChildren();
  // Mängija võib katsetades ka tabelite struktuuri muuta.
  try {
    const [[energy, count, ready, place, id, cost]] = db.exec(`
      SELECT energia, (SELECT sum(kogus) FROM seljakott), merekolblik, nimi, kohad.id, energiakulu
      FROM mangija JOIN kohad ON kohad.id = piirkond_id CROSS JOIN parv
    `)[0].values;
    stats[0].textContent = energy + " / 20";
    stats[1].textContent = count ? count + (count === 1 ? " ühik" : " ühikut") : "Tühi";
    stats[2].textContent = ready ? "Valmis" : "Ehitamata";
    document.querySelector(".too small").textContent = (trips + 1) + ". RETK / 📍 " + place.toUpperCase();
    for (const pin of document.querySelectorAll("figure b")) {
      const name = pin.textContent.replace("📍 ", "");
      pin.textContent = name === place ? "📍 " + name : name;
      pin.classList.toggle("siin", name === place);
      if (name === place) pin.setAttribute("aria-current", "location");
      else pin.removeAttribute("aria-current");
    }
    showBag(energy);
    showTrip(id, cost, energy, rows);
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

function execute() {
  let rows;
  error.textContent = "";
  results.replaceChildren();
  message.textContent = "Kirjuta SQL-päring.";
  try {
    for (const stmt of db.iterateStatements(editor.value)) {
      try {
        let more = stmt.step();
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
  } catch (e) {
    message.textContent = "Paranda päringut ja proovi uuesti.";
    error.textContent = e.message;
  }
  refresh(error.textContent ? undefined : rows);
}

async function start() {
  try {
    const SQL = await initSqlJs();
    const next = new SQL.Database();
    next.run(algseis);
    db?.close();
    db = next;
    solved = false;
    surveyed.clear();
    unlocked.clear();
    completed.clear();
    trips = search = 0;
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
