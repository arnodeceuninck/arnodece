# arnodece.com

My personal site, written as a Unix manual page: `arno(7)`.

- `index.html`: all the content
- `mcp/index.html`: the page about the connectors for Claude, `mcp(1)`. It shares the styles and script
- `favicon.ico`, `icon.svg`, `icon.png`: the icon. Claude probably also shows it for the connectors on this domain
- `sitemap.xml`, `robots.txt`: for search engines. Add new pages to the sitemap
- `arno.7`: the same page in roff. Try `man ./arno.7`, or from anywhere `curl -s https://arnodece.com/arno.7 | man -l -`
- `styles.css`: typeset like the printed Unix manuals, in light and dark
- `script.js`: the keys of `less(1)`, and a small shell when you press `q`
- Visits are counted by `countVisits` in `script.js`, on my own server and without cookies. Open https://arnodece.com/#ignore-me once per browser to leave your own out
- `stix*.woff2`: [STIX Two Text](https://github.com/stipub/stixfonts), under the SIL Open Font License

There's no build step. To try it locally, run `python3 -m http.server` and open http://localhost:8000. GitHub Pages publishes the `main` branch.

To add a project, copy one of the blocks under Projects in `index.html`, in the group where it fits. The shell finds it by its `data-name`. Add it to `arno.7` too.

Cloudflare keeps the styles, script and fonts for a few hours. After changing one of them, raise its `?v=` number so visitors get the new version right away. Do that in both pages.
