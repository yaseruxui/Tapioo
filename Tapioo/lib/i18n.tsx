'use client';

import { createContext, useContext, useMemo } from 'react';
import type { Dict } from './dict';
import { basePath, makeFmt, type Lang } from './lang';
import { CONFIG, waLink } from './products';

export type { Lang };

/**
 * The language comes from the route (`/` or `/en`), so the server already renders
 * the right copy; the provider only hands the current dictionary to client components.
 */
type Contact = { whatsapp: string; email: string };
const Ctx = createContext<{ lang: Lang; t: Dict; contact: Contact } | null>(null);

export function LangProvider({ lang, t, contact, children }: { lang: Lang; t: Dict; contact?: Contact; children: React.ReactNode }) {
  const wa = contact?.whatsapp ?? CONFIG.whatsapp, email = contact?.email ?? CONFIG.email;
  const value = useMemo(() => ({ lang, t, contact: { whatsapp: wa, email } }), [lang, t, wa, email]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useLang() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useLang must be used inside <LangProvider>');
  return { ...ctx, fmt: makeFmt(ctx.lang), base: basePath(ctx.lang), wa: (text: string) => waLink(text, ctx.contact.whatsapp) };
}
