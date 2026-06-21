const BASE = '';

async function request(url, options = {}) {
  const res = await fetch(BASE + url, {
    headers: { 'Content-Type': 'application/json' },
    ...options
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || '请求失败');
  return data;
}

export const api = {
  getToday: () => request('/api/today'),
  register: (body) => request('/api/register', { method: 'POST', body: JSON.stringify(body) }),
  updateMenu: (body) => request('/api/menu', { method: 'PUT', body: JSON.stringify(body) }),
  confirm: (id) => request(`/api/confirm/${id}`, { method: 'POST' }),
  getSummary: () => request('/api/summary'),
  getRegistrations: () => request('/api/registrations')
};
