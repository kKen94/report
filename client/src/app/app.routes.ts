import type { Routes } from '@angular/router';

/**
 * The pages, each loaded the first time it opens. The paths are in Italian, like everything the person reads; any other
 * path, the bare address included, opens Oggi.
 */
export const APP_ROUTES: Routes = [
  {
    path: 'oggi',
    title: 'Oggi · report',
    loadComponent: () => import('./components/views/today/today.component').then(m => m.TodayComponent),
  },
  {
    path: 'agenda',
    title: 'Agenda · report',
    loadComponent: () => import('./components/views/agenda/agenda.component').then(m => m.AgendaComponent),
  },
  { path: '**', redirectTo: 'oggi' },
];
