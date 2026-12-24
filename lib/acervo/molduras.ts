/** Hosts that sent no X-Frame-Options and no frame-ancestors on 2026-12-23 (scripts/acervo/links.mjs). IME and Unicamp forbid it. */
export const MOLDURAS = ['download.inep.gov.br', 'www.vestibular.ita.br', 'www.fuvest.br', 'www.vestibular.uerj.br', 'stcdndev.blob.core.windows.net', 'vncdndev.azureedge.net'];
export const podeMostrar = (url: string) => MOLDURAS.includes(new URL(url).host);
