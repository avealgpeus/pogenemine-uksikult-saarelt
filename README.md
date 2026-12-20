# Põgenemine üksikult saarelt

**[Mängi brauseris – sqlgame.lunaly.ee](https://sqlgame.lunaly.ee/)**

Pärast laevahukku ärkad liivarannal. Vrakist on alles vaid mõni laud ja rebenenud puri. Et saarelt pääseda, pead koguma puitu ja köit, ehitama rannas parve ning varuma merereisiks toitu ja joogivett.

Alustad rannas 20 energiapunkti ja tühja seljakotiga. Parve jaoks vajad **4 ühikut puitu, 2 köit ja 1 kirvest**. Merereisiks jäta alles **2 kookospähklit, 2 mangot ja 2 ühikut joogivett**.

Igal brauserivahelehel on oma mänguseis. **Lehe värskendamine või „Alusta uuesti“ kustutab selle vahelehe edenemise.**

## Kuidas mängida

1. Kollane märk näitab sinu asukohta. Roheline linnuke näitab, millistes sihtkohtades oled juba käinud. Seal võib veel varusid leiduda. Enne retke kontrolli energiavaru ja seljakoti sisu.
2. Loe ülesannet ning uuri selle kõrval tabelite nimesid, veerge ja seoseid.
3. Kirjuta SQL-i väljale oma päring ja vajuta **Käivita** või **Ctrl + Enter**. Tulemused ilmuvad tabelisse. Kui SQLite näitab veateadet või mäng annab vihje, paranda päringut samas väljas ja käivita see uuesti. Andmete uurimine energiat ei kuluta.
4. Enne esimest retke tee kaks päringut. Leia esmalt puidukohad. Seejärel võrdle Palmisalu ja Mäenõlva varusid. Kuva paiga nimi, eseme nimi, kogus ning ühe otsa ja edasi-tagasi energiakulu. Õige võrdluse järel ilmuvad tabeli alla sihtkohad. Sihtkoha nupule vajutades liigud kohe kohale.
5. Ühenda kohapeal `leiud.ressurss_id` ja `ressursid.id` käsuga `INNER JOIN … ON`. Vali eseme nimi ja kogus. Piira tulemused tingimusega `WHERE` praeguse piirkonna leidudega, mille kogus on positiivne.
6. Õige tulemuse järel näed esemete ID-sid. Näiteks Palmisalus saad võtta kaks ühikut puitu käsuga `INSERT INTO seljakott (ressurss_id, kogus) VALUES (1, 2);`. Kolmest ühikust jääb kohapeale üks. Uus INSERT liidab koguse olemasolevale varule. Kui soovitud kogust pole, jääb kogu käsk täitmata.
7. Põgenemisplaani jaotises **Reisivarud** saad nuppudega **Söö** ja **Joo** kasutada ühe ühiku seljakotist. Mango annab 3, kookospähkel 4 ja joogivesi 2 energiapunkti. Üle 20 punkti energiat koguda ei saa. Täis energiaga on nupp lukus. Hoia merereisiks kaks kookospähklit, kaks mangot ja kaks ühikut joogivett.
8. **Tagasi randa** kulutab sama palju energiat kui minek. Kaasa võetud esemed jäävad seljakotti.

## SQL-i automaatne täiendamine

Kirjuta päringu alguses `SE` ja vali `SELECT`. Pärast veeru nime pakub `FR` sõna `FROM`. Seejärel saad valida tabeli või vaate. Näiteks `SELECT nimi FROM piirkonnad WHERE en` pakub veergu `energiakulu`.

Liigu soovitustes nooltega ↑ ja ↓. Valiku lisamiseks vajuta **Tab** või **Enter**, klõpsa soovitusel või puuduta seda. **Esc** sulgeb menüü. **Ctrl + tühik** näitab soovitusi kursori kohal ka ilma sõna algust kirjutamata. Päringu käivitamiseks vajuta **Ctrl + Enter**. Soovitused on abiks ka tabeli varjunime järel, näiteks `p.`. Võid alati kirjutada oma SQL-i käsitsi.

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

## Uued retked

Avakuval näed kõiki kuut ülesannet. Esmalt leia puidukohad ja võrdle varusid. Pärast esimest retke randa naastes on seis **2/6** ja saad valida nelja rannaülesande vahel. Lahenda need endale sobivas järjekorras. Linnuke tähistab lahendatud ülesannet. Korduv päring loendurit ei suurenda. Leitud paigad jäävad avatuks ka pärast varude lõppemist. Uuesti alustades on seis **0/6**.

- **Materjalid** – otsi puuduvat puitu või köit. Kuva paik, kogus ja ühe otsa energiakulu kasvava kulu järgi. Kui puudu on mõlemad, lisa paiga järel eseme nimi. Kui materjalid on koos või kasutatud, kontrolli tabelist `vajadused` ehituskoguseid.
- **Kirves** – leia väikseima energiakuluga paik, kus on kirves, ja võta see käsuga `INSERT` kaasa. Kui kirves on juba seljakotis, kuva selle nimi ja kogus seljakotist. Ühest kirvest piisab.
- **Reisivarud** – otsi ainult puuduvaid reisivarusid. Kuva samad veerud samas järjekorras nagu materjalide otsingus. Pärast söömist või joomist uueneb otsitavate varude nimekiri. Kui kõik on koos, kontrolli tabelist `vajadused` reisiks vajalikke koguseid.
- **Varude kokkuvõte** – arvuta, milliseid varusid saarel veel leidub. Vali puuduva eseme järgi järgmine sihtkoht.

Sihtkoha nupul on ühe otsa hind. Vrakil käimine kulutab edasi-tagasi 4, Allikal 6 ja Koopas 10 energiapunkti. Kui tagasiteeks energiat napib, vaata enne lahkumist, kas saad seljakotist midagi süüa või juua.

## Varude kokkuvõte

Pärast esimest retke vali rannas **Varude kokkuvõte**. Kasuta tabelit `vajadused`, et piirata tulemused parve ja merereisi jaoks vajalike esemetega. Ühenda `ressursid.id` veergudega `leiud.ressurss_id` ja `vajadused.ressurss_id`.

Rühmita tulemused ressursi järgi (`GROUP BY`). Näita iga ressursi nime, allesolevate leiukohtade arvu (`COUNT`) ja ühikute summat (`SUM`). Arvesta ainult positiivseid koguseid. Kui varu on otsas, võid selle rea välja jätta või näidata mõlemas arvulises veerus nulli.

Näiteks on alguses kolmes paigas kokku 9 ühikut puitu. Kui võtad Palmisalust 2 ühikut, jääb kolme paika kokku 7. Viimase ühiku võtmisel jääb kahte paika 6.

Õige tulemuse järel näed, kui palju on kotis ja kui palju veel puudu. Vali puuduv ressurss, võrdle avatud paikade varusid ja energiakulu ning vajuta sihtkohta alles siis, kui oled valmis teele asuma. Kui sobiv paik on avamata, kasuta soovitatud otsingut. Pärast retke või tarbimist uuenevad varude näidud. Uue tulemustabeli saamiseks käivita päring uuesti.

## Parve ehitamine ja mängu lõpp

1. Too randa vähemalt 4 ühikut puitu, 2 köit ja üks kirves. Vali kaardi all **Alusta ehitamist**. Mäng eraldab täpse koguse materjale ja hoiab ülejäägi ehituse ajal kõrvale. Kirves jääb pärast ehitamist seljakotti.
2. Eemalda käsuga `DELETE` tabelist `seljakott` ainult puidu ja köie read. Kasuta veergu `ressurss_id`. Puidu ID on 1 ja köie ID 2. Liiga laia käsu korral saad varusid kaotamata uuesti proovida.
3. Käivita eraldi `UPDATE`, mis seab tabelis `parv` rea `id = 1` veeru `merekolblik` väärtuseks 1. Ehituse ajal kontrollib mäng muudatusi andmebaasi koopias. Ainult nõutud muudatus kandub mängu üle.
4. Lõpeta kõik neli rannaotsingut. Linnuke näitab, millised on tehtud. Kogu vähemalt 2 kookospähklit, 2 mangot ja 2 ühikut joogivett. Vali rannas **Laadi reisivarud pardale**. Pardale lähevad kõik kaasas olevad kookospähklid, mangod ja kogu joogivesi. Nende kasutamiseks tuleb need esmalt tagasi kotti tõsta.
5. Kontrolli pardal olevaid koguseid ja vali **Asu merele**. Ehitamine ega merele asumine ei kuluta energiat.

- **Võidad**, kui parv on valmis, nõutud kogus toitu ja joogivett on pardal ning valid **Asu merele**.
- **Kaotad**, kui sul ei jätku energiat ühekski võimalikuks retkeks, sa ei saa enam energiat taastada ega kohapeal põgenemist lõpule viia.
- **Alusta uuesti** taastab mänguandmed, algse energiavaru ja asukoha rannas. Seda saad teha igal ajal, ka pärast mängu lõppu.

## Kõik 18 SQL-i võimalust mängija ülesannetes

Numbrid vastavad kooliülesande loetelule. Tabel kirjeldab mängija enda kirjutatavaid päringuid ja käske. Mäng kontrollib tulemusi või andmebaasi muutusi, seega sobivad ka samaväärsed lahendused.

| Ülesanne | Mida mängija teeb | SQL-i võimalused |
|---|---|---|
| Puidukohtade otsing | Valib vaatest `piirkonnad` nime ja energiakulu, seab puidu alampiiriks 2 ning sordib odavaimast alates | `SELECT` (1), `FROM` (2), `WHERE` (4), `>=` (5), `ORDER BY` (10) |
| Kohalikud leiud | Ühendab leiud ressurssidega ning valib praeguse paiga positiivse kogusega read | `AND` (6), `INNER JOIN … ON` (12) |
| Seljakott | Lisab leitud eseme ID ja koguse tabelisse `seljakott` | `INSERT` (16) |
| Varude võrdlus | Valib Palmisalu või Mäenõlva leiud | `OR` (7) |
| Materjalid | Võrdleb puuduvate materjalide koguseid ja energiakulu korduvate ridadeta | `DISTINCT` (3) |
| Kirves | Otsib mustriga `'%kirves'`, sordib energiakulu järgi ja jätab alles esimese rea | `LIKE` (9), `ORDER BY` (10), `LIMIT` (11) |
| Reisivarud | Valib nimekirja järgi puuduvad reisivarud | `IN` (8) |
| Varude kokkuvõte | Rühmitab leiud ressursi järgi, loendab leiukohad ja liidab kogused | `GROUP BY` (15), `COUNT` (13), `SUM` (14) |
| Parve ehitamine | Eemaldab ainult ehituseks eraldatud puidu ja köie read | `DELETE` (18) |
| Parve kontroll | Märgib parve ID-ga 1 merekõlblikuks | `UPDATE` (17) |

## Andmebaas ja kohalik käivitamine

Mäng kasutab brauseris andmebaasisüsteemi **SQLite 3.49.1**. JavaScripti teegi **sql.js** versioon on **1.13.0**. SQLite’i versiooni saad mängus kontrollida päringuga `SELECT sqlite_version();`.

Kohaliku koopia käivitamiseks laadi hoidla ZIP-failina alla, paki see lahti ja ava brauseris `index.html`. Hoia kaustade struktuur alles. Eraldi andmebaasiserverit pole vaja.

Kui muudad faile `sql/skeem.sql` või `sql/algandmed.sql`, käivita projekti juurkaustas Node.js-iga `node sql/koosta.mjs`. See uuendab brauseris kasutatavat faili `sql/algseis.js`.
