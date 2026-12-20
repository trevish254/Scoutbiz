const fs = require('fs');
const path = require('path');
const root = path.join(process.cwd(), 'public', 'scout-ui');
const map = {
  'scout-schedule-mobile': 'scout_outreach_post_schedule_mobile',
  'scout-schedule': 'scout_outreach_post_schedule',
  'scout-campaign-calendar-mobile': 'scout_campaign_calendar_mobile',
  'scout-campaign-calendar': 'scout_content_campaign_calendar',
  'scout-global-reports-mobile': 'scout_global_reports_mobile',
  'scout-global-reports': 'scout_global_scouting_reports',
  'scout-capacity-planning': 'studio_capacity_planning_resource_allocation',
  'scout-org-chart': 'studio_organizational_chart',
  'scout-ai-chat-mobile': 'scout_ai_chat_mobile',
  'scout-ai-chat': 'scout_ai_chat_results',
};
function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(file);
    else if (entry.name === 'code.html') {
      let html = fs.readFileSync(file, 'utf8');
      for (const [from, to] of Object.entries(map)) html = html.replaceAll(`../${from}/`, `../${to}/`);
      fs.writeFileSync(file, html, 'utf8');
    }
  }
}
walk(root);
