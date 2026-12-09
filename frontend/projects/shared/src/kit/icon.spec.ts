import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Icon } from './icon';

@Component({ imports: [Icon], template: `<app-icon name="delete" /><app-icon name="edit" label="Edit" />` })
class Host {}

describe('Icon', () => {
  it('renders an SVG, hidden from assistive technology unless it is labelled', async () => {
    const f = TestBed.createComponent(Host);
    f.detectChanges();
    await f.whenStable();
    const [plain, labelled] = f.nativeElement.querySelectorAll('app-icon') as NodeListOf<HTMLElement>;
    expect(plain.querySelector('svg')).not.toBeNull();
    expect(plain.getAttribute('aria-hidden')).toBe('true');
    expect(plain.getAttribute('role')).toBeNull();
    expect(labelled.getAttribute('aria-hidden')).toBeNull();
    expect(labelled.getAttribute('role')).toBe('img');
    expect(labelled.getAttribute('aria-label')).toBe('Edit');
  });
});
