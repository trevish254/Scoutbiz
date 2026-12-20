const fs = require('fs');
const path = require('path');
const root = path.join(process.cwd(), 'public', 'scout-ui');
const priorityScreens = new Set(['scout_bi_dashboard', 'scout_home', 'scout_analytics']);
const style = `<style id="scout-dock-consistency">
nav[aria-label="Workspace navigation"] { box-sizing: border-box !important; }
nav[aria-label="Workspace navigation"] > div { box-sizing: border-box !important; }
html, body { scrollbar-width: none !important; }
html::-webkit-scrollbar, body::-webkit-scrollbar { display: none !important; width: 0 !important; height: 0 !important; }
body { min-height: 100vh !important; }
body > div:first-of-type { min-height: 100vh !important; }
@media (min-width: 900px) and (max-width: 1099px) {
  body > div:first-of-type { zoom: .82; width: 100% !important; max-width: 1600px !important; }
}
@media (min-width: 1100px) and (max-width: 1599px) {
  body > div:first-of-type { zoom: .90; width: 100% !important; max-width: 1600px !important; }
}
@media (min-width: 1600px) {
  body > div:first-of-type { zoom: 1; width: 100% !important; max-width: 1600px !important; }
}
@media (min-width: 769px) {
  body > div:first-of-type > section:has(h1 svg) { min-height: 52px !important; height: 52px !important; padding-top: 0 !important; padding-bottom: 0 !important; }
  body > div:first-of-type > section:has(h1 svg) h1 { font-size: 30px !important; line-height: 32px !important; }
  body > div:first-of-type > section:has(h1 svg) h1 svg { width: 26px !important; height: 26px !important; }
  body > div:first-of-type > section:has(h1 svg) > div { transform: scale(.80); transform-origin: left center; }
  body > div:first-of-type > section:has(h1 svg) > div:last-child { transform-origin: right center; }
}
@media (min-width: 769px) {
  nav[aria-label="Workspace navigation"]:not(.fixed) { width: 46px !important; min-width: 46px !important; align-self: flex-start !important; padding-top: 40px !important; position: fixed !important; left: 24px !important; top: 190px !important; z-index: 30 !important; }
  nav[aria-label="Workspace navigation"]:not(.fixed) ~ main { margin-left: 70px !important; }
  nav[aria-label="Workspace navigation"]:not(.fixed) > div { width: 46px !important; min-width: 46px !important; padding: 4px !important; gap: 4px !important; }
  nav[aria-label="Workspace navigation"]:not(.fixed) a,
  nav[aria-label="Workspace navigation"]:not(.fixed) button { width: 32px !important; height: 32px !important; flex: 0 0 32px !important; }
}
@media (max-width: 768px) {
  nav[aria-label="Workspace navigation"].fixed { left: 12px !important; right: 12px !important; bottom: 12px !important; height: 48px !important; }
  nav[aria-label="Workspace navigation"].fixed > div { height: 48px !important; min-height: 48px !important; padding: 6px !important; gap: 4px !important; }
  nav[aria-label="Workspace navigation"].fixed a,
  nav[aria-label="Workspace navigation"].fixed button { width: 32px !important; height: 32px !important; flex: 0 0 32px !important; }
}
</style>`;
function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(file);
    else if (entry.name === 'code.html') {
      let html = fs.readFileSync(file, 'utf8');
      html = html.replace(/<style id="scout-priority-dock">[\s\S]*?<\/style>/g, '');
      if (html.includes('id="scout-dock-consistency"')) html = html.replace(/<style id="scout-dock-consistency">[\s\S]*?<\/style>/, style);
      else html = html.replace('</head>', `${style}</head>`);
      if (priorityScreens.has(path.basename(path.dirname(file))) && !html.includes('scout-ai-dock-match')) {
        html = html.replace('</head>', '<style id="scout-ai-dock-match">@media (min-width: 769px){nav[aria-label="Workspace navigation"]:not(.fixed){margin-top:-14px!important;}}nav[aria-label="Workspace navigation"] a[aria-current="page"]{background-color:#ff5719!important;color:#fff!important;}</style></head>');
      }
      fs.writeFileSync(file, html, 'utf8');
    }
  }
}
walk(root);
