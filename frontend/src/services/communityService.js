import apiClient from './apiClient';

export const communityService = {
  async list(params = {}) {
    const { data } = await apiClient.get('/community-posts', { params });
    return data;
  },

  async create(payload) {
    const { data } = await apiClient.post('/community-posts', payload);
    return data;
  },

  async moderate(id, payload) {
    const { data } = await apiClient.patch(`/community-posts/${id}/moderate`, payload);
    return data;
  }
};
