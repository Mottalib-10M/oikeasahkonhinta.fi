/** Petits outils communs aux mini-simulateurs (fichier ignoré par le registre : préfixe « _ »). */
import { formatMoney, formatPercent, formatNumber } from '../format';
import { VERKOT, tuote } from '../engine/verkot';
export type L = 'fi' | 'en';
export const T = <A>(l: L, fi: A, en: A) => (l === 'en' ? en : fi);
export const eur = (x: number, l: L, d = 2) => formatMoney(x, d, l);
export const pct = (x: number, l: L, d = 1) => formatPercent(x, d, l);
export const num = (x: number, l: L, d = 0) => formatNumber(x, d, l);
export const c = (x: number, l: L, d = 2) => `${formatNumber(x, d, l)} c/kWh`;
/** Options « verkkoyhtiö » pour un champ `options` : valeur = index dans VERKOT. */
export const verkkoOptions = (yleis = false) => VERKOT.flatMap((v, i) => (yleis && !tuote(v, 'yleis') ? [] : [{ value: String(i), label: v.lyhyt }]));
/** Yleissiirto du réseau choisi ; réseau sans yleissiirto modélisé (HSO) → premier réseau (avant : « NaN c/kWh »). */
export const yleisTuote = (i: number) => tuote(VERKOT[i] ?? VERKOT[0], 'yleis') ?? tuote(VERKOT[0], 'yleis')!;
