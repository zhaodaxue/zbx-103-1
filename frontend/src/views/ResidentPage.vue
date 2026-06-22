<template>
  <div class="page">
    <section class="card" v-if="store.state.loading">
      <p class="loading">加载中...</p>
    </section>

    <template v-else>
      <section class="card info-card">
        <h2>📅 {{ store.state.date }}</h2>
        <div v-if="store.state.menu" class="menu-info">
          <p class="menu-name">{{ store.state.menu.menu_name }}</p>
          <p class="portions">可登记 <strong>{{ store.state.menu.available_portions }}</strong> 份 / 共 {{ store.state.menu.total_portions }} 份</p>
        </div>
        <p v-else class="no-menu">当日暂未开放登记</p>
        <div class="time-slots">
          <span class="slot-label">可领取时段：</span>
          <span v-for="s in store.state.timeSlots" :key="s.label" class="slot-tag">{{ s.label }}</span>
          <span v-if="store.state.isDayEnded" class="status-badge ended">● 当日已结束</span>
          <span v-else :class="['status-badge', store.state.inTimeSlot ? 'open' : 'closed']">
            {{ store.state.inTimeSlot ? '● 可登记' : '○ 非登记时段' }}
          </span>
        </div>
      </section>

      <section class="card" v-if="store.state.menu && !store.state.isDayEnded">
        <h2>🔍 查询我的登记</h2>
        <div class="query-form">
          <input v-model="queryPhone" type="text" maxlength="4" placeholder="请输入手机号后四位" pattern="\d{4}" />
          <button class="btn btn-primary btn-sm" @click="handleQuery" :disabled="!queryValid">查询</button>
        </div>

        <div v-if="queryResult !== null" class="query-result" :class="queryResult.status">
          <template v-if="queryResult.status === 'none'">
            <p class="result-text">❓ 未查询到登记记录</p>
            <p class="result-sub">您可以在下方提交领取登记</p>
          </template>
          <template v-else-if="queryResult.status === 'registered'">
            <p class="result-text">⏳ 待领取</p>
            <div class="result-detail">
              <span class="result-item">姓名：<strong>{{ queryResult.data.name }}</strong></span>
              <span class="result-item">份数：<strong>{{ queryResult.data.portions }} 份</strong></span>
              <span class="result-item">前方待领取：<strong class="queue">{{ queuePosition }} 人</strong></span>
            </div>
          </template>
          <template v-else-if="queryResult.status === 'confirmed'">
            <p class="result-text">✅ 已领取</p>
            <div class="result-detail">
              <span class="result-item">姓名：<strong>{{ queryResult.data.name }}</strong></span>
              <span class="result-item">份数：<strong>{{ queryResult.data.portions }} 份</strong></span>
            </div>
          </template>
        </div>
      </section>

      <section class="card" v-if="store.state.menu && !store.state.isDayEnded && queryResult?.status !== 'registered' && queryResult?.status !== 'confirmed'">
        <h2>📝 剩餐打包登记</h2>
        <div v-if="!store.state.inTimeSlot" class="out-of-slot-notice">
          <p>⏰ 当前不在可领取时段</p>
          <p class="notice-sub">请在 11:30-13:00 或 17:00-18:30 时段内提交登记</p>
        </div>
        <form @submit.prevent="handleSubmit" class="form" :class="{ disabled: !store.state.inTimeSlot }">
          <div class="form-group">
            <label>姓名</label>
            <input v-model="form.name" type="text" placeholder="请输入姓名" required :disabled="!store.state.inTimeSlot" />
          </div>
          <div class="form-group">
            <label>手机号后四位</label>
            <input v-model="form.phone_last4" type="text" maxlength="4" placeholder="4位数字" required pattern="\d{4}" :disabled="!store.state.inTimeSlot" />
          </div>
          <div class="form-group">
            <label>领取份数</label>
            <div class="radio-group">
              <label class="radio-label" :class="{ active: form.portions === 1, disabled: !store.state.inTimeSlot || maxPortions < 1 }">
                <input type="radio" v-model="form.portions" :value="1" :disabled="!store.state.inTimeSlot || maxPortions < 1" /> 1 份
              </label>
              <label class="radio-label" :class="{ active: form.portions === 2, disabled: !store.state.inTimeSlot || maxPortions < 2 }">
                <input type="radio" v-model="form.portions" :value="2" :disabled="!store.state.inTimeSlot || maxPortions < 2" /> 2 份
              </label>
            </div>
            <p v-if="maxPortions === 1" class="portions-tip">当前仅剩余 1 份，最多可选 1 份</p>
          </div>
          <button type="submit" class="btn btn-primary" :disabled="submitting || !store.state.inTimeSlot">
            {{ !store.state.inTimeSlot ? '非登记时段' : (submitting ? '提交中...' : '提交登记') }}
          </button>
        </form>
        <p v-if="message" :class="['message', messageType]">{{ message }}</p>
      </section>

      <section class="card day-ended-card" v-if="store.state.isDayEnded">
        <p class="day-ended-text">🌙 当日运营已结束，感谢您的参与！</p>
        <p class="day-ended-sub">请明日再来领取</p>
      </section>
    </template>
  </div>
