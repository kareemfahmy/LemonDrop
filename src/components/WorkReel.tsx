import Link from 'next/link';
import type { Project } from '@/data/site';
import { KitCover } from './KitCover';

// Selected work on the home page: one project at a time, full screen. The stage holds still while
// the section scrolls past it, and each next project wipes up over the one before (setup.ts, reel).
// Without motion the slides simply stack, each a full screen tall.
export function WorkReel({ items }: { items: Project[] }) {
  const total = String(items.length).padStart(2, '0');
  return (
    <div className="reel" data-reel data-tone="dark" style={{ '--reel-n': items.length } as React.CSSProperties}>
      <div className="reel__stage">
        {items.map((p, i) => (
          <article key={p.slug} className="reel__slide" data-reel-slide aria-labelledby={`reel-${p.slug}`}>
            <Link className="reel__link" href={`/work/${p.slug}/`} data-label="View project">
              <span className="reel__media" data-reel-media style={p.media?.focus ? ({ '--focus': p.media.focus } as React.CSSProperties) : undefined}>
                <KitCover project={p} label={false} variant="home" />
              </span>
              <span className="reel__shade" aria-hidden="true" />
              <span className="reel__info" data-reel-info>
                <span className="reel__index tabular">
                  ({String(i + 1).padStart(2, '0')}/{total})
                </span>
                <span className="reel__name">
                  <span id={`reel-${p.slug}`} className="reel__title" data-reel-title>{p.title}</span>
                </span>
                <span className="reel__meta">
                  <span>{p.sector}, <span className="tabular">{p.year}</span></span>
                  <span className="reel__go">View project <span aria-hidden="true">→</span></span>
                </span>
              </span>
            </Link>
          </article>
        ))}
        <span className="reel__bar" aria-hidden="true"><span className="reel__fill" data-reel-fill /></span>
      </div>
    </div>
  );
}
