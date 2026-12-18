import apiClient from './apiClient';

export const meterService = {
  async list(params = {}) {
    const { data } = await apiClient.get('/meters', { params });
    return data;
  },

  async create(payload) {
    const { data } = await apiClient.post('/meters', payload);
    return data;
  },

  async remove(id) {
    const { data } = await apiClient.delete(`/meters/${id}`);
    return data;
  }
};
