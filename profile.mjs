// Run from the repository root with Node.js 22+. No packages or personal token needed.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { setTimeout as pause } from 'node:timers/promises';

const login = 'Richardyangfan78';
const days = 86_400_000;
const format = number => number.toLocaleString('en-US');
const headers = { Accept: 'application/vnd.github+json' };
if (process.env.GITHUB_TOKEN) headers.Authorization = 'Bearer ' + process.env.GITHUB_TOKEN;

async function get(path) {
  // The stats API returns 202 while rebuilding a repository's contributor history.
  for (const delay of [0, 3000, 6000, 12000, 24000, 45000]) {
    if (delay) await pause(delay);
    const response = await fetch('https://api.github.com' + path, {
      headers, signal: AbortSignal.timeout(30000)
    });
    if (response.status === 202 || response.status >= 500) continue;
    if (response.status === 204) return [];
    if (!response.ok) throw new Error(path + ' returned HTTP ' + response.status);
    return response.json();
  }
  throw new Error('GitHub has not finished calculating ' + path);
}

async function loadStats() {
  const account = await get('/users/' + login);
  const repositories = [];
  for (let page = 1; ; page++) {
    const list = await get('/users/' + login + '/repos?type=owner&sort=full_name&per_page=100&page=' + page);
    repositories.push(...list.filter(r => !r.private && r.owner.id === account.id));
    if (list.length < 100) break;
  }
  if (!repositories.length) throw new Error('No public repositories found');
  const original = repositories.filter(r => !r.fork);
  const stats = {
    created: account.created_at, followers: account.followers,
    repos: repositories.length, original: original.length,
    stars: repositories.reduce((sum, r) => sum + r.stargazers_count, 0),
    commits: 0, added: 0, deleted: 0
  };
  // Keep the generated card out of the totals. Only count the owner's contributions.
  const projects = original.filter(r => r.name !== login && r.size > 0);
  for (let i = 0; i < projects.length; i += 3) {
    await Promise.all(projects.slice(i, i + 3).map(async repo => {
      const authors = await get('/repos/' + repo.full_name + '/stats/contributors');
      const user = authors.find(c => c.author?.id === account.id);
      if (!user) return;
      stats.commits += user.total;
      for (const week of user.weeks) {
        stats.added += week.a;
        stats.deleted += week.d;
      }
    }));
  }
  return stats;
}

function uptime(created) {
  const iso = date => date.toLocaleDateString('sv-SE', { timeZone: 'Australia/Sydney' });
  const start = new Date(iso(new Date(created)));
  const today = new Date(iso(new Date()));
  let months = (today.getUTCFullYear() - start.getUTCFullYear()) * 12 +
    today.getUTCMonth() - start.getUTCMonth();
  if (today.getUTCDate() < start.getUTCDate()) months--;
  const anniversary = new Date(start);
  anniversary.setUTCMonth(start.getUTCMonth() + months);
  const unit = (value, name) => value + ' ' + name + (value === 1 ? '' : 's');
  return [unit(Math.floor(months / 12), 'year'), unit(months % 12, 'month'),
    unit((today - anniversary) / days, 'day')].join(', ');
}

const palette = {
  light: { bg: '#f6f8fa', fg: '#24292f', key: '#953800', value: '#0a3069',
           dot: '#adbdcf', add: '#1a7f37', del: '#cf222e' },
  dark:  { bg: '#161b22', fg: '#c9d1d9', key: '#ffa657', value: '#a5d6ff',
           dot: '#616e7f', add: '#3fb950', del: '#f85149' }
};
const xml = str => String(str).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const round = n => Number(n.toFixed(2));
const span = (style, text) => '<tspan class="' + style + '">' + xml(text) + '</tspan>';
const length = text => text.replace(/<[^>]*>/g, '').replace(/&(?:amp|gt|lt);/g, '_').length;
const key = name => name.split('.').map(k => span('key', k)).join('.');
const val = value => span('value', value);
const prefix = span('dot', '. ');
const field = (name, value, columns) => {
  const dots = columns - name.length - length(value) - 3;
  if (dots < 1) throw new Error('Field too long: ' + name);
  return key(name) + ':' + span('dot', ' ' + '.'.repeat(dots) + ' ') + value;
};

