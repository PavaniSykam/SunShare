import apiClient from './apiClient';

export const emissionFactorService = {
  async listAll() {
    const { data } = await apiClient.get('/emission-factors');
    return data;
  },

  async create(payload) {
    const { data } = await apiClient.post('/emission-factors', payload);
    return data;
  }
};
