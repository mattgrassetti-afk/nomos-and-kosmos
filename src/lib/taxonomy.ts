export const ARTICLE_TOPICS = [
  'filosofia',
  'diritto',
  'fantasy',
  'fantascienza',
  'articoli',
  'opinioni',
  'commento-a-sentenza',
] as const;

export type TopicKey = (typeof ARTICLE_TOPICS)[number];

export const TOPIC_ACCENTS: Record<TopicKey, string> = {
  filosofia: 'var(--accent-ivory)',
  diritto: 'var(--accent-crimson)',
  fantasy: 'var(--accent-sage)',
  fantascienza: 'var(--accent-cobalt)',
  articoli: 'var(--accent-gold)',
  opinioni: 'var(--accent-gold)',
  'commento-a-sentenza': 'var(--accent-crimson)',
};

export function getPrimaryTopicAccent(topics: readonly string[] | undefined): string {
  if (!topics || topics.length === 0) return 'var(--accent-gold)';
  const first = topics[0] as TopicKey;
  return TOPIC_ACCENTS[first] ?? 'var(--accent-gold)';
}
