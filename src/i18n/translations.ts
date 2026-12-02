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
    library: '/it/biblioteca',
    research: '/it/ricerca',
  },
  en: {
    home: '/en/',
    articles: '/en/writings',
    library: '/en/library',
    research: '/en/research',
  },
} as const;

export const UI = {
  it: {
    nav: {
      home: 'Indice',
      articles: 'Scritti',
      library: 'Biblioteca',
      research: 'Ricerca & Profilo',
      studio: 'Studio',
    },
    theme: {
      toLight: 'Carta di Studio',
      toDark: 'Ardesia & Oro',
      toggleAria: 'Cambia tema visivo',
    },
    home: {
      eyebrow: 'Quaderni di Filosofia del Diritto & Immaginari Speculativi',
      ctaArticles: 'Esplora gli Scritti',
      ctaResearch: 'Ricerca Dottorale',
      featuredLabel: 'Saggio in Evidenza',
      recentLabel: 'Scritti Recenti',
      allArticles: 'Tutti gli scritti',
      libraryLabel: 'Dalla Biblioteca',
      libraryDesc: 'Opere fondamentali, romanzi speculativi e concetti commentati.',
      allLibrary: 'Apri la Biblioteca',
      researchLabel: 'Progetto di Dottorato',
      readResearch: 'Profilo accademico e pubblicazioni',
      readEssay: 'Leggi il saggio',
      poles: [
        { term: 'NOMOS', desc: 'Norma, validità, architettura del diritto' },
        { term: 'LOGOS', desc: 'Fondamento, linguaggio, rigore concettuale' },
        { term: 'MYTHOS', desc: 'Fantasy, giuramento, teologia politica' },
        { term: 'FUTURA', desc: 'Sci-Fi, alterità, laboratori normativi' },
      ],
    },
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
        'Saggi, indagini e frammenti in cui la filosofia del diritto dialoga con la teoria politica, la fantascienza e il mito.',
      searchPlaceholder: 'Cerca per titolo, concetto, parola chiave...',
      allCategories: 'Tutti gli ambiti',
      allStatuses: 'Tutti gli stati',
      resultsCount: 'scritti trovati',
      empty: 'Nessuno scritto corrisponde ai criteri selezionati.',
      reset: 'Reimposta filtri',
    },
    library: {
      eyebrow: 'Archivio delle Letture',
      title: 'Biblioteca',
      subtitle:
        'Un catalogo ragionato di monografie, saggi, romanzi sci-fi e fantasy, sentenze e concetti che alimentano la ricerca.',
      searchPlaceholder: 'Cerca per autore, titolo, concetto...',
      allKinds: 'Tutte le tipologie',
      allDomains: 'Tutti gli ambiti',
      resultsCount: 'schede in archivio',
      empty: 'Nessuna scheda trovata per i filtri attuali.',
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
      contactSection: 'Contatti Accademici',
      emailLabel: 'Corrispondenza',
    },
    footer: {
      colophon:
        'Piattaforma editoriale statica dedicata alla filosofia del diritto, al pensiero critico e agli immaginari speculativi.',
      rights: 'Tutti i testi sono pubblicati a scopo di studio e discussione filosofica.',
    },
  },
  en: {
    nav: {
      home: 'Index',
      articles: 'Writings',
      library: 'Library',
      research: 'Research & Profile',
      studio: 'Studio',
    },
    theme: {
      toLight: 'Study Paper',
      toDark: 'Slate & Gold',
      toggleAria: 'Switch color theme',
    },
    home: {
      eyebrow: 'Notebooks in Philosophy of Law & Speculative Imaginaries',
      ctaArticles: 'Explore Writings',
      ctaResearch: 'Doctoral Research',
      featuredLabel: 'Featured Essay',
      recentLabel: 'Recent Writings',
      allArticles: 'All writings',
      libraryLabel: 'From the Library',
      libraryDesc: 'Foundational monographs, speculative fiction, and annotated concepts.',
      allLibrary: 'Open Library',
      researchLabel: 'Doctoral Project',
      readResearch: 'Academic profile & publications',
      readEssay: 'Read essay',
      poles: [
        { term: 'NOMOS', desc: 'Norm, validity, legal architecture' },
        { term: 'LOGOS', desc: 'Foundation, language, conceptual rigor' },
        { term: 'MYTHOS', desc: 'Fantasy, oath, political theology' },
        { term: 'FUTURA', desc: 'Sci-Fi, alterity, normative laboratories' },
      ],
    },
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
        'Essays, inquiries, and fragments where philosophy of law meets political theory, science fiction, and myth.',
      searchPlaceholder: 'Search by title, concept, keyword...',
      allCategories: 'All domains',
      allStatuses: 'All statuses',
      resultsCount: 'writings found',
      empty: 'No writings match the selected filters.',
      reset: 'Reset filters',
    },
    library: {
      eyebrow: 'Reading Archive',
      title: 'Library',
      subtitle:
        'A curated catalogue of monographs, papers, sci-fi & fantasy novels, legal sources, and concepts feeding the research.',
      searchPlaceholder: 'Search by author, title, concept...',
      allKinds: 'All types',
      allDomains: 'All domains',
      resultsCount: 'entries in archive',
      empty: 'No entries match the current filters.',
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
      contactSection: 'Academic Correspondence',
      emailLabel: 'Email',
    },
    footer: {
      colophon:
        'Static editorial platform devoted to philosophy of law, critical thought, and speculative imaginaries.',
      rights: 'All texts are published for philosophical study and discussion.',
    },
  },
} as const;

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
