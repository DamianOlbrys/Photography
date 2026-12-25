import { useEffect, useRef, useState } from 'react';
import {
  getBrandStories,
  getCameraBySlug,
  getCameraContext,
} from '../data/repository';
import type { Photo } from '../data/types';
import { useResource } from '../hooks';
import {
  CameraImage,
  Credit,
  ErrorState,
  Icon,
  Loading,
  NotFound,
  Paragraphs,
} from '../ui';
function Lightbox({
  photos,
  selected,
  close,
  choose,
}: {
  photos: Photo[];
  selected: number;
  close: () => void;
  choose: (index: number) => void;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const oldOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    const key = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close();
      if (event.key === 'ArrowRight') choose((selected + 1) % photos.length);
      if (event.key === 'ArrowLeft')
        choose((selected + photos.length - 1) % photos.length);
    };
    document.addEventListener('keydown', key);
    return () => {
      document.removeEventListener('keydown', key);
      document.body.style.overflow = oldOverflow;
      previous?.focus();
    };
  }, [selected, photos.length, close, choose]);
  const photo = photos[selected];
  return (
    <div
      className="lightbox-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <div
        className="lightbox"
        role="dialog"
        aria-modal="true"
        aria-label={`Zdjęcie ${selected + 1} z ${photos.length}: ${photo.alt}`}
      >
        <div className="lightbox-top">
          <span>
            {String(selected + 1).padStart(2, '0')} /{' '}
            {String(photos.length).padStart(2, '0')}
          </span>
          <button
            ref={closeRef}
            className="icon-button"
            aria-label="Zamknij galerię"
            onClick={close}
          >
            <Icon name="close" />
          </button>
        </div>
        <div className="lightbox-body">
          <button
            className="lightbox-step"
            onClick={() =>
              choose((selected + photos.length - 1) % photos.length)
            }
            aria-label="Poprzednie zdjęcie"
          >
            <Icon name="chevron" />
          </button>
          <img
            src={photo.url}
            width={photo.width}
            height={photo.height}
            alt={photo.alt}
          />
          <button
            className="lightbox-step"
            onClick={() => choose((selected + 1) % photos.length)}
            aria-label="Następne zdjęcie"
          >
            <Icon name="chevron" />
          </button>
        </div>
        <Credit photo={photo} expanded />
      </div>
    </div>
  );
}
export function Detail({ slug }: { slug: string }) {
  const { data, error, loading } = useResource(
    () => Promise.all([getCameraBySlug(slug), getBrandStories()]),
    slug,
  );
  const camera = data?.[0];
  const { data: context } = useResource(
    () => getCameraContext(slug),
    `context:${slug}`,
    false,
  );
  const [selected, setSelected] = useState<number | null>(null);
  useEffect(() => {
    if (camera) document.title = `${camera.name} — Atlas aparatów`;
    else document.title = 'Atlas aparatów';
  }, [camera]);
  useEffect(() => setSelected(null), [slug]);
  if (error) return <ErrorState />;
  if (loading) return <Loading />;
  if (!camera) return <NotFound />;
  const photos = camera.photos.filter((item) => item.kind === 'camera');
  const samples = camera.photos.filter((item) => item.kind === 'sample');
  const primary = photos[0];
  const story = data?.[1]?.get(camera.brand);
  return (
    <div className="wrap detail-page">
      <nav className="breadcrumbs" aria-label="Ścieżka strony">
        <a href="/">Strona główna</a>
        <span>/</span>
        <a href={`/aparaty?brand=${encodeURIComponent(camera.brand)}`}>
          Kolekcja
        </a>
        <span>/</span>
        <span aria-current="page">{camera.name}</span>
      </nav>
      <section className="detail-lead">
        <div>
          <p className="eyebrow">
            <span className="small-square" />{' '}
            {camera.country.toLocaleUpperCase('pl')} /{' '}
            {camera.year_introduced ?? 'ROK NIEZNANY'}
          </p>
          <h1>{camera.name}</h1>
          <p>{camera.summary}</p>
          <div className="detail-chips">
            <span>{camera.brand}</span>
            {camera.model && <span>{camera.model}</span>}
          </div>
        </div>
        <div className="detail-index">
          {context && (
            <>
              NR {String(context.index).padStart(2, '0')} /{' '}
              {String(context.total).padStart(2, '0')}
            </>
          )}
        </div>
      </section>
      {story && (
        <section className="brand-story">
          <div>
            <p className="eyebrow">O MARCE</p>
            <h2>{camera.brand}</h2>
          </div>
          <div className="story-text">
            <Paragraphs text={story} />
          </div>
        </section>
      )}
      <section
        className={photos.length < 2 ? 'gallery solo' : 'gallery'}
        aria-label={`Galeria ${camera.name}`}
      >
        <figure className="gallery-primary">
          {primary ? (
            <>
              <button
                onClick={() => setSelected(0)}
                aria-label={`Powiększ zdjęcie: ${primary.alt}`}
              >
                <CameraImage photo={primary} large eager />
                <span className="expand">
                  <Icon name="expand" /> Powiększ
                </span>
              </button>
              <figcaption>
                <Credit photo={primary} />
              </figcaption>
            </>
          ) : (
            <div className="image-empty">Brak fotografii</div>
          )}
        </figure>
        <div className="gallery-side">
          {photos.slice(1).map((photo, index) => (
            <figure key={photo.id}>
              <button
                onClick={() => setSelected(index + 1)}
                aria-label={`Powiększ zdjęcie: ${photo.alt}`}
              >
                <CameraImage photo={photo} />
                <span className="expand">
                  <Icon name="expand" size={16} />
                </span>
              </button>
              <figcaption>
                <Credit photo={photo} />
              </figcaption>
            </figure>
          ))}
        </div>
      </section>
      <article className="story">
        <div>
          <p className="eyebrow">01 / HISTORIA</p>
          <h2>
            Więcej niż
            <br />
            <em>aparat.</em>
          </h2>
        </div>
        <div className="story-text">
          <Paragraphs text={camera.description_md} />
        </div>
      </article>
      {samples.length > 0 && (
        <section className="sample-section">
          <p className="eyebrow">02 / ZDJĘCIA ZROBIONE TYM APARATEM</p>
          <h2>Przez jego obiektyw.</h2>
          <div className="sample-grid">
            {samples.map((photo) => (
              <figure key={photo.id}>
                <CameraImage photo={photo} />
                <figcaption>
                  <Credit photo={photo} />
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}
      <nav className="prev-next" aria-label="Sąsiednie aparaty">
        {context?.previous ? (
          <a href={`/aparaty/${context.previous.slug}`}>
            <span>← POPRZEDNI APARAT</span>
            <strong>{context.previous.name}</strong>
          </a>
        ) : (
          <span />
        )}
        {context?.next ? (
          <a href={`/aparaty/${context.next.slug}`}>
            <span>NASTĘPNY APARAT →</span>
            <strong>{context.next.name}</strong>
          </a>
        ) : (
          <span />
        )}
      </nav>
      {selected !== null && photos.length > 0 && (
        <Lightbox
          photos={photos}
          selected={selected}
          close={() => setSelected(null)}
          choose={setSelected}
        />
      )}
    </div>
  );
}