function portrait(mode, x, y, width, height) {
  const rows = readFileSync('portrait/' + mode + '.txt', 'utf8').trimEnd().split(/\r?\n/);
  const step = width / Math.max(...rows.map(row => row.length));
  return ['<g font-weight="bold" font-size="' + round(step / .602) + '">', ...rows.map((row, i) => {
    const top = round(y + (i + .83) * height / rows.length);
    const glyphs = row.split(/([.,;:~'!=+^`/ ]+)/).map((s, j) =>
      j % 2 && s.trim() ? span('shade', s) : xml(s)).join('');
    return '<text x="' + x + '" y="' + top + '" textLength="' + round(step * row.length) +
      '" lengthAdjust="spacingAndGlyphs">' + glyphs + '</text>';
  }), '</g>'].join('\n');
}

function render(s, mode, mobile) {
  const p = palette[mode];
  const w = mobile ? 432 : 985;
  const h = mobile ? 658 : 530;
  const left = mobile ? 16 : 390;
  const right = w - (mobile ? 16 : 19);
  const columns = mobile ? 40 : 60;
  const char = (right - left) / columns;
  const size = round(char / .602);
  const out = [
    '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h +
    '" viewBox="0 0 ' + w + ' ' + h + '" fill="' + p.fg +
    '" font-family="Menlo,Consolas,DejaVu Sans Mono,monospace" font-size="' + size + '">',
    '<title>Yangfan Zhang | UNSW Sydney | AI for photovoltaics</title>',
    '<style>text{white-space:pre}.shade{opacity:' + (mode === 'dark' ? '.65' : '.72') +
    '}' + ['key', 'value', 'dot', 'add', 'del'].map(c => '.' + c + '{fill:' + p[c] + '}').join('') + '</style>',
    '<rect width="' + w + '" height="' + h + '" rx="15" fill="' + p.bg + '"/>',
    mobile ? portrait(mode, 15, 14, 143, 201) : portrait(mode, 15, 15, 350, 500)
  ];
  function line(y, text, x = left) {
    const width = round(length(text) * char);
    if (x + width > right + 0.01 || y >= h) throw new Error('Overflow at ' + y + ' in ' + text);
    out.push('<text x="' + x + '" y="' + y + '" textLength="' + width +
      '" lengthAdjust="spacingAndGlyphs">' + text + '</text>');
  }
  function heading(y, title, x = left) {
    line(y, title, x);
    const start = round(x + (title.length + 1) * char);
    out.push('<path d="M' + start + ' ' + (y - 5) + 'H' + (right - 19) + 'm4 0h10m3 0h2" stroke="' + p.fg + '"/>');
  }
  const pair = (y, k, v) => line(y, prefix + field(k, val(v), columns - 2));
  const gap = y => line(y, prefix);
  const number = n => val(format(n));
  const diff = span('add', format(s.added) + '++') + ', ' + span('del', format(s.deleted) + '--');
  const net = number(s.added - s.deleted);
  if (!mobile) {
    heading(30, 'yangfan@zhang');
    pair(50, 'Name', 'Yangfan Zhang');
    pair(70, 'GitHub.Uptime', uptime(s.created));
    pair(90, 'Host', 'UNSW Sydney');
    pair(110, 'Role', 'PhD Candidate');
    pair(130, 'Research', 'AI for photovoltaics');
    gap(150);
    pair(170, 'Languages', 'Python, MATLAB');
    pair(190, 'Machine.Learning', 'PyTorch, scikit-learn, MACE, Orb');
    pair(210, 'Materials.Tools', 'VASP, pymatgen, VESTA');
    gap(230);
    pair(250, 'TriRFormer', 'Screening solar absorbers');
    pair(270, 'VASP_Skills', 'Automating DFT workflows');
    heading(310, '- Contact');
    pair(330, 'Website', 'richardyangfan78.github.io/Person_Web/');
    pair(350, 'GitHub', login);
    pair(370, 'LinkedIn', 'linkedin.com/in/richardyangfan');
    pair(390, 'ORCID', '0009-0007-9824-2516');
    pair(410, 'Scholar', 'scholar.google.com/citations?user=6ewzEQsAAAAJ');
    heading(450, '- GitHub Stats');
    line(470, prefix + field('Repos', number(s.repos) + ' {' + key('Original') + ': ' +
      number(s.original) + '}', 30) + ' | ' + field('Stars', number(s.stars), 25));
    line(490, prefix + field('Commits', number(s.commits), 30) + ' | ' + field('Followers', number(s.followers), 25));
    line(510, prefix + field('Net lines', net + ' ( ' + diff + ' )', 58));
  } else {
    heading(42, 'yangfan@zhang', 177);
    line(79, key('Yangfan Zhang'), 177);
    line(105, val('PhD Candidate'), 177);
    line(131, val('UNSW Sydney'), 177);
    line(168, key('AI for photovoltaics'), 177);
    line(194, val('@' + login), 177);
    heading(247, '- Research');
    pair(273, 'Languages', 'Python, MATLAB');
    pair(298, 'ML', 'PyTorch, scikit-learn, MACE, Orb');
    pair(323, 'Tools', 'VASP, pymatgen, VESTA');
    pair(348, 'TriRFormer', 'Solar absorbers');
    pair(373, 'VASP_Skills', 'DFT automation');
    heading(411, '- Contact');
    pair(437, 'LinkedIn', 'richardyangfan');
    pair(462, 'ORCID', '0009-0007-9824-2516');
    heading(500, '- GitHub Stats');
    const split = (y, a, b, c, d) => line(y, prefix + field(a, number(b), 16) + ' | ' + field(c, number(d), 19));
    split(527, 'Repos', s.repos, 'Stars', s.stars);
    split(553, 'Commits', s.commits, 'Followers', s.followers);
    pair(579, 'Joined', 'December 2023');
    line(605, prefix + field('Net lines', net, 38));
    line(631, diff, round(right - char * length(diff)));
  }
  return out.join('\n') + '\n</svg>\n';
}

const stats = await loadStats();
console.log(stats);
mkdirSync('assets', { recursive: true });
for (const mode of ['light', 'dark']) {
  for (const mobile of [false, true]) {
    const name = 'assets/' + mode + (mobile ? '-mobile' : '') + '.svg';
    writeFileSync(name, render(stats, mode, mobile));
  }
}
