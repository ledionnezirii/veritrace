// Minimal i18n for the public passport (English / Albanian). English text is the key;
// missing Albanian entries fall back to English. Use {name} placeholders for variables.
export type Lang = "en" | "sq";
export const LANGS: Lang[] = ["en", "sq"];
export const LOCALE: Record<Lang, string> = { en: "en-GB", sq: "sq-AL" };

const SQ: Record<string, string> = {
  // General
  "Demo environment: all batteries, organisations and measurements are fictional test data.":
    "Mjedis demonstrimi: të gjitha bateritë, organizatat dhe matjet janë të dhëna testimi fiktive.",
  "Public passport": "Pasaportë publike",
  "EV Battery Passport": "Pasaporta e baterisë EV",
  "EV battery passport": "Pasaporta e baterisë EV",
  "Independent SoH": "SoH i pavarur",
  Events: "Ngjarje",
  "{n} independent": "të pavarura: {n}",
  Sources: "Burime",
  organisations: "organizata",
  "Don't trust this website?": "Nuk i beson kësaj faqeje?",
  "Rebuild this passport straight from the Compellio Registry.": "Rindërtoje këtë pasaportë direkt nga Compellio Registry.",
  "Buyer checklist": "Lista e kontrollit për blerësin",
  "What the anchored record tells you": "Çfarë të tregon regjistrimi i ankoruar",
  "Passport lineage": "Prejardhja e pasaportës",
  "This battery has more than one life": "Kjo bateri ka më shumë se një jetë",
  "Where it came from & what happened": "Nga vjen dhe çfarë i ka ndodhur",
  "Who submitted each event, and the evidence behind it": "Kush e dërgoi çdo ngjarje dhe cila provë e mbështet",
  Specifications: "Specifikimet",
  "Current application: {a}": "Përdorimi aktual: {a}",
  "Version history": "Historia e versioneve",
  "Earlier versions remain readable and verifiable": "Versionet e mëparshme mbeten të lexueshme dhe të verifikueshme",
  "How to read this passport": "Si ta lexosh këtë pasaportë",
  "Each event is signed off by a named organisation. Independent assessments come from a third party with a report attached; self-declared events are claims by the submitter.":
    "Çdo ngjarje dërgohet nga një organizatë me emër. Vlerësimet e pavarura vijnë nga një palë e tretë me raport të bashkëngjitur; ngjarjet e deklaruara janë pohime të vetë dërguesit.",
  "Every change creates a new version registered with the Compellio Registry. Its SHA-256 fingerprint is held by a smart contract.":
    "Çdo ndryshim krijon një version të ri të regjistruar në Compellio Registry. Gjurma e tij SHA-256 ruhet në një smart contract.",
  "Your browser recomputes the fingerprint and compares it with the blockchain. A match means nothing was altered after anchoring.":
    "Shfletuesi yt e rillogarit gjurmën dhe e krahason me blockchain-in. Përputhja do të thotë që asgjë nuk është ndryshuar pas ankorimit.",
  "Evidence files are not public on-chain, but you can check any copy you receive against the anchored fingerprint.":
    "Dokumentet e provës nuk janë publike në blockchain, por çdo kopje që merr mund ta kontrollosh me gjurmën e ankoruar.",

  // Statuses
  Manufactured: "Prodhuar",
  "In vehicle": "Në automjet",
  "Removed from vehicle": "Hequr nga automjeti",
  Assessed: "Vlerësuar",
  Repurposed: "Ripërshtatur",
  "In second life": "Në jetën e dytë",
  "End of life": "Fund i jetës",
  Recycled: "Ricikluar",
  original: "origjinale",
  repurposed: "e ripërshtatur",
  "re-used": "e ripërdorur",
  remanufactured: "e riprodhuar",
  waste: "mbetje",

  // Claims
  "Self-declared by submitter": "Deklaruar nga vetë dërguesi",
  "Independent third-party assessment": "Vlerësim i pavarur nga palë e tretë",
  "Submitted by an independent assessor, with a supporting report": "Dërguar nga një vlerësues i pavarur, me raport mbështetës",
  "A claim by the submitting organisation": "Pohim i organizatës që e dërgoi",

  // Stages
  Stage: "Faza",
  "Raw materials & sourcing": "Lëndët e para dhe burimi",
  Manufacturing: "Prodhimi",
  "Vehicle installation": "Instalimi në automjet",
  "First-life operation": "Përdorimi në jetën e parë",
  "Transfer & independent assessment": "Transferimi dhe vlerësimi i pavarur",
  "Second life": "Jeta e dytë",
  "End of life & recycling": "Fundi i jetës dhe riciklimi",

  // Events and version summaries
  "Material sourcing record": "Regjistrim i burimit të materialeve",
  "Manufactured & passport issued": "Prodhuar dhe pasaporta u lëshua",
  "End-of-line factory test": "Testi përfundimtar në fabrikë",
  "Installed in vehicle": "Instaluar në automjet",
  Maintenance: "Mirëmbajtje",
  Inspection: "Inspektim",
  "Repair / module replacement": "Riparim / zëvendësim moduli",
  "Ownership / operator transfer": "Transferim i pronësisë / operatorit",
  "Independent health assessment (SoH / SoC)": "Vlerësim i pavarur i shëndetit (SoH / SoC)",
  "Repurposed: successor passport issued": "Ripërshtatur: u lëshua pasaporta pasardhëse",
  "Second-life commissioning": "Vënia në punë në jetën e dytë",
  "End of life declared": "U shpall fundi i jetës",
  "Recycled: materials recovered": "Ricikluar: materialet u rikuperuan",
  "Passport registered": "Pasaporta u regjistrua",
  "Second-life passport registered": "U regjistrua pasaporta e jetës së dytë",
  "Repurposed: successor passport linked": "Ripërshtatur: u lidh pasaporta pasardhëse",

  // Roles
  "Battery manufacturer": "Prodhues baterish",
  "Vehicle operator / service centre": "Operator automjetesh / qendër servisi",
  "Independent testing laboratory": "Laborator i pavarur testimi",
  "Second-life operator": "Operator i jetës së dytë",
  Recycler: "Riciklues",
  by: "nga",

  // Data labels
  "State of Health (SoH) %": "Gjendja e shëndetit (SoH) %",
  "State of Charge (SoC) %": "Niveli i mbushjes (SoC) %",
  "Assessment method": "Metoda e vlerësimit",
  "Measured usable capacity (kWh)": "Kapaciteti i përdorshëm i matur (kWh)",
  "Vehicle identifier": "Identifikuesi i automjetit",
  "Vehicle model": "Modeli i automjetit",
  "Previous operator": "Operatori i mëparshëm",
  "New operator": "Operatori i ri",
  "Recovered materials": "Materialet e rikuperuara",
  "Material recovery rate %": "Shkalla e rikuperimit të materialeve %",
  "New application": "Përdorimi i ri",
  "Original passport": "Pasaporta origjinale",
  "Successor passport": "Pasaporta pasardhëse",
  Supplier: "Furnizuesi",
  "Origin country": "Vendi i origjinës",
  Material: "Materiali",

  // Specs
  Manufacturer: "Prodhuesi",
  Model: "Modeli",
  Chemistry: "Kimia",
  "Nominal capacity": "Kapaciteti nominal",
  "Nominal voltage": "Tensioni nominal",
  Mass: "Masa",
  "Production date": "Data e prodhimit",
  "Made in": "Prodhuar në",
  Category: "Kategoria",
  "EU battery status": "Statusi i baterisë (BE)",
  "Voltage range": "Diapazoni i tensionit",
  "Expected lifetime": "Jetëgjatësia e pritur",
  cycles: "cikle",
  "Carbon footprint": "Gjurma e karbonit",
  "Recycled content": "Përmbajtja e ricikluar",
  "Critical raw materials": "Lëndët e para kritike",
  Cobalt: "Kobalt",
  Lithium: "Litium",
  Nickel: "Nikel",
  "Electric vehicle traction battery": "Bateri tërheqëse e automjetit elektrik",
  "Electric vehicle battery": "Bateri automjeti elektrik",
  "Repurposed EV battery (second life)": "Bateri EV e ripërshtatur (jeta e dytë)",

  // Lineage
  "← Original passport (first life)": "← Pasaporta origjinale (jeta e parë)",
  "This passport": "Kjo pasaportë",
  "Successor passport (second life) →": "Pasaporta pasardhëse (jeta e dytë) →",

  // Evidence
  "Check a copy of “{f}”": "Kontrollo një kopje të “{f}”",
  "drop the file here or tap to choose; it is hashed on your device, not uploaded":
    "lësho skedarin këtu ose prek për ta zgjedhur; gjurma llogaritet në pajisjen tënde, skedari nuk ngarkohet",
  "✓ Identical to the anchored evidence": "✓ Identik me provën e ankoruar",
  "✗ Different file: fingerprint does not match the anchored evidence": "✗ Skedar tjetër: gjurma nuk përputhet me provën e ankoruar",
  "SHA-256 fingerprint anchored in the TAR": "Gjurma SHA-256 e ankoruar në TAR",

  // Verification
  "Verifying on-chain…": "Duke verifikuar në blockchain…",
  "Verified: record unchanged since anchoring": "E verifikuar: regjistrimi s'ka ndryshuar që nga ankorimi",
  "Integrity check failed": "Kontrolli i integritetit dështoi",
  "Not verified yet": "Ende e paverifikuar",
  version: "versioni",
  "Re-verify": "Verifiko sërish",
  "Could not complete verification:": "Verifikimi nuk u përfundua:",
  "Version {v} is anchored on-chain": "Versioni {v} është ankoruar në blockchain",
  "Contract holds {n} version(s)": "Versione në kontratë: {n}",
  "Registry record matches the on-chain fingerprint": "Regjistrimi në Registry përputhet me gjurmën në blockchain",
  "Data shown on this page matches the on-chain fingerprint": "Të dhënat në këtë faqe përputhen me gjurmën në blockchain",
  "On-chain checksum": "Checksum-i në blockchain",
  "TAR contract": "Kontrata e TAR-it",
  "Integrity, not truth: a match proves the record has not been altered since it was anchored. Whether each claim is accurate depends on who submitted it and the evidence attached.":
    "Integritet, jo vërtetësi: përputhja vërteton që regjistrimi nuk është ndryshuar që kur u ankorua. Saktësia e çdo pohimi varet nga kush e dërgoi dhe nga prova e bashkëngjitur.",
  "Local Anvil test chain": "Blockchain lokal testimi (Anvil)",
  "✓ matches chain": "✓ përputhet me blockchain-in",
  "✗ mismatch": "✗ mospërputhje",
  Verify: "Verifiko",
  "View record": "Shiko regjistrimin",
  "Hide record": "Fshih regjistrimin",

  // Insights
  "Independently assessed {age}": "Vlerësuar në mënyrë të pavarur {age}",
  "{n} days ago": "para {n} ditësh",
  "{n} months ago": "para {n} muajsh",
  "{org} measured SoH {soh}% on {date}": "{org} mati SoH {soh}% në {date}",
  ", report attached": ", me raport të bashkëngjitur",
  "No independent assessment yet": "Ende pa vlerësim të pavarur",
  "All health information so far is declared by the operators themselves.": "Deri tani, çdo informacion për shëndetin e baterisë është deklaruar nga vetë operatorët.",
  "{a} of {b} events backed by a document": "{a} nga {b} ngjarjet kanë dokument mbështetës",
  "Documents stay off-chain; their SHA-256 fingerprints are anchored, so any copy can be checked here.":
    "Dokumentet mbeten jashtë blockchain-it; gjurmët e tyre SHA-256 janë të ankoruara, ndaj çdo kopje mund të kontrollohet këtu.",
  "{y} years without records": "{y} vjet pa asnjë regjistrim",
  "Nothing was registered between {from} and {to}. Ask the operator about that period.": "Asgjë nuk u regjistrua mes {from} dhe {to}. Pyete operatorin për atë periudhë.",
  "No long gaps in the history": "Pa boshllëqe të gjata në histori",
  "No period of two years or more without a registered event.": "Asnjë periudhë dy-vjeçare ose më e gjatë pa ngjarje të regjistruar.",
  "{n} recorded handover(s) · {o} organisations involved": "Dorëzime të regjistruara: {n} · organizata të përfshira: {o}",
  "Each handover was submitted by the operator who held the battery at that time.": "Çdo dorëzim u dërgua nga operatori që e kishte baterinë në atë kohë.",
  "This battery had a previous life": "Kjo bateri ka pasur një jetë të mëparshme",
  "Its first-life history, including assessments, is in passport {id}.": "Historia e jetës së parë, përfshirë vlerësimet, është në pasaportën {id}.",

  // At a glance: health gauge and story
  "In short": "Shkurt",
  "Health and history in plain words": "Shëndeti dhe historia me fjalë të thjeshta",
  "Battery health": "Shëndeti i baterisë",
  "of original": "e origjinalit",
  "Good for an electric vehicle": "E mirë për automjet elektrik",
  "Ageing: still drives, with less range": "Në plakje: ende ecën, por me më pak autonomi",
  "Best suited for a second life, such as energy storage": "Më e përshtatshme për jetë të dytë, p.sh. ruajtje energjie",
  "Candidate for recycling": "Kandidate për riciklim",
  "Measured before it was retired": "Matur para se të dilte nga përdorimi",
  "Measured by {o}, an independent lab, on {d}": "Matur nga {o}, laborator i pavarur, më {d}",
  "{u} of {n} kWh usable": "{u} nga {n} kWh të përdorshme",
  "Recorded in passport {id}": "Regjistruar në pasaportën {id}",
  "recorded in passport {id}": "regjistruar në pasaportën {id}",
  "Not independently tested yet": "Ende e patestuar në mënyrë të pavarur",
  "Before buying, ask for an independent health test. It will appear here, anchored on-chain.":
    "Para se ta blesh, kërko një test të pavarur të shëndetit. Do të shfaqet këtu, i ankoruar në blockchain.",
  "Its story in short": "Historia e saj shkurt",
  health: "shëndeti",
  "Show the technical proof": "Shfaq provën teknike",
  "{c} kWh {chem} battery": "Bateri {chem} {c} kWh",
  "All specifications": "Të gjitha specifikimet",
  "Including the EU battery passport fields": "Përfshirë fushat e pasaportës së baterive të BE-së",
  "What the checks mean, in four points": "Çfarë kuptimi kanë kontrollet, në katër pika",
  "Written automatically from the anchored record. The full evidence is below.": "Shkruar automatikisht nga regjistrimi i ankoruar. Provat e plota janë më poshtë.",
  "Made by {m} in {c} in {d}.": "Prodhuar nga {m} në {c} në {d}.",
  "Its first life is recorded in passport {id}.": "Jeta e saj e parë është regjistruar në pasaportën {id}.",
  "Installed in a {v} by {o} in {d}.": "U instalua në një {v} nga {o} në {d}.",
  "Installed in a vehicle by {o} in {d}.": "U instalua në një automjet nga {o} në {d}.",
  "Serviced once while in use.": "U servisua një herë gjatë përdorimit.",
  "Serviced {n} times while in use.": "U servisua {n} herë gjatë përdorimit.",
  "Removed from the vehicle in {d}, after {y} years on the road.": "U hoq nga automjeti në {d}, pas {y} vjetësh në rrugë.",
  "Removed from the vehicle in {d}.": "U hoq nga automjeti në {d}.",
  "Tested by the independent lab {o} in {d}: {s}% of its original health.": "U testua nga laboratori i pavarur {o} në {d}: {s}% e shëndetit origjinal.",
  "Before its second life, {o} measured {s}% of its original health.": "Para jetës së dytë, {o} mati {s}% të shëndetit origjinal.",
  "Changed hands once, recorded by the holder at the time.": "Ndërroi duar një herë, e regjistruar nga mbajtësi i asaj kohe.",
  "Changed hands {n} times, each recorded by the holder at the time.": "Ndërroi duar {n} herë, çdo herë e regjistruar nga mbajtësi i asaj kohe.",
  "Now used for {a} by {o}, since {d}.": "Tani përdoret për {a} nga {o}, që nga {d}.",
  "It was given a second life; its story continues in passport {id}.": "Iu dha një jetë e dytë; historia e saj vazhdon në pasaportën {id}.",
  "Recycled by {o} in {d}, recovering {r}% of its materials.": "U riciklua nga {o} në {d}, duke rikuperuar {r}% të materialeve.",
  "Recycled by {o} in {d}.": "U riciklua nga {o} në {d}.",
  "Declared at end of life in {d}.": "U shpall në fund të jetës në {d}.",
  "Today: {s}, held by {o}.": "Sot: {s}, te {o}.",
  "Stationary energy storage for a solar installation": "Ruajtje stacionare e energjisë për një impiant diellor",
  "Demo delivery van": "furgon demo shpërndarjeje",
  "Demo compact EV": "automjet elektrik kompakt demo",
  "Demo city EV": "automjet elektrik qyteti demo",

  // Countries used by the demo organisations
  Germany: "Gjermani",
  Kosovo: "Kosovë",
  Austria: "Austri",

  // Buyer test requests
  "Request a test": "Kërko një test",
  "Want certainty before you buy?": "Do siguri para se ta blesh?",
  "Ask an independent lab to test this battery. The result is added to this passport and anchored on-chain, so you can check it yourself.":
    "Kërkoji një laboratori të pavarur ta testojë këtë bateri. Rezultati shtohet në këtë pasaportë dhe ankorohet në blockchain, që ta kontrollosh vetë.",
  "Test requested from {lab} on {d}, waiting for the result": "Testi u kërkua te {lab} më {d}, në pritje të rezultatit",
  "Your name": "Emri yt",
  "Email or phone": "Email ose telefon",
  "Note for the lab (optional)": "Shënim për laboratorin (opsional)",
  "e.g. I want to buy the car this week": "p.sh. dua ta blej makinën këtë javë",
  "Send request": "Dërgo kërkesën",
  "Sending…": "Duke dërguar…",
  "Your details go only to the lab and the battery's current operator. They are never written to the blockchain.":
    "Të dhënat e tua shkojnë vetëm te laboratori dhe te operatori aktual i baterisë. Nuk shkruhen kurrë në blockchain.",
  "Request sent to {lab}. They will contact you to arrange the test.": "Kërkesa iu dërgua {lab}. Do të të kontaktojnë për ta organizuar testin.",
  "Battery not found.": "Bateria nuk u gjet.",
  "This battery can no longer be tested.": "Kjo bateri nuk mund të testohet më.",
  "Choose an independent lab.": "Zgjidh një laborator të pavarur.",
  "Add your name.": "Shkruaj emrin tënd.",
  "Add an email address or phone number.": "Shkruaj një adresë emaili ose numër telefoni.",
  "You already have an open request for this battery.": "Ke tashmë një kërkesë të hapur për këtë bateri.",

  // Certificate
  Status: "Statusi",
  "Current operator": "Operatori aktual",
  "Recorded events": "Ngjarje të regjistruara",
  "Independent tests": "Teste të pavarura",
  "Organisations involved": "Organizata të përfshira",
  Handovers: "Dorëzime",
  "Back to the passport": "Kthehu te pasaporta",
  "Print / save as PDF": "Printo / ruaje si PDF",
  "Digital battery passport": "Pasaportë digjitale e baterisë",
  "Battery Health Certificate": "Certifikata e shëndetit të baterisë",
  "Issued from the anchored passport record. Scan the code to see the latest version.":
    "Lëshuar nga regjistrimi i ankoruar i pasaportës. Skano kodin për të parë versionin më të fundit.",
  "Passport ID": "ID e pasaportës",
  "Scan to verify": "Skano për ta verifikuar",
  "Record (Compellio TAR) · version": "Regjistrimi (Compellio TAR) · versioni",
  "Fingerprint (SHA-256) held by the contract": "Gjurma (SHA-256) e ruajtur në kontratë",
  "Generated on {d} from passport version {v}. The passport behind the QR code is always the latest version and may contain newer events.":
    "Krijuar më {d} nga versioni {v} i pasaportës. Pasaporta pas kodit QR është gjithmonë versioni më i fundit dhe mund të ketë ngjarje më të reja.",
  Checking: "Duke kontrolluar",
  Verified: "E verifikuar",
  Mismatch: "Mospërputhje",
  "Checking the blockchain…": "Duke kontrolluar blockchain-in…",
  "Matches the record anchored on-chain": "Përputhet me regjistrimin e ankoruar në blockchain",
  "Does NOT match the anchored record": "NUK përputhet me regjistrimin e ankoruar",
  "Checked by this device on {d}": "Kontrolluar nga kjo pajisje më {d}",
  "The hologram appears only when the blockchain check passes. Tilt your phone to see it move.":
    "Hologrami shfaqet vetëm kur kontrolli në blockchain kalon. Anoje telefonin që ta shohësh të lëvizë.",
  "Health certificate": "Certifikata e shëndetit",
  "both lives": "të dyja jetët",

  // Sharing and listing badge
  "Battery health {s}%": "Shëndeti i baterisë {s}%",
  "Independent lab": "Laborator i pavarur",
  "tap to verify": "prek për ta verifikuar",
  Passport: "Pasaportë",
  "Share with a buyer": "Ndaje me një blerës",
  "Link copied": "Linku u kopjua",
  "Battery passport {id}: health, history and on-chain proof": "Pasaporta e baterisë {id}: shëndeti, historia dhe prova në blockchain",
};

export function t(lang: Lang, text: string, vars: Record<string, string | number> = {}): string {
  const base = lang === "sq" ? (SQ[text] ?? text) : text;
  return base.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? `{${k}}`));
}

export function fmtDate(lang: Lang, d: string, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric" }): string {
  return new Date(d).toLocaleDateString(LOCALE[lang], opts);
}

export function pickLang(param: unknown, acceptLanguage: string | null): Lang {
  if (param === "sq" || param === "en") return param;
  return acceptLanguage?.toLowerCase().startsWith("sq") ? "sq" : "en";
}
