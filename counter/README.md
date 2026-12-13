# VAIMEA – sivulataukset

Laskuri sijaitsee GitHub Pagesin edessä. Sivuston oma julkaisu toimii myös ilman laskuria.
Tämä hakemisto ei kuulu Eleventyn julkaisemaan src-hakemistoon.

## Tietojen rajaus

- Vain vaimeatapa.fi:n HTTPS GET, vastaus 200, HTML ja VAIMEAn sivupohjan tuottama vaimea-page. Mukaan eivät tule esimerkiksi uudelleenohjaukset, virheet, RSS ja 304-vastaukset.
- Laskurin tietokantaan tallennetaan vain Suomen päivä, sivupohjan julkinen polku ja latausmäärä. Yksi rivi sivua ja päivää kohden. Kävijöitä ei yhdistetä. Osoiterivin yksilöllisiä tietoja ei käytetä.
- Sivulataus ei kerro lukemisesta tai yksilöllisestä kävijästä. Automaattiset pyynnöt ja esilataukset voivat kasvattaa määriä. Välimuistiosumat selaimessa ja kirjoitusvirheet voivat pienentää niitä.
- Laskuri ei tee erillistä lokia. Infrastruktuurin tietoturvalokit, tietokannan varmistukset ja palveluntarjoajien tietojenkäsittely on arvioitava erikseen.
- Vain laskenta on taustatehtävä. Virhettä ei yritetä kirjoittaa uudelleen, koska epäselvä kuittaus voisi vääristää määrää.

## Käyttöönotto

1. Node 24, tässä hakemistossa `node --test test.mjs`. Paikallinen SQLite-testi ei korvaa tuotantotestiä.
2. Varmista verkkotunnuksen hallinnassa koko DNS-vyöhyke (myös sähköposti, DKIM, SPF, DMARC, aliverkkotunnukset ja vahvistukset). Säilytä GitHub Pagesin omat verkkotunnusasetukset. Tarkista DNSSEC ja varmenne. Älä siirrä nimipalvelimia puutteellisilla tiedoilla.
3. Tarkista Cloudflaren käsittelyehdot ja tekniset lokit. Varmista toimiva HTTPS alkuperäpalvelimelle ja Full (strict). Vain sivuston liikenne välitykseen. Ei muita analytiikkaskriptejä, automaattista Web Analytics -lisäystä, sähköpostiosoitteiden muokkausta tai välimuistia raportille. Tarkista mahdolliset turvaevästeet.
4. Luo D1 EU-jurisdiktioon ja lisää sen database_id wrangler.jsonc-tiedostoon ennen ensimmäistä julkaisua. Puuttuva tunnus voi johtaa automaattiseen provisiointiin. DB-sidos, Worker vaimea-laskuri. Worker voidaan julkaista Cloudflaren Git-integraatiolla tästä hakemistosta tai Wranglerilla. Älä tallenna tunnuksia tähän repoon.
5. Aseta REPORT_KEY salaisuutena Cloudflaren asetuksissa. Käytä salasananhallinnassa luotua vähintään 32-merkkistä satunnaista avainta. Raportti on oletuksena suljettu. Tarkista ennen kirjautumista, että HTTPS-reitti /_tilastot/ ohjautuu Workerille ja lomake on odotettu. Avain lähetetään vain POST-rungossa.
6. Varmista yksittäisellä sivupyynnöllä, että D1:n summa kasvaa yhdellä. Testaa myös kyselymerkkijono, puuttuva sivu, raportin pääsynrajaus, HTTPS, RSS, sähköposti ja näkyvä tietosuojasivu. Tarkista, ettei analytiikka aseta evästeitä. Valvo käyttörajoja ja aseta julkiselle reitille fail open, jos palvelu sallii sen. Huomioi, ettei salaisuuksia saa lähettää reitin häiriön aikana.
7. Palautus tehdään poistamalla Worker-reitti. GitHub Pages toimii edelleen alkuperäpalvelimena. Tietokannan poistaminen on erillinen toimenpide.

Raportin seitsemän ja 30 päivän jaksot sisältävät kuluvan päivän. Muutos lasketaan vasta 60 kalenteripäivän jälkeen, jos vertailukaudella oli latauksia. Viikko alkaa maanantaina.
