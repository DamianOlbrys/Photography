import { useEffect } from 'react';
import { yearRange } from '../data/editor';
import { getTimeline } from '../data/repository';
import { cameraTypeLabels } from '../data/types';
import { useResource } from '../hooks';
import { CameraImage, Credit, ErrorState, Icon, Loading } from '../ui';
export function Timeline() {
  const { data, error } = useResource(getTimeline, 'timeline');
  useEffect(() => {
    document.title = 'Oś czasu — Atlas aparatów';
  }, []);
  if (error) return <ErrorState />;
  if (!data) return <Loading />;
  return (
    <div className="wrap page">
      <div className="page-heading">
        <p className="eyebrow">
          <span className="small-square" /> CHRONOLOGIA / {yearRange(data)}
        </p>
        <h1>
          Czas zapisany
          <br />
          <em>w aparatach.</em>
        </h1>
        <p>Zobacz, jak z biegiem lat zmieniały się aparaty.</p>
      </div>
      <ol className="timeline-list">
        {data.map((camera, index) => {
          const photo = camera.photos.find((item) => item.kind === 'camera');
          return (
            <li key={camera.id} className="timeline-item">
              <div className="timeline-marker">
                <span>{camera.year_introduced ?? '—'}</span>
                <i />
              </div>
              <div className="timeline-text">
                <p className="eyebrow">
                  {String(index + 1).padStart(2, '0')} /{' '}
                  {cameraTypeLabels[camera.camera_type].toLocaleUpperCase('pl')}
                </p>
                <h2>
                  <a href={`/aparaty/${camera.slug}`}>{camera.name}</a>
                </h2>
                <p>{camera.summary}</p>
                <a className="text-link" href={`/aparaty/${camera.slug}`}>
                  Zobacz aparat <Icon />
                </a>
              </div>
              <div className="timeline-visual">
                {photo ? (
                  <>
                    <a href={`/aparaty/${camera.slug}`}>
                      <CameraImage photo={photo} />
                    </a>
                    <Credit photo={photo} />
                  </>
                ) : (
                  <div className="image-empty">
                    <Icon name="camera" size={42} />
                    <span>Brak fotografii</span>
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
