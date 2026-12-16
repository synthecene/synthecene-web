import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    title: 'Synthecene',
    data: { description: 'AI accelerating good for the planet.' },
    loadComponent: () => import('./pages/home/home').then((m) => m.Home),
  },
  {
    path: 'about',
    title: 'About',
    data: { description: 'What Synthecene is for, and the company behind it.' },
    loadComponent: () => import('./pages/about/about').then((m) => m.About),
  },
  {
    path: 'products',
    title: 'Products',
    data: { description: 'synth, synthdeck and Synthecene services. Join the waitlist.' },
    loadComponent: () => import('./pages/products/products').then((m) => m.Products),
  },
  {
    path: 'products/synthdeck',
    title: 'synthdeck',
    data: { description: 'synthdeck: a human-centered portal for working with your agent swarms.' },
    loadComponent: () => import('./pages/synthdeck/synthdeck').then((m) => m.Synthdeck),
  },
  {
    path: 'contact',
    title: 'Contact',
    data: { description: 'Contact Synthecene: info@synthecene.ai.' },
    loadComponent: () => import('./pages/contact/contact').then((m) => m.Contact),
  },
  {
    path: '**',
    title: 'Page not found',
    data: { description: 'This page does not exist.' },
    loadComponent: () => import('./pages/not-found/not-found').then((m) => m.NotFound),
  },
];
