// Rewrites the section between the POSTS markers in README.md with the latest
// posts from the blog RSS feed. No dependencies; needs Node 18+.
import { readFileSync, writeFileSync } from 'node:fs';

const FEED = 'https://www.yovento.dev/rss.xml';
const BLOG = 'https://www.yovento.dev/blog/';
const COUNT = 5;

const xml = await (await fetch(FEED)).text();
const tag = (s, t) => s.match(new RegExp(`<${t}>([\\s\\S]*?)</${t}>`))?.[1] ?? '';
const decode = (s) =>
  s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
   .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'");

const posts = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)]
  .map(([, item]) => ({
    title: decode(tag(item, 'title')),
    link: tag(item, 'link'),
    date: new Date(tag(item, 'pubDate')),
  }))
  .filter((p) => p.title && p.link && !isNaN(p.date))
  .sort((a, b) => b.date - a.date)
  .slice(0, COUNT);

if (posts.length === 0) throw new Error('No posts found in feed; leaving README untouched.');

const fmt = (d) =>
  d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });

const table = [
  '| Post | Published |',
  '| --- | --- |',
  ...posts.map((p) => `| [${p.title}](${p.link}) | ${fmt(p.date)} |`),
  '',
  `[Read all posts](${BLOG})`,
].join('\n');

const readme = readFileSync('README.md', 'utf8');
const re = /(<!-- POSTS:START -->)[\s\S]*?(<!-- POSTS:END -->)/;
if (!re.test(readme)) throw new Error('POSTS markers not found in README.md');
const next = readme.replace(re, `$1\n${table}\n$2`);
if (next !== readme) writeFileSync('README.md', next);
