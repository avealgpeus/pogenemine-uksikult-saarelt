// Failina avatud leht ei saa SQL-faile fetch() abil lugeda.
import { readFileSync, writeFileSync } from 'node:fs';
const sql = ['skeem.sql', 'algandmed.sql']
  .map(name => readFileSync(new URL(name, import.meta.url), 'utf8').replaceAll('\r\n', '\n'))
  .join('\n');
writeFileSync(new URL('algseis.js', import.meta.url),
  '// Genereeritud käsuga node sql/koosta.mjs\nconst algseis = ' + JSON.stringify(sql) + ';\n');
