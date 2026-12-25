import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  adminSession,
  getAdminCatalog,
  getSettings,
  login,
  logout,
  publish,
  saveSettings,
} from '../data/repository';
import {
  cameraTypeLabels,
  type CameraDetail,
  type CameraType,
  type Photo,
} from '../data/types';
import { blankCamera, licenses, uniqueSlug, cameraCount } from '../data/editor';
import { preparePhoto, type Pair } from '../data/preparePhoto';
import { Credit, ErrorState, Icon, Loading } from '../ui';
import { useResource } from '../hooks';
import './admin.css';

type Entry = CameraDetail & { revision: number };
const message = (e: unknown) =>
  e instanceof Error ? e.message : 'Nie udało się połączyć z serwerem.';
function SignIn({ onLogin }: { onLogin: () => void }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const key = String(new FormData(e.currentTarget).get('key'));
    setBusy(true);
    try {
      await login(key);
      onLogin();
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <form className="admin-login" onSubmit={submit}>
      <span className="lock-disc">
        <Icon name="lock" size={23} />
      </span>
      <p className="eyebrow">ATLAS APARATÓW</p>
      <h1>Panel administratora</h1>
      <p className="admin-note">
        Zaloguj się, aby dodawać aparaty, zdjęcia i opisy do kolekcji.
      </p>
      <input
        type="text"
        name="username"
        hidden
        value="admin"
        autoComplete="username"
        readOnly
      />
      <label>
        Klucz dostępu
        <input
          name="key"
          type="password"
          autoComplete="current-password"
          required
          placeholder="Wpisz swój klucz"
          maxLength={100}
        />
      </label>
      {error && <p role="alert">{error}</p>}
      <button className="button" disabled={busy}>
        {busy ? 'Logowanie…' : 'Zaloguj się'} <Icon />
      </button>
    </form>
  );
}

