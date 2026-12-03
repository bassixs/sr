import { StrictMode } from 'react';
import { renderToString } from 'react-dom/server';
import App from './App';
import { getMoscowDateKey } from './schedule';
import {
  getBreadcrumbJsonLd,
  getOrganizationJsonLd,
  getRouteMeta,
  getWebPageJsonLd,
  getWebsiteJsonLd,
  PRERENDER_ROUTES,
} from './seo';

export { PRERENDER_ROUTES, getMoscowDateKey };

export function renderRoute(path: string, buildDateKey: string) {
  const html = renderToString(
    <StrictMode>
      <App initialPath={path} initialDateKey={buildDateKey} />
    </StrictMode>,
  );

  return {
    html,
    meta: getRouteMeta(path),
    organizationJsonLd: getOrganizationJsonLd(),
    websiteJsonLd: getWebsiteJsonLd(),
    webPageJsonLd: getWebPageJsonLd(path),
    breadcrumbJsonLd: getBreadcrumbJsonLd(path),
  };
}
