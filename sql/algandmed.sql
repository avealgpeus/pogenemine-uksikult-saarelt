PRAGMA foreign_keys = ON;
BEGIN;
INSERT INTO kohad (id, nimi, energiakulu) VALUES
    (1,'Rand',0), (2,'Palmisalu',4), (3,'Mäenõlv',7),
    (4,'Vrakk',2), (5,'Allikas',3), (6,'Koobas',5);

INSERT INTO mangija (id, piirkond_id, energia) VALUES (1,1,20);
INSERT INTO parv (id, merekolblik) VALUES (1,0);

INSERT INTO ressursid (id, nimi, liik, energia) VALUES
    (1,'Puit','materjal',0),
    (2,'Köis','materjal',0),
    (3,'Kookospähkel','toit',4),
    (4,'Joogivesi','vesi',2),
    (5,'Kivikirves','tööriist',0),
    (6,'Raudkirves','tööriist',0),
    (7,'Mango','toit',3);

INSERT INTO leiud (piirkond_id, ressurss_id, kogus) VALUES
    (2,1,3), (2,3,3), (2,7,2),
    (3,1,5), (3,5,1), (3,7,3),
    (4,1,1), (4,2,2), (4,6,1),
    (5,4,4), (5,7,1),
    (6,2,3), (6,5,1);

INSERT INTO vajadused (otstarve, ressurss_id, kogus) VALUES
    ('ehitus',1,4), ('ehitus',2,2),
    ('reis',3,2), ('reis',4,2), ('reis',7,2);
COMMIT;
