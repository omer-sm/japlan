import { renderToString, type RenderToStringOptions } from '@builder.io/qwik/server';
import Root from './root';
export function render(opts: RenderToStringOptions) {
  return renderToString(<Root />, {
    ...opts, base: '/japlan/build/', containerAttributes: { lang: 'he', dir: 'rtl' },
    // Map libraries are loaded only when the map is requested, not speculatively.
    prefetchStrategy: null,
  });
}

import Offline from './offline';
export function renderOffline() {
  return renderToString(<Offline />, {containerAttributes:{lang:'he',dir:'rtl'},qwikLoader:{include:'never'},prefetchStrategy:null});
}
