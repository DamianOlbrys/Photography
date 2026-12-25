import { useEffect, useState } from 'react';
import { cameraCount } from '../data/editor';
import { getFilterOptions, listCameras } from '../data/repository';
import { cameraTypeLabels, type CameraType } from '../data/types';
import { useResource } from '../hooks';
import { Card, ErrorState, Icon, Loading } from '../ui';
function setParam(key: string, value: string) {
  const url = new URL(window.location.href);
  if (value) url.searchParams.set(key, value);
  else url.searchParams.delete(key);
  history.replaceState({}, '', url.pathname + url.search);
  window.dispatchEvent(new PopStateEvent('popstate'));
}
export function Catalog({ query }: { query: string }) {
  const params = new URLSearchParams(query);
  const search = params.get('q') ?? '';
  const brand = params.get('brand') ?? '';
  const camera_type = params.get('type') ?? '';
  const decade = params.get('decade') ?? '';
  const sort = params.get('sort') ?? 'oldest';
  const [draft, setDraft] = useState(search);
  useEffect(() => {
    document.title = 'Kolekcja — Atlas aparatów';
  }, []);
  useEffect(() => {
    setDraft(search);
  }, [search]);
  useEffect(() => {
    const timer = setTimeout(() => {
      if (draft !== search) setParam('q', draft);
    }, 180);
    return () => clearTimeout(timer);
  }, [draft, search]);
  const { data, error } = useResource(
    () =>
      listCameras({
        search,
        brand,
        camera_type: camera_type as CameraType,
        decade,
        sort: sort as 'oldest' | 'newest' | 'name',
      }),
    query,
  );
  const { data: options } = useResource(getFilterOptions, 'filters', false);
  return (
    <div className="wrap page">
      <div className="page-heading">
        <p className="eyebrow">
          <span className="small-square" /> KOLEKCJA{' '}
          {options && ' / ' + options.count.toUpperCase()}
        </p>
        <h1>Aparaty z historią.</h1>
        <p>Szukaj, filtruj i przyjrzyj się detalom.</p>
      </div>
      <section className="filters" aria-label="Filtry aparatów">
        <label className="search-field">
          <Icon name="search" />
          <span className="sr-only">Szukaj aparatu</span>
          <input
            type="search"
            placeholder="Szukaj nazwy, marki, opisu…"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
          />
        </label>
        <label>
          <span className="sr-only">Marka</span>
          <select
            value={brand}
            onChange={(event) => setParam('brand', event.target.value)}
          >
            <option value="">Wszystkie marki</option>
            {options?.brands.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </label>
        <label>
          <span className="sr-only">Typ aparatu</span>
          <select
            value={camera_type}
            onChange={(event) => setParam('type', event.target.value)}
          >
            <option value="">Wszystkie typy</option>
            {Object.entries(cameraTypeLabels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className="sr-only">Dekada</span>
          <select
            value={decade}
            onChange={(event) => setParam('decade', event.target.value)}
          >
            <option value="">Wszystkie dekady</option>
            {options?.decades.map((item) => (
              <option key={item} value={item}>
                {item}–{item + 9}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className="sr-only">Sortuj</span>
          <select
            value={sort}
            onChange={(event) => setParam('sort', event.target.value)}
          >
            <option value="oldest">Od najstarszych</option>
            <option value="newest">Od najnowszych</option>
            <option value="name">Alfabetycznie</option>
          </select>
        </label>
      </section>
      {error ? (
        <ErrorState />
      ) : !data ? (
        <Loading />
      ) : (
        <>
          <div className="result-row">
            <span>{cameraCount(data.length)}</span>
            {query && (
              <a href="/aparaty">
                Wyczyść filtry <Icon name="close" size={15} />
              </a>
            )}
          </div>
          {data.length ? (
            <div className="camera-grid catalog-grid">
              {data.map((item, index) => (
                <Card key={item.id} camera={item} index={index} />
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <Icon name="search" size={36} />
              <h2>Nic nie znaleźliśmy.</h2>
              <p>Zmień hasło albo filtry, by wrócić do kolekcji.</p>
              <a className="button secondary" href="/aparaty">
                Pokaż wszystkie aparaty
              </a>
            </div>
          )}
        </>
      )}
    </div>
  );
}
