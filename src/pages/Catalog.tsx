import { useEffect, useRef, useState, type FormEvent } from 'react';
import { cameraCount } from '../data/editor';
import {
  filterCameras,
  getBrandStories,
  isAdmin,
  listCameras,
  saveBrandStory,
  uniqueSorted,
} from '../data/repository';
import { useResource, useUnsavedGuard } from '../hooks';
import { Card, ErrorState, Icon, Loading, StoryText } from '../ui';
function setParam(key: string, value: string) {
  const url = new URL(window.location.href);
  if (value) url.searchParams.set(key, value);
  else url.searchParams.delete(key);
  history.replaceState({}, '', url.pathname + url.search);
  window.dispatchEvent(new PopStateEvent('popstate'));
}
function StoryForm({
  brand,
  story,
  close,
  saved,
}: {
  brand: string;
  story: string;
  close: () => void;
  saved: (text: string) => void;
}) {
  const [text, setText] = useState(story);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const dirty = useRef(false);
  useUnsavedGuard(dirty);
  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const { description } = await saveBrandStory(brand, text);
      dirty.current = false;
      saved(description);
    } catch (e) {
      setError(
        e instanceof Error ? e.message : 'Nie udało się połączyć z serwerem.',
      );
      setBusy(false);
    }
  }
  return (
    <form onSubmit={submit}>
      <textarea
        autoFocus
        aria-label={'Opis marki ' + brand}
        rows={16}
        maxLength={10000}
        value={text}
        disabled={busy}
        placeholder="Napisz o historii firmy. Każdy akapit zacznij od nowej linii. Krótka pierwsza linia bez kropki będzie nagłówkiem."
        onChange={(e) => {
          dirty.current = e.target.value !== story;
          setText(e.target.value);
        }}
      />
      {error && <p role="alert">{error}</p>}
      <div className="brand-actions">
        <button className="button" disabled={busy}>
          {busy ? 'Zapisuję…' : 'Zapisz opis'}
        </button>
        <button
          type="button"
          className="button secondary"
          disabled={busy}
          onClick={() => {
            if (
              !dirty.current ||
              window.confirm('Odrzucić niezapisane zmiany?')
            )
              close();
          }}
        >
          Anuluj
        </button>
      </div>
    </form>
  );
}
export function Catalog({ query }: { query: string }) {
  const params = new URLSearchParams(query);
  const search = params.get('q') ?? '';
  const country = params.get('country') ?? '';
  const sort = params.get('sort') ?? 'oldest';
  const [draft, setDraft] = useState(search);
  const [edited, setEdited] = useState('');
  const [changed, setChanged] = useState<Record<string, string>>({});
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
    () => Promise.all([listCameras(), getBrandStories()]),
    'catalog',
  );
  const { data: admin } = useResource(isAdmin, 'admin', false);
  if (error) return <ErrorState />;
  if (!data) return <Loading />;
  const [all, stories] = data;
  // Zawsze jest wybrana jedna marka. Szukanie i kraj zawężają listę marek.
  const matching = filterCameras(all, {
    search,
    country,
    sort: sort as 'oldest' | 'newest' | 'name',
  });
  const brands = uniqueSorted(
    (matching.length ? matching : all).map((c) => c.brand),
  );
  const wanted = params.get('brand') ?? '';
  const brand = brands.includes(wanted) ? wanted : (brands[0] ?? '');
  const cameras = matching.filter((c) => c.brand === brand);
  const story = changed[brand] ?? stories?.get(brand) ?? '';
  const editing = edited === brand;
  const narrowed = !!(search || country);
  const link = (name: string) => {
    const next = new URLSearchParams(query);
    next.set('brand', name);
    return '/aparaty?' + next;
  };
  return (
    <div className="wrap page">
      <div className="page-heading">
        <p className="eyebrow">
          <span className="small-square" /> KOLEKCJA /{' '}
          {cameraCount(all.length).toUpperCase()}
        </p>
        <h1>Aparaty z historią.</h1>
        <p>Wybierz markę, poznaj jej historię i przyjrzyj się aparatom.</p>
      </div>
      <section className="filters" aria-label="Filtry aparatów">
        <label className="search-field">
          <Icon name="search" />
          <span className="sr-only">Szukaj aparatu</span>
          <input
            type="search"
            placeholder="Szukaj nazwy, marki, opisu…"
            value={draft}
            disabled={editing}
            onChange={(event) => setDraft(event.target.value)}
          />
        </label>
        <label>
          <span className="sr-only">Marka</span>
          <select
            value={brand}
            disabled={editing}
            onChange={(event) => setParam('brand', event.target.value)}
          >
            {brands.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </label>
        <label>
          <span className="sr-only">Kraj produkcji</span>
          <select
            value={country}
            disabled={editing}
            onChange={(event) => setParam('country', event.target.value)}
          >
            <option value="">Wszystkie kraje</option>
            {uniqueSorted(all.map((c) => c.country)).map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </label>
        <label>
          <span className="sr-only">Sortuj</span>
          <select
            value={sort}
            disabled={editing}
            onChange={(event) => setParam('sort', event.target.value)}
          >
            <option value="oldest">Od najstarszych</option>
            <option value="newest">Od najnowszych</option>
            <option value="name">Alfabetycznie</option>
          </select>
        </label>
      </section>
      <div className="result-row">
        <span>{cameraCount(cameras.length)}</span>
        {narrowed && cameras.length > 0 && brands.length > 1 && (
          <span className="other-brands">
            Pasują też:{' '}
            {brands
              .filter((name) => name !== brand)
              .map((name) => (
                <a key={name} href={link(name)}>
                  {name}
                </a>
              ))}
          </span>
        )}
        {narrowed && (
          <a href={'/aparaty?brand=' + encodeURIComponent(brand)}>
            Wyczyść filtry <Icon name="close" size={15} />
          </a>
        )}
      </div>
      {cameras.length ? (
        <>
          <section className="brand-story">
            <div className="brand-head">
              <div>
                <p className="eyebrow">O MARCE</p>
                <h2>{brand}</h2>
              </div>
              {admin && stories && !editing && (
                <button
                  className="button secondary"
                  onClick={() => setEdited(brand)}
                >
                  <Icon name="edit" size={16} />
                  {story ? 'Edytuj opis' : 'Dodaj opis'}
                </button>
              )}
            </div>
            <div>
              {editing ? (
                <StoryForm
                  key={brand}
                  brand={brand}
                  story={story}
                  close={() => setEdited('')}
                  saved={(text) => {
                    setChanged({ ...changed, [brand]: text });
                    setEdited('');
                  }}
                />
              ) : story ? (
                <StoryText key={brand} text={story} collapsible />
              ) : (
                admin && (
                  <p className="brand-empty">
                    Ta marka nie ma jeszcze opisu. Tę wskazówkę widzisz tylko
                    Ty.
                  </p>
                )
              )}
            </div>
          </section>
          <div className="camera-grid catalog-grid">
            {cameras.map((item, index) => (
              <Card key={item.id} camera={item} index={index} />
            ))}
          </div>
        </>
      ) : (
        <div className="empty-state">
          <Icon name="search" size={36} />
          <h2>Nic nie znaleźliśmy.</h2>
          <p>Zmień hasło albo filtry, by wrócić do kolekcji.</p>
          <a className="button secondary" href="/aparaty">
            Wyczyść filtry
          </a>
        </div>
      )}
    </div>
  );
}
