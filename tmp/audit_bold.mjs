import fs from 'fs';

const files = ['docs/torture-blackjack-rules.md', 'rulebook.mdx'];

for (const file of files) {
  let content = fs.readFileSync(file, 'utf8');
  
  // Find lines or occurrences where ** might be unrendered or conflicting
  // Check table cells with bold and code, e.g. **`0`** vs `**0**`
  content = content.replace(/\*\*`([^`]+)`\*\*/g, '`**$1**`');
  
  // Also fix any spaces inside ** **
  content = content.replace(/\*\*\s+([^\*]+?)\s+\*\*/g, '**$1**');
  content = content.replace(/\*\* ([^\*]+?)\*\*/g, '**$1**');
  content = content.replace(/\*\*([^\*]+?) \*\*/g, '**$1**');

  fs.writeFileSync(file, content, 'utf8');
  console.log(`Audited and fixed ${file}`);
}
