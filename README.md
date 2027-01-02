# VAIMEA

Kevyt staattinen esseesivusto. Ei tietokantaa, ei CMS:ää, ei pakollista JavaScriptiä.

## Uuden esseen lisääminen

1. Kopioi `ESSAY_TEMPLATE.md` kansioon `src/esseet/`.
2. Nimeä tiedosto esimerkiksi `oma-esseeni.md`. Käytä pienaakkosia ja yhdysmerkkejä, jotta uuden tekstin verkko-osoitteesta tulee siisti.
3. Muokkaa alun kolmea kenttää:

```yaml
---
title: "Oma otsikko"
date: 2026-08-14
description: "Lyhyt kuvaus."
---
```

4. Kirjoita essee niiden alle tavallisena Markdownina.
5. Tallenna ja puske GitHubiin. GitHub Actions rakentaa sivuston automaattisesti.

Siinä kaikki.

### Esseen jakokuva

Jokaiselle julkaistulle esseelle ja kolumnille syntyy automaattisesti oma
1200 × 630 pikselin PNG-jakokuva käyttäen otsikkoa, aihetta ja VAIMEAn IBM Plex
Sans -typografiaa. Kuva liitetään Open Graph-, X- ja artikkelin metatietoihin
rakennusvaiheessa. Muuta sivua tai tekstiä ei tarvitse muokata.

Jos esseessä on paikallinen valokuva, ensimmäinen julkaistu kuva otetaan
automaattisesti mukaan. Halutun kuvan voi myös valita lisäämällä front
matteriin seuraavat kentät (vain julkaistut omat kuvat):

```yaml
socialCardPhoto: "/assets/oman-esseen-kuvat/kuva.webp"
socialImageAlt: "Esseen otsikko — VAIMEA. Kuvaile valokuvaa lyhyesti."
```

Kuva sovitetaan kokonaisena mustavalkoiseen jakokuvan sommitteluun. Erillinen
valmis `socialImage` säilyttää etusijan, jos halutaan käsin tehty jakokuva.
Esikatselu- tai muille sivuille ei luoda artikkelien jakokuvia automaattisesti.
Generoidut kuvat tallentuvat `_site/assets/social/`-kansioon, eikä niitä tarvitse
lisätä Git-repositorioon.

## Sarkan uuden osan lisääminen

Lisää tavallisen esseen front matteriin `sarkaNumber: 1` (seuraavissa osissa 2, 3 jne.).
Pidä numero yksilöllisenä. Julkaisu näkyy automaattisesti uusimmissa teksteissä,
arkistossa ja Sarkan omalla sivulla; etusivun ja esseen tunniste sekä
sarjan edellinen/seuraava-linkit muodostetaan numerosta. Kirjoituksen
voi edelleen liittää yhteen nykyisistä aihealueista `category`-kentällä.

## Uuden kirjan lisääminen Kirjahyllyyn

1. Kopioi `BOOK_TEMPLATE.md` kansioon `src/kirjat/`.
2. Nimeä tiedosto esimerkiksi `kirjan-nimi.md`.
3. Muokkaa alun kenttiin kirjan nimi, kirjailija ja lisäyspäivä.
4. Kirjoita oma tarinasi niiden alle tavallisena Markdownina.
5. Tallenna ja puske GitHubiin. Kirjahylly päivittyy automaattisesti.

## Paikallinen esikatselu

Tarvitset Node.js 18+.

```bash
npm install
npm run dev
```

Avaa Eleventyn terminaaliin ilmoittama localhost-osoite.

## Tuotantoversio

```bash
npm run build
```

Valmis staattinen sivusto syntyy `_site/`-kansioon. Saman kansion voi myöhemmin tarjoilla myös omalta palvelimelta tai Tor onion -palveluna.

## GitHub Pages

Workflow on valmiina tiedostossa `.github/workflows/deploy-pages.yml`.

GitHubissa: repository → Settings → Pages → Source: **GitHub Actions**.

### Jos repo on käyttäjäsivu

Jos repo on nimeltään `KAYTTAJANIMI.github.io`, nykyinen `npm run build` toimii suoraan.

### Jos repo on projektisivu

Jos osoite on tyyliä `KAYTTAJANIMI.github.io/vaimea/`, vaihda workflow'n Build-rivi:

```yaml
run: npm run build:ghpages
```

Jos reposi nimi ei ole `vaimea`, muuta myös `package.json`-tiedoston `build:ghpages`-komennon pathprefix vastaamaan repon nimeä.

Kun käytössä on oma domain, käytä taas normaalia `npm run build` -komentoa ilman pathprefixiä.

## Missä ulkoasu muuttuu?

- Värit, typografia ja layout: `src/assets/style.css`
- Etusivu: `src/index.njk`
- Esseesivu: `src/_includes/essee.njk`
- Yläpalkki ja footer: `src/_includes/base.njk`
- Manifesti: `src/manifesti/index.md`

## Periaate

Sisältö on tavallisia Markdown-tiedostoja. Jos VAIMEA joskus lähtee GitHub Pagesista, esseitä ei tarvitse siirtää alustasta ulos: ne ovat jo omissa tiedostoissasi.
