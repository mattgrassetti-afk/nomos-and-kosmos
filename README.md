# NOMOS & KOSMOS

Piattaforma editoriale statica bilingue (**Italiano / Inglese**) in estetica **Obsidiana Speculativa** (con modalità chiara **Carta di Studio**), pensata per un dottorando in **Filosofia del Diritto** con una voce filosofica unitaria tra diritto, filosofia, sci-fi e fantasy.

## Caratteristiche principali

- **Estetica Obsidiana Speculativa + Carta di Studio**: design editoriale *dark-first* con tipografia serif da edizione critica (`Cormorant Garamond`, `Newsreader`, `IBM Plex Mono`), filetti `1px` oro antico, diagramma Astrolabio nell'Hero e toggle persistente per la modalità chiara.
- **Apparato Critico & Marginalia**: le note Markdown (`[^1]`) si dispongono automaticamente nel margine destro su desktop (`>= 1200px`) allineate al paragrafo e si aprono come pannelli inline su mobile.
- **Riferimenti liberi per articolo**: ogni testo dispone di una lista modificabile di riferimenti bibliografici (con supporto alla data di aggiunta per integrare riferimenti successivi nel tempo) e del box *Come citare* (Chicago / APA / BibTeX).
- **Copertine ibride opzionali**: gli articoli possono vivere di pura tipografia monumentale oppure includere tavole/illustrazioni di copertina.
- **Biblioteca autonoma & Profilo Dottorale**: archivio ragionato delle letture fondamentali e pagina dedicata a tesi di dottorato, linee di ricerca, pubblicazioni e convegni.
- **Bilingue IT / EN**: rotte localizzate (`/it/scritti`, `/en/writings`, `/it/biblioteca`, `/en/library`, `/it/ricerca`, `/en/research`) con collegamento automatico delle traduzioni tramite `translationKey`.
- **Studio Grafico Locale (`/studio`)**: durante `npm run dev`, un'interfaccia grafica integrata consente di creare e modificare articoli, riferimenti, copertine, schede Biblioteca e profilo salvando direttamente file `.md` e `.json` locali (compatibili con Obsidian e VS Code).

## Avvio in locale

```bash
npm install
npm run dev
```

- Sito locale: `http://localhost:4321/it/`
- Studio grafico di scrittura: `http://localhost:4321/studio`

## Build Statica (Vercel / Netlify / Cloudflare Pages)

```bash
npm run check
npm run build
```

La build statica viene generata in `dist/`, pronta per qualsiasi hosting statico senza necessità di database o server.