</template>

<script>
import { inject, ref, computed, watch } from 'vue';
import { storeKey } from '../store.js';

export default {
  name: 'ResidentPage',
  setup() {
    const store = inject(storeKey);
    const form = ref({ name: '', phone_last4: '', portions: 1 });
    const queryPhone = ref('');
    const queryResult = ref(null);
    const queuePosition = ref(0);
    const submitting = ref(false);
    const message = ref('');
    const messageType = ref('success');

    const queryValid = computed(() => /^\d{4}$/.test(queryPhone.value));

    const maxPortions = computed(() => {
      if (!store.state.menu) return 2;
      return Math.min(store.state.menu.available_portions, 2);
    });

    watch(maxPortions, (newVal) => {
      if (form.value.portions > newVal) {
        form.value.portions = newVal;
      }
    });

    const handleQuery = () => {
      message.value = '';
      const reg = store.findRegistrationByPhone(queryPhone.value);
      if (!reg) {
        queryResult.value = { status: 'none', data: null };
      } else if (reg.status === 'confirmed') {
        queryResult.value = { status: 'confirmed', data: reg };
      } else {
        queryResult.value = { status: 'registered', data: reg };
        queuePosition.value = store.getQueuePosition(reg.id);
      }
    };

    const handleSubmit = async () => {
      message.value = '';
      submitting.value = true;
      try {
        await store.register(form.value);
        message.value = '✅ 登记成功！请在指定时段前往食堂领取';
        messageType.value = 'success';
        queryPhone.value = form.value.phone_last4;
        handleQuery();
        form.value = { name: '', phone_last4: '', portions: 1 };
      } catch (e) {
        message.value = '❌ ' + e.message;
        messageType.value = 'error';
      } finally {
        submitting.value = false;
      }
    };

    return {
      store,
      form,
      queryPhone,
      queryResult,
      queuePosition,
      submitting,
      message,
      messageType,
      queryValid,
      maxPortions,
      handleQuery,
      handleSubmit
    };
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
.form { display: flex; flex-direction: column; gap: 14px; }
.form-group { display: flex; flex-direction: column; gap: 4px; }
.form-group label { font-size: 13px; color: #666; font-weight: 500; }
.form-group input[type="text"] { padding: 10px 12px; border: 1px solid #ddd; border-radius: 8px; font-size: 15px; outline: none; transition: border-color .2s; }
.form-group input:focus { border-color: #667eea; }
input:disabled { background: #f5f5f5; cursor: not-allowed; color: #999; }
.radio-group { display: flex; gap: 10px; }
.radio-label { padding: 8px 20px; border: 1px solid #ddd; border-radius: 8px; cursor: pointer; font-size: 14px; transition: all .2s; }
.radio-label input { display: none; }
.radio-label.active { border-color: #667eea; background: #f0edff; color: #667eea; font-weight: 600; }
.radio-label.disabled { cursor: not-allowed; opacity: .5; }
.portions-tip { font-size: 12px; color: #e67e22; margin-top: 6px; }
.btn { padding: 12px; border: none; border-radius: 8px; font-size: 15px; font-weight: 600; cursor: pointer; transition: opacity .2s; }
.btn:disabled { opacity: .6; cursor: not-allowed; }
.btn-primary { background: linear-gradient(135deg, #667eea, #764ba2); color: #fff; }
.btn-sm { padding: 8px 16px; font-size: 14px; }
.message { margin-top: 12px; padding: 10px; border-radius: 8px; font-size: 14px; }
.message.success { background: #e8f8f0; color: #27ae60; }
.message.error { background: #fdecea; color: #e74c3c; }
.loading { text-align: center; color: #999; padding: 20px; }
.query-form { display: flex; gap: 10px; margin-bottom: 16px; }
.query-form input { flex: 1; padding: 10px 12px; border: 1px solid #ddd; border-radius: 8px; font-size: 15px; outline: none; transition: border-color .2s; }
.query-form input:focus { border-color: #667eea; }
.query-result { padding: 16px; border-radius: 8px; margin-bottom: 16px; }
.query-result.none { background: #f8f9fa; }
.query-result.registered { background: #fff8e1; border-left: 4px solid #f57c00; }
.query-result.confirmed { background: #e8f5e9; border-left: 4px solid #27ae60; }
.result-text { font-size: 16px; font-weight: 600; margin-bottom: 8px; }
.query-result.none .result-text { color: #6c757d; }
.query-result.registered .result-text { color: #f57c00; }
.query-result.confirmed .result-text { color: #27ae60; }
.result-sub { font-size: 13px; color: #888; }
.result-detail { display: flex; flex-wrap: wrap; gap: 16px; margin-top: 8px; }
.result-item { font-size: 14px; color: #555; }
.result-item strong { color: #333; }
.result-item .queue { color: #e74c3c; }
</style>
