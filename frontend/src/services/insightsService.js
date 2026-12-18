import apiClient from './apiClient';

export const insightsService = {
  async getCommunity(params = {}) {
    const { data } = await apiClient.get('/insights/community', { params });
    return data;
  },

  async getInstallation(id) {
    const { data } = await apiClient.get(`/insights/installation/${id}`);
    return data;
  },

  async getMeter(id) {
    const { data } = await apiClient.get(`/insights/meter/${id}`);
    return data;
  },

  async getTrends(params = {}) {
    const { data } = await apiClient.get('/insights/trends', { params });
    return data;
  },

  async getComparisons(params = {}) {
    const { data } = await apiClient.get('/insights/comparisons', { params });
    return data;
  },

  async getSolarWindow() {
    const { data } = await apiClient.get('/insights/solar-window');
    return data;
  }
};
