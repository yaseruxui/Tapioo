// ============================================================
// Live content from the Tapioo platform (admin panel).
// The site and the customer dashboard read the same public API,
// so plans, contacts and the announcement banner are edited in one place.
//
//   GET {PLATFORM_URL}/api/public/plans
//   GET {PLATFORM_URL}/api/public/site
//
// Pages re-fetch at most once a minute (ISR). If the platform cannot be
// reached the site falls back to the static values in products.ts and hides
// anything that only makes sense with live data (plans, sign-up button).
// ============================================================
import { CONFIG } from './products';

export const PLATFORM_URL = (process.env.NEXT_PUBLIC_PLATFORM_URL || 'https://tapioo-platform.vercel.app').replace(/\/+$/, '');
export const REGISTER_URL = `${PLATFORM_URL}/register`;
export const REVALIDATE = 60;

export type Plan = {
  id: string;
  nameAr: string; nameEn: string;
  descAr: string; descEn: string;
  /** piastres; null = price on request */
  monthly: number | null;
  /** piastres; null = no yearly option */
  yearly: number | null;
  highlighted: boolean;
  perksAr: string[]; perksEn: string[];
  features: { ai: boolean; google: boolean; pos: boolean; widget: boolean };
  /** null = unlimited */
  limits: { surveys: number | null; members: number | null; stands: number | null; posKeys: number | null };
};
export type Plans = { currency: string; plans: Plan[] };

export type SiteInfo = {
  signupsOpen: boolean;
  links: { terms: string | null; privacy: string | null };
  support: { whatsapp: string; email: string };
  banner: { text: string; tone: string } | null;
};

/** What the page renders with: the live values, or the static fallback. */
export type Live = { plans: Plans | null; site: SiteInfo; live: boolean };

const FALLBACK_SITE: SiteInfo = {
  signupsOpen: false, // the platform is unreachable, so don't send people to a sign-up page that may not load
  links: { terms: null, privacy: null },
  support: { whatsapp: CONFIG.whatsapp, email: CONFIG.email },
  banner: null,
};

async function getJson(path: string): Promise<unknown | null> {
  try {
    const res = await fetch(`${PLATFORM_URL}${path}`, {
      next: { revalidate: REVALIDATE },
      signal: AbortSignal.timeout(4000),
      headers: { accept: 'application/json' },
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

const str = (v: unknown) => (typeof v === 'string' ? v : '');
const strOrNull = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : null);
const numOrNull = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const strList = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string' && !!x.trim()) : []);
const obj = (v: unknown) => (v && typeof v === 'object' ? (v as Record<string, unknown>) : {});

/** Keep only well-formed plans so one bad row in the admin panel can't break the page. */
export function parsePlans(raw: unknown): Plans | null {
  const r = obj(raw);
  if (!Array.isArray(r.plans)) return null;
  const plans = r.plans.map(obj).filter(p => str(p.id) && (str(p.nameAr) || str(p.nameEn))).map((p): Plan => {
    const f = obj(p.features), l = obj(p.limits);
    return {
      id: str(p.id),
      nameAr: str(p.nameAr) || str(p.nameEn), nameEn: str(p.nameEn) || str(p.nameAr),
      descAr: str(p.descAr), descEn: str(p.descEn),
      monthly: numOrNull(p.monthly), yearly: numOrNull(p.yearly),
      highlighted: p.highlighted === true,
      perksAr: strList(p.perksAr), perksEn: strList(p.perksEn),
      features: { ai: f.ai === true, google: f.google === true, pos: f.pos === true, widget: f.widget === true },
      limits: { surveys: numOrNull(l.surveys), members: numOrNull(l.members), stands: numOrNull(l.stands), posKeys: numOrNull(l.posKeys) },
    };
  });
  return plans.length ? { currency: str(r.currency) || 'EGP', plans } : null;
}

export function parseSite(raw: unknown): SiteInfo | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = obj(raw), links = obj(r.links), support = obj(r.support), banner = obj(r.banner);
  const wa = str(support.whatsapp).replace(/\D/g, '');
  const text = strOrNull(banner.text);
  return {
    signupsOpen: r.signupsOpen === true,
    links: { terms: safeUrl(links.terms), privacy: safeUrl(links.privacy) },
    support: { whatsapp: wa || CONFIG.whatsapp, email: strOrNull(support.email) || CONFIG.email },
    banner: text ? { text, tone: strOrNull(banner.tone) || 'info' } : null,
  };
}

/** Only http(s) links or site-relative paths make it into an href. */
function safeUrl(v: unknown): string | null {
  const s = strOrNull(v);
  if (!s) return null;
  if (s.startsWith('/') && !s.startsWith('//')) return s;
  try {
    const u = new URL(s);
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.href : null;
  } catch {
    return null;
  }
}

export async function getLive(): Promise<Live> {
  const [p, s] = await Promise.all([getJson('/api/public/plans'), getJson('/api/public/site')]);
  const plans = parsePlans(p);
  const site = parseSite(s);
  if (plans || site) return { plans, site: site ?? FALLBACK_SITE, live: true };
  // Development only: sample plans so the section can be reviewed before the platform is reachable.
  if (process.env.NODE_ENV !== 'production') return { plans: SAMPLE_PLANS, site: { ...FALLBACK_SITE, signupsOpen: true }, live: false };
  return { plans: null, site: FALLBACK_SITE, live: false };
}

/** Piastres → pounds. */
export const pounds = (piastres: number) => Math.round(piastres) / 100;

const SAMPLE_PLANS: Plans = {
  currency: 'EGP',
  plans: [
    { id: 'starter', nameAr: 'البداية', nameEn: 'Starter', descAr: 'لمحل واحد بيبدأ يجمع تقييمات.', descEn: 'For one place starting to collect reviews.',
      monthly: 29900, yearly: 299000, highlighted: false,
      perksAr: ['استبيان واحد', 'ستاندين', 'تقرير شهري'], perksEn: ['1 survey', '2 stands', 'Monthly report'],
      features: { ai: false, google: false, pos: false, widget: false }, limits: { surveys: 1, members: 2, stands: 2, posKeys: 0 } },
    { id: 'growth', nameAr: 'النمو', nameEn: 'Growth', descAr: 'للمطاعم والعيادات اللي عندها زحمة يومية.', descEn: 'For busy restaurants and clinics.',
      monthly: 69900, yearly: 699000, highlighted: true,
      perksAr: ['استبيانات بلا حد', '10 ستاندات', 'الرد على تقييمات جوجل', 'ودجت التقييمات للموقع'], perksEn: ['Unlimited surveys', '10 stands', 'Reply to Google reviews', 'Reviews widget for your site'],
      features: { ai: true, google: true, pos: false, widget: true }, limits: { surveys: null, members: 10, stands: 10, posKeys: 1 } },
    { id: 'chains', nameAr: 'السلاسل', nameEn: 'Chains', descAr: 'لكذا فرع، بربط مع نظام الكاشير.', descEn: 'For multi-branch chains, with POS integration.',
      monthly: null, yearly: null, highlighted: false,
      perksAr: ['كل الفروع في لوحة واحدة', 'ربط نظام الكاشير', 'مدير حساب'], perksEn: ['All branches in one dashboard', 'POS integration', 'Account manager'],
      features: { ai: true, google: true, pos: true, widget: true }, limits: { surveys: null, members: null, stands: null, posKeys: null } },
  ],
};
