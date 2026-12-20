const fs = require('fs');
const path = require('path');
const root = path.join(process.cwd(), 'public', 'scout-ui');
function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(file);
    else if (entry.name === 'code.html') {
      const folder = path.basename(dir);
      const target = folder.endsWith('_mobile') ? 'scout_settings_mobile' : folder.endsWith('_tablet') ? 'scout_settings_tablet' : 'scout_settings';
      let html = fs.readFileSync(file, 'utf8');
      html = html.replace(/<button type="button" title="Agent Settings" aria-label="Agent\s+Settings"([^>]*)>([\s\S]*?<\/button>)/g, (_all, attrs, inner) => `<a href="/scout-ui/${target}/code.html" title="Agent Settings" aria-label="Agent Settings"${attrs}>${inner.replace('</button>', '</a>')}`);
      fs.writeFileSync(file, html, 'utf8');
    }
  }
}
walk(root);
