import { TestBed } from '@angular/core/testing';
import { THEME_KEY, Theme } from './theme';

/** A matchMedia stub whose answer the test can change, firing the listeners like a browser would. */
function stubMedia(dark: boolean) {
  const listeners: ((e: { matches: boolean }) => void)[] = [];
  const mq = { matches: dark, addEventListener: (_: string, fn: (e: { matches: boolean }) => void) => listeners.push(fn) };
  vi.stubGlobal('matchMedia', () => mq);
  return (next: boolean) => {
    mq.matches = next;
    listeners.forEach((fn) => fn({ matches: next }));
  };
}

describe('Theme', () => {
  beforeEach(() => {
    localStorage.removeItem(THEME_KEY);
    document.documentElement.removeAttribute('data-theme');
  });
  afterEach(() => vi.unstubAllGlobals());

  it('follows the system, live, while nothing is chosen, and leaves data-theme unset', () => {
    const flip = stubMedia(false);
    const t = TestBed.inject(Theme);
    expect(t.mode()).toBe('light');
    flip(true);
    expect(t.mode()).toBe('dark');
    expect(document.documentElement.hasAttribute('data-theme')).toBe(false);
  });

  it('keeps a choice, which a new instance reads back and the system no longer overrides', () => {
    const flip = stubMedia(false);
    TestBed.inject(Theme).toggle();
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    expect(localStorage.getItem(THEME_KEY)).toBe('dark');

    TestBed.resetTestingModule();
    document.documentElement.removeAttribute('data-theme');
    const again = TestBed.inject(Theme);
    expect(again.choice()).toBe('dark');
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    flip(false);
    expect(again.mode()).toBe('dark');
  });

  it("forgets the pick on 'system': storage cleared, data-theme unset, the system followed again", () => {
    const flip = stubMedia(false);
    const t = TestBed.inject(Theme);
    t.set('dark');
    expect(t.picked()).toBe('dark');
    expect(localStorage.getItem(THEME_KEY)).toBe('dark');
    t.set('system');
    expect(t.picked()).toBe('system');
    expect(localStorage.getItem(THEME_KEY)).toBeNull();
    expect(document.documentElement.hasAttribute('data-theme')).toBe(false);
    expect(t.mode()).toBe('light');
    flip(true);
    expect(t.mode()).toBe('dark');
  });
});
