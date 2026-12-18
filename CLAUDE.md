# Showroom van Melody

## Onze drie afspraken

1. Ik ben geen developer, dus leg alles uit in gewone taal.
2. Ik vraag alles wat ik niet snap.
3. Eerst een plan, dan pas bouwen.

Ik ben Melody, Content Marketeer bij Konijnendijk Mode.

---

Dit is de showroom van een deelnemer aan de Claude Code-sessies van de AI Mode Alliance (EK Retail, 17 december en 19 januari). De showroom is een eigen website waarop de deelnemer laat zien wat hij of zij in deze reeks bouwt. Elke tool komt als eigen pagina in deze showroom.

## Afspraken met Claude

- De deelnemer is geen developer. Praat in gewone Nederlandse taal, zonder vakjargon. Gebruik je toch een vakterm, leg hem dan in één zin uit.
- Zeg steeds in één zin wat je gaat doen.
- Eerst een plan, dan pas bouwen. Bij een nieuwe tool of een grote wijziging: schrijf het plan op en wacht op ja.
- Eén ding tegelijk.

## De repository is openbaar

- Elke showroom is een openbare repository in de organisatie `ai-mode-alliance`. Dat regel jij, de deelnemer hoeft daarvoor niet in GitHub of Cloudflare te zitten. Een nieuwe showroom maak je zo: `gh repo create ai-mode-alliance/showroom-<voornaam> --template ai-mode-alliance/showroom-sjabloon --public --clone` (voornaam in kleine letters, zonder spaties).
- Controleer daarna met `gh repo view --json visibility` dat er `PUBLIC` staat. Staat er `PRIVATE`, zet hem dan openbaar met `gh repo edit --visibility public --accept-visibility-change-consequences`. Een privé-showroom kan niet online, omdat de Cloudflare-sleutel van de organisatie alleen bij openbare repositories komt.
- Maak zichtbaar wat er gebeurt. Vertel de deelnemer de eerste keer dat je deze showroom online zet (meestal vlak na het aanmaken), in twee of drie zinnen gewone taal wat al voor hem of haar klaarstaat en wat jullie nu zelf doen. Bijvoorbeeld: "Rob en Jeroen hebben vooraf een paar dingen klaargezet: de organisatie ai-mode-alliance in GitHub, een Cloudflare-account waar de sites draaien, de sleutel daarvan als geheim in GitHub, en een automatische stap die bij elke bewaarde versie de site online zet. Wat wij nu zelf doen: jouw showroom aanmaken als openbare repository uit het sjabloon, en daarna geldt: bewaren is online zetten. Normaal regel je die eerste dingen één keer zelf; hier stonden ze al klaar, zodat je meteen kunt bouwen."
- Openbaar betekent: iedereen kan de code zien. De site zelf is via het webadres sowieso te bekijken. Daarom: nooit echte gegevens, exportbestanden, wachtwoorden of sleutels in de repository (zie Gegevens), en een wachtwoord op tools die de deelnemer echt gaat gebruiken of die met echte gegevens werken (zie Wachtwoord op de tools).

## Zo is de showroom opgebouwd

