import apiClient from './apiClient';

export const notificationService = {
  async list(params = {}) {
    const { data } = await apiClient.get('/notifications', { params });
    return data;
  },

  async getUnreadCount() {
    const { data } = await apiClient.get('/notifications/unread-count');
    return data;
  },

  async markAsRead(id) {
    const { data } = await apiClient.patch(`/notifications/${id}/read`);
    return data;
  },

  async markAllAsRead() {
    const { data } = await apiClient.patch('/notifications/read-all');
    return data;
  }
};
