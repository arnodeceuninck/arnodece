// The page works without any of this. It adds the keys of less(1), and a shell for when you quit.
const $ = id => document.getElementById(id);
const root = document.documentElement;

// Theme: follows the device until you choose
const system = matchMedia('(prefers-color-scheme: dark)');
const isDark = () => root.dataset.theme ? root.dataset.theme === 'dark' : system.matches;
const showTheme = () => { $('theme').lastElementChild.textContent = isDark() ? 'light' : 'dark'; };
function toggleTheme() {
  root.dataset.theme = isDark() ? 'light' : 'dark';
  try { localStorage.theme = root.dataset.theme; } catch {}
  showTheme();
}
system.addEventListener('change', showTheme);

// Status line
function showPosition() {
  const end = root.scrollHeight - innerHeight;
  const percent = end > 0 ? Math.round(scrollY / end * 100) : 100;
  $('position').textContent = percent >= 100 ? '(END)' : `${percent}%`;
}
addEventListener('scroll', showPosition, {passive: true});
addEventListener('resize', showPosition);

// Shell. The projects come from the page, so there's only one list to maintain.
const projects = Object.fromEntries([...document.querySelectorAll('[data-name]')].map(item => [item.dataset.name, {
  title: item.querySelector('dt').textContent,
  text: item.querySelector('dd p').textContent,
  links: [...item.querySelectorAll('a')],
}]));
const names = Object.keys(projects).sort();
const started = Date.now();
const history = [];
let position = 0;

const link = (href, text = href) => Object.assign(document.createElement('a'), {href, textContent: text});
const print = (...parts) => $('output').append(...parts, '\n');
const clean = name => (name || '').replace(/^(\.\/)?(projects\/)?/, '').replace(/\/$/, '');

const commands = {
  help: () => print(`Commands that do something:

  ls              list the projects
  cat <project>   what it is
  open <project>  go there
  contact         how to reach me
  man arno        back to the manual
  theme           light or dark
  clear, exit

Others may work too.`),
  ls: () => print(names.join('  ')),
  cat(name) {
    const project = projects[clean(name)];
    if (!name) return print('cat: which project? Try ls');
    if (!project) return print(`cat: ${name}: No such file or directory`);
    print(`${project.title}\n${project.text}`);
    project.links.forEach(a => print(link(a.href)));
  },
  open(name) {
    const project = projects[clean(name)];
    if (!project) return print(name ? `open: ${name}: no such project. Try ls` : 'open: which project? Try ls');
    print('Opening ', link(project.links[0].href), ' ...');
    location.href = project.links[0].href;
  },
  contact: () => document.querySelectorAll('.contact dd a').forEach(a => print(link(a.href, a.href.replace('mailto:', '')))),
  man: name => !name || name === 'arno' ? leave() : print(`No manual entry for ${name}`),
  theme: () => { toggleTheme(); print(`The manual is ${isDark() ? 'dark' : 'light'} now.`); },
  clear: () => $('output').replaceChildren(),
  exit: () => leave(),
  whoami: () => print('guest'),
  id: () => print('uid=1000(guest) gid=1000(guest) groups=1000(guest),27(nosudo)'),
  pwd: () => print('/home/arno'),
  cd: () => print('There is only one directory. It is a small site.'),
  echo: (...words) => print(words.join(' ')),
  date: () => print(new Date().toString()),
  uname: () => print('ArnOS 1.0 (static HTML, no framework)'),
  uptime() {
    const seconds = Math.round((Date.now() - started) / 1000);
    print(`up ${Math.floor(seconds / 60)} min ${seconds % 60} s, 1 user, load average: 0.00, 0.00, 0.00`);
  },
  history: () => print(history.map((line, i) => `${String(i + 1).padStart(4)}  ${line}`).join('\n')),
  sudo: (...words) => print(words.length ? 'guest is not in the sudoers file. This incident will be reported to /dev/null.' : 'usage: sudo wishful thinking'),
  rm: (...words) => print(words.some(word => /^-\w*r/.test(word)) ? "rm: it's a static page. Reload and it's back." : 'rm: read-only file system'),
  ping: host => print(`PING ${host || 'arno'}\nReply from ${host || 'arno'}: time depends on the choir rehearsal`),
  dig: () => print(';; ANSWER SECTION:\nproblem.    300    IN    CNAME    dns.'),
  git: () => print(link('https://github.com/arnodeceuninck')),
  docker: () => print('Cannot connect to the Docker daemon. It is on a different server, busy with playlists and plants.'),
  vim() { print('You are in vim now. Good luck. (Type :q to leave.)'); $('prompt').firstElementChild.textContent = ':'; inVim = true; },
  emacs: () => print('emacs: a fine operating system, but this one already boots.'),
};
let inVim = false;
Object.assign(commands, {quit: commands.exit, logout: commands.exit, less: commands.cat, vi: commands.vim, nano: () => print('nano: finally, someone sensible. Still read-only though.'), nslookup: commands.dig});

function run(line) {
  print(`${$('prompt').firstElementChild.textContent}${inVim ? '' : ' '}${line}`);
  if (inVim) {
    if (!/^:?(q|q!|wq|wq!|x|qa|qa!)$/.test(line.trim())) return print('E492: Not an editor command. Leaving is :q');
    inVim = false;
    $('prompt').firstElementChild.textContent = 'arno@home:~$';
    return print('You got out. Most people reboot.');
  }
  const [name, ...words] = line.trim().split(/\s+/);
  if (!name) return;
  history.push(line.trim());
  position = history.length;
  if (Object.hasOwn(commands, name)) commands[name](...words);
  else print(`${name}: command not found. Try help`);
}

function enter() {
  if (!$('output').childNodes.length) print("You quit the manual. Not many people get this far.\nType help, or exit to go back.\n");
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
  if (event.ctrlKey || event.metaKey || event.altKey || $('shell').open) return;
  const step = {j: 60, k: -60, d: innerHeight / 2, u: -innerHeight / 2}[event.key];
  if (step) scrollBy(0, step);
  else if (event.key === 'g') scrollTo(0, 0);
  else if (event.key === 'G') scrollTo(0, root.scrollHeight);
  else if (event.key === 't') toggleTheme();
  else if (event.key === 'q') { event.preventDefault(); enter(); }
});

$('theme').addEventListener('click', toggleTheme);
$('quit').addEventListener('click', enter);
$('less').hidden = false;
showTheme();
showPosition();
