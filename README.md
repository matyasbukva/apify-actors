# apify-actors

Fizetős automatizáló eszközök („Actorok") az Apify Store-ba. Kísérlet arra, hogy kevés
ráfordítással hozzon-e rendszeres bevételt. Az eszközöket Claude építi és tartja karban, minden
nyilvános vagy pénzt érintő lépést Mátyás hagy jóvá.

## Hogyan működik

1. Claude megkeresi azokat a réseket, ahol van fizető kereslet, de a meglévő eszköz gyenge.
2. Mátyás kiválasztja, melyekkel induljunk.
3. Claude megírja az eszközt tesztekkel együtt, és feltölti ide.
4. Minden feltöltésnél a GitHub lefuttatja a teszteket, majd az eszközt **privát** változatként
   telepíti az Apify-ra.
5. A Store-ban való közzétételt és az árat Mátyás állítja be az Apify felületén.
6. Claude hetente ellenőrzi és javítja az eszközöket, havonta rövid magyar összefoglalót ad.

## Mátyás teendői

Most:

- [ ] Apify-fiók e-mail-címmel és jelszóval, kétlépcsős azonosítással (az ingyenes csomag elég).
- [ ] Az Apify-csatoló bekapcsolása Claude-ban.

Később, amikor az első eszköz tesztelhető:

- [ ] Creator csomag (kb. 6 USD fél évre, 500 USD futtatási kerettel).
- [ ] Az Apify API-token elmentése ebben a repóban `APIFY_TOKEN` néven
      (Settings > Secrets and variables > Actions).
- [ ] Az első kifizetés előtt személyazonosítás és kifizetési adatok.

Folyamatosan: havonta 15–30 perc a havi összefoglaló elolvasására és néhány igen/nem döntésre.

## Szabályok röviden

- Személyes adatot gyűjtő eszköz nem készül.
- Hirdetésre nem megy pénz. A teljes költségkeret a Creator csomag ára.
- Ha az első közzététel után 90 nappal a bevétel havi 50 USD alatt van, és nincs visszatérő
  felhasználó, a kísérlet leáll.

## Hol mi található

| Fájl | Tartalom |
| --- | --- |
| `PORTFOLIO.md` | Az eszközök állapota, havi számok, döntések naplója |
| `docs/guardrails.md` | Mit szabad és mit nem szabad építeni |
| `docs/selection.md` | Hogyan választunk rést |
| `docs/listing-checklist.md` | Mi kell egy eszköz közzétételéhez |
| `docs/operations.md` | Heti és havi rutin, leállási szabály |
| `CLAUDE.md` | Claude működési szabályai ebben a repóban |
| `actors/` | Az eszközök forráskódja, eszközönként egy mappa |