export default function Admin() {
  const { data, error, loading } = useResource(adminSession, 'session');
  const [signed, setSigned] = useState<boolean | null>(null);
  useEffect(() => {
    document.title = 'Panel administratora — Atlas aparatów';
  }, []);
  if (error) return <ErrorState />;
  if (loading) return <Loading />;
  return (
    <div className="wrap admin">
      {(signed ?? data) ? (
        <Dashboard signedOut={() => setSigned(false)} />
      ) : (
        <SignIn onLogin={() => setSigned(true)} />
      )}
    </div>
  );
}
function Settings() {
  const { data, error } = useResource(getSettings, 'settings', false);
  const [link, setLink] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const [done, setDone] = useState('');
  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setProblem('');
    setDone('');
    try {
      const { facebook_url } = await saveSettings({
        facebook_url: (link ?? data?.facebook_url ?? '').trim() || null,
      });
      setLink(facebook_url ?? '');
      setDone(
        facebook_url
          ? 'Zapisano. Link jest już w górnym menu.'
          : 'Zapisano. Link nie jest pokazywany w menu.',
      );
      window.dispatchEvent(new Event('atlas-settings'));
    } catch (e) {
      setProblem(message(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <form className="edit-group site-settings" onSubmit={submit}>
      <label>
        Link do Facebooka w górnym menu
        <div className="settings-row">
          <input
            value={link ?? data?.facebook_url ?? ''}
            maxLength={500}
            inputMode="url"
            placeholder="https://www.facebook.com/twoja-strona"
            disabled={!data}
            onChange={(e) => {
              setLink(e.target.value);
              setDone('');
            }}
          />
          <button className="button" disabled={busy || !data}>
            {busy ? 'Zapisuję…' : 'Zapisz link'}
          </button>
        </div>
      </label>
      {(problem || error) && (
        <p role="alert">{problem || 'Nie udało się wczytać ustawień.'}</p>
      )}
      <p className="admin-note" role="status">
        {done || 'Zostaw puste, aby ukryć link.'}
      </p>
    </form>
  );
}
function Dashboard({ signedOut }: { signedOut: () => void }) {
  const [version, setVersion] = useState(0);
  const [current, setCurrent] = useState<Entry | null>(null);
  const [saved, setSaved] = useState<Entry | null>(null);
  const [filter, setFilter] = useState('');
  const [problem, setProblem] = useState('');
  const { data: items, error } = useResource(getAdminCatalog, String(version));
  function choose(entry: Entry | null) {
    setCurrent(entry);
    setSaved(null);
    setProblem('');
    window.scrollTo(0, 0);
  }
  if (error) return <ErrorState />;
  if (!items) return <Loading />;
  if (current)
    return (
      <Editor
        initial={current}
        taken={items.map((c) => c.slug)}
        cancel={() => choose(null)}
        saved={(item) => {
          choose(null);
          setFilter('');
          setSaved(item);
          setVersion(version + 1);
        }}
      />
    );
  const filtered = items.filter((c) =>
    (c.name + ' ' + c.brand)
      .toLowerCase()
      .includes(filter.trim().toLowerCase()),
  );
  return (
    <>
      <div className="admin-top">
        <p className="eyebrow">
          <span className="small-square" /> PANEL ADMINISTRATORA
        </p>
        <button
          className="quiet"
          onClick={() =>
            logout()
              .then(signedOut)
              .catch((e) => setProblem(message(e)))
          }
        >
          Wyloguj się
        </button>
      </div>
      <div className="admin-heading">
        <h1>Twoja kolekcja</h1>
        <button
          className="button"
          onClick={() => choose({ ...blankCamera(), revision: 0 })}
        >
          <Icon name="plus" /> Dodaj aparat
        </button>
      </div>
      {problem && <p role="alert">{problem}</p>}
      {saved && (
        <p className="saved" role="status">
          Zapisano „{saved.name}”.{' '}
          <a href={'/aparaty/' + saved.slug}>Zobacz wpis ↗</a>
        </p>
      )}
      <Settings />
      <div className="admin-tools">
        <span>{cameraCount(items.length)}</span>
        <input
          type="search"
          aria-label="Wyszukaj w kolekcji"
          placeholder="Szukaj aparatu…"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        />
      </div>
      <ul className="entries">
        {filtered.map((item) => {
          const pic = item.photos.find((p) => p.kind === 'camera');
          return (
            <li key={item.id}>
              <div className="entry-image">
                {pic ? (
                  <img alt="" src={pic.thumb_url} />
                ) : (
                  <Icon name="camera" />
                )}
              </div>
              <div className="entry-info">
                <a href={'/aparaty/' + item.slug}>{item.name}</a>
                <p>
                  {item.year_introduced ?? 'Rok nieznany'} · {item.country}
                </p>
                {pic && <Credit photo={pic} />}
              </div>
              <button
                className="quiet"
                aria-label={'Edytuj ' + item.name}
                onClick={() => choose(item)}
              >
                <Icon name="edit" size={17} />
                <span>Edytuj</span>
              </button>
            </li>
          );
        })}
      </ul>
      {!filtered.length && (
        <p className="admin-note">Brak pasujących aparatów.</p>
      )}
    </>
  );
}

function Editor({
  initial,
  taken,
  cancel,
  saved,
}: {
  initial: Entry;
  taken: string[];
  cancel: () => void;
  saved: (value: Entry) => void;
}) {
  const [item, setItem] = useState<CameraDetail>(initial);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [expired, setExpired] = useState(false);
  const editing = initial.revision > 0;
  const dirty = useRef(false);
  const files = useRef(new Map<string, Pair>());
  const urls = useRef(new Set<string>());
  const picker = useRef<HTMLInputElement>(null);
  const cover = item.photos.find((p) => p.kind === 'camera');
  useEffect(() => {
    const blobs = urls.current;
    const warn = (e: BeforeUnloadEvent) => {
      if (dirty.current) {
        e.preventDefault();
        e.returnValue = true;
      }
    };
    const click = (e: MouseEvent) => {
      if (
        !dirty.current ||
        !(e.target as Element).closest('a:not([target])') ||
        e.ctrlKey ||
        e.metaKey ||
        e.shiftKey
      )
        return;
      if (!window.confirm('Opuścić edytor i odrzucić niezapisane zmiany?'))
        e.preventDefault();
    };
    window.addEventListener('beforeunload', warn);
    document.addEventListener('click', click, true);
    return () => {
      window.removeEventListener('beforeunload', warn);
      document.removeEventListener('click', click, true);
      blobs.forEach((u) => URL.revokeObjectURL(u));
    };
  }, []);
  function update(patch: Partial<CameraDetail>) {
    dirty.current = true;
    setItem((c) => ({ ...c, ...patch }));
  }
  function editPic(id: string, patch: Partial<Photo>) {
    update({
      photos: item.photos.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    });
  }
  function removePic(p: Photo) {
    if (files.current.delete(p.id)) {
      URL.revokeObjectURL(p.thumb_url);
      urls.current.delete(p.thumb_url);
    }
    update({ photos: item.photos.filter((pic) => pic.id !== p.id) });
  }
  async function addPhotos(list: File[]) {
    if (!list.length || busy) return;
    if (item.photos.length + list.length > 6) {
      setError('W galerii może być maksymalnie 6 zdjęć.');
      return;
    }
    setError('');
    const next = [...item.photos];
    try {
      for (const [i, file] of list.entries()) {
        setBusy('Przygotowuję zdjęcie ' + (i + 1) + ' z ' + list.length + '…');
        const { photo, pair } = await preparePhoto(file, item.id, item.name);
        files.current.set(photo.id, pair);
        urls.current.add(photo.thumb_url);
        next.push(photo);
      }
    } catch (e) {
      setError(message(e));
    } finally {
      update({ photos: next });
      setBusy('');
    }
  }
  async function save(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy('Zapisuję wpis…');
    setError('');
    try {
      const result = await publish(
        // Adres istniejącego wpisu jest stały, żeby wcześniejsze linki działały.
        editing ? item : { ...item, slug: uniqueSlug(item.name, taken) },
        initial.revision,
        files.current,
      );
      dirty.current = false;
      saved(result);
    } catch (e) {
      if (message(e) === 'Zaloguj się do panelu.') setExpired(true);
      else setError(message(e));
    } finally {
      setBusy('');
    }
  }
  const back = () => {
    if (!dirty.current || window.confirm('Odrzucić niezapisane zmiany?'))
      cancel();
  };
  return (
    <>
      <div className="admin-top">
        <button className="quiet" onClick={back} disabled={!!busy}>
          ← Wróć do listy
        </button>
        <p className="eyebrow">PANEL ADMINISTRATORA</p>
      </div>
      <div className="admin-heading">
        <h1>{editing ? 'Edytuj aparat' : 'Nowy aparat'}</h1>
      </div>
      {expired && (
        <div role="alert">
          <p>Sesja wygasła. Zaloguj się ponownie, a następnie zapisz wpis.</p>
          <SignIn onLogin={() => setExpired(false)} />
        </div>
      )}
      <form className="editor" onSubmit={save} hidden={expired}>
        <fieldset disabled={!!busy}>
          <section className="edit-group">
            <h2>
              <span>01</span> Informacje o aparacie
            </h2>
            <label>
              Tytuł wpisu
              <input
                required
                maxLength={120}
                value={item.name}
                placeholder="np. Olympus OM-1"
                onChange={(e) => update({ name: e.target.value })}
              />
            </label>
            <div className="field-pair">
              <label>
                Marka
                <input
                  required
                  maxLength={120}
                  value={item.brand}
                  placeholder="np. Olympus"
                  onChange={(e) => update({ brand: e.target.value })}
                />
              </label>
              <label>
                Kraj produkcji
                <input
                  required
                  maxLength={120}
                  value={item.country}
                  placeholder="np. Japonia"
                  onChange={(e) => update({ country: e.target.value })}
                />
              </label>
            </div>
            <div className="field-pair">
              <label>
                Rok premiery
                <input
                  type="number"
                  placeholder="Opcjonalnie"
                  min={1800}
                  max={new Date().getFullYear() + 1}
                  value={item.year_introduced ?? ''}
                  onChange={(e) =>
                    update({ year_introduced: Number(e.target.value) || null })
                  }
                />
              </label>
              <label>
                Typ aparatu
                <select
                  value={item.camera_type}
                  onChange={(e) =>
                    update({ camera_type: e.target.value as CameraType })
                  }
                >
                  {Object.entries(cameraTypeLabels).map(([v, l]) => (
                    <option key={v} value={v}>
                      {l}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </section>
          <section className="edit-group">
            <h2>
              <span>02</span> Treść wpisu
            </h2>
            <label>
              Krótki opis
              <textarea
                required
                maxLength={550}
                rows={3}
                value={item.summary}
                placeholder="Wprowadzenie widoczne w kolekcji"
                onChange={(e) => update({ summary: e.target.value })}
              />
            </label>
            <label>
              Historia aparatu
              <textarea
                required
                maxLength={40000}
                rows={10}
                value={item.description_md}
                placeholder="Napisz o konstrukcji, historii i tym, co wyróżnia ten aparat. Oddziel akapity pustą linią."
                onChange={(e) => update({ description_md: e.target.value })}
              />
            </label>
          </section>
          <section className="edit-group">
            <h2>
              <span>03</span> Zdjęcia <small>{item.photos.length}/6</small>
            </h2>
            <p className="admin-note">
              Dodaj swoje zdjęcia lub materiały z Wikimedia Commons na wolnej
              licencji. Podaj autora i wybierz licencję, na której udostępniasz
              zdjęcie.
            </p>
            {item.photos.map((p, i) => (
              <div className="edit-photo" key={p.id}>
                <div className="photo-tools">
                  <img src={p.thumb_url} alt={p.alt} />
                  {p.id === cover?.id ? (
                    <span className="eyebrow">OKŁADKA</span>
                  ) : p.kind === 'camera' ? (
                    <button
                      className="quiet"
                      type="button"
                      onClick={() =>
                        update({
                          photos: [
                            p,
                            ...item.photos.filter((x) => x.id !== p.id),
                          ],
                        })
                      }
                    >
                      Ustaw jako okładkę
                    </button>
                  ) : null}
                  <button
                    type="button"
                    className="quiet remove"
                    onClick={() => removePic(p)}
                    aria-label={'Usuń zdjęcie ' + (i + 1)}
                  >
                    <Icon name="close" size={15} /> Usuń
                  </button>
                </div>
                <label>
                  Rodzaj zdjęcia
                  <select
                    value={p.kind}
                    onChange={(e) =>
                      editPic(p.id, { kind: e.target.value as Photo['kind'] })
                    }
                  >
                    <option value="camera">Zdjęcie aparatu</option>
                    <option value="sample">Wykonane tym aparatem</option>
                  </select>
                </label>
                <div className="field-pair">
                  <label>
                    Autor zdjęcia
                    <input
                      required
                      maxLength={120}
                      placeholder="Imię lub pseudonim"
                      value={p.credit_author}
                      onChange={(e) =>
                        editPic(p.id, { credit_author: e.target.value })
                      }
                    />
                  </label>
                  <label>
                    Licencja
                    <select
                      required
                      value={p.credit_license}
                      onChange={(e) =>
                        editPic(p.id, {
                          credit_license: e.target.value,
                          license_url:
                            licenses[e.target.value as keyof typeof licenses] ??
                            null,
                        })
                      }
                    >
                      <option value="">Wybierz licencję</option>
                      {Object.keys(licenses).map((l) => (
                        <option key={l}>{l}</option>
                      ))}
                    </select>
                  </label>
                </div>
                <label>
                  Opis zdjęcia
                  <input
                    required
                    maxLength={250}
                    value={p.alt}
                    placeholder="Co widać na zdjęciu?"
                    onChange={(e) => editPic(p.id, { alt: e.target.value })}
                  />
                </label>
                <label>
                  Link do źródła
                  <input
                    type="url"
                    pattern="https?://.+"
                    maxLength={2048}
                    placeholder="Przy własnym zdjęciu pozostaw puste"
                    value={p.credit_url ?? ''}
                    onChange={(e) =>
                      editPic(p.id, { credit_url: e.target.value || null })
                    }
                  />
                </label>
              </div>
            ))}
            {item.photos.length < 6 && (
              <>
                <input
                  ref={picker}
                  hidden
                  multiple
                  aria-label="Pliki zdjęć"
                  type="file"
                  accept="image/png,image/webp,image/jpeg"
                  onChange={(e) => {
                    const list = Array.from(e.target.files ?? []);
                    e.target.value = '';
                    void addPhotos(list);
                  }}
                />
                <button
                  type="button"
                  className="drop-photo"
                  onClick={() => picker.current?.click()}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    void addPhotos([...e.dataTransfer.files]);
                  }}
                >
                  <Icon name="upload" size={25} />
                  <strong>Dodaj zdjęcia</strong>
                  <span>JPG, PNG lub WebP · do 25 MB na plik</span>
                </button>
              </>
            )}
          </section>
        </fieldset>
        <aside className="edit-side">
          <p className="eyebrow">
            <span className="small-square" /> PODGLĄD W KOLEKCJI
          </p>
          <div className="live-card">
            <div className="live-photo">
              {cover ? (
                <img alt={cover.alt} src={cover.thumb_url} />
              ) : (
                <>
                  <Icon name="camera" size={45} />
                  <span>Miejsce na okładkę</span>
                </>
              )}
              {item.year_introduced && (
                <span className="year-badge">{item.year_introduced}</span>
              )}
            </div>
            {cover?.credit_author && (
              <Credit
                photo={{
                  ...cover,
                  credit_url: cover.credit_url?.match(/^https?:\/\//i)
                    ? cover.credit_url
                    : null,
                }}
              />
            )}
            <div className="live-copy">
              <p className="eyebrow">{cameraTypeLabels[item.camera_type]}</p>
              <h2>{item.name || 'Tytuł wpisu'}</h2>
              <p>{item.summary || 'Tutaj pojawi się krótki opis aparatu.'}</p>
              <div className="card-bottom">
                <span>{item.brand || 'Marka'}</span>
                <span>{item.country || 'Kraj'}</span>
              </div>
            </div>
          </div>
          <div className="publish-bar">
            {error && <p role="alert">{error}</p>}
            <button type="submit" className="button" disabled={!!busy}>
              {busy || (editing ? 'Zapisz zmiany' : 'Opublikuj aparat')}
              <Icon />
            </button>
            <p className="admin-note" role="status">
              {busy || 'Po zapisaniu wpis będzie widoczny dla wszystkich.'}
            </p>
          </div>
        </aside>
      </form>
    </>
  );
}
