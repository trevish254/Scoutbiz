const fs = require('fs');
const path = require('path');
const root = path.join(process.cwd(), 'public', 'scout-ui');
const folders = new Set(fs.readdirSync(root, { withFileTypes: true }).filter(e => e.isDirectory()).map(e => e.name));
const semantic = {
  'scout-schedule': 'scout_outreach_post_schedule',
  'scout-schedule-mobile': 'scout_outreach_post_schedule_mobile',
  'scout-campaign-calendar': 'scout_content_campaign_calendar',
  'scout-campaign-calendar-mobile': 'scout_campaign_calendar_mobile',
  'scout-global-reports': 'scout_global_scouting_reports',
  'scout-global-reports-mobile': 'scout_global_reports_mobile',
  'scout-capacity-planning': 'studio_capacity_planning_resource_allocation',
  'scout-capacity-planning-mobile': 'scout_capacity_resource_planning_mobile',
  'scout-capacity-planning-tablet': 'studio_capacity_planning_tablet',
  'scout-org-chart': 'studio_organizational_chart',
  'scout-org-chart-mobile': 'scout_organizational_chart_mobile',
  'scout-org-chart-tablet': 'studio_organizational_chart_tablet',
  'scout-ai-chat': 'scout_ai_chat_results',
  'scout-ai-chat-mobile': 'scout_ai_chat_mobile',
};
function resolveFolder(name) {
  if (semantic[name]) return semantic[name];
  if (folders.has(name)) return name;
  const underscored = name.replaceAll('-', '_');
  if (folders.has(underscored)) return underscored;
  return null;
}
function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(file);
    else if (entry.name === 'code.html') {
      let html = fs.readFileSync(file, 'utf8');
      html = html.replace(/href="([^"#?]+\.html)([?#][^"]*)?"/g, (all, target, suffix = '') => {
        if (/^(https?:|mailto:|javascript:)/.test(target)) return all;
        const pieces = target.split('/');
        if (pieces.length < 2) return `href="code.html${suffix}"`;
        const folder = resolveFolder(pieces[pieces.length - 2]);
        if (!folder) return all;
        return `href="/scout-ui/${folder}/code.html${suffix}"`;
      });
      fs.writeFileSync(file, html, 'utf8');
    }
  }
}
walk(root);
