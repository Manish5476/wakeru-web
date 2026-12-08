import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { uploadApi } from '@/api/receipts';
import { queryKeys } from './queryKeys';

export function useUploadReceipt() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      fileOrUri,
      tripId,
      expenseId,
    }: {
      fileOrUri: File | Blob | string;
      tripId?: string;
      expenseId?: string;
    }) => {
      const response = await uploadApi.uploadReceipt(
        fileOrUri,
        tripId,
        expenseId,
      );
      return response.data;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.receipts.all() });
    },
  });
}

export function useReceipts(filters?: {
  page?: number;
  limit?: number;
  tripId?: string;
  status?: string;
}) {
  return useQuery({
    queryKey: queryKeys.receipts.all(filters),
    queryFn: async () => {
      const response = await uploadApi.getReceipts(filters);
      return response.data;
    },
  });
}

export function useTripReceipts(tripId: string) {
  return useQuery({
    queryKey: queryKeys.receipts.byTrip(tripId),
    queryFn: async () => {
      const response = await uploadApi.getTripReceipts(tripId);
      return response.data;
    },
    enabled: Boolean(tripId),
  });
}

export function useReceipt(receiptId: string) {
  return useQuery({
    queryKey: queryKeys.receipts.detail(receiptId),
    queryFn: async () => {
      const response = await uploadApi.getReceipt(receiptId);
      return response.data;
    },
    enabled: Boolean(receiptId),
    refetchInterval: (query) => {
      const status = query.state.data?.receipt?.status;
      return status === 'UPLOADED' || status === 'PROCESSING' ? 2500 : false;
    },
  });
}

export function useDeleteReceipt() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (receiptId: string) => {
      return uploadApi.deleteReceipt(receiptId);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.receipts.all() });
    },
  });
}

export function useReprocessReceipt() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (receiptId: string) => {
      const response = await uploadApi.reprocessReceipt(receiptId);
      return response.data;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.receipts.all() });
    },
  });
}

export function useConvertReceiptToExpense() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      receiptId,
      tripId,
    }: {
      receiptId: string;
      tripId: string;
    }) => {
      const response = await uploadApi.convertToExpense(receiptId, tripId);
      return response.data;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.receipts.all() });
      void queryClient.invalidateQueries({ queryKey: queryKeys.expenses.all });
    },
  });
}
