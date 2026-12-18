import apiClient from './apiClient';

export const readingService = {
  async submit(payload) {
    const { data } = await apiClient.post('/readings', payload);
    return data;
  },

  async list(params = {}) {
    const { data } = await apiClient.get('/readings', { params });
    return data;
  },

  async listPending(params = {}) {
    const { data } = await apiClient.get('/readings/pending', { params });
    return data;
  },

  async getById(id) {
    const { data } = await apiClient.get(`/readings/${id}`);
    return data;
  },

  async review(id, payload) {
    const { data } = await apiClient.patch(`/readings/${id}/review`, payload);
    return data;
  },

  async getReviewHistory(id) {
    const { data } = await apiClient.get(`/readings/${id}/reviews`);
    return data;
  },

  async listCoordinatorReviews(params = {}) {
    const { data } = await apiClient.get('/readings/reviews', { params });
    return data;
  }
};
