import { useEffect, useRef, useState } from 'react';
import type { CameraDetail, Photo } from './data/types';
import { getSettings } from './data/repository';
export function Icon({
  name = 'arrow',
  size = 20,
}: {
  name?:
    | 'edit'
    | 'trash'
    | 'lock'
    | 'plus'
    | 'upload'
    | 'arrow'
    | 'camera'
    | 'sun'
    | 'moon'
    | 'shuffle'
    | 'search'
    | 'close'
    | 'expand'
    | 'chevron';
  size?: number;
}) {
  const paths = {
    edit: 'M4 20l5-1L21 7l-4-4L5 15l-1 5 M14 6l4 4',
    trash: 'M4 7h16 M9 7V4h6v3 M6 7l1 13h10l1-13 M10 11v5 M14 11v5',
    lock: 'M5 10h14v11H5z M8 10V7a4 4 0 0 1 8 0v3 M12 14v3',
    plus: 'M4 12h16 M12 4v16',
    upload: 'M4 16v4h16v-4 M12 15V3 M6 9l6-6 6 6',
    arrow: 'M4 12h16M13 5l7 7-7 7',
    camera: 'M8 6l2-3h4l2 3h5v14H3V6h5 M16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
    sun: 'M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6L7 7M17 17l1.4 1.4M18.4 5.6L17 7M7 17l-1.4 1.4M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
    moon: 'M20 15.2A8.5 8.5 0 0 1 8.8 4 8.5 8.5 0 1 0 20 15.2',
    shuffle:
      'M3 6h3c5 0 7 12 12 12h3M17 14l4 4-4 4M3 18h3c2 0 3-2 4-4M14 10c1-2 2-4 4-4h3M17 2l4 4-4 4',
    search: 'M16 16l5 5M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0',
    close: 'M5 5l14 14M19 5L5 19',
    expand: 'M8 3H3v5M16 3h5v5M3 16v5h5M21 16v5h-5',
    chevron: 'M8 4l8 8-8 8',
  };
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[name]} />
    </svg>
  );
}
export function Header({ pathname }: { pathname: string }) {
  const [theme, setTheme] = useState(
    document.documentElement.dataset.theme ?? 'light',
  );
  const [facebook, setFacebook] = useState<string | null>(null);
  useEffect(() => {
    let active = true;
    // Bez ustawień strona działa normalnie, tylko bez linku.
    const load = () =>
      getSettings()
        .then((s) => active && setFacebook(s.facebook_url))
        .catch(() => {});
    void load();
    window.addEventListener('atlas-settings', load);
    return () => {
      active = false;
      window.removeEventListener('atlas-settings', load);
    };
  }, []);
  const toggle = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    setTheme(next);
    try {
      localStorage.setItem('atlas-theme', next);
    } catch {}
  };
  return (
    <header className="header wrap">
      <a className="brand" href="/" aria-label="Atlas aparatów — strona główna">
        <span className="brand-icon">
          <Icon name="camera" size={23} />
        </span>
        <span>
          atlas<span className="brand-sub">aparatów</span>
        </span>
      </a>
      <nav aria-label="Nawigacja główna">
        <a
          href="/aparaty"
          aria-current={pathname.startsWith('/aparaty') ? 'page' : undefined}
        >
          Kolekcja
        </a>
        <a
          href="/os-czasu"
          aria-current={pathname === '/os-czasu' ? 'page' : undefined}
        >
          Oś czasu
        </a>
        {facebook && (
          <a href={facebook} target="_blank" rel="noreferrer">
            Facebook
          </a>
        )}
      </nav>
      <div className="header-actions">
        <a className="random-nav" href="/losowy" aria-label="Losowy aparat">
          <Icon name="shuffle" />
          <span>Losowy aparat</span>
        </a>
        <span className="nav-divider" />
        <button
          className="icon-button"
          onClick={toggle}
          aria-label={
            theme === 'dark' ? 'Włącz jasny motyw' : 'Włącz ciemny motyw'
          }
        >
          <Icon name={theme === 'dark' ? 'sun' : 'moon'} />
        </button>
        <a
          href="/admin"
          className="admin-link"
          aria-label="Panel administratora"
          title="Panel administratora"
          aria-current={pathname === '/admin' ? 'page' : undefined}
        >
          <Icon name="lock" size={16} />
          <span>Admin</span>
        </a>
      </div>
    </header>
  );
}
export function Footer() {
  return (
    <footer className="footer wrap">
      <a className="footer-brand" href="/">
        atlas aparatów<span>Historia zapisana w konstrukcji.</span>
      </a>
      <p>Małe archiwum wielkich pomysłów.</p>
      <a href="/aparaty">
        Odkrywaj kolekcję <Icon size={16} />
      </a>
    </footer>
  );
}
export function Credit({
  photo,
  expanded = false,
}: {
  photo: Photo;
  expanded?: boolean;
}) {
  // Własne zdjęcia dodane w panelu nie mają podpisu.
  if (!photo.credit_author) return null;
  return (
    <div className={expanded ? 'credit expanded-credit' : 'credit'}>
      <span>Fot. {photo.credit_author}</span>
      <span aria-hidden="true"> · </span>
      {photo.license_url ? (
        <a href={photo.license_url} target="_blank" rel="noreferrer">
          {photo.credit_license}
        </a>
      ) : (
        <span>{photo.credit_license}</span>
      )}
      {photo.credit_url && (
        <>
          <span aria-hidden="true"> · </span>
          <a href={photo.credit_url} target="_blank" rel="noreferrer">
            {photo.credit_url.startsWith('https://commons.wikimedia.org/')
              ? 'Commons'
              : 'Źródło'}
          </a>
        </>
      )}
      {expanded && <p>{photo.modification_note}</p>}
    </div>
  );
}
export function CameraImage({
  photo,
  large = false,
  eager = false,
}: {
  photo: Photo;
  large?: boolean;
  eager?: boolean;
}) {
  return (
    <img
      src={large ? photo.url : photo.thumb_url}
      srcSet={`${photo.thumb_url} 600w, ${photo.url} 2400w`}
      sizes={
        large
          ? '(max-width: 760px) 100vw, 65vw'
          : '(max-width: 600px) 100vw, (max-width: 1000px) 50vw, 33vw'
      }
      width={photo.width}
      height={photo.height}
      loading={eager ? 'eager' : 'lazy'}
      fetchPriority={eager ? 'high' : 'auto'}
      decoding="async"
      alt={photo.alt}
    />
  );
}
export function Card({
  camera,
  index = 0,
}: {
  camera: CameraDetail;
  index?: number;
}) {
  const photo = camera.photos.find((item) => item.kind === 'camera');
  return (
    <article className="camera-card">
      <div className="card-image">
        <a
          href={`/aparaty/${camera.slug}`}
          aria-label={`Poznaj ${camera.name}`}
        >
          {photo ? (
            <CameraImage photo={photo} />
          ) : (
            <div className="image-empty">
              <Icon name="camera" size={48} />
              <span>Brak fotografii</span>
            </div>
          )}
          <span className="year-badge">{camera.year_introduced ?? '—'}</span>
          <span className="card-arrow">
            <Icon />
          </span>
        </a>
      </div>
      {photo && <Credit photo={photo} />}
      <h3>
        <a href={`/aparaty/${camera.slug}`}>{camera.name}</a>
      </h3>
      <div className="card-bottom">
        <span>{camera.country}</span>
        <span>{String(index + 1).padStart(2, '0')}</span>
      </div>
    </article>
  );
}
export function Paragraphs({ text }: { text: string }) {
  return text
    .split(/\n\s*\n/)
    .map((paragraph, index) => <p key={index}>{paragraph}</p>);
}
/** Długi opis marki dzieli na krótkie części, żeby kolumny mieściły się na ekranie. */
function storySections(paragraphs: string[]) {
  const sections: string[][] = [];
  let size = Infinity;
  for (const paragraph of paragraphs) {
    if (size + paragraph.length > 1800) {
      sections.push([]);
      size = 0;
    }
    sections[sections.length - 1].push(paragraph);
    size += paragraph.length;
  }
  return sections;
}
export function BrandText({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const lines = text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
  // Krótka pierwsza linia bez kropki na końcu to nagłówek.
  const titled =
    lines.length > 1 && lines[0].length <= 120 && !/[.!?…:;,]$/.test(lines[0]);
  const sections = storySections(titled ? lines.slice(1) : lines);
  const long = sections.length > 1;
  const closed = long && !open;
  const short = text.length < 500;
  return (
    <div className="brand-text" ref={box}>
      {titled && <h3>{lines[0]}</h3>}
      <div className={closed ? 'brand-sections closed' : 'brand-sections'}>
        {(closed ? sections.slice(0, 1) : sections).map((section, i) => (
          <div
            key={i}
            className={short ? 'brand-columns short' : 'brand-columns'}
          >
            {section.map((paragraph, j) => (
              <p key={j}>{paragraph}</p>
            ))}
          </div>
        ))}
      </div>
      {long && (
        <button
          type="button"
          className="button secondary"
          aria-expanded={open}
          onClick={() => {
            setOpen(!open);
            if (open) box.current?.closest('.brand-story')?.scrollIntoView();
          }}
        >
          {open ? 'Zwiń historię' : 'Czytaj całą historię'}
        </button>
      )}
    </div>
  );
}
export function Loading() {
  return (
    <div className="state wrap" role="status">
      <span className="eyebrow">Atlas aparatów</span>
      <p>Otwieramy archiwum…</p>
    </div>
  );
}
export function ErrorState() {
  return (
    <div className="state wrap" role="alert">
      <h1>Nie udało się otworzyć kolekcji.</h1>
      <p>Spróbuj ponownie za chwilę.</p>
      <button className="button" onClick={() => window.location.reload()}>
        Spróbuj ponownie
      </button>
    </div>
  );
}
export function NotFound() {
  return (
    <section className="not-found wrap">
      <p className="eyebrow">BŁĄD 404 / POZA KADREM</p>
      <h1>
        Ten kadr
        <br />
        <em>nam umknął.</em>
      </h1>
      <p>
        Nie znaleźliśmy strony pod tym adresem.
        <br />
        Wróć do kolekcji i odkryj inną historię.
      </p>
      <a className="button" href="/aparaty">
        Przejdź do kolekcji <Icon />
      </a>
    </section>
  );
}
