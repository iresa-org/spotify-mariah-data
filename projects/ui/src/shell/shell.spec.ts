import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { vi } from 'vitest';

import { Shell } from './shell';

describe('Shell', () => {
  let component: Shell;
  let fixture: ComponentFixture<Shell>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Shell],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(Shell);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('closes the mobile menu and toggles navigation state', () => {
    component.toggleMobileMenu();
    expect(component.mobileMenuOpen()).toBe(true);

    component.toggleSidenav();

    expect(component.sidenavMinimized()).toBe(true);
    expect(component.mobileMenuOpen()).toBe(false);
  });

  it('resolves the selected mobile route to its navigation label', () => {
    component.selectedMobileMenuRoute.set('ytd/albums');

    expect(component.selectedMobileMenuLabel()).toBe('Albums');
  });

  it('toggles mobile submenus and only closes them while the sidenav is minimized', () => {
    component.toggleSubmenu('charts');
    expect(component.openMobileSubmenu()?.route).toBe('charts');

    component.closeMinimizedSubmenu();
    expect(component.openMobileSubmenuRoute()).toBe('charts');

    component.sidenavMinimized.set(true);
    component.closeMinimizedSubmenu();
    expect(component.openMobileSubmenuRoute()).toBeNull();

    component.toggleSubmenu('charts');
    expect(component.openMobileSubmenuRoute()).toBe('charts');
    component.toggleSubmenu('charts');
    expect(component.openMobileSubmenu()).toBeUndefined();
  });

  it('navigates to menu routes and falls back when no selected label matches', () => {
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

    component.navigateToMenuParent('charts');
    expect(navigate).toHaveBeenCalledWith(['charts']);

    component.mobileMenuOpen.set(true);
    component.navigateFromMobileMenu('ytd/tracks');
    expect(navigate).toHaveBeenCalledWith(['ytd', 'tracks']);
    expect(component.mobileMenuOpen()).toBe(false);
    expect(component.selectedMobileMenuLabel()).toBe('Tracks');

    component.selectedMobileMenuRoute.set('unknown');
    expect(component.selectedMobileMenuLabel()).toBe('Choose a section');
  });
});
