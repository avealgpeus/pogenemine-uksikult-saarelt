# Mängu „Põgenemine üksikult saarelt“ tööjuhised

## Issue ja vastuvõtukriteeriumid

- Seo iga muudatus enne töö alustamist ühe issue’ga. Kirjelda issue’s vajadust, soovitud tulemust ja töö ulatust.
- Lisa vastuvõtukriteeriumid kontrollnimekirjana. Sõnasta iga kriteerium vaadeldava tulemusena, mida saab käsitsi või automaattestiga kontrollida. Kata vajaduse korral ka veajuhud.
- Enne kinnituse küsimist kontrolli kõiki vastuvõtukriteeriume ja esita kontrollide tulemused koos muudatuste ülevaatega.

## Connextra vormis pealkirjad ja veateated

- Sõnasta iga issue pealkiri Connextra vormis ühe lausena: „<Roll>na soovin <soovitud käitumist>, et <saadav kasu>.“
- Kasuta sama vormi ka veateate ehk vea kohta avatud issue pealkirjas. Kirjelda pealkirjas soovitud käitumist. Lisa kirjeldusse vea kordamise sammud, tegelik ja oodatud tulemus ning asjakohane keskkonnainfo.
- Näide: „Mängijana soovin, et vigane pakkumine ei läheks katsena arvesse, et mu skoor kajastaks kehtivaid pakkumisi.“

[Connextra vormi kirjeldus](https://agilealliance.org/glossary/user-story-template/)

## Duplikaatide kontroll

- Enne uue issue avamist otsi nii avatud kui ka suletud issue’de seast märksõnade, mõjutatud funktsiooni ja vea sümptomite järgi.
- Kui sama töö kohta on issue juba olemas, kasuta seda ja lisa vajaduse korral uut infot. Kui duplikaat on juba avatud, lingi see algse issue’ga ja sulge duplikaat.

## Tööharud

- Loo iga issue jaoks ajakohasest `main`-harust eraldi tööharu. Kasuta näiteks nime `codex/123-pakkumise-kontroll`, kus `123` on issue number.
- Hoia tööharu muudatused issue ulatuses. Seo muudatuste ülevaade või pull request vastava issue’ga.

## Ühendamine ja lõpetamine pärast kinnitust

1. Veendu, et vastuvõtukriteeriumid on kontrollitud ja kasutaja on muudatused kinnitanud.
2. Ühenda tööharu muudatused squash-merge’iga `main`-harusse ühe commit’ina. Lisa commit’i sõnumisse issue viide.
3. Tee `main`-harule push ja kontrolli, et commit jõudis kaugrepositooriumi.
4. Sulge issue pärast edukat push’i ja lisa viide `main`-harusse jõudnud commit’ile.
5. Kustuta tööharu kohalikult ja kaugrepositooriumist, kui see sinna avaldati.
