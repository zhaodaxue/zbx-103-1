<template>
  <div class="page">
    <section class="card" v-if="loading">
      <p class="loading">加载中...</p>
    </section>

    <template v-else>
      <section class="card info-card">
        <h2>📅 {{ todayInfo.date }}</h2>
        <div v-if="todayInfo.menu" class="menu-info">
          <p class="menu-name">{{ todayInfo.menu.menu_name }}</p>
          <p class="portions">可登记 <strong>{{ todayInfo.menu.available_portions }}</strong> 份 / 共 {{ todayInfo.menu.total_portions }} 份</p>
        </div>
        <p v-else class="no-menu">当日暂未开放登记</p>
        <div class="time-slots">
          <span class="slot-label">可领取时段：</span>
          <span v-for="s in todayInfo.timeSlots" :key="s.label" class="slot-tag">{{ s.label }}</span>
          <span v-if="todayInfo.isDayEnded" class="status-badge ended">● 当日已结束</span>
          <span v-else :class="['status-badge', todayInfo.inTimeSlot ? 'open' : 'closed']">
            {{ todayInfo.inTimeSlot ? '● 可登记' : '○ 非登记时段' }}
          </span>
        </div>
      </section>

      <section class="card" v-if="todayInfo.menu && !todayInfo.isDayEnded">
        <h2>📝 剩餐打包登记</h2>
        <div v-if="!todayInfo.inTimeSlot" class="out-of-slot-notice">
          <p>⏰ 当前不在可领取时段</p>
          <p class="notice-sub">请在 11:30-13:00 或 17:00-18:30 时段内提交登记</p>
        </div>
        <form @submit.prevent="handleSubmit" class="form" :class="{ disabled: !todayInfo.inTimeSlot }">
          <div class="form-group">
            <label>姓名</label>
            <input v-model="form.name" type="text" placeholder="请输入姓名" required :disabled="!todayInfo.inTimeSlot" />
          </div>
          <div class="form-group">
            <label>手机号后四位</label>
            <input v-model="form.phone_last4" type="text" maxlength="4" placeholder="4位数字" required pattern="\d{4}" :disabled="!todayInfo.inTimeSlot" />
          </div>
          <div class="form-group">
            <label>领取份数</label>
            <div class="radio-group">
              <label class="radio-label" :class="{ active: form.portions === 1, disabled: !todayInfo.inTimeSlot }">
                <input type="radio" v-model="form.portions" :value="1" :disabled="!todayInfo.inTimeSlot" /> 1 份
              </label>
              <label class="radio-label" :class="{ active: form.portions === 2, disabled: !todayInfo.inTimeSlot }">
                <input type="radio" v-model="form.portions" :value="2" :disabled="!todayInfo.inTimeSlot" /> 2 份
              </label>
            </div>
          </div>
          <button type="submit" class="btn btn-primary" :disabled="submitting || !todayInfo.inTimeSlot">
            {{ !todayInfo.inTimeSlot ? '非登记时段' : (submitting ? '提交中...' : '提交登记') }}
          </button>
        </form>
        <p v-if="message" :class="['message', messageType]">{{ message }}</p>
      </section>

      <section class="card day-ended-card" v-if="todayInfo.isDayEnded">
        <p class="day-ended-text">🌙 当日运营已结束，感谢您的参与！</p>
        <p class="day-ended-sub">请明日再来领取</p>
      </section>
    </template>
  </div>
</template>

<script>
import { api } from '../api.js';

export default {
  name: 'ResidentPage',
  data() {
    return {
      todayInfo: { date: '', menu: null, timeSlots: [], inTimeSlot: false, isDayEnded: false },
      form: { name: '', phone_last4: '', portions: 1 },
      submitting: false,
      loading: true,
      message: '',
      messageType: 'success'
    };
  },
  async mounted() {
    await this.loadToday();
  },
  methods: {
    async loadToday() {
      try {
        this.todayInfo = await api.getToday();
      } finally {
        this.loading = false;
      }
    },
    async handleSubmit() {
      this.message = '';
      this.submitting = true;
      try {
        await api.register(this.form);
        this.message = '✅ 登记成功！请在指定时段前往食堂领取';
        this.messageType = 'success';
        this.form = { name: '', phone_last4: '', portions: 1 };
        await this.loadToday();
      } catch (e) {
        this.message = '❌ ' + e.message;
        this.messageType = 'error';
      } finally {
        this.submitting = false;
      }
    }
  }
};
</script>

<style scoped>
.card { background: #fff; border-radius: 12px; padding: 20px; margin-bottom: 16px; box-shadow: 0 1px 4px rgba(0,0,0,0.06); }
.info-card h2 { font-size: 16px; margin-bottom: 12px; }
.menu-name { font-size: 18px; font-weight: 600; color: #333; }
.portions { margin-top: 6px; color: #666; font-size: 14px; }
.portions strong { color: #e74c3c; font-size: 18px; }
.no-menu { color: #999; }
.time-slots { margin-top: 12px; padding-top: 12px; border-top: 1px solid #f0f0f0; display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.slot-label { font-size: 13px; color: #888; }
.slot-tag { background: #f0f0f0; border-radius: 12px; padding: 3px 10px; font-size: 12px; color: #555; }
.status-badge { font-size: 13px; font-weight: 600; }
.status-badge.open { color: #27ae60; }
.status-badge.closed { color: #e74c3c; }
.status-badge.ended { color: #95a5a6; }
.day-ended-card { text-align: center; background: linear-gradient(135deg, #f8f9fa, #e9ecef); }
.day-ended-text { font-size: 18px; font-weight: 600; color: #6c757d; }
.day-ended-sub { font-size: 14px; color: #adb5bd; margin-top: 4px; }
.out-of-slot-notice { background: #fff8e1; border-radius: 8px; padding: 12px 14px; margin-bottom: 16px; }
.out-of-slot-notice p { font-size: 14px; color: #f57c00; font-weight: 500; }
.out-of-slot-notice .notice-sub { font-size: 12px; color: #ffb74d; font-weight: normal; margin-top: 4px; }
.form.disabled { opacity: .6; pointer-events: none; }
.radio-label.disabled { cursor: not-allowed; }
input:disabled { background: #f5f5f5; cursor: not-allowed; color: #999; }
.form { display: flex; flex-direction: column; gap: 14px; }
.form-group { display: flex; flex-direction: column; gap: 4px; }
.form-group label { font-size: 13px; color: #666; font-weight: 500; }
.form-group input[type="text"] { padding: 10px 12px; border: 1px solid #ddd; border-radius: 8px; font-size: 15px; outline: none; transition: border-color .2s; }
.form-group input:focus { border-color: #667eea; }
.radio-group { display: flex; gap: 10px; }
.radio-label { padding: 8px 20px; border: 1px solid #ddd; border-radius: 8px; cursor: pointer; font-size: 14px; transition: all .2s; }
.radio-label input { display: none; }
.radio-label.active { border-color: #667eea; background: #f0edff; color: #667eea; font-weight: 600; }
.btn { padding: 12px; border: none; border-radius: 8px; font-size: 15px; font-weight: 600; cursor: pointer; transition: opacity .2s; }
.btn:disabled { opacity: .6; cursor: not-allowed; }
.btn-primary { background: linear-gradient(135deg, #667eea, #764ba2); color: #fff; }
.message { margin-top: 12px; padding: 10px; border-radius: 8px; font-size: 14px; }
.message.success { background: #e8f8f0; color: #27ae60; }
.message.error { background: #fdecea; color: #e74c3c; }
.loading { text-align: center; color: #999; padding: 20px; }
</style>
