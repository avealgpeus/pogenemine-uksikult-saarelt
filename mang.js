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

function refresh() {
  // Mängija võib katsetades ka tabelite struktuuri muuta.
  try {
    const [[energy, count, ready, place]] = db.exec(`
      SELECT energia, (SELECT sum(kogus) FROM seljakott), merekolblik, nimi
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
        while (more) {
          addRow(body, stmt.get(), "td");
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
  refresh();
}

async function start() {
  try {
    const SQL = await initSqlJs();
    const next = new SQL.Database();
    next.run(algseis);
    db?.close();
    db = next;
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
