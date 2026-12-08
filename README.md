# Julius Portfolio

Personal portfolio and interactive CV built with React, Vite, Tailwind CSS, Framer Motion, Lucide icons, and React Router.

## Deploy

```bash
npm install
npm run build
npm run deploy
```

`npm run deploy` publishes the `dist` folder with `gh-pages`.

### julius.grossero.de (All-Inkl)

```bash
cp deploy/.env.deploy.example .env.deploy   # once: fill in FTP user/password (gitignored)
npm run deploy:grossero
```

Builds into `dist-grossero/` and mirrors it over FTPS to `/grossero.de/julius/` (`scripts/deploy_grossero.py`).
`deploy/grossero.htaccess` handles client-side routes and redirects `www.grossero.de/julius/...` to the subdomain.
