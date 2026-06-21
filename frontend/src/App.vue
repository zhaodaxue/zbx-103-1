<template>
  <div class="app">
    <header class="app-header">
      <h1 class="app-title" @click="$router.push('/')">🏠 社区食堂 · 剩餐打包</h1>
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
export default { name: 'App' };
</script>

<style>
* { margin: 0; padding: 0; box-sizing: border-box; }
body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', sans-serif; background: #f5f5f5; color: #333; }
.app { max-width: 800px; margin: 0 auto; padding: 0 16px; }
.app-header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); margin: 0 -16px; padding: 20px 24px; color: #fff; }
.app-title { font-size: 20px; font-weight: 700; cursor: pointer; }
.app-nav { display: flex; gap: 8px; margin-top: 12px; }
.nav-link { color: rgba(255,255,255,0.75); text-decoration: none; padding: 6px 14px; border-radius: 20px; font-size: 14px; transition: all .2s; }
.nav-link:hover, .nav-link.router-link-exact-active { background: rgba(255,255,255,0.2); color: #fff; }
.app-main { padding: 20px 0 40px; }
</style>
