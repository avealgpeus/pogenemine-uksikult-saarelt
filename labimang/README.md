# Põgenemine üksikult saarelt

## 01. Mängu algus

Alustasin rannas 20 energiapunkti ja tühja seljakotiga. Esimeseks ülesandeks oli leida vähemalt kahe ühiku puiduga paigad ja järjestada need ühe otsa energiakulu järgi.

![Avakuva saarekaardi ja esimese ülesandega. Ülesandeid tehtud 0/10, SQL-i võimalusi kasutatud 0/18.](01-avakuva.png)

## 02. Kust leida puitu?

Leidsin kaks paika, kus oli vähemalt 2 ühikut puitu. Palmisallu minekuks kulub 4 ja Mäenõlvale minekuks 7 energiapunkti. Mäng kinnitas, et päring õnnestus, ja avas varude võrdluse.

Kasutasin viit SQL-i võimalust (`SELECT`, `FROM`, `WHERE`, `>=` ja `ORDER BY`).

![Esimene päring, mõlema paiga energiakulu ja mängu tagasiside. Ülesandeid tehtud 1/10, SQL-i võimalusi kasutatud 5/18.](02-puiduotsing.png)

## 03. Palmisalu ja Mäenõlva varude võrdlus

Ühendasin tabelid `kohad`, `leiud` ja `ressursid` käsuga `INNER JOIN`. Tingimustega `OR` ja `AND` valisin mõlema paiga leiud, mille kogus oli suurem kui null.

Palmisalus leidus 3 ühikut puitu, 3 kookospähklit ja 2 mangot. Mäenõlval oli 5 ühikut puitu, kirves ja 3 mangot. Edasi-tagasi retk Palmisallu maksab 8 ja Mäenõlvale 14 energiapunkti. Mäng avas mõlemad sihtkohad.

![Võrdluspäring, kuus tulemusrida ja avatud sihtkohad. Ülesandeid tehtud 2/10, SQL-i võimalusi kasutatud 8/18.](03-varude-vordlus.png)

## 04. Mäenõlva leidude uurimine

Valisin esimeseks sihtkohaks Mäenõlva. Teekond kulutas 7 energiapunkti ja alles jäi 13. Ühendasin tabelid `leiud` ja `ressursid` ning valisin Mäenõlva leiud, mille kogus oli suurem kui null. Leidsin 5 ühikut puitu, ühe kirve ja 3 mangot. Mäng avas varude kogumise ülesande.

![Mäenõlva päring ja kolm leidu. Ülesandeid tehtud 3/10, SQL-i võimalusi kasutatud 8/18.](04-maenolva-leiud.png)

## 05. Mäenõlva varude kogumine

Lisasin ühe `INSERT`-käsuga tabelisse `seljakott` 5 ühikut puitu, ühe kirve ja 3 mangot. Mäng kinnitas käsu täitmist ja teatas, et Mäenõlva varud on otsas. Seljakotis oli nüüd 9 ühikut.

![Varude lisamise käsk ja uuendatud põgenemisplaan. Ülesandeid tehtud 4/10, SQL-i võimalusi kasutatud 9/18.](05-maenolva-varud.png)

## 06. Esimeselt retkelt tagasi rannas

Sõin ühe mango ja sain juurde 3 energiapunkti. Tagasitee kulutas 7 punkti, nii et randa jõudes oli mul alles 9 energiapunkti ja 2 mangot. Kaardil tähistas linnuke külastatud Mäenõlva. Puit ja kirves olid mul juba olemas, seega tuli parve jaoks leida veel 2 köit.

![Randa naasmine ja viienda ülesande juhis köie leidmiseks. Ülesandeid tehtud 4/10, SQL-i võimalusi kasutatud 9/18.](06-tagasi-rannas.png)

## 07. Köie otsimine

Kasutasin päringus `DISTINCT`-i korduvate ridade vältimiseks ja järjestasin paigad energiakulu järgi. Vrakil oli 2 köit ja koopas 3. Vrakile ja tagasi kulub 4 energiapunkti, koopasse ja tagasi 10. Mul oli 9 energiapunkti ning vrakil leidus täpselt vajalik kogus köit. Kirve kontroll jäi lukku, kuni toon köied randa.

![Köieotsing, kaks leiukohta ja juhis tuua materjalid randa. Ülesandeid tehtud 4/10, SQL-i võimalusi kasutatud 10/18.](07-koieotsing.png)

## 08. Vraki leidude uurimine

