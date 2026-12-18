# Põgenemine üksikult saarelt

Pärast laevahukku ärkad liivarannal. Vrakist on alles vaid mõni laud ja rebenenud puri. Et saarelt pääseda, pead koguma puitu ja köit, ehitama rannas parve ning varuma merereisiks toitu ja joogivett.

Ava projekti kaustas `index.html` brauseriga. SQL-i saad juba katsetada. Retked ja ülesannete automaatne kontroll on veel arendamisel.

Igal vahelehel on oma SQLite 3.49.1 andmebaas (sql.js 1.13.0). Lehe värskendamine või **Alusta uuesti** kustutab selle vahelehe muudatused. Pärast failide `sql/skeem.sql` või `sql/algandmed.sql` muutmist uuenda brauseri algandmeid käsuga `node sql/koosta.mjs`.

## Kuidas mängida

1. Vaata kaardilt oma asukohta. Enne retke kontrolli energiavaru ja seljakoti sisu.
2. Loe ülesannet ning uuri selle kõrval tabelite nimesid, veerge ja seoseid.
3. Kirjuta SQL-i väljale oma päring ja vajuta **Käivita**. Brauseris töötav SQLite näitab tulemust tabelina. Kui saad veateate, paranda päringut ja proovi uuesti. Andmete uurimine energiat ei kuluta.
4. Vali tulemuste põhjal sihtkoht. Kinnita retk kaardil, et sinna liikuda. Iga retk vähendab energiat kaardil näidatud summa võrra.
5. Lisa kohapeal leitud esemed käsuga `INSERT` seljakotti. Retkel ja laagris saad toidu ja vee abil energiat taastada. Vaata enne söömist, kas sul jääb piisavalt varusid merereisiks.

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

Rannas võrdle seljakoti sisu ehitusplaaniga. Kui materjale on piisavalt, eemalda käsuga `DELETE` seljakotist ainult ehituseks kasutatud materjalid. Seejärel märgi parv käsuga `UPDATE` merekõlblikuks. Kui jätad toidu ja vee alles, saad need reisile kaasa võtta.

- **Võidad**, kui parv on valmis, nõutud kogus toitu ja joogivett on pardal ning valid **Asu merele**.
- **Kaotad**, kui sul ei jätku energiat ühekski võimalikuks retkeks, sa ei saa enam energiat taastada ega kohapeal põgenemist lõpule viia.
- **Alusta uuesti** taastab mänguandmed, algse energiavaru ja asukoha rannas. Seda saad teha igal ajal, ka pärast mängu lõppu.
