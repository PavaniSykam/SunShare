import apiClient from './apiClient';

export const reportService = {
  async getEnergyReport(params = {}) {
    const { data } = await apiClient.get('/reports/energy', { params });
    return data;
  },

  async exportCsv(params = {}) {
    const response = await apiClient.get('/reports/energy/export', {
      params,
      responseType: 'blob'
    });
    return response;
  }
};
