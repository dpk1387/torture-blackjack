import fs from 'fs';

const files = [
  'docs/torture-blackjack-rules.md',
  'rulebook.mdx',
  'docs/strategy.md',
  'strategy.mdx',
  'docs/definitions.md',
  'definitions.mdx',
  'docs/bots-mode.md',
  'play-bots-mode.mdx',
  'docs/site-guide.md',
  'site-guide.mdx',
  'docs/overview.md'
];

for (const file of files) {
  if (!fs.existsSync(file)) continue;
  let text = fs.readFileSync(file, 'utf8');

  // Fix missing space before **: word**bold** -> word **bold**
  text = text.replace(/([^\s\(\[\{\>\|])\*\*([^\*]+?)\*\*/g, '$1 **$2**');
  // Fix missing space after **: **bold**word -> **bold** word
  text = text.replace(/\*\*([^\*]+?)\*\*([^\s\.\,\;\:\!\?\-\)\]\}])/g, '**$1** $2');

  // Fix inner spaces: ** text** -> **text**
  text = text.replace(/\*\* +([^\*]+?)\*\*/g, '**$1**');
  text = text.replace(/\*\*([^\*]+?) +\*\*/g, '**$1**');

  // Fix common markdown artifacts like **`0`**
  text = text.replace(/\*\*`([^`]+)`\*\*/g, '`**$1**`');

  fs.writeFileSync(file, text, 'utf8');
  console.log(`Fixed markdown bold spacing in ${file}`);
}
