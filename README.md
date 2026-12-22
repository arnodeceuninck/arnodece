# arnodece.com

My personal site, written as a Unix manual page: `ARNO(1)`.

- `index.html`: all the content
- `styles.css`: typeset like the printed Unix manuals, in light and dark
- `script.js`: the keys of `less(1)`, and a small shell when you press `q`
- `stix*.woff2`: [STIX Two Text](https://github.com/stipub/stixfonts), under the SIL Open Font License

There's no build step. To try it locally, run `python3 -m http.server` and open http://localhost:8000. GitHub Pages publishes the `main` branch.

To add a project, copy one of the blocks under Projects in `index.html`. The shell finds it by its `data-name`.

Cloudflare keeps the styles, script and fonts for a few hours. After changing one of them, raise its `?v=` number so visitors get the new version right away.
