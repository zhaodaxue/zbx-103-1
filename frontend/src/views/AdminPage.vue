<template>
  <div class="page">
    <section class="card">
      <h2>🍽 菜单管理</h2>
      <div v-if="isDayEnded" class="day-ended-banner">
        <p>🌙 当日运营已结束，数据只读</p>
      </div>
      <form @submit.prevent="handleMenuSubmit" class="form">
        <div class="form-group">
          <label>当日菜单名称</label>
          <input v-model="menuForm.menu_name" type="text" placeholder="例：红烧肉+青菜+米饭" required :disabled="isDayEnded" />
        </div>
        <div class="form-group">
          <label>可打包总份数</label>
          <input v-model.number="menuForm.total_portions" type="number" min="1" placeholder="例：50" required :disabled="isDayEnded" />
        </div>
        <button type="submit" class="btn btn-primary" :disabled="submitting || isDayEnded">
          {{ isDayEnded ? '当日已结束' : (submitting ? '保存中...' : (menuExists ? '更新菜单' : '发布菜单')) }}
        </button>
      </form>
      <p v-if="menuMsg" :class="['message', menuMsgType]">{{ menuMsg }}</p>
    </section>

    <section class="card">
      <h2>📋 登记列表</h2>
      <div v-if="registrations.length === 0" class="empty">暂无登记记录</div>
      <div v-else class="reg-list">
        <div v-for="r in registrations" :key="r.id" :class="['reg-item', r.status]">
          <div class="reg-info">
            <span class="reg-name">{{ r.name }}</span>
            <span class="reg-phone">尾号{{ r.phone_last4 }}</span>
            <span class="reg-portions">{{ r.portions }}份</span>
          </div>
          <div class="reg-action">
            <span v-if="r.status === 'confirmed'" class="badge badge-confirmed">✅ 已领取</span>
            <span v-else-if="isDayEnded" class="badge badge-ended">已结束</span>
            <button v-else class="btn btn-sm btn-success" @click="handleConfirm(r.id)" :disabled="confirming === r.id">
              {{ confirming === r.id ? '确认中...' : '确认领取' }}
            </button>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

<script>
import { api } from '../api.js';

export default {
  name: 'AdminPage',
  data() {
    return {
      menuForm: { menu_name: '', total_portions: 1 },
      menuExists: false,
      submitting: false,
      confirming: null,
      registrations: [],
      menuMsg: '',
      menuMsgType: 'success',
      isDayEnded: false
    };
  },
  async mounted() {
    await this.loadData();
  },
  methods: {
    async loadData() {
      try {
        const today = await api.getToday();
        this.isDayEnded = today.isDayEnded || false;
        if (today.menu) {
          this.menuForm.menu_name = today.menu.menu_name;
          this.menuForm.total_portions = today.menu.total_portions;
          this.menuExists = true;
        }
        this.registrations = today.registrations || [];
      } catch (e) { /* ignore */ }
    },
    async handleMenuSubmit() {
      this.menuMsg = '';
      this.submitting = true;
      try {
        await api.updateMenu(this.menuForm);
        this.menuMsg = '✅ 菜单更新成功';
        this.menuMsgType = 'success';
        this.menuExists = true;
        await this.loadData();
      } catch (e) {
        this.menuMsg = '❌ ' + e.message;
        this.menuMsgType = 'error';
      } finally {
        this.submitting = false;
      }
    },
    async handleConfirm(id) {
      this.confirming = id;
      try {
        await api.confirm(id);
        await this.loadData();
      } catch (e) {
        alert(e.message);
      } finally {
        this.confirming = null;
      }
    }
  }
};
</script>

<style scoped>
.card { background: #fff; border-radius: 12px; padding: 20px; margin-bottom: 16px; box-shadow: 0 1px 4px rgba(0,0,0,0.06); }
.card h2 { font-size: 16px; margin-bottom: 14px; }
.form { display: flex; flex-direction: column; gap: 14px; }
.form-group { display: flex; flex-direction: column; gap: 4px; }
.form-group label { font-size: 13px; color: #666; font-weight: 500; }
.form-group input { padding: 10px 12px; border: 1px solid #ddd; border-radius: 8px; font-size: 15px; outline: none; transition: border-color .2s; }
.form-group input:focus { border-color: #667eea; }
.btn { padding: 12px; border: none; border-radius: 8px; font-size: 15px; font-weight: 600; cursor: pointer; transition: opacity .2s; }
.btn:disabled { opacity: .6; cursor: not-allowed; }
.btn-primary { background: linear-gradient(135deg, #667eea, #764ba2); color: #fff; }
.btn-sm { padding: 6px 14px; font-size: 13px; }
.btn-success { background: #27ae60; color: #fff; }
.message { margin-top: 12px; padding: 10px; border-radius: 8px; font-size: 14px; }
.message.success { background: #e8f8f0; color: #27ae60; }
.message.error { background: #fdecea; color: #e74c3c; }
.empty { text-align: center; color: #999; padding: 20px; }
.reg-list { display: flex; flex-direction: column; gap: 8px; }
.reg-item { display: flex; justify-content: space-between; align-items: center; padding: 10px 14px; border-radius: 8px; background: #fafafa; border-left: 3px solid #667eea; }
.reg-item.confirmed { border-left-color: #27ae60; opacity: .7; }
.reg-info { display: flex; gap: 12px; align-items: center; }
.reg-name { font-weight: 600; font-size: 15px; }
.reg-phone { color: #888; font-size: 13px; }
.reg-portions { background: #f0f0f0; border-radius: 10px; padding: 2px 8px; font-size: 12px; color: #555; }
.badge { font-size: 13px; }
.badge-confirmed { color: #27ae60; font-weight: 600; }
.badge-ended { color: #95a5a6; font-weight: 600; }
.day-ended-banner { background: #f8f9fa; border-radius: 8px; padding: 12px; margin-bottom: 16px; text-align: center; }
.day-ended-banner p { color: #6c757d; font-weight: 500; }
input:disabled { background: #f5f5f5; cursor: not-allowed; color: #999; }
</style>
