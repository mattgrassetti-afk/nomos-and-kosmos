import { TOPIC_ACCENTS, type TopicKey } from '@/lib/taxonomy';

export type Lang = 'it' | 'en';

export type CategoryKey =
  | 'filosofia-del-diritto'
  | 'filosofia'
  | 'diritto'
  | 'sci-fi'
  | 'fantasy';

export type StatusKey = 'frammento' | 'indagine' | 'saggio';

export type ReferenceKindKey =
  | 'monografia'
  | 'saggio'
  | 'romanzo'
  | 'sentenza'
  | 'concetto';

export const ROUTES = {
  it: {
    home: '/it/',
    articles: '/it/scritti',
    projects: '/it/progetti',
    research: '/it/ricerca',
    library: '/it/biblioteca',
  },
  en: {
    home: '/en/',
    articles: '/en/writings',
    projects: '/en/projects',
    research: '/en/research',
    library: '/en/library',
  },
} as const;

export const UI = {
  it: {
    nav: {
      home: 'Indice',
      articles: 'Scritti',
      projects: 'Progetti',
      research: 'Ricerca & Profilo',
      library: 'Biblioteca',
      studio: 'Studio',
    },
    theme: {
      toLight: 'Carta di Studio',
      toDark: 'Ardesia & Oro',
      toggleAria: 'Cambia tema visivo',
    },
    home: {
      eyebrow: 'Quaderni di ricerca',
      ctaArticles: 'Esplora gli Scritti',
      ctaResearch: 'Ricerca Dottorale',
      featuredLabel: 'Saggio in Evidenza',
      recentLabel: 'Scritti Recenti',
      allArticles: 'Tutti gli scritti',
      libraryLabel: 'Dalla Biblioteca',
      libraryDesc: 'I titoli citati negli scritti: una bibliografia viva tra filosofia del diritto, giurisprudenza e immaginari speculativi.',
      allLibrary: 'Apri la Biblioteca',
      researchLabel: 'Progetto di Dottorato',
      readResearch: 'Profilo accademico e pubblicazioni',
      readEssay: 'Leggi il testo',
      poles: [
        { term: 'NOMOS', desc: 'Diritto e storia del diritto' },
        { term: 'LOGOS', desc: 'Linguaggio e rigore concettuale' },
        { term: 'MYTHOS', desc: 'Fantasy e immaginario politico-filosofico' },
        { term: 'FUTURA', desc: 'Laboratori normativi contemporanei e nuove sfide' },
      ],
    },
    topics: {
      filosofia: 'Filosofia',
      diritto: 'Diritto',
      fantasy: 'Fantasy',
      fantascienza: 'Fantascienza',
      articoli: 'Articoli',
      opinioni: 'Opinioni',
      'commento-a-sentenza': 'Commento a sentenza',
    } as Record<TopicKey, string>,
    categories: {
      'filosofia-del-diritto': 'Filosofia del Diritto',
      filosofia: 'Filosofia',
      diritto: 'Diritto',
      'sci-fi': 'Sci-Fi',
      fantasy: 'Fantasy',
    } as Record<CategoryKey, string>,
    statuses: {
      frammento: 'Frammento',
      indagine: 'Indagine',
      saggio: 'Saggio',
    } as Record<StatusKey, string>,
    referenceKinds: {
      monografia: 'Monografia',
      saggio: 'Saggio',
      romanzo: 'Romanzo',
      sentenza: 'Sentenza / Fonte',
      concetto: 'Concetto',
    } as Record<ReferenceKindKey, string>,
    article: {
      readingTime: 'min di lettura',
      publishedOn: 'Pubblicato il',
      updatedOn: 'Aggiornato il',
      tocTitle: 'Sommario',
      marginaliaTitle: 'Glosse & Note',
      referencesTitle: 'Riferimenti Bibliografici & Successivi',
      referencesEmpty: 'Nessun riferimento bibliografico ancora associato a questo scritto.',
      addedNote: 'Aggiunto il',
      citeTitle: 'Come citare questo testo',
      copy: 'Copia',
      copied: 'Copiato',
      readInOtherLang: 'Read in English',
      backToArchive: 'Torna agli Scritti',
      noteLabel: 'Nota',
    },
    archive: {
      eyebrow: 'Archivio Editoriale',
      title: 'Scritti',
      subtitle:
        'Articoli, opinioni e commenti a sentenza in cui filosofia e diritto dialogano con la teoria normativa, la fantascienza e il fantasy.',
      searchPlaceholder: 'Cerca per titolo, concetto, parola chiave...',
      allTopics: 'Tutti i tag',
      allStatuses: 'Tutti gli stati',
      resultsCount: 'scritti trovati',
      multiHint: 'Puoi selezionare più tag contemporaneamente',
      empty: 'Nessuno scritto corrisponde ai criteri selezionati.',
      reset: 'Reimposta filtri',
    },
    projects: {
      eyebrow: 'Cantieri di Ricerca',
      title: 'Progetti',
      subtitle:
        'Tesi di dottorato, ricerche in corso e laboratori tematici: segui l’avanzamento dei capitoli, le domande guida, i materiali scaricabili e gli scritti collegati.',
      activeCount: 'cantieri attivi',
      progressLabel: 'Avanzamento Lavori',
      horizonLabel: 'Orizzonte',
      openDetail: 'Apri Scheda Progetto',
      backToProjects: 'Torna ai Progetti',
      questionsTitle: 'Domande di Ricerca',
      highlightsTitle: 'Punti Chiave del Progetto',
      chaptersTitle: 'Architettura & Capitoli',
      roadmapTitle: 'Cronoprogramma & Fasi',
      specsTitle: 'Scheda del Progetto',
      materialsTitle: 'Materiali, Working Papers & Allegati',
      relatedArticlesTitle: 'Scritti Collegati su Ius Commune',
      citeTitle: 'Come citare questo progetto di ricerca',
      contactEyebrow: 'Dialogo Accademico',
      contactTitle: 'Vuoi confrontarti su questa ricerca?',
      contactDesc: 'Consulta il profilo dottorale o scrivimi su Instagram per osservazioni, inviti o scambi bibliografici.',
      contactCta: 'Profilo & Ricerca',
      chapterStatuses: {
        completato: 'Completato',
        in_corso: 'In stesura',
        da_iniziare: 'In programma',
      },
      roadmapStatuses: {
        completata: 'Completata',
        in_corso: 'In corso',
        prossima: 'Prossimamente',
      },
      materialKinds: {
        pdf: 'Documento PDF',
        'working-paper': 'Working Paper',
        slides: 'Slide / Presentazione',
        external: 'Risorsa Esterna',
      },
    },
    library: {
      eyebrow: 'Bibliografia del Sito',
      title: 'Biblioteca',
      subtitle:
        'Tutti i titoli, le opere e le fonti citate negli scritti di Ius Commune, raccolti automaticamente in una bibliografia viva con rimando ai testi citanti.',
      searchPlaceholder: 'Cerca per autore, titolo, opera o articolo citante...',
      allTopics: 'Tutti gli ambiti',
      withNotesOnly: 'Solo con nota di lettura estesa',
      resultsCount: 'titoli in bibliografia',
      citedInLabel: 'Citato in',
      openReadingNote: 'Apri nota di lettura',
      openSourceUrl: 'Fonte esterna',
      empty: 'Nessun titolo trovato per i filtri attuali.',
      reset: 'Reimposta filtri',
      backToLibrary: 'Torna alla Biblioteca',
      keyQuote: 'Passaggio Chiave',
      commentary: 'Note di Lettura',
      metadata: 'Scheda Bibliografica',
      author: 'Autore',
      year: 'Anno',
      publisher: 'Editore / Rivista',
      identifier: 'Riferimento / ISBN / DOI',
    },
    research: {
      eyebrow: 'Profilo Accademico',
      title: 'Ricerca & Dottorato',
      phdSection: 'Progetto di Dottorato',
      institution: 'Istituzione',
      cycle: 'Ciclo / Periodo',
      keywords: 'Parole chiave',
      interestsSection: 'Linee di Ricerca',
      publicationsSection: 'Pubblicazioni & Working Papers',
      talksSection: 'Convegni & Seminari',
      contactSection: 'Contatti & Social',
      instagramLabel: 'Instagram',
    },
    footer: {
      colophon:
        'Piattaforma editoriale dedicata alla filosofia, alla filosofia del diritto, al pensiero critico e agli immaginari speculativi.',
      rights: 'Tutti i testi sono pubblicati a scopo di studio e discussione filosofica.',
    },
  },
  en: {
    nav: {
      home: 'Index',
      articles: 'Writings',
      projects: 'Projects',
      research: 'Research & Profile',
      library: 'Library',
      studio: 'Studio',
    },
    theme: {
      toLight: 'Study Paper',
      toDark: 'Slate & Gold',
      toggleAria: 'Switch color theme',
    },
    home: {
      eyebrow: 'Research Notebooks',
      ctaArticles: 'Explore Writings',
      ctaResearch: 'Doctoral Research',
      featuredLabel: 'Featured Essay',
      recentLabel: 'Recent Writings',
      allArticles: 'All writings',
      libraryLabel: 'From the Library',
      libraryDesc: 'Works cited across the writings: a living bibliography spanning legal philosophy, jurisprudence, and speculative imaginaries.',
      allLibrary: 'Open Library',
      researchLabel: 'Doctoral Project',
      readResearch: 'Academic profile & publications',
      readEssay: 'Read text',
      poles: [
        { term: 'NOMOS', desc: 'Law and history of law' },
        { term: 'LOGOS', desc: 'Language and conceptual rigor' },
        { term: 'MYTHOS', desc: 'Fantasy and politico-philosophical imaginary' },
        { term: 'FUTURA', desc: 'Contemporary normative laboratories and new challenges' },
      ],
    },
    topics: {
      filosofia: 'Philosophy',
      diritto: 'Law',
      fantasy: 'Fantasy',
      fantascienza: 'Sci-Fi',
      articoli: 'Articles',
      opinioni: 'Opinions',
      'commento-a-sentenza': 'Case Commentary',
    } as Record<TopicKey, string>,
    categories: {
      'filosofia-del-diritto': 'Philosophy of Law',
      filosofia: 'Philosophy',
      diritto: 'Law',
      'sci-fi': 'Sci-Fi',
      fantasy: 'Fantasy',
    } as Record<CategoryKey, string>,
    statuses: {
      frammento: 'Fragment',
      indagine: 'Inquiry',
      saggio: 'Essay',
    } as Record<StatusKey, string>,
    referenceKinds: {
      monografia: 'Monograph',
      saggio: 'Essay / Paper',
      romanzo: 'Novel',
      sentenza: 'Case / Source',
      concetto: 'Concept',
    } as Record<ReferenceKindKey, string>,
    article: {
      readingTime: 'min read',
      publishedOn: 'Published on',
      updatedOn: 'Updated on',
      tocTitle: 'Contents',
      marginaliaTitle: 'Marginalia & Notes',
      referencesTitle: 'Bibliographic & Subsequent References',
      referencesEmpty: 'No bibliographic references attached to this piece yet.',
      addedNote: 'Added on',
      citeTitle: 'How to cite this text',
      copy: 'Copy',
      copied: 'Copied',
      readInOtherLang: 'Leggi in Italiano',
      backToArchive: 'Back to Writings',
      noteLabel: 'Note',
    },
    archive: {
      eyebrow: 'Editorial Archive',
      title: 'Writings',
      subtitle:
        'Articles, opinions, and case commentaries where philosophy and law meet normative theory, science fiction, and fantasy.',
      searchPlaceholder: 'Search by title, concept, keyword...',
      allTopics: 'All tags',
      allStatuses: 'All statuses',
      resultsCount: 'writings found',
      multiHint: 'Select one or multiple tags together',
      empty: 'No writings match the selected filters.',
      reset: 'Reset filters',
    },
    projects: {
      eyebrow: 'Research Workshops',
      title: 'Projects',
      subtitle:
        'Doctoral dissertation, ongoing inquiries, and thematic workshops: track chapter progress, guiding questions, materials, and linked writings.',
      activeCount: 'active projects',
      progressLabel: 'Progress',
      horizonLabel: 'Horizon',
      openDetail: 'Open Project Brief',
      backToProjects: 'Back to Projects',
      questionsTitle: 'Research Questions',
      highlightsTitle: 'Key Highlights',
      chaptersTitle: 'Architecture & Chapters',
      roadmapTitle: 'Roadmap & Milestones',
      specsTitle: 'Project Profile',
      materialsTitle: 'Materials, Working Papers & Links',
      relatedArticlesTitle: 'Linked Writings on Ius Commune',
      citeTitle: 'How to cite this research project',
      contactEyebrow: 'Scholarly Exchange',
      contactTitle: 'Interested in discussing this research?',
      contactDesc: 'Explore the doctoral profile or reach out on Instagram for comments, invitations, or bibliographic exchange.',
      contactCta: 'Profile & Research',
      chapterStatuses: {
        completato: 'Completed',
        in_corso: 'Drafting',
        da_iniziare: 'Planned',
      },
      roadmapStatuses: {
        completata: 'Completed',
        in_corso: 'In progress',
        prossima: 'Upcoming',
      },
      materialKinds: {
        pdf: 'PDF Document',
        'working-paper': 'Working Paper',
        slides: 'Slides / Deck',
        external: 'External Resource',
      },
    },
    library: {
      eyebrow: 'Site Bibliography',
      title: 'Library',
      subtitle:
        'Every book, paper, and legal source cited across Ius Commune writings, automatically assembled into a living bibliography linked back to the citing texts.',
      searchPlaceholder: 'Search by author, title, work, or citing article...',
      allTopics: 'All topics',
      withNotesOnly: 'With extended reading note only',
      resultsCount: 'cited works',
      citedInLabel: 'Cited in',
      openReadingNote: 'Open reading note',
      openSourceUrl: 'External link',
      empty: 'No bibliographic entries match the current filters.',
      reset: 'Reset filters',
      backToLibrary: 'Back to Library',
      keyQuote: 'Key Passage',
      commentary: 'Reading Notes',
      metadata: 'Bibliographic Record',
      author: 'Author',
      year: 'Year',
      publisher: 'Publisher / Journal',
      identifier: 'Reference / ISBN / DOI',
    },
    research: {
      eyebrow: 'Academic Profile',
      title: 'Research & PhD',
      phdSection: 'Doctoral Dissertation',
      institution: 'Institution',
      cycle: 'Cycle / Period',
      keywords: 'Keywords',
      interestsSection: 'Research Lines',
      publicationsSection: 'Publications & Working Papers',
      talksSection: 'Conferences & Seminars',
      contactSection: 'Contacts & Social',
      instagramLabel: 'Instagram',
    },
    footer: {
      colophon:
        'Editorial platform devoted to philosophy, philosophy of law, critical thought, and speculative imaginaries.',
      rights: 'All texts are published for philosophical study and discussion.',
    },
  },
} as const;

export function getTopicAccent(topic: TopicKey): string {
  return TOPIC_ACCENTS[topic] ?? 'var(--accent-gold)';
}

export function getCategoryAccent(category: CategoryKey): string {
  switch (category) {
    case 'filosofia-del-diritto':
      return 'var(--accent-gold)';
    case 'filosofia':
      return 'var(--accent-ivory)';
    case 'diritto':
      return 'var(--accent-crimson)';
    case 'sci-fi':
      return 'var(--accent-cobalt)';
    case 'fantasy':
      return 'var(--accent-sage)';
  }
}

export function formatDate(date: Date | string, lang: Lang): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return String(date);
  return new Intl.DateTimeFormat(lang === 'it' ? 'it-IT' : 'en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(d);
}
