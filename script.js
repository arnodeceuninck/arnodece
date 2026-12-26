// The page works without any of this. It adds the keys of less(1), and a shell for when you quit.
const $ = id => document.getElementById(id);
const root = document.documentElement;
const page = document.body.dataset.page || 'arno(7)', self = page.split('(')[0];

// Theme: follows the device until you choose
const system = matchMedia('(prefers-color-scheme: dark)');
const isDark = () => root.dataset.theme ? root.dataset.theme === 'dark' : system.matches;
const showTheme = () => { $('theme').textContent = isDark() ? 'light mode' : 'dark mode'; };
function toggleTheme() {
  root.dataset.theme = isDark() ? 'light' : 'dark';
  try { localStorage.theme = root.dataset.theme; } catch {}
  showTheme();
}
system.addEventListener('change', showTheme);

// The prompt that man gives to less: page, line and percentage
const narrow = matchMedia('(max-width: 699px)');
function showPosition() {
  const end = root.scrollHeight - innerHeight, line = Math.floor(scrollY / parseFloat(getComputedStyle(document.body).lineHeight)) + 1;
  const place = scrollY >= end - 1 ? '(END)' : narrow.matches ? `line ${line}` : `line ${line} ${Math.round(scrollY / end * 100)}% (press q to quit)`;
  $('status').textContent = `${narrow.matches ? '' : 'Manual page '}${page} ${place}`;
}
addEventListener('scroll', showPosition, {passive: true});
addEventListener('resize', showPosition);

// Searching with /, n and N, where the browser has window.find
let pattern = '';
function findNext(backwards) {
  if (!pattern) return void ($('status').textContent = 'No previous regular expression');
  if (!window.find(pattern, false, backwards, false)) $('status').textContent = 'Pattern not found';
}
function closeSearch() { $('search').hidden = true; $('status').hidden = false; $('pattern').blur(); }
$('search').addEventListener('submit', event => {
  event.preventDefault();
  pattern = $('pattern').value || pattern;
  closeSearch();
  getSelection().removeAllRanges();
  findNext(false);
});
$('pattern').addEventListener('blur', closeSearch);
$('pattern').addEventListener('keydown', event => { if (event.key === 'Escape') closeSearch(); });

// Shell. The projects come from the page, so there's only one list to maintain.
const projects = Object.fromEntries([...document.querySelectorAll('[data-name]')].map(item => [item.dataset.name, {
  title: item.querySelector('dt').textContent,
  text: item.querySelector('dd p').textContent,
  links: [...item.querySelectorAll('a')],
  address: item.querySelector('.address code')?.textContent,
}]));
const names = Object.keys(projects).sort();
const example = names.includes('radio') ? 'radio' : names[0];
const PROMPT = $('prompt').firstElementChild.textContent;
const started = Date.now();
const history = [];
let position = 0;

const link = (href, text = href) => Object.assign(document.createElement('a'), {href, textContent: text});
const print = (...parts) => $('output').append(...parts, '\n');
const clean = name => (name || '').replace(/^(\.\/)?(projects\/)?/, '').replace(/\/$/, '');

