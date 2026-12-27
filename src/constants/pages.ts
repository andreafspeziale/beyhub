export const comparePage = {
  path: '/compare',
  label: 'Compare',
  title: 'Compare Beyblade X Combos in 3D | BeyHub',
  description:
    'Compare two Beyblade X combos side by side in 3D. Check Attack, Defense and Stamina, inspect each part and see estimated win rates.',
};

export const composePage = {
  path: '/compose',
  label: 'Compose',
  title: 'Beyblade X Combo Builder in 3D | BeyHub',
  description:
    'Build a Beyblade X combo from your collection. Choose a strategy, see which Blade, Ratchet and Bit work best together, and inspect the result in 3D.',
};

export const pages = [comparePage, composePage];

export function pageMetadata(pathname: string) {
  const path = pathname.replace(/\/+$/, '').toLowerCase() || comparePage.path;
  const page = pages.find((entry) => entry.path === path);
  return {
    title: page?.title ?? 'Page not found | BeyHub',
    description: page?.description ?? 'This page does not exist. Try Compare or Compose.',
    url: `https://beyhub.vercel.app${page?.path ?? '/404'}`,
    robots: page ? 'index, follow' : 'noindex',
  };
}
