# Põgenemine üksikult saarelt

Pärast laevahukku ärkad liivarannal. Vrakist on alles vaid mõni laud ja rebenenud puri. Et saarelt pääseda, pead koguma puitu ja köit, ehitama rannas parve ning varuma merereisiks toitu ja joogivett.

Ava projekti kaustas `index.html` brauseriga. Esimesel retkel saad leida puidukohti, valida sihtkoha, uurida sealseid varusid ja randa tagasi tulla. Automaatne kontroll töötab praegu puidukohtade otsingus.

Igal vahelehel on oma SQLite 3.49.1 andmebaas (sql.js 1.13.0). Lehe värskendamine või **Alusta uuesti** kustutab selle vahelehe muudatused. Pärast failide `sql/skeem.sql` või `sql/algandmed.sql` muutmist uuenda brauseri algandmeid käsuga `node sql/koosta.mjs`.

## Kuidas mängida

1. Vaata kaardilt oma asukohta. Enne retke kontrolli energiavaru ja seljakoti sisu.
2. Loe ülesannet ning uuri selle kõrval tabelite nimesid, veerge ja seoseid.
3. Kirjuta SQL-i väljale oma päring ja vajuta **Käivita**. Brauseris töötav SQLite näitab tulemust tabelina. Kui saad veateate, paranda päringut ja proovi uuesti. Andmete uurimine energiat ei kuluta.
4. Kui päringu tulemus vastab ülesandele, ilmuvad tabeli alla sihtkohad. Võrdle puidu kogust ja teekonna hinda. Sihtkoha nupule vajutades liigud kohe kohale. Jäta energiat ka tagasisõiduks!
5. Uuri kohapeal tabeleid `leiud` ja `ressursid`. Nupp **Tagasi randa** kulutab sama palju energiat kui minek.

## Mängija SQL-i kasutusplaan

Numbrid viitavad ülesande kohustuslikule loetelule.

| Tegevus | Mängija kasutatav SQL | Seis |
|---|---|---|
| Leia vähemalt kahe puiduühikuga paigad ja võrdle energiakulu | SELECT (1), FROM (2), WHERE (4), võrdlus >= (5), ORDER BY (10) | Töötab |
| Leia kordusteta paigad, kus leidub puitu või köit ja kogus on positiivne | DISTINCT (3), AND (6), OR (7), INNER JOIN … ON (12) | Plaanis |
| Otsi nimeosa järgi kirveid ja leia odavaim sihtkoht | LIKE (9), LIMIT (11) | Plaanis |
| Võrdle valitud varude leiukohtade arvu ja koguseid ressursi kaupa | IN (8), COUNT (13), SUM (14), GROUP BY (15) | Plaanis |
| Lisa leiud seljakotti | INSERT (16) | Plaanis |
| Eemalda kasutatud materjalid ja märgi parv merekõlblikuks | DELETE (18), UPDATE (17) | Plaanis |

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

## Parve ehitamine ja mängu lõpp (plaanis)

Rannas võrdle seljakoti sisu ehitusplaaniga. Kui materjale on piisavalt, eemalda käsuga `DELETE` seljakotist ainult ehituseks kasutatud materjalid. Seejärel märgi parv käsuga `UPDATE` merekõlblikuks. Kui jätad toidu ja vee alles, saad need reisile kaasa võtta.

- **Võidad**, kui parv on valmis, nõutud kogus toitu ja joogivett on pardal ning valid **Asu merele**.
- **Kaotad**, kui sul ei jätku energiat ühekski võimalikuks retkeks, sa ei saa enam energiat taastada ega kohapeal põgenemist lõpule viia.
- **Alusta uuesti** taastab mänguandmed, algse energiavaru ja asukoha rannas. Seda saad teha igal ajal, ka pärast mängu lõppu.