const missing = (name, file) => `${name}: ${file}: No such file or directory`;
const files = words => words.filter(word => !word.startsWith('-'));
const commands = {
  help: () => print(`Start with these:

  ls              list the ${self === 'mcp' ? 'connectors' : 'projects'}
  ${`cat ${example}`.padEnd(16)}read about one
  ${`open ${example}`.padEnd(16)}go there
  contact         how to reach me
  ${`man ${self}`.padEnd(16)}back to the manual`),
  ls(...words) {
    const wanted = files(words).filter(word => !['.', '~', './'].includes(word));
    if (!wanted.length) return print(names.join('  '));
    wanted.forEach(name => print(projects[clean(name)] ? name : `ls: cannot access '${name}': No such file or directory`));
  },
  cat(...words) {
    if (!files(words).length) return print('cat: which project? Try ls');
    files(words).forEach(name => {
      const project = projects[clean(name)];
      if (!project) return print(missing('cat', name));
      print(`${project.title}\n${project.text}`);
      if (project.address) print(`Address: ${project.address}`);
      project.links.forEach(a => print(link(a.href)));
    });
  },
  open(name) {
    const project = projects[clean(name)];
    if (!project) return print(name ? missing('open', name) : 'open: which project? Try ls');
    print('Opening ', link(project.links[0].href));
    location.href = project.links[0].href;
  },
  contact: () => document.querySelectorAll('.contact dd a').forEach(a => print(link(a.href, a.href.replace('mailto:', '')))),
  man(...words) {
    const wanted = words.at(-1), section = words.length > 1 ? words[0] : '';
    if (!wanted) return print("What manual page do you want?\nFor example, try 'man arno'.");
    const manuals = {arno: ['7', '/'], mcp: ['1', '/mcp/']};
    if (Object.hasOwn(manuals, wanted) && (!section || section === manuals[wanted][0])) {
      if (wanted === self) return leave();
      location.href = manuals[wanted][1];
      return;
    }
    print(section ? `No manual entry for ${wanted} in section ${section}` : `No manual entry for ${wanted}`);
  },
  clear: () => $('output').replaceChildren(),
  exit: () => leave(),
  whoami: () => print('guest'),
  id: () => print('uid=1000(guest) gid=1000(guest) groups=1000(guest)'),
  pwd: () => print('/home/guest'),
  cd(name) { if (name && !['~', '.', './', '/home/guest'].includes(name)) print(`bash: cd: ${name}: ${projects[clean(name)] ? 'Not a directory' : 'No such file or directory'}`); },
  echo: (...words) => print(words.join(' ')),
  date: () => print(new Date().toString()),
  hostname: () => print('arnodece'),
  uname: () => print('Linux'),
  uptime() {
    const minutes = Math.floor((Date.now() - started) / 60000);
    print(` ${new Date().toTimeString().slice(0, 8)} up ${minutes} min,  1 user,  load average: 0.00, 0.00, 0.00`);
  },
  history: () => print(history.map((line, i) => `${String(i + 1).padStart(5)}  ${line}`).join('\n')),
  sudo: (...words) => print(words.length ? 'guest is not in the sudoers file.\nThis incident will be reported.' : 'usage: sudo -h | -K | -k | -V'),
  rm(...words) {
    const wanted = files(words);
    if (!wanted.length) return print("rm: missing operand\nTry 'rm --help' for more information.");
    const recursive = words.some(word => /^-[a-zA-Z]*[rR]/.test(word) || word === '--recursive');
    const force = words.some(word => /^-[a-zA-Z]*f/.test(word) || word === '--force');
    wanted.forEach(name => {
      if (name === '/' && !recursive) print("rm: cannot remove '/': Is a directory");
      else if (name === '/' && !words.includes('--no-preserve-root')) print("rm: it is dangerous to operate recursively on '/'\nrm: use --no-preserve-root to override this failsafe");
      else if (name === '/' || projects[clean(name)]) print(`rm: cannot remove '${name}': Read-only file system`);
      else if (!force) print(`rm: cannot remove '${name}': No such file or directory`);
    });
  },
  docker: () => print('permission denied while trying to connect to the Docker daemon socket at unix:///var/run/docker.sock'),
  vim() { inVim = true; $('prompt').firstElementChild.textContent = ':'; },
};
let inVim = false;
Object.assign(commands, {logout: commands.exit, less: commands.cat, vi: commands.vim, 'xdg-open': commands.open});

function run(line) {
  if (inVim) {
    const command = line.trim().replace(/^:+/, '');
    print(`:${command}`);
    if (!command) return;
    if (/^(wq?|x|wqa|wa)$/.test(command)) return print('E45: \'readonly\' option is set (add ! to override)');
    if (!/^(q|qa|quit)!?$/.test(command)) return print(`E492: Not an editor command: ${command}`);
    inVim = false;
    $('prompt').firstElementChild.textContent = PROMPT;
    return;
  }
  print(`${PROMPT} ${line}`);
  const [name, ...words] = line.trim().split(/\s+/);
  if (!name) return;
  history.push(line.trim());
  position = history.length;
  if (Object.hasOwn(commands, name)) commands[name](...words);
  else print(`bash: ${name}: command not found`);
}

