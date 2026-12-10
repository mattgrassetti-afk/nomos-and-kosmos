# Ius Commune

Piattaforma editoriale bilingue (**Italiano / Inglese**) con estetica **Ardesia & Oro** e modalità chiara **Carta di Studio**, dedicata alla filosofia del diritto, alla ricerca dottorale e agli immaginari speculativi.

## Caratteristiche principali

- **Tipografia critica & bilingue IT/EN**: `Cormorant Garamond`, `Newsreader`, `IBM Plex Mono`, note a margine automatiche (`[^1]`), citazioni Chicago / APA / BibTeX.
- **Scritti a Tag Multipli**: archivio filtrabile per i 7 tag multi-selezione (`Filosofia`, `Diritto`, `Fantasy`, `Fantascienza`, `Articoli`, `Opinioni`, `Commento a sentenza`) più stato editoriale.
- **Progetti di Ricerca & Dottorato**: schede bilingui con barra di avanzamento, capitoli con stato, domande di ricerca, allegati PDF/working paper, roadmap, scheda tecnica, articoli collegati e box *Come citare*.
- **Biblioteca / Bibliografia Vivente**: aggrega automaticamente tutti i titoli citati negli articoli pubblicati con link ai testi citanti ed eventuali note di lettura approfondite.
- **Studio Editoriale Protetto (`/studio`)**: interfaccia modulare con autenticazione Codice + Password, cookie `__Host-` `HttpOnly` `SameSite=Strict`, revoca sessioni `jti`, rate limiting persistente (`STUDIO_KV` su Cloudflare / fallback locale), verifica CSRF `Origin`, validazione Zod, upload raster/PDF con controllo magic-bytes e sanitizzazione Markdown con DOMPurify.

## Avvio in locale

1. Copia `.env.example` in `.env` e imposta `STUDIO_ACCESS_CODE`, `STUDIO_PASSWORD` e `STUDIO_SESSION_SECRET` (almeno 32 caratteri).
2. Installa ed esegui:

```bash
npm install
npm run dev
```

- Sito locale: `http://127.0.0.1:4321/it/`
- Studio editoriale: `http://127.0.0.1:4321/studio`

## Deploy su Cloudflare Pages (`www.iuscommune.it`)

1. Collega il repository GitHub privato a **Cloudflare Pages** (`Build command`: `npm run build`, `Build output directory`: `dist`).
2. Imposta le variabili / secrets in Cloudflare Pages (`STUDIO_ACCESS_CODE`, `STUDIO_PASSWORD`, `STUDIO_SESSION_SECRET`, `SITE_URL=https://www.iuscommune.it`, `GITHUB_OWNER`, `GITHUB_REPO`, `GITHUB_BRANCH`, `GITHUB_TOKEN`).
3. *(Consigliato)* Crea un namespace KV gratuito e associalo come binding `STUDIO_KV` per rate-limiting distribuito e revoca sessioni istantanea, e attiva opzionalmente **Cloudflare Access** davanti a `/studio` e `/api/studio/*`.