Vrakile jõudes oli mul alles 7 energiapunkti. Ühendasin tabelid `leiud` ja `ressursid` ning valisin piirkonna ID-ga 4 leiud, mille kogus oli suurem kui null. Vrakil oli üks ühik puitu, kaks köit ja üks kirves. Parve jaoks vajasin veel ainult kahte köit.

![Vraki leiud ja varude kogumise juhis. Ülesandeid tehtud 4/10, SQL-i võimalusi kasutatud 10/18.](08-vraki-leiud.png)

## 09. Köite kogumine

Lisasin käsuga `INSERT` seljakotti kaks köit. Puidu ja kirve jätsin vrakile, sest need olid mul juba olemas. Mäng kinnitas, et kõik vajalik on kaasas. Kirve kontroll oli veel lukus.

![Kaks köit seljakotis ja mängu kinnitus. Ülesandeid tehtud 4/10, SQL-i võimalusi kasutatud 10/18.](09-koite-kogumine.png)

## 10. Ehitusmaterjalidega tagasi rannas

Tagasitee vrakilt kulutas 2 energiapunkti ja alles jäi 5. Randa jõudes märkis mäng materjalide ülesande tehtuks ja avas kirve kontrolli.

![Rannas on materjalid koos ja kirve kontroll avatud. Ülesandeid tehtud 5/10, SQL-i võimalusi kasutatud 10/18.](10-tagasi-rannas.png)

## 11. Kirve kontroll

Ühendasin tabelid `seljakott` ja `ressursid`. Mustriga `LIKE 'Kir%'` otsisin nime, mis algab tähtedega „Kir“, ja piirasin tulemuse käsuga `LIMIT 1` ühe reaga. Mäng kinnitas, et ühest kirvest piisab, ja avas reisivarude ülesande.

![Kirve kontroll õnnestus. Ülesandeid tehtud 6/10, SQL-i võimalusi kasutatud 12/18.](11-kirve-kontroll.png)

## 12. Puuduvate reisivarude otsimine

Kasutasin `IN`-loendit, et leida kookospähkleid ja joogivett. Allikal oli 4 ühikut joogivett ja Palmisalus 3 kookospähklit. Ühe otsa energiakulu oli vastavalt 3 ja 4 punkti. Varude kokkuvõte jäi kogumiseni lukku.

![Reisivarude otsing ja kaks leiukohta. Ülesandeid tehtud 6/10, SQL-i võimalusi kasutatud 13/18.](12-reisivarud.png)

## 13. Palmisalu leidude uurimine

Palmisallu jõudes jäi mul alles üks energiapunkt. Päring näitas, et seal oli 3 ühikut puitu, 3 kookospähklit ja 2 mangot. Randa naasmiseks kulus 4 energiapunkti, seega pidin enne tagasiteed jõudu taastama.

![Palmisalu leiud ja ebapiisava energia tõttu lukus tagasitee. Ülesandeid tehtud 6/10, SQL-i võimalusi kasutatud 13/18.](13-palmisalu-leiud.png)

## 14. Palmisalu varude kogumine ja energia taastamine

Lisasin käsuga `INSERT` seljakotti 3 kookospähklit ja 2 mangot. Sõin ühe kookospähkli ja kaks mangot, mis andsid kokku 10 energiapunkti. Energia tõusis 1 punktilt 11-le ja tagasitee avanes. Reisiks jäi alles 2 kookospähklit ja 2 mangot.

![Palmisalu varude lisamine, taastatud energia ja avatud tagasitee. Ülesandeid tehtud 6/10, SQL-i võimalusi kasutatud 13/18.](14-palmisalu-varud.png)

## 15. Joogivee otsimine

Pärast Palmisalust naasmist oli reisivarudest puudu ainult joogivesi. Piirasin otsingu tingimusega `IN ('Joogivesi')`. Päring näitas, et Allikal on 4 ühikut joogivett. Üks ots maksab 3 energiapunkti, seega piisab minu 7 punktist ka tagasiteeks.

![Joogivee leiukoht, kogus ja energiakulu. Ülesandeid tehtud 6/10, SQL-i võimalusi kasutatud 13/18.](15-joogivee-otsing.png)

## 16. Allika leidude uurimine

Teekond Allikale kulutas 3 energiapunkti ja alles jäi 4. Ühendasin tabelid `leiud` ja `ressursid` ning valisin piirkonna ID-ga 5 leiud, mille kogus oli suurem kui null. Allikal leidus 4 ühikut joogivett ja üks mango. Merereisiks vajasin 2 ühikut vett, seega sain ülejäänud vett ja leitud mangot kasutada energia taastamiseks.

