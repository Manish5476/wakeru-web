import apiClient, { ApiResponse } from './client';

export interface IFeedbackData {
  rating: number;
  category: string;
  feedback: string;
  displayName?: string;
  deviceInfo?: Record<string, unknown>;
  attachments?: Array<File | Blob | string>;
}

export interface IFeedbackItem {
  _id: string;
  userId?: string;
  displayName: string;
  rating: number;
  category: string;
  feedback: string;
  images?: string[];
  deviceInfo?: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

export const feedbackApi = {
  create: async (
    data: IFeedbackData,
  ): Promise<ApiResponse<{ feedback: IFeedbackItem }>> => {
    if (data.attachments && data.attachments.length > 0) {
      const formData = new FormData();
      formData.append('rating', String(data.rating));
      formData.append('category', data.category);
      formData.append('feedback', data.feedback);
      if (data.displayName) formData.append('displayName', data.displayName);
      if (data.deviceInfo) {
        formData.append('deviceInfo', JSON.stringify(data.deviceInfo));
      }

      for (let i = 0; i < data.attachments.length; i += 1) {
        const attachment = data.attachments[i];
        if (typeof File !== 'undefined' && attachment instanceof File) {
          formData.append('images', attachment, attachment.name);
        } else if (typeof Blob !== 'undefined' && attachment instanceof Blob) {
          formData.append('images', attachment, `feedback-${Date.now()}-${i}.jpg`);
        } else if (typeof attachment === 'string') {
          const res = await fetch(attachment);
          const blob = await res.blob();
          formData.append('images', blob, `feedback-${Date.now()}-${i}.jpg`);
        }
      }

      return apiClient.upload('/feedback', formData);
    }

    const { attachments: _unused, ...restData } = data;
    void _unused;
    return apiClient.post('/feedback', restData);
  },

  list: async (): Promise<ApiResponse<{ feedbacks: IFeedbackItem[] }>> => {
    return apiClient.get('/feedback');
  },
};
