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

function route(from, to, cost, energy, label) {
  const button = document.createElement("button");
  button.disabled = energy < cost;
  button.textContent = label + " · " + cost + " ⚡" +
    (button.disabled ? " · energiat ei jätku" : " · alles " + (energy - cost));
  button.onclick = () => {
    try {
      db.run("UPDATE mangija SET piirkond_id=?, energia=energia-? WHERE id=1 AND piirkond_id=? AND energia>=?",
        [to, cost, from, cost]);
      if (!db.getRowsModified()) throw new Error("Kontrolli asukohta ja energiat.");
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
  trip.append(button);
}

function showTrip(id, cost, energy, rows) {
  if (id !== 1) {
    mission.innerHTML = `<h2>Mis siin leidub?</h2>
      <p>Uuri kohalikke varusid. Leia esemete nimed ja kogused, et otsustada, mida parve jaoks kaasa võtta.</p>
      <aside>Ühenda <code>leiud.ressurss_id</code> ja <code>ressursid.id</code>.
      Vali <code>ressursid.nimi</code> ja <code>leiud.kogus</code>.
      Siin on <code>leiud.piirkond_id = ${id}</code>.</aside>`;
    trip.textContent = "Oled kohal! Varude kogumine lisandub järgmises etapis.";
    route(id, 1, cost, energy, "Tagasi randa");
    return;
  }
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
    route(1, destination, price, energy, name + " · " + wood + " puitu");
  }
}

function refresh(rows) {
  trip.replaceChildren();
  // Mängija võib katsetades ka tabelite struktuuri muuta.
  try {
    const [[energy, count, ready, place, id, cost]] = db.exec(`
      SELECT energia, (SELECT sum(kogus) FROM seljakott), merekolblik, nimi, kohad.id, energiakulu
      FROM mangija JOIN kohad ON kohad.id = piirkond_id CROSS JOIN parv
    `)[0].values;
    stats[0].textContent = energy + " / 20";
    stats[1].textContent = count ? count + (count === 1 ? " ühik" : " ühikut") : "Tühi";
    stats[2].textContent = ready ? "Valmis" : "Ehitamata";
    document.querySelector(".too small").textContent = "1. RETK / 📍 " + place.toUpperCase();
    for (const pin of document.querySelectorAll("figure b")) {
      const name = pin.textContent.replace("📍 ", "");
      pin.textContent = name === place ? "📍 " + name : name;
      pin.classList.toggle("siin", name === place);
      if (name === place) pin.setAttribute("aria-current", "location");
      else pin.removeAttribute("aria-current");
    }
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
