import { lazy, Suspense, StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Home } from './pages/Home';
import { Catalog } from './pages/Catalog';
import { Timeline } from './pages/Timeline';
import { Detail } from './pages/Detail';
import { getRandomCamera } from './data/repository';
import { Header, Footer, ErrorState, Loading, NotFound } from './ui';
import { useResource } from './hooks';
import './tokens.css';
import './style.css';
export function navigate(href: string, replace = false) {
  history[replace ? 'replaceState' : 'pushState']({}, '', href);
  window.dispatchEvent(new PopStateEvent('popstate'));
}
const Admin = lazy(() => import('./pages/Admin'));
function App() {
  const [location, setLocation] = useState(
    window.location.pathname + window.location.search,
  );
  useEffect(() => {
    const update = () =>
      setLocation(window.location.pathname + window.location.search);
    window.addEventListener('popstate', update);
    return () => window.removeEventListener('popstate', update);
  }, []);
  useEffect(() => {
    const handler = (event: MouseEvent) => {
      const anchor = (event.target as Element).closest('a');
      if (
        event.defaultPrevented ||
        !anchor ||
        anchor.target ||
        anchor.hasAttribute('download') ||
        event.button !== 0 ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        event.altKey
      )
        return;
      const url = new URL(anchor.href);
      if (url.origin !== window.location.origin || url.hash) return;
      event.preventDefault();
      navigate(url.pathname + url.search);
    };
    document.addEventListener('click', handler);
    return () => document.removeEventListener('click', handler);
  }, []);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.split('?')[0]]);
  const path = location.split('?')[0];
  let page =
    path === '/admin' || path === '/admin/' ? (
      <Suspense fallback={<Loading />}>
        <Admin />
      </Suspense>
    ) : path === '/' ? (
      <Home />
    ) : path === '/aparaty' ? (
      <Catalog query={location.split('?')[1] ?? ''} />
    ) : path === '/os-czasu' ? (
      <Timeline />
    ) : path === '/losowy' ? (
      <RandomRedirect />
    ) : path.startsWith('/aparaty/') && path.split('/').length === 3 ? (
      <Detail slug={decodeURIComponent(path.split('/')[2])} />
    ) : (
      <NotFound />
    );
  return (
    <>
      <a className="skip" href="#main">
        Przejdź do treści
      </a>
      <Header pathname={path} />
      <main id="main" tabIndex={-1}>
        {page}
      </main>
      <Footer />
    </>
  );
}
function RandomRedirect() {
  const { data: item, error, loading } = useResource(getRandomCamera, 'random');
  useEffect(() => {
    if (item) navigate(`/aparaty/${item.slug}`, true);
  }, [item]);
  return error ? <ErrorState /> : loading || item ? <Loading /> : <NotFound />;
}
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
