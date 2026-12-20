const fs = require('fs');
const path = require('path');
const root = path.join(process.cwd(), 'public', 'scout-ui');
const css = `<style id="scout-page-transitions">
body { --scout-transition: 180ms; }
body > div:first-of-type { animation: scout-screen-in 360ms cubic-bezier(.2,0,0,1) both; }
body::after { content:""; position:fixed; z-index:9999; inset:0 0 auto; height:3px; background:#ff5719; transform:scaleX(0); transform-origin:left; opacity:0; pointer-events:none; }
body.scout-leaving::after { opacity:1; animation: scout-route-progress 180ms cubic-bezier(.2,0,0,1) forwards; }
body.scout-leaving > div:first-of-type { animation: scout-screen-out 180ms cubic-bezier(.4,0,1,1) both; }
body.scout-leaving nav[aria-label="Workspace navigation"] { transform: translateX(-5px); opacity:.82; transition: transform 180ms ease, opacity 180ms ease; }
@keyframes scout-screen-in { from { opacity:0; transform:translateY(8px); } to { opacity:1; transform:none; } }
@keyframes scout-screen-out { from { opacity:1; transform:none; } to { opacity:.72; transform:translateY(-4px); } }
@keyframes scout-route-progress { from { transform:scaleX(0); } to { transform:scaleX(1); } }
@media (prefers-reduced-motion: reduce) { body > div:first-of-type, body.scout-leaving > div:first-of-type { animation:none; } body::after { display:none; } }
</style>`;
const script = `<script id="scout-page-transitions-script">(function(){document.addEventListener('click',function(event){var link=event.target.closest('a[href]');if(!link||event.defaultPrevented||link.target==='_blank')return;var href=link.getAttribute('href');if(!href||href[0]==='#'||href.indexOf('://')>0||link.hasAttribute('download'))return;event.preventDefault();document.body.classList.add('scout-leaving');window.setTimeout(function(){window.location.href=href;},180);});})();</script>`;
function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(file);
    else if (entry.name === 'code.html') {
      let html = fs.readFileSync(file, 'utf8');
      if (!html.includes('id="scout-page-transitions"')) html = html.replace('</head>', `${css}</head>`);
      if (!html.includes('id="scout-page-transitions-script"')) html = html.replace('</body>', `${script}</body>`);
      fs.writeFileSync(file, html, 'utf8');
    }
  }
}
walk(root);