- Alles staat in de map `public`: gewone webpagina's (HTML, CSS en een beetje JavaScript). Geen extra programma's, geen build-stap, geen npm-pakketten.
- De voorpagina is `public/index.html`.
- Elke tool krijgt een eigen map: `public/tools/<naam-van-de-tool>/index.html`, met een link vanaf de voorpagina.
- `wrangler.jsonc` en `worker.js` horen bij Cloudflare. Daar niets aan veranderen, behalve als de deelnemer of Rob dat vraagt, of bij het verhuizen (zie Je showroom verhuizen).
- `koppelingen.js` is de plek voor een vaste koppeling met een ander systeem (zie Gegevens). Alleen dat bestand pas je daarvoor aan, niet `worker.js`.
- `.gitignore` houdt de map `prive/` en `.claude/settings.local.json` buiten GitHub. Haal die regels er nooit uit.
- Online zetten gaat vanzelf: elke versie die in GitHub wordt bewaard (commit en push naar `main`), zet GitHub Actions binnen een minuut of twee online bij Cloudflare. Dat staat in `.github/workflows/online-zetten.yml`; daar niets aan veranderen, behalve bij het verhuizen en de ene regel per koppeling (zie Gegevens).
- Na elke push controleer jij of het gelukt is, zodat de deelnemer niet zelf in GitHub hoeft te kijken: met `gh run watch` (of `gh run list`), of anders in Chrome op het tabblad Actions van de repository. Groen vinkje: geef het webadres (staat in de samenvatting van de run, eindigt op `.workers.dev`). Rood kruis: lees de foutmelding, leg in één zin uit wat er mis is en los het op. Staat er "Deze repository is privé", zet hem dan openbaar (zie De repository is openbaar) en start de run opnieuw met `gh workflow run online-zetten.yml`. Staat er "De Cloudflare-sleutel ontbreekt", dan is dat iets voor Rob of Jeroen.
- Het webadres volgt uit de naam van de repository. Een andere naam betekent een ander adres.

## Wachtwoord op de tools (optioneel)

- De showroom is openbaar. De tools onder `/tools/` staan standaard ook open: iedereen met de link kan ze zien. Er kan een slot op: dan opent alles onder `/tools/` alleen met een wachtwoord. Dat slot zit al in de showroom (`worker.js`, HTTP Basic Auth: de browser vraagt zelf om gebruikersnaam en wachtwoord; de gebruikersnaam maakt niet uit). Het gaat pas werken als er een wachtwoord is.
- Het wachtwoord is het repository-secret `TOOL_WACHTWOORD` in GitHub. Bij het online zetten geeft de workflow het door aan Cloudflare. Het staat nooit in de code, in een bestand in de repository of in de chat.
- Zeg het hardop. Zodra de eerste tool online staat (groen vinkje), vertel je de deelnemer in gewone taal: "Je tool staat nu online en is open: iedereen die de link heeft, kan hem zien en gebruiken. Voor nu is dat prima, het zijn verzonnen gegevens. Wil je hem echt gaan gebruiken, in je werk of met collega's, zet er dan beter een slot op: dan vraagt de browser om een wachtwoord dat jij kiest. Zal ik dat nu voor je regelen?" Zegt de deelnemer ja, volg dan de stappen hieronder. Zegt hij of zij nee, ga gewoon door. In de samenvatting van elke run staat welke stand geldt ("De tools staan open" of "De tools staan achter het wachtwoord").
- Zo zet je het wachtwoord (ook als de deelnemer vraagt "zet een wachtwoord op mijn tool"):
  0. Vertel eerst in twee of drie zinnen wat al klaarstaat en wat jullie nu zelf doen. Bijvoorbeeld: "Het slot zelf zit al in je showroom: een klein stukje code (worker.js) dat bij elk bezoek aan /tools/ om een wachtwoord vraagt. Wat nog ontbreekt is het wachtwoord: dat zet jij als geheim in GitHub, ik zet de showroom daarna opnieuw online en controleer dat het slot werkt."
  1. Vraag het wachtwoord NIET in de chat. Typt de deelnemer het toch in de chat, zeg dan dat hij of zij beter een ander wachtwoord kan kiezen.
  2. Open voor de deelnemer de pagina `https://github.com/<eigenaar>/<repository>/settings/secrets/actions/new` (zoek eigenaar en naam op met `gh repo view --json nameWithOwner`). Zeg: bij Name `TOOL_WACHTWOORD`, bij Secret een wachtwoord van minstens 10 tekens dat je zelf bedenkt, dan op "Add secret". Kies iets dat je kunt delen met wie de tool mag zien, niet je eigen wachtwoord van ergens anders.
  3. Wacht tot de deelnemer zegt dat het gelukt is. Controleer met `gh secret list` dat `TOOL_WACHTWOORD` er staat (dat toont alleen de naam, niet het wachtwoord).
  4. Zet de showroom opnieuw online met `gh workflow run online-zetten.yml`, en kijk mee met `gh run watch` tot het groene vinkje er staat. In de samenvatting van de run staat "De tools staan achter het wachtwoord."
  5. Laat de deelnemer de tool openen: de browser vraagt om het wachtwoord. Gebruikersnaam mag van alles zijn. De voorpagina vraagt niets.
