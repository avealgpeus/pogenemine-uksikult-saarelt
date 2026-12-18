PRAGMA foreign_keys = ON;
BEGIN;

-- Energiakulu kehtib ühel suunal ranna ja sihtkoha vahel.
CREATE TABLE kohad (
    id INTEGER PRIMARY KEY,
    nimi TEXT NOT NULL UNIQUE,
    energiakulu INTEGER NOT NULL CHECK (energiakulu >= 0)
) STRICT;

CREATE TABLE mangija (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    piirkond_id INTEGER NOT NULL REFERENCES kohad(id),
    energia INTEGER NOT NULL CHECK (energia >= 0)
) STRICT;

CREATE TABLE ressursid (
    id INTEGER PRIMARY KEY,
    nimi TEXT NOT NULL UNIQUE,
    liik TEXT NOT NULL CHECK (liik IN ('materjal','toit','vesi','tööriist')),
    energia INTEGER NOT NULL DEFAULT 0 CHECK (energia >= 0)
) STRICT;

CREATE TABLE leiud (
    piirkond_id INTEGER NOT NULL REFERENCES kohad(id),
    ressurss_id INTEGER NOT NULL REFERENCES ressursid(id),
    kogus INTEGER NOT NULL CHECK (kogus >= 0),
    PRIMARY KEY (piirkond_id, ressurss_id)
) STRICT;

-- README päringu jaoks arvutame puidu koguse otse leidudest.
CREATE VIEW piirkonnad AS
SELECT k.id, k.nimi, k.energiakulu, COALESCE(l.kogus, 0) AS puit
FROM kohad k
LEFT JOIN leiud l ON l.piirkond_id = k.id
    AND l.ressurss_id = (SELECT id FROM ressursid WHERE nimi = 'Puit');

CREATE TABLE seljakott (
    ressurss_id INTEGER PRIMARY KEY REFERENCES ressursid(id),
    kogus INTEGER NOT NULL CHECK (kogus > 0),
    pardal INTEGER NOT NULL DEFAULT 0 CHECK (pardal IN (0,1))
) STRICT;

CREATE TABLE parv (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    merekolblik INTEGER NOT NULL CHECK (merekolblik IN (0,1))
) STRICT;

CREATE TABLE vajadused (
    otstarve TEXT NOT NULL CHECK (otstarve IN ('ehitus','reis')),
    ressurss_id INTEGER NOT NULL REFERENCES ressursid(id),
    kogus INTEGER NOT NULL CHECK (kogus > 0),
    PRIMARY KEY (otstarve, ressurss_id)
) STRICT;
COMMIT;
