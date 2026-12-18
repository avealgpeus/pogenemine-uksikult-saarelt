"use strict";

// Hoia stringid, jutumärkides nimed ja kommentaarid ühe üksusena.
function sqlTokens(text) {
  const pattern = /--[^\n]*|\/\*[\s\S]*?(?:\*\/|$)|'(?:''|[^'])*'?|"(?:""|[^"])*"?|\[[^\]]*\]?|`[^`]*`?|[\p{L}\d_]+|<>|!=|>=|<=|\S/gu;
  return text.match(pattern) ?? [];
}

const sqlKeywords = new Set(("SELECT FROM WHERE AS DISTINCT ORDER BY GROUP HAVING LIMIT OFFSET ASC DESC " +
  "AND OR IN LIKE NOT IS NULL ON INNER LEFT RIGHT OUTER CROSS JOIN COUNT SUM AVG MIN MAX " +
  "INSERT INTO VALUES UPDATE SET DELETE WITH UNION ALL BETWEEN EXISTS CASE WHEN THEN ELSE END").split(" "));

function sqlSuggestions(text, cursor, schema, manual) {
  const left = text.slice(0,cursor);
  const parts = sqlTokens(left);
  const tail = parts.at(-1) || "";
  if ((tail.startsWith("--") && left.endsWith(tail)) ||
      (tail.startsWith("/*") && !tail.endsWith("*/")) ||
      (/^['"`[]/.test(tail) && left.endsWith(tail) &&
       (tail.length===1 || tail.at(-1)!==(tail[0]==="[" ? "]" : tail[0])))) return;
  const prefix = left.match(/[\p{L}\d_]+$/u)?.[0] || "";
  const expectsName = /\b(?:FROM|JOIN|INTO|UPDATE|WHERE|SET) $/i.test(left);
  if (!prefix && !manual && !left.endsWith(".") && !expectsName) return;
  if (prefix) parts.pop();
  const words = parts.slice(parts.lastIndexOf(";")+1)
    .filter(w=>!w.startsWith("--") && !w.startsWith("/*")).map(w=>w.toUpperCase());
  const last = words.at(-1);
  const names = [...schema.keys()];
  const tables = names.filter(name=>schema.get(name).writable);
  const aliases = new Map();
  const used = new Set();
  words.forEach((word,i)=>{
    if (!["FROM","JOIN","UPDATE","INTO"].includes(word)) return;
    const table = names.find(n=>n.toUpperCase()===words[i+1]);
    if (!table) return;
    used.add(table);
    const alias = words[i+2]==="AS" ? words[i+3] : words[i+2];
    if (alias && /^\w+$/.test(alias) && !sqlKeywords.has(alias)) aliases.set(alias,table);
  });
  const columns = [...(used.size ? used : names)].flatMap(n=>schema.get(n).columns);
  const functions = ["COUNT","SUM","AVG","MIN","MAX"];
  const clauses = ["WHERE","INNER JOIN","JOIN","LEFT JOIN","GROUP BY","ORDER BY","LIMIT"];
  const clause = words.findLast(w=>["SELECT","FROM","WHERE","ON","SET","GROUP","ORDER","HAVING","VALUES"].includes(w));
  let choices;
  if (!last) choices = ["SELECT","INSERT","UPDATE","DELETE","WITH"];
  else if (last===".") {
    const ref = words.at(-2);
    choices = schema.get(aliases.get(ref) || names.find(n=>n.toUpperCase()===ref))?.columns || [];
  } else if (last==="DELETE") choices=["FROM"];
  else if (last==="INSERT") choices=["INTO"];
  else if (last==="UPDATE" || last==="INTO" || (last==="FROM" && words[0]==="DELETE")) choices=tables;
  else if (last==="FROM" || last==="JOIN") choices=names;
  else if (["INNER","LEFT","RIGHT","CROSS"].includes(last)) choices=["JOIN"];
  else if (["ORDER","GROUP"].includes(last)) choices=["BY"];
  else if (words[0]==="UPDATE" && !words.includes("SET")) choices=["SET"];
  else if (words[0]==="INSERT" && !words.includes("VALUES")) {
    choices=words.lastIndexOf("(")>words.lastIndexOf(")") ? columns : ["VALUES","SELECT"];
  } else if (last==="SELECT" || last==="DISTINCT" || last==="," || last==="(") {
    choices=[...columns,...functions,"DISTINCT"];
  } else if (clause==="SELECT") choices=["FROM","AS",...columns,...functions];
  else if (clause==="FROM") choices=words.includes("JOIN") ? ["ON",...clauses,"AS"] : [...clauses,"AS"];
  else if (clause==="ORDER") choices=[...columns,"ASC","DESC","LIMIT"];
  else if (clause==="GROUP") choices=[...columns,"HAVING","ORDER BY","LIMIT"];
  else if (["WHERE","AND","OR","ON","SET"].includes(last)) choices=[...columns,...used,...aliases.keys(),...functions,"NOT"];
  else choices=[...columns,"AND","OR","LIKE","IN","IS","NOT","NULL",...clauses,...functions];

  const items = [...new Set(choices)].filter(w=>w.toUpperCase().startsWith(prefix.toUpperCase()) &&
    (manual || w.toUpperCase()!==prefix.toUpperCase()));
  const suffix = prefix ? text.slice(cursor).match(/^[\p{L}\d_]+/u)?.[0] || "" : "";
  return {items,start:cursor-prefix.length,end:cursor+suffix.length};
}

function setupCompletion(input) {
  const menu = document.querySelector("#suggestions");
  const colors = document.querySelector("#colors");
  const schema = new Map();
  let active, selected;

  function close() {
    active = null;
    menu.hidden = true;
    menu.replaceChildren();
    input.removeAttribute("aria-activedescendant");
  }
  function align() {
    colors.style.width = input.clientWidth+"px";
    colors.scrollTop = input.scrollTop;
    colors.scrollLeft = input.scrollLeft;
  }
  function sync() {
    close();
    const text = input.value;
    colors.replaceChildren();
    let pos = 0;
    for (const token of sqlTokens(text)) {
      const start = text.indexOf(token,pos);
      if (sqlKeywords.has(token.toUpperCase())) {
        colors.append(text.slice(pos,start));
        const span = document.createElement("span");
        span.textContent = token;
        colors.append(span);
        pos = start+token.length;
      } else {
        colors.append(text.slice(pos,start+token.length));
        pos = start+token.length;
      }
    }
    colors.append(text.slice(pos)+"\n");
    input.parentElement.classList.add("highlighted");
    align();
  }
  function select(index) {
    selected = (index+active.items.length)%active.items.length;
    const option = menu.children[selected];
    Array.from(menu.children).forEach((el,i)=>el.setAttribute("aria-selected",i===selected));
    input.setAttribute("aria-activedescendant",option.id);
    if (option.offsetTop < menu.scrollTop) menu.scrollTop=option.offsetTop;
    if (option.offsetTop+option.offsetHeight > menu.scrollTop+menu.clientHeight)
      menu.scrollTop=option.offsetTop+option.offsetHeight-menu.clientHeight;
  }
  function accept(index) {
    if (!active) return;
    input.setRangeText(active.items[index],active.start,active.end,"end");
    input.focus({preventScroll:true});
    sync();
  }
  function show(manual=false) {
    close();
    if (input.selectionStart!==input.selectionEnd) return;
    const match = sqlSuggestions(input.value,input.selectionStart,schema,manual);
    if (!match?.items.length) return;
    active = match;
    match.items.forEach((word,i)=>{
      const option=document.createElement("div");
      option.id="sql-option-"+i;
      option.setAttribute("role","option");
      option.textContent=word;
      option.onmousedown=e=>e.preventDefault();
      option.onclick=()=>accept(i);
      menu.append(option);
    });
    menu.hidden=false;
    select(0);
  }
  input.addEventListener("input",e=>{sync(); if (!e.isComposing) show();});
  input.addEventListener("scroll",align);
  new ResizeObserver(align).observe(input);
  // Ära nihuta käivitamisnuppu hiire vajutamise ja vabastamise vahel.
  input.addEventListener("blur",e=>{
    if (e.relatedTarget?.id!=="run") close();
  });
  input.addEventListener("click",close);
  input.addEventListener("keydown",e=>{
    if (e.isComposing) return;
    if (e.ctrlKey && e.code==="Space") {
      e.preventDefault();
      show(true);
      return;
    }
    if (!active) return;
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return close();
    if (["ArrowDown","ArrowUp","Enter","Tab","Escape"].includes(e.key)) {
      e.preventDefault();
      if (e.key==="Escape") close();
      else if (e.key.startsWith("Arrow")) select(selected+(e.key==="ArrowDown"?1:-1));
      else accept(selected);
    } else if (["ArrowLeft","ArrowRight","Home","End","PageUp","PageDown"].includes(e.key)) close();
  });
  return {sync,load(database) {
    schema.clear();
    const data=database.exec("SELECT m.name,p.name,m.type FROM sqlite_schema m JOIN pragma_table_info(m.name) p WHERE m.type IN ('table','view') ORDER BY m.name,p.cid");
    for (const [table,column,type] of data[0].values) {
      if (!schema.has(table)) schema.set(table,{columns:[],writable:type==="table"});
      schema.get(table).columns.push(column);
    }
  }};
}
