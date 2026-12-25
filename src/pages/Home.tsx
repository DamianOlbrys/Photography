import { useEffect } from 'react';
import { yearRange } from '../data/editor';
import { getCameraOfDay, listCameras } from '../data/repository';
import { cameraTypeLabels, filmFormatLabels } from '../data/types';
import { useResource } from '../hooks';
import { CameraImage, Card, Credit, ErrorState, Icon, Loading } from '../ui';
export function Home() {
  const { data, error } = useResource(
    () => Promise.all([getCameraOfDay(), listCameras()]),
    'home',
  );
  useEffect(() => {
    document.title = 'Atlas aparatów — historia zapisana w konstrukcji';
  }, []);
  if (error) return <ErrorState />;
  if (!data) return <Loading />;
  const [camera, all] = data;
  const photo = camera?.photos.find((item) => item.kind === 'camera');
  return (
    <div className="wrap">
      <section className="home-intro">
        <div>
          <p className="eyebrow">
            <span className="small-square" /> CYFROWE ARCHIWUM FOTOGRAFII
          </p>
          <h1>
            Małe mechanizmy.
            <br />
            <em>Wielkie historie.</em>
          </h1>
        </div>
        <p className="intro-copy">
          Zanim zdjęcie stało się plikiem,
          <br className="desktop-br" /> było spotkaniem światła z materią.
          <br />
          Poznaj aparaty, które zmieniły nasz sposób patrzenia.
        </p>
      </section>
      {camera && (
        <section className="daily">
          <div className="daily-copy">
            <div className="eyebrow">
              <span className="small-square" /> APARAT DNIA{' '}
              <span className="daily-number">
                /{' '}
                {String(all.findIndex((c) => c.id === camera.id) + 1).padStart(
                  2,
                  '0',
                )}
              </span>
            </div>
            <div>
              <span className="daily-year">{camera.year_introduced}</span>
              <h2>{camera.name}</h2>
              <p>{camera.summary}</p>
            </div>
            <div>
              <div className="daily-tags">
                <span>{cameraTypeLabels[camera.camera_type]}</span>
                <span>{filmFormatLabels[camera.film_format]}</span>
              </div>
              <a className="button" href={`/aparaty/${camera.slug}`}>
                Poznaj jego historię <Icon />
              </a>
            </div>
          </div>
          <figure className="daily-photo">
            {photo ? (
              <>
                <a
                  href={`/aparaty/${camera.slug}`}
                  aria-label={`Zobacz ${camera.name}`}
                >
                  <CameraImage photo={photo} large eager />
                </a>
                <Credit photo={photo} />
              </>
            ) : (
              <div className="image-empty">
                <Icon name="camera" size={72} />
                <span>{camera.name}</span>
              </div>
            )}
            <span className="photo-corner" aria-hidden="true">
              {camera.country.toLocaleUpperCase('pl')}
              {camera.year_introduced && ' / ' + camera.year_introduced}
            </span>
          </figure>
        </section>
      )}
      <section className="collection-section">
        <div className="section-heading">
          <div>
            <p className="eyebrow">ODKRYWAJ KOLEKCJĘ</p>
            <h2>Różne punkty widzenia.</h2>
          </div>
          <a className="text-link" href="/aparaty">
            Wszystkie aparaty{' '}
            <span className="count">{String(all.length).padStart(2, '0')}</span>
            <Icon />
          </a>
        </div>
        <div className="camera-grid">
          {all.slice(0, 3).map((item, index) => (
            <Card camera={item} index={index} key={item.id} />
          ))}
        </div>
      </section>
      <a className="timeline-teaser" href="/os-czasu">
        <span className="eyebrow">{yearRange(all)}</span>
        <h2>
          Jak zmieniała się
          <br />
          <em>perspektywa?</em>
        </h2>
        <span className="text-link">
          Przejdź przez historię <Icon />
        </span>
        <div className="teaser-years" aria-hidden="true">
          {all
            .filter((c) => c.year_introduced)
            .filter(
              (_, i, a) =>
                a.length <= 6 ||
                Array.from({ length: 6 }, (_, n) =>
                  Math.round((n * (a.length - 1)) / 5),
                ).includes(i),
            )
            .map((c) => (
              <span key={c.id}>{c.year_introduced}</span>
            ))}
        </div>
      </a>
    </div>
  );
}