- Wachtwoord wijzigen: dezelfde pagina, bij `TOOL_WACHTWOORD` op het potloodje (Update), daarna stap 4. Een rood kruis met "te kort" betekent: minstens 10 tekens.
- Slot er weer af: `gh secret delete TOOL_WACHTWOORD`, daarna stap 4. In de samenvatting staat dan weer "De tools staan open". (Cloudflare bewaart het oude wachtwoord nog wel, maar de online-zetstap zet het slot dan uit. Je hoeft in Cloudflare niets te doen.)
- Zet alles wat bij een tool hoort (pagina's, gegevensbestanden, plaatjes) onder `public/tools/<naam-van-de-tool>/`, anders valt het buiten het slot.
- Het wachtwoord is één gedeeld wachtwoord voor alle tools in deze showroom: goed om nieuwsgierigen buiten te houden. Werkt een tool online met echte gegevens, dan is het wachtwoord verplicht. Voor echt gevoelige gegevens (bijzondere persoonsgegevens, betaalgegevens) is deze showroom niet bedoeld.

## Gegevens

Standaard werk je met verzonnen gegevens. Echte gegevens mogen ook, als de deelnemer daar zelf om vraagt. De repository is openbaar, dus dan gelden strenge regels.

Zet nooit wachtwoorden, sleutels of tokens in de code, in een bestand in de repository of in de chat. Dat geldt altijd.

### Verzonnen gegevens (standaard)

- Verzonnen gegevens hebben de vorm van het systeem waar ze in het echt vandaan komen (bijvoorbeeld de orderexport van Shopify of de contactenexport van HubSpot). Mailadressen eindigen op @example.com.
- Zet op elke pagina met verzonnen gegevens: "Voorbeeldgegevens, verzonnen".
- Vraag niet zelf om echte gegevens. Biedt de deelnemer ze aan zonder dat hij of zij erom vroeg, wijs dan op de regels hieronder voordat je er iets mee doet.

### Echte gegevens (alleen als de deelnemer erom vraagt)

- Nooit echte gegevens, exportbestanden, wachtwoorden of sleutels in de repository, in een commit of in de chat. Plakt de deelnemer toch echte gegevens of een sleutel in de chat, zeg dan dat dat niet de bedoeling is, gebruik ze niet in de code, en raad bij een sleutel aan hem te vervangen.
- Gegevens over klanten (namen, mailadressen, telefoonnummers, adressen, berichten) alleen als de deelnemer zegt dat de werkgever dat goed vindt. Vraag dat na voordat je eraan begint. Gegevens over producten, voorraad, omzet en bestellingen zonder namen zijn minder gevoelig.
- Kies samen met de deelnemer de veiligste manier, in deze volgorde, en leg in gewone taal uit wat je doet:

**Voorkeur 1: een export die alleen in de browser wordt gelezen.** De tool krijgt een knop "Kies een bestand". De deelnemer kiest daarmee een export (bijvoorbeeld CSV of Excel als CSV) en de tool leest het bestand met JavaScript in de browser (`FileReader` of `file.text()`). Het bestand gaat nergens heen: niet naar GitHub, niet naar Cloudflare. Na het sluiten van het tabblad is het weg, tenzij de tool het in de browser bewaart (`localStorage`), en dat doe je alleen als de deelnemer dat wil.
- Exportbestanden bewaart de deelnemer buiten de showroom-map, of in de map `prive/` binnen de showroom: die staat in `.gitignore` en gaat nooit mee naar GitHub. Controleer voor elke commit met `git status` dat er geen exportbestand of iets uit `prive/` meegaat.
- Wil je de tool testen, maak dan een klein verzonnen voorbeeldbestand met dezelfde kolommen en zet dat in de tool-map (met "Voorbeeldgegevens, verzonnen" in de naam of bovenaan). Het echte bestand kiest de deelnemer zelf in de browser.
- Zet ook op zo'n tool een wachtwoord als hij online staat, zodat niemand anders de tool gebruikt.

**Voorkeur 2: een vaste koppeling met een sleutel.** Als een export niet werkt: de gegevens moeten steeds actueel zijn, of de tool moet iets terugzetten of versturen (Shopware, Shopify, Meta, ManyChat, een kassasysteem). Een koppeling mag lezen en schrijven.
- Ook een AI-dienst (OpenAI, Claude API, Gemini) koppel je zo, met een `KOPPEL_`-sleutel, ook als de tool met verzonnen gegevens werkt. Raad de deelnemer aan in dat account een bestedingslimiet te zetten: iedereen met het wachtwoord kan de tool gebruiken.
- De deelnemer maakt in dat systeem een sleutel met alleen de rechten die de tool nodig heeft. Laat de tool alleen iets zien, dan is lezen genoeg. Leg uit waar dat zit, maar vraag de sleutel nooit in de chat.
- De deelnemer zet de sleutel zelf als repository-secret met een naam die begint met `KOPPEL_`, bijvoorbeeld `KOPPEL_SHOPWARE`. Dat gaat net als bij het wachtwoord: open `https://github.com/<eigenaar>/<repository>/settings/secrets/actions/new`, Name `KOPPEL_<NAAM>`, de deelnemer plakt de sleutel zelf. Controleer met `gh secret list` dat de naam er staat.
- Zet in `.github/workflows/online-zetten.yml`, in het blok "Koppelingen", één regel voor dit geheim: `KOPPEL_<NAAM>: ${{ secrets.KOPPEL_<NAAM> }}` (zonder hekje, even ver ingesprongen als de regels erboven). Alleen geheimen die daar staan, gaan mee naar Cloudflare. Verder niets aan dat bestand veranderen.
- Het slot (`TOOL_WACHTWOORD`) blijft verplicht: een koppeling werkt alleen met een wachtwoord op de tools. Staat er een `KOPPEL_`-geheim maar geen wachtwoord, dan weigert de online-zetstap met een melding. Regel dus eerst het wachtwoord (zie Wachtwoord op de tools).
- De code komt in `koppelingen.js`: daar staan twee voorbeelden, een die leest en een die schrijft. De Worker praat met het andere systeem, met de sleutel uit `env.KOPPEL_<NAAM>`, en geeft alleen het resultaat door. De tool gebruikt het adres `/tools/api/<naam>`, dat onder het slot valt. Lezen gaat met een gewone `fetch("/tools/api/producten")`. Schrijven of versturen gaat met POST, PUT, PATCH of DELETE, bijvoorbeeld `fetch("/tools/api/tekst/123", { method: "PATCH", ... })`. Een GET verandert nooit iets.
- Wat de Worker bewaakt: schrijven mag alleen vanaf een pagina van de eigen showroom (een andere site krijgt 403), en wat de tool meestuurt is hoogstens 10 MB (genoeg voor een foto). Andere methoden dan deze vijf weigert hij.
- De sleutel gaat nooit naar de browser: niet in een pagina, niet in JavaScript in `public/`, niet in een antwoord van de Worker en niet in een log. Stuur alleen door wat de tool nodig heeft. De Worker geeft alleen een geslaagd antwoord in JSON, CSV of platte tekst door (of een leeg antwoord), zonder de kopregels van het andere systeem. Laat de koppeling dus JSON teruggeven.
- Gaat er iets mis bij het andere systeem, dan krijgt de tool alleen het foutnummer: `{"fout": "De koppeling gaf een fout: 422.", "status": 422}`. De foutmelding zelf gaat nooit naar de browser, want daar kan de sleutel in staan. Laat de tool het nummer in gewone taal tonen: 401 de sleutel klopt niet, 403 de sleutel mag dit niet, 404 bestaat niet, 422 de gegevens kloppen niet, 429 te vaak achter elkaar.

Schrijven of versturen vraagt extra zorg:
- Vraag de deelnemer voor je begint of de organisatie akkoord is dat de tool automatisch iets verandert of verstuurt. Berichten aan klanten (bijvoorbeeld via ManyChat, Meta of mail) alleen als dat vanuit de organisatie akkoord is.
- Een tool die schrijft, laat eerst zien wat hij gaat veranderen of versturen. Pas na een klik van de gebruiker voert hij het uit.
- Test eerst op één product of item, of in een testomgeving als die er is. Pas als dat goed gaat, op meer.

- Na het online zetten controleer je: zonder wachtwoord geeft `/tools/api/<naam>` geen gegevens, met wachtwoord wel, en de sleutel staat nergens in wat de browser krijgt.
- Koppeling eraf: `gh secret delete KOPPEL_<NAAM>`, haal de regel uit `online-zetten.yml` en de koppeling uit `koppelingen.js` en zet de showroom opnieuw online. Raad de deelnemer aan de sleutel ook in het andere systeem in te trekken.

## Je showroom verhuizen

Wil een bedrijf na de reeks zelf verder bouwen, dan kan de showroom naar een eigen GitHub-account of eigen GitHub-organisatie, en online naar een eigen Cloudflare-account. Alles gaat mee: de code, de hele geschiedenis en het wachtwoord van de tools. Doe dit alleen als de deelnemer erom vraagt, leg eerst het plan uit en wacht op ja. Vertel ook dat Rob of Jeroen een stap doet (de oude site opruimen).

Wat de deelnemer vooraf nodig heeft (zelf aanmaken, Claude helpt met uitleg, nooit wachtwoorden of sleutels in de chat):
- Een eigen GitHub-account of een GitHub-organisatie van het bedrijf waarin hij of zij nieuwe repositories mag maken.
- Een eigen Cloudflare-account (het gratis plan is genoeg). Daarin een API-sleutel: My Profile, API Tokens, Create Token, sjabloon "Edit Cloudflare Workers", beperkt tot dat ene account. Cloudflare toont de sleutel maar één keer.
- Het Account ID van dat Cloudflare-account (staat rechts op de overzichtspagina van Workers; is geen geheim).

Stappen:
1. Verhuis de repository (transfer): `gh api -X POST repos/ai-mode-alliance/<repository>/transfer -f new_owner=<nieuw-account-of-organisatie>`. Dit kan wie beheerder is van de repository (de deelnemer die hem heeft aangemaakt, of Rob). Naar een organisatie: de deelnemer moet daar repositories mogen maken, dan gaat het meteen. Naar een persoonlijk account: de eigenaar van dat account krijgt een mail en moet binnen één dag accepteren, anders vervalt het verzoek.
2. Controleer met `gh repo view <nieuw>/<repository>` dat hij er staat. De oude link en `git push` naar de oude plek werken vanzelf door, maar zet de eigen kopie toch goed: `git remote set-url origin https://github.com/<nieuw>/<repository>.git`.
3. Zet de sleutel van het eigen Cloudflare-account als repository-secret: open `https://github.com/<nieuw>/<repository>/settings/secrets/actions/new`, Name `CLOUDFLARE_API_TOKEN`, de deelnemer plakt de sleutel zelf. De sleutel van ai-mode-alliance komt hier niet meer bij. `TOOL_WACHTWOORD` is mee verhuisd; controleer met `gh secret list`.
4. Vervang in `.github/workflows/online-zetten.yml` de waarde achter `CLOUDFLARE_ACCOUNT_ID:` door het eigen Account ID. Commit en push: dat zet de showroom online in het eigen Cloudflare-account. Kijk mee met `gh run watch`. Het webadres wordt anders: `<naam>.<eigen-subdomein>.workers.dev`. Geef het nieuwe adres.
5. Pas daarna: vraag Rob of Jeroen de oude site te verwijderen uit het Cloudflare-account van AI Mode Alliance (Worker met dezelfde naam als de repository; Cloudflare-dashboard, Workers & Pages, de Worker, Settings, Delete, of `wrangler delete <naam>` met hun sleutel). Tot dan blijft de oude versie op het oude adres staan, zonder nieuwe wijzigingen.
6. Werk deze CLAUDE.md bij: de showroom hoort nu bij het bedrijf. De regel "de repository is openbaar" geldt niet meer: met een eigen sleutel als repository-secret kan de repository privé, als het bedrijf dat wil (`gh repo edit --visibility private --accept-visibility-change-consequences`).

Liever niet verhuizen maar een kopie? Een fork houdt de geschiedenis, maar blijft openbaar en gekoppeld aan het origineel; een nieuwe repository uit een sjabloon begint zonder geschiedenis. Verhuizen is daarom de nette weg. Een andere host dan Cloudflare kan ook (de pagina's in `public/` zijn gewone webpagina's), maar dan werkt het slot op de tools niet, want dat is Cloudflare-code.

## Waar we gebleven zijn

(Hier schrijft Claude aan het eind van elke sessie op wat er gebouwd is, waar de deelnemer gebleven is en wat de volgende stap is.)

- 17 december 2026: showroom aangemaakt en online gezet op https://showroom-melody.ai-mode-alliance.workers.dev. De voorpagina (`public/index.html`) staat in de stijl van konijnendijkmode.nl (wit en zwart, lettertype REM, gouden accent) met wie Melody is en drie lege plekken "Volgt" voor tools. Volgende stap: de eerste tool bouwen (eerst een plan, dan bouwen).
- 17 december 2026 (later): wachtwoord op de tools staat (TOOL_WACHTWOORD, slot gecontroleerd: /tools/ geeft zonder wachtwoord 401). Eerste tool in voorbereiding: "Social cijfers" (Instagram en Facebook van Konijnendijk Mode). Afspraken: 3 Instagram-accounts en 1 Facebook-pagina (het Instagram-account van restaurant The Tailor kan Melody niet inzien in Meta; zij heeft daar geen toegang). Gebruikt door Melody en collega's. Scherm: accountkeuze (alle of per account, met logo van Meta), maandkeuze (standaard afgelopen maand, ook "afgelopen 7 dagen"), totaal volgers, nieuwe volgers, bereik, weergaven, likes, reacties, aantal berichten (alleen aantallen, DM's en Messenger; nooit de inhoud), grafiek nieuwe volgers per maand over een jaar, beste video's en posts met plaatje en sorteerbaar (bereik, weergaven, likes, reacties, opgeslagen), en een jaarkalender (Valentijnsdag, Black Friday, kerst enz.). Echte cijfers via een vaste koppeling met Meta (KOPPEL_-sleutel, alleen lezen). Een voorbeeldpagina met verzonnen cijfers staat lokaal in public/tools/social-cijfers/ en is nog NIET bewaard in GitHub. Besluit: eerst bouwen met de andere drie accounts (Instagram Mode, Instagram Heren, Facebook); The Tailor komt later erbij zodra Melody toegang heeft. Volgende stappen: 1) controleren of die drie aan één Meta-bedrijfsaccount hangen, 2) Meta-sleutel (alleen lezen) maken en als secret KOPPEL_META zetten, 3) koppeling bouwen in koppelingen.js en testen, 4) echte cijfers in het scherm, 5) berichtcijfers controleren (Meta vraagt daarvoor mogelijk extra toestemming).
- 17 december 2026 (later): Social cijfers getest in Chrome en bijgewerkt: staven in de grafiek zijn klikbaar en elke maand heeft voorbeeldposts. De tool staat als eerste kaart op de voorpagina en is online gecontroleerd. Nog steeds voorbeeldcijfers; volgende stappen staan hierboven (Meta-koppeling).
- 17 december 2026 (later): Meta-koppeling staat. Sleutel (alleen lezen, systeemgebruiker "Showroom cijfers" in Meta Business Suite, rechten: Statistieken op 2 Facebook-pagina's en 2 Instagram-accounts) staat als secret KOPPEL_META en gaat mee via online-zetten.yml. In koppelingen.js staat `meta` met onderdeel `accounts` (/tools/api/meta/accounts): geeft de vier accounts met naam, logo en volgers; getest door Melody met wachtwoord, werkt. Accounts: Facebook "Konijnendijk Mode", Instagram "konijnendijkmode", Instagram "heren_van_konijnendijkmode"; de Facebook-pagina "konijnendijkmenfashion" hoort bij Heren, wordt niet gebruikt en niet getoond. The Tailor: nog geen toegang. De tool toont nog verzonnen cijfers. Volgende stap: onderdelen toevoegen voor posts met cijfers (bereik, weergaven, likes, reacties, opgeslagen, plaatje), volgers per maand, profielactiviteit en statistieken; daarna de pagina op echte cijfers zetten en berichtcijfers controleren.
- 17 december 2026 (later): Social cijfers toont nu echte Instagram-posts (Mode en Heren) met plaatjes, volgers voor alle accounts, en een controleblok onderaan de pagina. Facebook-posts staan bewust uit: Meta weigert ze (code 10) zolang de systeemgebruiker bij de pagina geen "Inhoud" heeft. Later terugkomen kan: Inhoud aanzetten, nieuw token met alleen leesrechten (pages_read_engagement) in KOPPEL_META, en het ophalen in de pagina weer aanzetten (a.geenPosts in public/tools/social-cijfers/index.html). Nog open: top 5 vergelijken met Instagram Insights, volgers per maand, profielactiviteit, accountstatistieken, berichten.
- 17 december 2026 (later): Social cijfers: Nieuwe volgers is echt (Instagram, afgelopen 30 dagen, gecontroleerd met Instagram Insights: nieuw, ontvolgd en netto). De showroom heeft een kluis (Cloudflare KV, binding KLUIS, in wrangler.jsonc, wordt bij het online zetten vanzelf aangemaakt) waarin elke nacht (03:15 UTC) en bij elk bezoek de nieuwe volgers per dag worden bewaard (sleutel volgers2:<instagram-id>, alleen getallen). Zodra er meer dan een maand bewaard is, wordt de grafiek per maand. Bewaren van ontvolgd per dag: nog niet. Facebook-posts: bewust uit. Volgende stappen: profielactiviteit (profielbezoeken, tikken op link), dan bereik volgers/niet-volgers, leeftijd en man/vrouw, actieve dagen en uren, tot slot berichten.
- 17 december 2026 (later): nieuw ontwerp voor de voorpagina online (https://showroom-melody.ai-mode-alliance.workers.dev). Eerst getekend in een ontwerpvel, daarna overgezet naar `public/index.html`. Kleuren uit de huisstijl-pdf: crème #FCF6EC, zand #F6EDE2, bruin #4A3422, bordeaux #70001E, olijfgroen #4F5D37. Lettertypes: REM (Extra Light voor tekst, Semi Bold in hoofdletters voor kleine titels); voor de grote titels staat Cormorant Garamond als vervanger van Tan Aegean (geen websitebestand met licentie; wisselen kan zodra dat er is). Ronde hoeken en ronde iconen. Het echte Konijnendijk-logo (met kader en slogan) en foto's staan in `public/afbeeldingen/` (pand, raam, bankje; verkleind). De pagina van Social cijfers heeft nog het oude uiterlijk. Open vragen: wil Melody een foto bij "Wie ik ben"? En de lege plekken "Tool 2" en "Tool 3" blijven staan tot er nieuwe tools komen.
- 18 december 2026: Social cijfers: nu ook echt (Instagram, gecontroleerd met de app): profielactiviteit (Meta telt 8 tot 16% hoger dan de app, staat als uitleg op de pagina), bereikte accounts, accounts met interactie, volgers/niet-volgers, leeftijd en man/vrouw van de volgers. De afgelopen 7 dagen loopt t/m gisteren, net als Instagram. Accounts heten Konijnendijk Mode en Heren van Konijnendijk Mode. Er is een controleblok onderaan de pagina met de ruwe aantallen. Nog verzonnen (label Voorbeeld): meest actieve dagen en tijden, berichten (DM's en Messenger). Facebook-posts staan bewust uit; The Tailor wacht op toegang.
