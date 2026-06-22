<template>
  <div class="page">
    <section class="card" v-if="store.state.loading">
      <p class="loading">加载中...</p>
    </section>
    <template v-else>
      <section class="card">
        <h2>📊 当日汇总 · {{ store.state.date }}</h2>
        <div v-if="store.state.isDayEnded" class="day-ended-banner">
          <p>🌙 当日运营已结束，数据只读</p>
        </div>
        <div v-if="store.state.menu" class="summary-grid">
          <div class="summary-item">
            <span class="summary-value">{{ store.state.menu.total_portions }}</span>
            <span class="summary-label">总份数</span>
          </div>
          <div class="summary-item highlight-registered">
            <span class="summary-value">{{ summary.registered_portions }}</span>
            <span class="summary-label">已登记（{{ summary.registered_count }}人）</span>
          </div>
          <div class="summary-item highlight-confirmed">
            <span class="summary-value">{{ summary.confirmed_portions }}</span>
            <span class="summary-label">已领取（{{ summary.confirmed_count }}人）</span>
          </div>
          <div class="summary-item highlight-remaining">
            <span class="summary-value">{{ store.state.menu.available_portions }}</span>
            <span class="summary-label">可登记</span>
          </div>
        </div>
        <p v-else class="no-data">当日暂无菜单数据</p>
      </section>

      <section class="card">
        <h2>📋 领取明细</h2>
        <div v-if="store.state.registrations.length === 0" class="empty">暂无登记记录</div>
        <div v-else class="detail-list">
          <div v-for="r in store.state.registrations" :key="r.id" :class="['detail-item', r.status]">
            <div class="detail-left">
              <span class="detail-name">{{ r.name }}</span>
              <span class="detail-phone">尾号{{ r.phone_last4 }}</span>
            </div>
            <div class="detail-right">
              <span class="detail-portions">{{ r.portions }}份</span>
              <span :class="['detail-status', r.status]">{{ r.status === 'confirmed' ? '已领取' : '待领取' }}</span>
            </div>
          </div>
        </div>
      </section>
    </template>
  </div>
</template>

<script>
import { inject, computed } from 'vue';
import { storeKey } from '../store.js';

export default {
  name: 'SummaryPage',
  setup() {
    const store = inject(storeKey);

    const summary = computed(() => {
      const regs = store.state.registrations;
      let registered_portions = 0;
      let confirmed_portions = 0;
      let registered_count = 0;
      let confirmed_count = 0;
      for (const r of regs) {
        if (r.status === 'confirmed') {
          confirmed_portions += r.portions;
          confirmed_count++;
        } else {
          registered_portions += r.portions;
          registered_count++;
        }
      }
      return { registered_portions, confirmed_portions, registered_count, confirmed_count };
    });

    return { store, summary };
  }
};
</script>

<style scoped>
.card { background: #fff; border-radius: 12px; padding: 20px; margin-bottom: 16px; box-shadow: 0 1px 4px rgba(0,0,0,0.06); }
.card h2 { font-size: 16px; margin-bottom: 16px; }
.summary-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; }
.summary-item { text-align: center; padding: 16px 8px; border-radius: 10px; background: #fafafa; }
.summary-value { display: block; font-size: 28px; font-weight: 700; }
.summary-label { display: block; font-size: 12px; color: #888; margin-top: 4px; }
.highlight-registered { background: #fff8e1; }
.highlight-registered .summary-value { color: #f57c00; }
.highlight-confirmed { background: #e8f5e9; }
.highlight-confirmed .summary-value { color: #2e7d32; }
.highlight-remaining { background: #fce4ec; }
.highlight-remaining .summary-value { color: #c62828; }
.no-data, .empty, .loading { text-align: center; color: #999; padding: 20px; }
.detail-list { display: flex; flex-direction: column; gap: 6px; }
.detail-item { display: flex; justify-content: space-between; align-items: center; padding: 10px 14px; border-radius: 8px; background: #fafafa; }
.detail-item.confirmed { opacity: .65; }
.detail-left, .detail-right { display: flex; gap: 10px; align-items: center; }
.detail-name { font-weight: 600; }
.detail-phone { color: #888; font-size: 13px; }
.detail-portions { font-size: 13px; background: #f0f0f0; padding: 2px 8px; border-radius: 10px; }
.detail-status { font-size: 13px; font-weight: 600; }
.detail-status.registered { color: #f57c00; }
.detail-status.confirmed { color: #2e7d32; }
.day-ended-banner { background: #f8f9fa; border-radius: 8px; padding: 12px; margin-bottom: 16px; text-align: center; }
.day-ended-banner p { color: #6c757d; font-weight: 500; }
@media (max-width: 600px) { .summary-grid { grid-template-columns: repeat(2, 1fr); } }
</style>
