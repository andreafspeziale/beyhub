import { always, eventually, next } from '@antithesishq/bombadil';
import { isAction } from '@antithesishq/bombadil/actions';
import { actions, extract, getFingerprint, weighted } from '@antithesishq/bombadil/browser';
import { defaultActions } from '@antithesishq/bombadil/browser/defaults';
import { clicks } from '@antithesishq/bombadil/browser/defaults/actions';

export * from '@antithesishq/bombadil/browser/defaults/properties';

// Read the rendered page, not React state or a second copy of the scoring rules.
const ui = extract(({ document }) => {
  const all = (selector: string) => Array.from(document.querySelectorAll(selector));
  const labels = all('main span').map((el) => el.textContent ?? '');
  const results = all('main h3').filter((el) => el.textContent === 'Best Composition');
  const root = document.documentElement;
  const nextTheme = root.classList.contains('dark') ? 'light' : 'dark';
  return {
    page: document.querySelector('nav [aria-current="page"]')?.getAttribute('href') ?? '',
    error: !!document.querySelector('[role="alert"]'),
    fitsViewport: root.scrollWidth <= root.clientWidth,
    themeMatches: !!document.querySelector(
      `header button[aria-label="Switch to ${nextTheme} theme"]`,
    ),
    canSearch: !!document.querySelector('main button[aria-keyshortcuts][aria-expanded="false"]'),
    selected: all('main button[aria-label^="Remove "]').map(
      (el) => el.ariaLabel?.slice('Remove '.length) ?? '',
    ),
    options: all('[role="dialog"][data-state="open"] [role="option"]').map((el) => el.textContent),
    rates: labels.filter((label) => label.endsWith('%')),
    results: results.length,
    sources: labels.filter((label) => label.startsWith('from ')).map((label) => label.slice(5)),
    strategy: document.querySelector('[role="tab"][aria-selected="true"]')?.ariaLabel ?? '',
    resultStrategy: results[0]?.nextElementSibling?.textContent ?? '',
  };
});

export const catalogueLoads = eventually(() => ui.current.canSearch).within(10, 'seconds');
export const noErrorPage = always(() => !ui.current.error);
export const noHorizontalScroll = always(() => ui.current.fitsViewport);
// React applies the theme class in an effect, after the button label changes.
export const themeFollowsToggle = always(() =>
  eventually(() => !ui.current.page || ui.current.themeMatches).within(1, 'seconds'),
);

export const noDuplicates = always(() => {
  const { selected, options } = ui.current;
  return (
    new Set(selected).size === selected.length && selected.every((name) => !options.includes(name))
  );
});

export const selectionsStayOnTheirPage = always(() => {
  const { page } = ui.current;
  return next(() => page === ui.current.page || ui.current.selected.length === 0);
});

export const validComparison = always(() => {
  const { page, selected, rates } = ui.current;
  if (page !== '/compare') {
    return true;
  }
  if (selected.length < 2) {
    return rates.length === 0;
  }
  const values = rates.map((rate) => Number(rate.slice(0, -1)));
  return (
    selected.length === 2 &&
    values.length === 2 &&
    values.every((p) => p >= 0 && p <= 100) &&
    values[0] + values[1] === 100
  );
});

export const validComposition = always(() => {
  const { page, selected, results, sources, strategy, resultStrategy } = ui.current;
  if (page !== '/compose') {
    return true;
  }
  if (selected.length < 2) {
    return results === 0 && sources.length === 0;
  }
  return (
    results === 1 &&
    strategy !== '' &&
    resultStrategy === strategy &&
    sources.length === 3 &&
    sources.every((name) => selected.includes(name))
  );
});

// A desktop Remove button is transparent until its card is hovered. Default clicks skip it.
const hiddenButtons = extract(({ document, window }) => {
  const buttons = document.querySelectorAll('button[aria-label^="Remove "]');
  return Array.from(buttons).flatMap((button) => {
    const { left, top, width, height } = button.getBoundingClientRect();
    const x = left + width / 2;
    const y = top + height / 2;
    if (
      window.getComputedStyle(button).opacity !== '0' ||
      !button.contains(document.elementFromPoint(x, y))
    ) {
      return [];
    }
    return [{ fingerprint: getFingerprint(button), point: { x, y } }];
  });
});

const hover = actions(() => hiddenButtons.current.map((target) => ({ Hover: target })));
const search = actions(() =>
  ui.current.canSearch ? [{ PressKey: { ctrl: true, code: 75 } }] : [],
);
const choose = clicks.filter((a) => isAction(a, 'Click') && a.Click.fingerprint.role === 'option');
const remove = clicks.filter(
  (a) => isAction(a, 'Click') && !!a.Click.fingerprint.accessibleName?.startsWith('Remove '),
);
const strategy = clicks.filter((a) => isAction(a, 'Click') && a.Click.fingerprint.role === 'tab');

export const interactions = weighted([
  [5, defaultActions],
  [5, search],
  [14, choose],
  [4, hover],
  [12, remove],
  [2, strategy],
]);
