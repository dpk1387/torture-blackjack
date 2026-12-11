import fs from 'fs';
import path from 'path';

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
  let content = fs.readFileSync(file, 'utf8');

  // Fix unrendered bold: ** text** -> **text** and **text ** -> **text**
  content = content.replace(/\*\* ([^\*]+?)\*\*/g, '**$1**');
  content = content.replace(/\*\*([^\*]+?) \*\*/g, '**$1**');
  content = content.replace(/\*\* ([^\*]+?) \*\*/g, '**$1**');

  // Replace standalone D referring to Dealer with Dealer where appropriate
  // e.g., "against D" -> "against the Dealer", "D stands" -> "Dealer stands", "Dealer (D)" -> keep or simplify, "D deals" -> "Dealer deals"
  content = content.replace(/\bvs\. D\b/g, 'vs. the Dealer');
  content = content.replace(/\bagainst D\b/g, 'against the Dealer');
  content = content.replace(/\bby D\b/g, 'by the Dealer');
  content = content.replace(/\bto D\b/g, 'to the Dealer');
  content = content.replace(/\bif D\b/g, 'if the Dealer');
  content = content.replace(/\bwhen D\b/g, 'when the Dealer');
  content = content.replace(/\bAs D\b/g, 'As the Dealer');
  content = content.replace(/\b(`D`)'s\b/g, 'Dealer\'s');
  content = content.replace(/\b(`D`)\b/g, 'Dealer');
  content = content.replace(/\b(Dealer \(`D`\))\b/g, 'Dealer');
  content = content.replace(/\b(`BTN` \(`D`\))\b/g, 'Dealer (`BTN`)');

  fs.writeFileSync(file, content, 'utf8');
  console.log(`Updated ${file}`);
}
