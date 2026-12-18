import apiClient from './apiClient';

export const installationService = {
  async list(params = {}) {
    const { data } = await apiClient.get('/installations', { params });
    return data;
  },

  async getById(id) {
    const { data } = await apiClient.get(`/installations/${id}`);
    return data;
  },

  async create(payload) {
    const { data } = await apiClient.post('/installations', payload);
    return data;
  },

  async update(id, payload) {
    const { data } = await apiClient.put(`/installations/${id}`, payload);
    return data;
  },

  async deactivate(id) {
    const { data } = await apiClient.patch(`/installations/${id}/deactivate`);
    return data;
  },

  async remove(id) {
    const { data } = await apiClient.delete(`/installations/${id}`);
    return data;
  }
};
