import { waLink } from '@/lib/products';
import type { SectionProps } from '@/lib/dict';

export default function CustomCta({ t, live }: SectionProps) {
  const c = t.custom;
  return (
    <section className="custom" id="custom">
      <div className="custom-inner" data-reveal>
        <div>
          <span className="eyebrow">{c.eyebrow}</span>
          <h2>{c.title1}<br />{c.title2}</h2>
          <p>{c.text}</p>
        </div>
        <a className="btn light" href={waLink(c.msg, live?.site.support.whatsapp)} target="_blank" rel="noopener" data-track="custom">{c.cta}</a>
      </div>
    </section>
  );
}
