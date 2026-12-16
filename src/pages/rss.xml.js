import rss from '@astrojs/rss';
import { getNotes, noteUrl } from '../lib/notes';
import { SITE } from '../lib/site';

export async function GET(context) {
  const notes = await getNotes();
  return rss({
    title: SITE.name,
    description: SITE.description,
    site: context.site,
    items: notes.map((n) => ({
      title: n.title,
      pubDate: n.date,
      description: n.description,
      link: noteUrl(n),
      categories: n.tags,
    })),
    customData: '<language>ja</language>',
  });
}
