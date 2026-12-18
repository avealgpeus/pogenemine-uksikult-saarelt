# Põgenemine üksikult saarelt

Pärast laevahukku ärkad liivarannal. Vrakist on alles vaid mõni laud ja rebenenud puri. Et saarelt pääseda, pead koguma puitu ja köit, ehitama rannas parve ning varuma merereisiks toitu ja joogivett.

Ava projekti kaustas `index.html` brauseriga. Uuri kuut piirkonda, kogu varusid, ehita parv ja põgene saarelt.

Igal vahelehel on oma SQLite 3.49.1 andmebaas (sql.js 1.13.0). Lehe värskendamine või **Alusta uuesti** kustutab selle vahelehe muudatused. Pärast failide `sql/skeem.sql` või `sql/algandmed.sql` muutmist uuenda brauseri algandmeid käsuga `node sql/koosta.mjs`.

## Kuidas mängida

1. Vaata kaardilt oma asukohta. Enne retke kontrolli energiavaru ja seljakoti sisu.
2. Loe ülesannet ning uuri selle kõrval tabelite nimesid, veerge ja seoseid.
3. Kirjuta SQL-i väljale oma päring ja vajuta **Käivita**. Brauseris töötav SQLite näitab tulemust tabelina. Kui saad veateate, paranda päringut ja proovi uuesti. Andmete uurimine energiat ei kuluta.
4. Kui päringu tulemus vastab ülesandele, ilmuvad tabeli alla sihtkohad. Võrdle puidu kogust ja teekonna hinda. Sihtkoha nupule vajutades liigud kohe kohale. Jäta energiat ka tagasisõiduks!
5. Ühenda kohapeal `leiud.ressurss_id` ja `ressursid.id` käsuga `INNER JOIN … ON`. Vali eseme nimi ja kogus. Piira tulemused tingimusega `WHERE` praeguse piirkonna leidudega, mille kogus on positiivne.
6. Õige tulemuse järel näed esemete ID-sid. Näiteks Palmisalus saad võtta kaks ühikut puitu käsuga `INSERT INTO seljakott (ressurss_id, kogus) VALUES (1, 2);`. Kolmest ühikust jääb kohapeale üks. Uus INSERT liidab koguse olemasolevale varule. Kui soovitud kogust pole, jääb kogu käsk täitmata.
7. Seljakotis kulutab **Söö** või **Joo** ühe ühiku. Mango annab 3, kookospähkel 4 ja joogivesi 2 energiapunkti. Üle 20 punkti energiat koguda ei saa. Täis energiaga on nupp lukus. Hoia merereisiks kaks kookospähklit ja kaks ühikut joogivett.
8. **Tagasi randa** kulutab sama palju energiat kui minek. Kaasa võetud esemed jäävad seljakotti.

## Uued retked

Esimeselt retkelt randa naastes vali otsing. Kirjuta päring ülesandes antud veergude järjekorras. Mäng võrdleb tulemusi praeguste varudega ja märgib õnnestunud otsingu linnukesega. Leitud paigad jäävad avatuks ka pärast varude lõppemist. Uuesti alustades tuleb sihtkohad uuesti leida.

- **Materjalid** – leia kordusteta paigad, kus leidub veel puitu või köit. Vrakk pakub mõlemat. Koopast saab köit.
- **Kirves** – leia väikseima energiakuluga paik, kus on veel kirves. Kui oled Vrakilt raudkirve ära toonud, tasub sama päringut korrata.
- **Reisivarud** – võrdle joogivee ja kookospähklite allesolevaid koguseid eri paikades. Allikal saad vett juua või selle randa viia.

Sihtkoha nupul on ühe otsa hind. Vrakil käimine kulutab edasi-tagasi 4, Allikal 6 ja Koopas 10 energiapunkti. Kui tagasiteeks energiat napib, vaata enne lahkumist, kas saad seljakotist midagi süüa või juua.

## Varude kokkuvõte

Pärast esimest retke vali rannas **Varude kokkuvõte**. Kasuta tabelit `vajadused`, et piirata tulemused parve ja merereisi jaoks vajalike esemetega. Ühenda `ressursid.id` veergudega `leiud.ressurss_id` ja `vajadused.ressurss_id`.

Rühmita tulemused ressursi järgi (`GROUP BY`). Näita iga ressursi nime, allesolevate leiukohtade arvu (`COUNT`) ja ühikute summat (`SUM`). Arvesta ainult positiivseid koguseid. Kui varu on otsas, võid selle rea välja jätta või näidata mõlemas arvulises veerus nulli.

