import rawProfile from '@/data/profile.json';

export interface LocalizedProfile {
  role: string;
  affiliation: string;
  tagline: string;
  heroStatement: string;
  heroQuoteAttribution?: string;
  bio: string[];
  phd: {
    title: string;
    cycle: string;
    institution: string;
    abstract: string;
    keywords: string[];
  };
  researchLines: Array<{ title: string; description: string }>;
  publications: Array<{
    year: string;
    title: string;
    venue: string;
    type: string;
    url?: string;
  }>;
  talks: Array<{
    date: string;
    title: string;
    event: string;
  }>;
}

export interface SiteProfile {
  siteTitle: string;
  authorName: string;
  instagramHandle: string;
  instagramUrl: string;
  location: string;
  it: LocalizedProfile;
  en: LocalizedProfile;
}

export const profile: SiteProfile = rawProfile;
