#!/usr/bin/env node
/**
 * date-maj.mjs — écrit src/data/date-maj.json = date du dernier vrai changement du contenu (MASTERFACTORY IV.8.2).
 *
 * Pourquoi (2026-12-10) : 354 sites sur 379 affichaient une date « mis à jour le » posée à la main dans
 * site-config (LAST_UPDATED) et jamais rebougée, alors que leur contenu changeait. Google (consignes du 2026-12-10)
 * classe une date qui ne suit pas le contenu parmi les « fausses dates ». La date vient désormais de git.
 *
 * Lancé avant chaque build (« prebuild »). Dépôt complet : date du dernier commit qui touche src/, data/ ou
 * public/data/, ce fichier exclu. Clone superficiel (CI, fetch-depth 1) ou pas de git : on garde la date déjà
 * enregistrée, faute de mieux ; elle a été écrite au dernier build local.
 * oikeasahkonhinta.fi : les pages de prix gardent la date du spot du jour (site-config, LAST_UPDATED, vraie : elles
 * changent chaque jour). Les pages fixes (méthode, à propos, légales) prennent ici la date du dernier commit de LEURS
 * fichiers (`sivut`), lue par site-config (sivuPvm) pour « Päivitetty », dateModified et le lastmod du sitemap.
 * Usage : node scripts/date-maj.mjs [--test]
 */
import { execSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const FICHIER = 'src/data/date-maj.json';
const sh = (c) => { try { return execSync(c, { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); } catch { return ''; } };

export function dateGit() {
  if (sh('git rev-parse --is-shallow-repository') !== 'false') return '';
  const chemins = ['src', 'data', 'public/data'].filter(existsSync);
  if (!chemins.length) return '';
  return sh(`git log -1 --format=%cs -- ${chemins.join(' ')} ':!${FICHIER}'`);
}

/** Pages fixes (id de route) → fichiers dont le dernier commit date la page. */
const SIVUT = {
  method: ['src/pages/fi/laskentatapa.astro', 'src/pages/en/method.astro', 'src/components/MethodPage.astro'],
  about: ['src/pages/fi/tietoa-meista.astro', 'src/pages/en/about.astro', 'src/components/AboutPage.astro'],
  contact: ['src/pages/fi/yhteystiedot.astro', 'src/pages/en/contact.astro'],
  editorial: ['src/pages/fi/toimitusperiaatteet.astro', 'src/pages/en/editorial-policy.astro'],
  privacy: ['src/pages/fi/tietosuoja.astro', 'src/pages/en/privacy.astro'],
  terms: ['src/pages/fi/kayttoehdot.astro', 'src/pages/en/legal-notice.astro'],
  cookies: ['src/pages/fi/evasteet.astro', 'src/pages/en/cookies.astro'],
};
export function sivutGit() {
  if (sh('git rev-parse --is-shallow-repository') !== 'false') return null;
  return Object.fromEntries(Object.entries(SIVUT).map(([id, f]) => [id, sh(`git log -1 --format=%cs -- ${f.join(' ')}`)]));
}

if (process.argv.includes('--test')) {
  const d = dateGit();
  console.assert(d === '' || /^\d{4}-\d\d-\d\d$/.test(d), `date mal formée : ${d}`);
  console.log(`date-maj : ${d || '(pas de git complet ici)'}`);
} else {
  const vanha = existsSync(FICHIER) ? JSON.parse(readFileSync(FICHIER, 'utf8')) : {};
  const ancienne = vanha.date ?? '';
  const date = dateGit() || ancienne;
  if (!date) { console.error('date-maj : ni historique git ni date enregistrée'); process.exit(1); }
  const sivut = sivutGit() ?? vanha.sivut ?? {};
  for (const id of Object.keys(SIVUT)) if (!/^\d{4}-\d\d-\d\d$/.test(sivut[id] ?? '')) { console.error(`date-maj : date manquante pour ${id}`); process.exit(1); }
  mkdirSync('src/data', { recursive: true });
  const uusi = JSON.stringify({ date, sivut }) + '\n';
  if (!existsSync(FICHIER) || readFileSync(FICHIER, 'utf8') !== uusi) writeFileSync(FICHIER, uusi);
  console.log(`date-maj : ${date}${date === ancienne ? ' (inchangée)' : ''} ; pages fixes : ${Object.entries(sivut).map(([k, v]) => `${k} ${v}`).join(', ')}`);
}