Näiteks on alguses kolmes paigas kokku 9 ühikut puitu. Kui võtad Palmisalust 2 ühikut, jääb kolme paika kokku 7. Viimase ühiku võtmisel jääb kahte paika 6.

Õige tulemuse järel näed, kui palju on kotis ja kui palju veel puudu. Vali puuduv ressurss, võrdle avatud paikade varusid ja energiakulu ning vajuta sihtkohta alles siis, kui oled valmis teele asuma. Kui sobiv paik on avamata, kasuta soovitatud otsingut. Pärast retke või tarbimist uuenevad varude näidud. Uue tulemustabeli saamiseks käivita päring uuesti.

## Mängija SQL-i kasutusplaan

Numbrid viitavad ülesande kohustuslikule loetelule.

| Tegevus | Mängija kasutatav SQL | Seis |
|---|---|---|
| Leia vähemalt kahe puiduühikuga paigad ja võrdle energiakulu | SELECT (1), FROM (2), WHERE (4), võrdlus >= (5), ORDER BY (10) | Töötab |
| Leia praeguse piirkonna varud, mille kogus on positiivne | WHERE (4), võrdlus > (5), AND (6), INNER JOIN … ON (12) | Töötab |
| Leia kordusteta paigad, kus leidub puitu või köit ja kogus on positiivne | DISTINCT (3), AND (6), OR (7), INNER JOIN … ON (12) | Töötab |
| Otsi nimeosa järgi kirveid ja leia odavaim sihtkoht | LIKE (9), ORDER BY (10), LIMIT (11) | Töötab |
| Leia joogivee ja kookospähklite varud | IN (8) | Töötab |
| Võrdle valitud varude leiukohtade arvu ja koguseid ressursi kaupa | IN (8), COUNT (13), SUM (14), GROUP BY (15) | Töötab |
| Lisa leiud seljakotti | INSERT (16) | Töötab |
| Eemalda kasutatud materjalid ja märgi parv merekõlblikuks | DELETE (18), UPDATE (17) | Töötab |

## Näidisretk

Sul on 12 energiapunkti ja parve jaoks on puudu kaks ühikut puitu. Millisest piirkonnast jõuad puiduga randa tagasi? Küsi tabelist `piirkonnad` nende kohtade nimed ja ühe otsa energiakulu, kus leidub piisavalt puitu.

```sql
SELECT nimi, energiakulu
FROM piirkonnad
WHERE puit >= 2
ORDER BY energiakulu;
```

| nimi | energiakulu |
| --- | ---: |
| Palmisalu | 4 |
| Mäenõlv | 7 |

Palmisalus käimine maksab edasi-tagasi 8 punkti. Randa jõudes jääb sul alles 4 punkti. Mäenõlvalt tagasitulekuks jääks aga 2 punkti puudu. Kui sul pole kaasas toitu ega vett, vali Palmisalu.

## Parve ehitamine ja mängu lõpp

1. Too randa vähemalt 4 ühikut puitu ja 2 köit. Vali kaardi all **Alusta ehitamist**. Mäng eraldab täpse koguse ja hoiab ülejäägi ehituse ajal kõrvale.
2. Eemalda käsuga `DELETE` tabelist `seljakott` ainult puidu ja köie read. Kasuta veergu `ressurss_id`. Puidu ID on 1 ja köie ID 2. Liiga laia käsu korral saad varusid kaotamata uuesti proovida.
3. Käivita eraldi `UPDATE`, mis seab tabelis `parv` rea `id = 1` veeru `merekolblik` väärtuseks 1. Ehituse ajal kontrollib mäng muudatusi andmebaasi koopias. Ainult nõutud muudatus kandub mängu üle.
4. Lõpeta kõik neli rannaotsingut. Linnuke näitab, millised on tehtud. Kogu vähemalt 2 kookospähklit ja 2 ühikut joogivett. Vali rannas **Laadi reisivarud pardale**. Pardale lähevad kõik kaasas olevad kookospähklid ja kogu joogivesi. Nende kasutamiseks tuleb need esmalt tagasi kotti tõsta.
5. Kontrolli pardal olevaid koguseid ja vali **Asu merele**. Ehitamine ega merele asumine ei kuluta energiat.

- **Võidad**, kui parv on valmis, nõutud kogus toitu ja joogivett on pardal ning valid **Asu merele**.
- **Kaotad**, kui sul ei jätku energiat ühekski võimalikuks retkeks, sa ei saa enam energiat taastada ega kohapeal põgenemist lõpule viia.
- **Alusta uuesti** taastab mänguandmed, algse energiavaru ja asukoha rannas. Seda saad teha igal ajal, ka pärast mängu lõppu.
