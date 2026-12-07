# Handy Finds

Static site, no build step. Put these files next to your existing `grass-island-2.png`, `api.html` and `certificates.html`.

```
index.html          markup + SEO tags + script loading order
css/styles.css      all styles
js/core.js          shared DOM refs, dark/light theme, fireflies
js/grass.js         interactive pixel-grass island
js/intro.js         cinematic intro reveal
js/nav.js           navigation, scroll sync, animated Lucide icons
js/sky.js           WebGL sky + starfield (ES module)
js/lazy-folder.js   loads React + folder only when #explore is near
js/folder.js        the frosted folder (React component)
robots.txt
sitemap.xml.example rename + fill in your domain
```

Notes
- The classic scripts (core, grass, intro, nav) share globals; keep the order in index.html.
- Serve over http(s) (e.g. `npx serve`): ES modules and the import map do not work from file://.
- Before launch, fill in the commented TODO block in index.html (canonical URL, og:url, og:image) and add sitemap.xml.
- On your host, enable gzip/brotli and long cache headers for css/ and js/.
