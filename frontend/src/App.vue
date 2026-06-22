<template>
  <div class="app">
    <header class="app-header">
      <div class="header-top">
        <h1 class="app-title" @click="$router.push('/')">🏠 社区食堂 · 剩餐打包</h1>
        <div class="header-badge" v-if="store.state.menu">
          <span class="badge-dot" :class="{ open: !store.state.isDayEnded && store.state.inTimeSlot, closed: store.state.isDayEnded }"></span>
          <span class="badge-text">
            可登记 <strong>{{ store.state.menu.available_portions }}</strong> 份
          </span>
        </div>
      </div>
      <nav class="app-nav">
        <router-link to="/" class="nav-link">居民领取</router-link>
        <router-link to="/admin" class="nav-link">食堂管理</router-link>
        <router-link to="/summary" class="nav-link">当日汇总</router-link>
      </nav>
    </header>
    <main class="app-main">
      <router-view />
    </main>
  </div>
</template>

<script>
import { inject } from 'vue';
import { storeKey } from './store.js';

export default {
  name: 'App',
  setup() {
    const store = inject(storeKey);
    return { store };
  }
};
</script>

<style>
* { margin: 0; padding: 0; box-sizing: border-box; }
body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', sans-serif; background: #f5f5f5; color: #333; }
.app { max-width: 800px; margin: 0 auto; padding: 0 16px; }
.app-header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); margin: 0 -16px; padding: 20px 24px; color: #fff; }
.header-top { display: flex; justify-content: space-between; align-items: center; }
.app-title { font-size: 20px; font-weight: 700; cursor: pointer; }
.header-badge { display: flex; align-items: center; gap: 8px; background: rgba(255,255,255,0.15); padding: 8px 14px; border-radius: 20px; backdrop-filter: blur(10px); }
.badge-dot { width: 8px; height: 8px; border-radius: 50%; }
.badge-dot.open { background: #2ecc71; box-shadow: 0 0 8px rgba(46,204,113,0.6); animation: pulse 2s infinite; }
.badge-dot.closed { background: #95a5a6; }
.badge-text { font-size: 13px; }
.badge-text strong { font-size: 16px; }
@keyframes pulse { 0%,100% { opacity: 1; } 50% { opacity: 0.5; } }
.app-nav { display: flex; gap: 8px; margin-top: 12px; }
.nav-link { color: rgba(255,255,255,0.75); text-decoration: none; padding: 6px 14px; border-radius: 20px; font-size: 14px; transition: all .2s; }
.nav-link:hover, .nav-link.router-link-exact-active { background: rgba(255,255,255,0.2); color: #fff; }
.app-main { padding: 20px 0 40px; }
</style>
