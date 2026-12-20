// Käivita projekti juurkaustas Node.js 24-ga: node test/andmebaas.mjs
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const read = path => readFileSync(path, 'utf8');
function start() {
    const db = new DatabaseSync(':memory:');
    db.exec(read('sql/skeem.sql'));
    db.exec(read('sql/algandmed.sql'));
    assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(), []);
    assert.equal(db.prepare('SELECT nimi FROM mangija JOIN piirkonnad ON piirkond_id = piirkonnad.id').get().nimi, 'Rand');
    assert.equal(db.prepare('SELECT energia FROM mangija').get().energia, 20);
    assert.equal(db.prepare('SELECT merekolblik FROM parv').get().merekolblik, 0);
    assert.deepEqual(db.prepare('SELECT * FROM seljakott').all(), []);
    const example = read('README.md').split('```sql')[1].split('```')[0];
    assert.deepEqual(db.prepare(example).all().map(Object.values), [['Palmisalu',4], ['Mäenõlv',7]]);
    return db;
}

const db = start();
assert.deepEqual(db.prepare("SELECT nimi FROM ressursid WHERE liik='tööriist'").all().map(row=>row.nimi), ['Kirves']);
assert.deepEqual(db.prepare("SELECT piirkond_id FROM leiud WHERE ressurss_id=5 ORDER BY 1").all().map(row=>row.piirkond_id), [3,4,6]);
assert.throws(() => db.exec('INSERT INTO leiud VALUES (99,1,1)'), /FOREIGN KEY/);
assert.throws(() => db.exec('INSERT INTO seljakott VALUES (1,-1,0)'), /positiivne/);
assert.throws(() => db.exec('INSERT INTO seljakott VALUES (1,1,0)'), /piisavalt/);
db.exec('SAVEPOINT katse; UPDATE mangija SET piirkond_id=2');
for (const values of ['(1,0,0)', '(2,1,0)', '(1,4,0)', '(1,2,0),(1,2,0)']) {
    assert.throws(() => db.exec('INSERT INTO seljakott VALUES '+values), /positiivne|piisavalt/);
    assert.equal(db.prepare('SELECT puit FROM piirkonnad WHERE id=2').get().puit,3);
    assert.equal(db.prepare('SELECT count(*) n FROM seljakott').get().n,0);
}
db.exec('ROLLBACK TO katse; RELEASE katse');

for (const name of ['Vrakk', 'Palmisalu', 'Allikas']) {
    const {id, energiakulu} = db.prepare('SELECT * FROM piirkonnad WHERE nimi = ?').get(name);
    const move = db.prepare('UPDATE mangija SET piirkond_id = ?, energia = energia - ? WHERE id = 1');
    move.run(id, energiakulu);
    db.prepare(`INSERT INTO seljakott (ressurss_id, kogus)
        SELECT ressurss_id, kogus FROM leiud WHERE piirkond_id = ?
        ON CONFLICT(ressurss_id) DO UPDATE SET kogus = kogus + excluded.kogus`).run(id);
    assert.equal(db.prepare('SELECT sum(kogus) n FROM leiud WHERE piirkond_id=?').get(id).n,0);
    move.run(1, energiakulu);
}
assert.equal(db.prepare('SELECT energia FROM mangija').get().energia, 2);
assert.equal(db.prepare('SELECT puit FROM piirkonnad WHERE id = 2').get().puit, 0);
const missing = db.prepare(`SELECT v.ressurss_id FROM vajadused v
    LEFT JOIN seljakott s USING (ressurss_id)
    WHERE v.otstarve = ? AND COALESCE(s.kogus,0) < v.kogus`);
assert.deepEqual(missing.all('ehitus'), []);
db.exec(`DELETE FROM seljakott WHERE ressurss_id IN
    (SELECT ressurss_id FROM vajadused WHERE otstarve = 'ehitus');
    UPDATE parv SET merekolblik = 1 WHERE id = 1;`);
assert.equal(db.prepare('SELECT merekolblik FROM parv').get().merekolblik, 1);
assert.deepEqual(db.prepare('SELECT ressurss_id,kogus FROM seljakott ORDER BY 1').all().map(Object.values),
    [[3,3],[4,4],[5,1],[7,3]]);
assert.deepEqual(missing.all('reis'), []);
db.close();
start().close();
console.log('Andmebaasi kontrollid läbitud.');
