# NOMOS & KOSMOS

Piattaforma editoriale bilingue (**Italiano / Inglese**) in estetica **Bordeaux Nobiliare** (con modalità chiara **Carta di Studio**), pensata per un dottorando in **Filosofia del Diritto** con una voce filosofica unitaria tra diritto, filosofia, sci-fi e fantasy.

## Caratteristiche principali

- **Estetica Bordeaux & Oro Brunito + Carta di Studio**: design editoriale *dark-first* con tipografia da edizione critica (`Cormorant Garamond`, `Newsreader`, `IBM Plex Mono`), filetti `1px` oro brunito, diagramma Astrolabio nell'Hero e toggle persistente per la modalità chiara.
- **Apparato Critico & Marginalia**: le note Markdown (`[^1]`) si dispongono automaticamente nel margine destro su desktop (`>= 1200px`) e si aprono inline su mobile.
- **Riferimenti liberi per articolo**: lista modificabile di riferimenti bibliografici e successivi (`addedDate`) + box *Come citare* (Chicago / APA / BibTeX).
- **Copertine ibride opzionali & immagini nel testo**: articoli puramente tipografici oppure con tavole di copertina e immagini caricate direttamente nel corpo del testo.
- **Studio Editoriale Online Protetto (`/studio`)**: nascosto dal menu e protetto da **Codice + Password** con cookie `HttpOnly` firmato HMAC-SHA256, gestione **Bozze (`draft`)**, modalità unificata **`ITA / ENG / ITA & ENG`** e salvataggio automatico via commit atomico su GitHub → rebuild automatico su **Netlify**.

## Avvio in locale

1. Copia `.env.example` in `.env` e imposta `STUDIO_ACCESS_CODE`, `STUDIO_PASSWORD` e `STUDIO_SESSION_SECRET`.
2. Installa ed esegui:

```bash
npm install
npm run dev
```

- Sito locale: `http://127.0.0.1:4321/it/`
- Studio editoriale: `http://127.0.0.1:4321/studio`

## Deploy su Netlify (con Studio Online)

1. Imposta il repository GitHub su **Private** (supportato gratuitamente da Netlify, così anche le bozze restano private).
2. Collega il repository su **Netlify** (`Build command`: `npm run build`, `Publish directory`: `dist`, già preconfigurati in `netlify.toml`).
3. Su GitHub crea un **Fine-Grained Personal Access Token** limitato al solo repository `nomos-and-kosmos` con permesso **Contents: Read and write**.
4. In Netlify → *Site configuration → Environment variables* inserisci le variabili elencate in `.env.example` (`STUDIO_ACCESS_CODE`, `STUDIO_PASSWORD`, `STUDIO_SESSION_SECRET`, `GITHUB_OWNER`, `GITHUB_REPO`, `GITHUB_BRANCH`, `GITHUB_TOKEN`).
5. Fai il deploy: le pagine pubbliche restano 100% statiche e velocissime, mentre `/studio` ti permette di scrivere e pubblicare da qualunque dispositivo.
