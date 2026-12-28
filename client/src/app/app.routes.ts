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
    path: 'oggi/viaggi',
    title: 'Viaggi · report',
    loadComponent: () => import('./components/views/trips/trips.component').then(m => m.TripsComponent),
  },
  {
    path: 'oggi/casa',
    title: 'Casa · report',
    loadComponent: () => import('./components/views/house/house.component').then(m => m.HouseComponent),
  },
  {
    path: 'oggi/cena',
    title: 'Cena · report',
    loadComponent: () => import('./components/views/kitchen/kitchen.component').then(m => m.KitchenComponent),
  },
  {
    path: 'agenda',
    title: 'Agenda · report',
    loadComponent: () => import('./components/views/agenda/agenda.component').then(m => m.AgendaComponent),
  },
  {
    path: 'notizie',
    title: 'Notizie · report',
    loadComponent: () => import('./components/views/news/news.component').then(m => m.NewsComponent),
  },
  { path: '**', redirectTo: 'oggi' },
];
