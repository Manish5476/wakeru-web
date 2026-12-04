import apiClient, { ApiResponse } from './client';

export interface ReceiptItem {
  _id: string;
  id?: string;
  userId?: string;
  tripId?: string;
  expenseId?: string;
  imageUrl?: string;
  merchant?: string;
  totalAmount?: number;
  currency?: string;
  date?: string;
  items?: Array<{ name: string; quantity?: number; price?: number }>;
  status?: 'pending' | 'processed' | 'failed' | 'converted';
  extractedData?: Record<string, unknown>;
  createdAt?: string;
}

async function resolveUploadBlob(
  fileOrUrl: File | Blob | string,
): Promise<{ blob: Blob; filename: string }> {
  if (typeof File !== 'undefined' && fileOrUrl instanceof File) {
    return { blob: fileOrUrl, filename: fileOrUrl.name || `receipt-${Date.now()}.jpg` };
  }
  if (typeof Blob !== 'undefined' && fileOrUrl instanceof Blob) {
    return { blob: fileOrUrl, filename: `receipt-${Date.now()}.jpg` };
  }
  const uri = String(fileOrUrl);
  const extensionMatch = uri.match(/\.([a-zA-Z0-9]+)(\?.*)?$/);
  const rawExt = (
    extensionMatch ? extensionMatch[1].toLowerCase() : 'jpg'
  ).replace('jpeg', 'jpg');
  const ext = ['png', 'jpg', 'webp', 'heic'].includes(rawExt) ? rawExt : 'jpg';
  const res = await fetch(uri);
  const blob = await res.blob();
  return { blob, filename: `receipt-${Date.now()}.${ext}` };
}

export const receiptsApi = {
  uploadReceipt: async (
    fileOrUrl: File | Blob | string,
    tripId?: string,
    expenseId?: string,
  ): Promise<ApiResponse<{ receipt: ReceiptItem }>> => {
    const formData = new FormData();
    const { blob, filename } = await resolveUploadBlob(fileOrUrl);
    formData.append('receipt', blob, filename);
    if (tripId) formData.append('tripId', tripId);
    if (expenseId) formData.append('expenseId', expenseId);
    return apiClient.upload('/receipts/upload', formData);
  },

  getReceipts: async (params?: {
    page?: number;
    limit?: number;
    tripId?: string;
    status?: string;
  }): Promise<ApiResponse<{ receipts: ReceiptItem[]; pagination?: Record<string, unknown> }>> => {
    return apiClient.get('/receipts', { params });
  },

  getTripReceipts: async (
    tripId: string,
  ): Promise<ApiResponse<{ receipts: ReceiptItem[] }>> => {
    return apiClient.get(`/receipts/trip/${tripId}`);
  },

  getReceipt: async (
    receiptId: string,
  ): Promise<ApiResponse<{ receipt: ReceiptItem }>> => {
    return apiClient.get(`/receipts/${receiptId}`);
  },

  deleteReceipt: async (receiptId: string): Promise<ApiResponse<void>> => {
    return apiClient.delete(`/receipts/${receiptId}`);
  },

  reprocessReceipt: async (
    receiptId: string,
  ): Promise<ApiResponse<{ receipt: ReceiptItem }>> => {
    return apiClient.post(`/receipts/${receiptId}/reprocess`);
  },

  convertToExpense: async (
    receiptId: string,
    tripId: string,
  ): Promise<ApiResponse<Record<string, unknown>>> => {
    return apiClient.post(`/receipts/${receiptId}/convert`, { tripId });
  },
};

export const uploadApi = receiptsApi;
