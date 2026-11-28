import { Route } from '@angular/router';
import { routes } from './app.routes';

describe('application routes', () => {
  it('redirects the root route to the overview page', () => {
    const appRoute = routes.find((route) => route.path === '' && route.children);
    expect(appRoute?.children?.find((route) => route.path === '')).toMatchObject({
      redirectTo: 'overview',
      pathMatch: 'full',
    });
  });

  it('defines the track detail and chart routes', () => {
    const children = routes.find((route) => route.path === '' && route.children)?.children ?? [];
    expect(children.find((route) => route.path === 'tracks/:uid')?.title)
      .toBe('Track Detail – Mariah Carey Streams');
    const charts = children.find((route) => route.path === 'charts')?.children ?? [];
    expect(charts.map((route) => route.path)).toEqual(['', 'songs', 'artists']);
  });

  it('resolves every lazily loaded page component', async () => {
    const loaders: NonNullable<Route['loadComponent']>[] = [];
    const collectLoaders = (route: Route): void => {
      if (route.loadComponent) loaders.push(route.loadComponent);
      route.children?.forEach(collectLoaders);
    };
    routes.forEach(collectLoaders);

    const components = await Promise.all(loaders.map((load) => load()));

    expect(components).toHaveLength(loaders.length);
    expect(components.every(Boolean)).toBe(true);
  }, 20_000);
});
