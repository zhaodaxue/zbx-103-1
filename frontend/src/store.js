import { reactive, readonly } from 'vue';
import { api } from './api.js';

const state = reactive({
  loading: true,
  date: '',
  menu: null,
  registrations: [],
  timeSlots: [],
  inTimeSlot: false,
  isDayEnded: false,
  error: null,
  _pollTimer: null,
  _initialized: false
});

const actions = {
  async refresh() {
    state.loading = true;
    state.error = null;
    try {
      const data = await api.getToday();
      state.date = data.date;
      state.menu = data.menu;
      state.registrations = data.registrations;
      state.timeSlots = data.timeSlots;
      state.inTimeSlot = data.inTimeSlot;
      state.isDayEnded = data.isDayEnded;
      this._setupPolling();
    } catch (e) {
      state.error = e.message;
    } finally {
      state.loading = false;
    }
  },

  _setupPolling() {
    if (state._pollTimer) {
      clearInterval(state._pollTimer);
      state._pollTimer = null;
    }
    if (!state.isDayEnded) {
      state._pollTimer = setInterval(() => {
        this.refresh();
      }, 60000);
    }
  },

  _onFocus() {
    if (document.visibilityState === 'visible') {
      this.refresh();
    }
  },

  init() {
    if (state._initialized) return;
    state._initialized = true;
    this.refresh();
    document.addEventListener('visibilitychange', () => this._onFocus());
    window.addEventListener('focus', () => this.refresh());
  },

  destroy() {
    if (state._pollTimer) {
      clearInterval(state._pollTimer);
      state._pollTimer = null;
    }
    document.removeEventListener('visibilitychange', () => this._onFocus());
    window.removeEventListener('focus', () => this.refresh());
    state._initialized = false;
  },

  findRegistrationByPhone(phoneLast4) {
    return state.registrations.find(r => r.phone_last4 === phoneLast4) || null;
  },

  getQueuePosition(regId) {
    const reg = state.registrations.find(r => r.id === regId);
    if (!reg || reg.status === 'confirmed') return 0;
    return state.registrations.filter(
      r => r.status === 'registered' && r.created_at < reg.created_at
    ).length;
  },

  optimisticConfirm(regId) {
    const idx = state.registrations.findIndex(r => r.id === regId);
    if (idx === -1) return { revert: () => {} };

    const original = { ...state.registrations[idx] };
    const originalMenu = state.menu ? { ...state.menu } : null;

    state.registrations[idx] = { ...original, status: 'confirmed' };
    if (state.menu) {
      state.menu = {
        ...state.menu,
        remaining_portions: state.menu.remaining_portions - original.portions
      };
    }

    const revert = () => {
      state.registrations[idx] = original;
      if (originalMenu) state.menu = originalMenu;
    };

    return { revert };
  },

  async register(data) {
    const result = await api.register(data);
    await this.refresh();
    return result;
  },

  async updateMenu(data) {
    const result = await api.updateMenu(data);
    await this.refresh();
    return result;
  },

  async confirm(regId) {
    const result = await api.confirm(regId);
    await this.refresh();
    return result;
  }
};

export function createStore() {
  return {
    state: readonly(state),
    ...actions
  };
}

export const storeKey = Symbol('canteen-store');
