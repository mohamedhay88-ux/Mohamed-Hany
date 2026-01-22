import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'home',
    pathMatch: 'full'
  },
  {
    path: 'home',
    loadComponent: () => import('./pages/home/home.component').then(m => m.HomeComponent)
  },
  {
    path: 'quran',
    loadComponent: () => import('./pages/quran/quran.component').then(m => m.QuranComponent)
  },
  {
    path: 'ramadan',
    loadComponent: () => import('./pages/ramadan/ramadan.component').then(m => m.RamadanComponent)
  },
  {
    path: 'researcher',
    loadComponent: () => import('./pages/researcher/researcher.component').then(m => m.ResearcherComponent)
  },
  {
    path: 'more',
    loadComponent: () => import('./pages/more/more.component').then(m => m.MoreComponent)
  }
];