import Link from 'next/link';
import type { Project } from '@/data/site';
import { KitCover } from './KitCover';

// Selected work on the home page. Two layers in one sticky stage, the same scroll length either way:
// - The ring (motion/ring.ts): a WebGL ring of project cards that turns as the section scrolls past
//   and with a drag; hovering a card lights it in that project's colour. Used when WebGL2 is there
//   and motion is allowed.
// - The reel (setup.ts, reel): one project per screen, each wiping up over the last. The fallback,
//   and the source of truth: the ring reads its projects, images and links from these slides.
// Without motion the slides simply stack, each a full screen tall.
export function WorkReel({ items }: { items: Project[] }) {
  const total = String(items.length).padStart(2, '0');
  return (
    <div className="reel" data-reel data-tone="dark" style={{ '--reel-n': items.length } as React.CSSProperties}>
      <div className="reel__stage">
        {items.map((p, i) => (
          <article
            key={p.slug}
            className="reel__slide"
            data-reel-slide
            data-color={p.palette[1]}
            data-focus={p.media?.focus ?? '50% 50%'}
            aria-labelledby={`reel-${p.slug}`}
          >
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
                  <span data-reel-meta>{p.sector}, <span className="tabular">{p.year}</span></span>
                  <span className="reel__go">View project <span aria-hidden="true">→</span></span>
                </span>
              </span>
            </Link>
          </article>
        ))}
        <span className="reel__bar" aria-hidden="true"><span className="reel__fill" data-reel-fill /></span>

        {/* The ring's layer: drawn by motion/ring.ts, hidden until it starts. */}
        <div className="ring" data-ring hidden>
          <canvas className="ring__canvas" data-ring-canvas aria-hidden="true" />
          <div className="ring__info">
            <span className="ring__index tabular" data-ring-index>(01/{total})</span>
            <a className="ring__name" href={`/work/${items[0]?.slug}/`} data-ring-link data-label="View project">
              <span className="ring__title" data-ring-title>{items[0]?.title}</span>
            </a>
            <span className="ring__meta" data-ring-meta>{items[0] ? `${items[0].sector}, ${items[0].year}` : ''}</span>
          </div>
          <div className="ring__count tabular" aria-hidden="true">
            <span data-ring-now>01</span>
            <span className="ring__ticks">
              {items.map((p) => <span key={p.slug} className="ring__tick" data-ring-tick />)}
            </span>
            <span>{total}</span>
          </div>
          <p className="ring__hint" aria-hidden="true">Scroll or drag</p>
        </div>
      </div>
    </div>
  );
}
