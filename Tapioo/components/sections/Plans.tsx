'use client';

import { useState } from 'react';
import type { Live, Plan } from '@/lib/platform';
import { pounds, REGISTER_URL } from '@/lib/platform';
import { useLang } from '@/lib/i18n';

type Period = 'monthly' | 'yearly';

/** Subscription plans, exactly as the admin panel lists them for the customer dashboard. */
export default function Plans({ live }: { live: Live }) {
  const { t, lang, fmt, wa } = useLang();
  const data = live.plans;
  const hasYearly = !!data?.plans.some(p => p.yearly != null);
  const [period, setPeriod] = useState<Period>('monthly');
  if (!data) return null;
  const s = t.plans;
  const cur = data.currency === 'EGP' ? t.currency : data.currency;
  const signup = live.site.signupsOpen;

  const price = (p: Plan) => {
    const v = period === 'yearly' && p.yearly != null ? p.yearly : p.monthly;
    if (v == null) return null;
    return { n: fmt(pounds(v)), per: period === 'yearly' && p.yearly != null ? s.perYear : s.perMonth };
  };
  const limit = (n: number | null) => (n == null ? s.unlimited : fmt(n));

  return (
    <section className="plans" id="plans">
      <header className="plans-head">
        <div>
          <h2>{s.title}</h2>
          <p>{s.text}</p>
        </div>
        {hasYearly && (
          <div className="plans-period" role="group" aria-label={s.title}>
            {(['monthly', 'yearly'] as Period[]).map(k => (
              <button key={k} type="button" aria-pressed={period === k} onClick={() => setPeriod(k)}>{s[k]}</button>
            ))}
          </div>
        )}
      </header>
      {!live.live && <p className="sample-note">⚠ {s.sample}</p>}

      <div className="plans-list">
        {data.plans.map(p => {
          const name = lang === 'ar' ? p.nameAr : p.nameEn;
          const desc = lang === 'ar' ? p.descAr : p.descEn;
          const perks = lang === 'ar' ? p.perksAr : p.perksEn;
          const pr = price(p);
          const onRequest = p.monthly == null;
          return (
            <article className={`plan${p.highlighted ? ' hot' : ''}`} key={p.id}>
              {p.highlighted && <span className="plan-tag">{s.popular}</span>}
              <h3>{name}</h3>
              {desc && <p className="plan-desc">{desc}</p>}
              <div className="plan-price">
                {pr ? <><strong>{pr.n}</strong> <small>{cur} {pr.per}</small></> : <strong className="req">{s.onRequest}</strong>}
              </div>
              <ul className="plan-limits">
                <li><b>{limit(p.limits.surveys)}</b> {s.limits.surveys}</li>
                <li><b>{limit(p.limits.stands)}</b> {s.limits.stands}</li>
                <li><b>{limit(p.limits.members)}</b> {s.limits.members}</li>
              </ul>
              {perks.length > 0 && <ul className="plan-perks">{perks.map(x => <li key={x}>{x}</li>)}</ul>}
              {signup && !onRequest
                ? <a className={`btn ${p.highlighted ? 'primary' : 'ghost'} full`} href={`${REGISTER_URL}?plan=${encodeURIComponent(p.id)}`} data-track="plan">{s.pick}</a>
                : <a className="btn ghost full" href={wa(s.askMsg + name)} target="_blank" rel="noopener" data-track="plan-ask">{s.ask}</a>}
            </article>
          );
        })}
      </div>
    </section>
  );
}
