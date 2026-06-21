import { createApp } from 'vue';
import { createRouter, createWebHistory } from 'vue-router';
import App from './App.vue';
import ResidentPage from './views/ResidentPage.vue';
import AdminPage from './views/AdminPage.vue';
import SummaryPage from './views/SummaryPage.vue';

const routes = [
  { path: '/', component: ResidentPage },
  { path: '/admin', component: AdminPage },
  { path: '/summary', component: SummaryPage }
];

const router = createRouter({
  history: createWebHistory(),
  routes
});

createApp(App).use(router).mount('#app');
