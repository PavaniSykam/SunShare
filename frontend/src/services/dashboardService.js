import apiClient from './apiClient';

export const dashboardService = {
  async getMemberDashboard() {
    const { data } = await apiClient.get('/dashboard/member');
    return data;
  },

  async getCoordinatorDashboard() {
    const { data } = await apiClient.get('/dashboard/coordinator');
    return data;
  }
};