function enter() {
  if (!$('output').childNodes.length) print("Type help if you need it, or exit to go back.\n");
  $('shell').showModal();
  $('command').focus();
}
function leave() { $('shell').close(); }

$('prompt').addEventListener('submit', event => {
  event.preventDefault();
  const line = $('command').value;
  $('command').value = '';
  run(line);
  $('shell').scrollTop = $('shell').scrollHeight;
});
$('command').addEventListener('keydown', event => {
  if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
    event.preventDefault();
    position = Math.min(history.length, Math.max(0, position + (event.key === 'ArrowUp' ? -1 : 1)));
    $('command').value = history[position] || '';
  } else if (event.key === 'Tab' && !event.shiftKey && $('command').value.trim()) {
    const words = $('command').value.split(' '), last = words.at(-1);
    const matches = (words.length > 1 ? names : Object.keys(commands)).filter(name => name.startsWith(last));
    if (last && matches.length) {
      event.preventDefault();
      if (matches.length === 1) $('command').value = [...words.slice(0, -1), matches[0]].join(' ') + ' ';
    }
  }
});
$('shell').addEventListener('click', event => { if (event.target === $('shell')) $('command').focus(); });

// Keys of less(1)
addEventListener('keydown', event => {
  if (event.ctrlKey || event.metaKey || event.altKey || $('shell').open || event.target === $('pattern')) return;
  const row = parseFloat(getComputedStyle(document.body).lineHeight), screen = innerHeight - 60;
  const step = {j: row, e: row, k: -row, y: -row, d: screen / 2, u: -screen / 2, f: screen, b: -screen}[event.key];
  if (step) scrollBy(0, step);
  else if (event.key === 'g') scrollTo(0, 0);
  else if (event.key === 'G') scrollTo(0, root.scrollHeight);
  else if (window.find && event.key === '/') {
    event.preventDefault();
    $('status').hidden = true; $('search').hidden = false; $('pattern').value = ''; $('pattern').focus();
  } else if (window.find && (event.key === 'n' || event.key === 'N')) findNext(event.key === 'N');
  else if (event.key === 'q') { event.preventDefault(); enter(); }
});

// Counts visits on my own server, without cookies. Robots don't move, tap or type, so that tells
// them from people. Open arnodece.com/#ignore-me once to leave your own visits out.
function countVisits() {
  try {
    if (location.hash === '#ignore-me') localStorage.ignoreMe = 'yes';
    if (localStorage.ignoreMe) return;
  } catch {}
  const send = message => fetch('https://status.arnodece.com/visit', {method: 'POST', mode: 'no-cors', credentials: 'omit', keepalive: true,
    body: JSON.stringify({...message, driven: navigator.webdriver})}).catch(() => {});
  const signs = ['pointermove', 'touchstart', 'keydown', 'wheel'];
  const alive = event => {
    if (!event.isTrusted) return;
    signs.forEach(name => removeEventListener(name, alive));
    send({active: true});
  };
  send({page: location.pathname, from: document.referrer});
  signs.forEach(name => addEventListener(name, alive, {passive: true}));
  addEventListener('click', event => {
    const a = event.target.closest?.('a[href]');
    if (a && a.origin !== location.origin) send({link: a.protocol === 'mailto:' ? 'email' : a.host + a.pathname.replace(/\/$/, '')});
  });
}
if (/^(www\.)?arnodece\.com$/.test(location.hostname)) countVisits();

// Copy the address of a connector
document.querySelectorAll('.copy').forEach(button => {
  if (!navigator.clipboard) return;
  button.hidden = false;
  button.addEventListener('click', async () => {
    const address = button.closest('dd').querySelector('code');
    try {
      await navigator.clipboard.writeText(address.textContent);
      button.textContent = 'Copied';
    } catch {
      getSelection().selectAllChildren(address);
      button.textContent = 'Selected';
    }
    setTimeout(() => { button.textContent = 'Copy address'; }, 2000);
  });
});

$('theme').addEventListener('click', toggleTheme);
$('quit').addEventListener('click', enter);
$('less').hidden = false;
showTheme();
showPosition();