![Allika leiud ja varude kogumise juhis. Ülesandeid tehtud 6/10, SQL-i võimalusi kasutatud 13/18.](16-allika-leiud.png)

## 17. Reisivarude kogumine Allikal

Lisasin käsuga `INSERT` seljakotti 4 ühikut joogivett ja ühe mango. Mäng kinnitas, et kõik reisivarud on kogutud. Kotis oli nüüd 2 kookospähklit, 3 mangot ja 4 ühikut joogivett. Enne tagasiteed sain energia taastamiseks kasutada ühe mango ja 2 ühikut vett.

![Allika varud on otsas ja reisivarud kogutud. Energiat on 4/20, ülesandeid tehtud 6/10 ja SQL-i võimalusi kasutatud 13/18.](17-allika-varud.png)

## 18. Energia taastamine Allikal

Sõin ühe mango ja jõin 2 ühikut vett. Sain juurde 7 energiapunkti ning energia tõusis 4 punktilt 11-le. Merereisiks jäid alles 2 kookospähklit, 2 mangot ja 2 ühikut joogivett. Tagasitee nupult nägin, et randa jõudes jääb mulle 8 energiapunkti.

![Mäng kinnitas energia taastamist. Kõiki reisivarusid on piisavalt, ülesandeid tehtud 6/10 ja SQL-i võimalusi kasutatud 13/18.](18-energia-taastamine.png)

## 19. Varude kokkuvõte

Randa jõudes oli mul alles 8 energiapunkti. Rühmitasin vaate `pakkimine` read eseme nime järgi käsuga `GROUP BY`. Funktsiooniga `SUM(kotis)` liitsin kotis olevad kogused. Kuna vaates on iga vajaliku ühiku kohta üks rida, näitas `COUNT(*)`, mitu ühikut iga eset vajasin. Kõik kuus eset olid vajalikus koguses olemas. Puitu oli mul 5 ühikut ehk üks rohkem, kui parve ehitamiseks vaja.

![Varude võrdlus ja mängu kinnitus, et kõik vajalik on koos. Ülesandeid tehtud 8/10 ja SQL-i võimalusi kasutatud 16/18.](19-varude-kokkuvote.png)

## 20. Parve ehitamine

Eemaldasin käsuga `DELETE` tabelist `seljakott` ehituseks eraldatud puidu ja köie. Tingimus `WHERE ressurss_id IN (1, 2)` jättis kirve ja reisivarud alles. Parve ehitamiseks kulus 4 ühikut puitu ja 2 köit. Seljakotti jäi 8 ühikut, sealhulgas üks üleliigne ühik puitu. Mäng kinnitas materjalide kasutamist ja avas parve kontrolli.

![Parve ehitamise käsk ja mängu kinnitus. Ülesandeid tehtud 9/10 ja SQL-i võimalusi kasutatud 17/18.](20-parve-ehitamine.png)

## 21. Parve kontroll

Märkisin parve merekõlblikuks. Tingimus `WHERE id = 1` määras, millist rida muuta.

```sql
UPDATE parv
SET merekolblik = 1
WHERE id = 1;
```

Vaates „Parv on valmis!“ nägin viimast `UPDATE`-käsku ja kinnitust, et käsk õnnestus. Olin lahendanud kõik 10 ülesannet (10/10) ja kasutanud kõiki 18 SQL-i võimalust (18/18). Järgmiseks tuli reisivarud pardale laadida.

![Parv on valmis. UPDATE õnnestus, ülesandeid 10/10 ja SQL-i võimalusi 18/18.](21-parve-kontroll.png)

## 22. Reisivarude laadimine

Laadisin parvele 2 kookospähklit, 2 mangot ja 2 ühikut joogivett. Mäng kinnitas, et reisivarud on pardal, ja avas võimaluse merele asuda.

![Reisivarud pardal ja nupp „Asu merele“.](22-reisivarud-pardal.png)

## 23. Pääsesin saarelt!

Vajutasin nuppu „Asu merele“ ja jõudsin mandrile. Võiduaken kinnitas, et lahendasin kõik SQL-ülesanded. Tegin 4 retke ja mul jäi alles 8 energiapunkti 20-st.

![Võiduaken „Pääsesid saarelt!“ ja mängu tulemused.](23-voit.png)
