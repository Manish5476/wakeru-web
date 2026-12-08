import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { remindersApi } from '@/api/reminders';
import { queryKeys } from './queryKeys';

export function useReminders(filters?: {
  status?: string;
  type?: string;
  tripId?: string;
  targetUserId?: string;
  page?: number;
  limit?: number;
}) {
  return useQuery({
    queryKey: queryKeys.reminders.list(filters),
    queryFn: async () => {
      const response = await remindersApi.getMyReminders(filters);
      return response.data?.reminders || [];
    },
    staleTime: 15000,
  });
}

export function useIncomingReminders() {
  return useQuery({
    queryKey: queryKeys.reminders.incoming,
    queryFn: async () => {
      const response = await remindersApi.getIncomingReminders();
      return response.data?.reminders || [];
    },
    staleTime: 15000,
  });
}

export function useTripReminders(tripId: string) {
  return useQuery({
    queryKey: queryKeys.reminders.byTrip(tripId),
    queryFn: async () => {
      const response = await remindersApi.getTripReminders(tripId);
      return response.data?.reminders || [];
    },
    enabled: Boolean(tripId),
    staleTime: 15000,
  });
}

export function useCreateReminder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: remindersApi.create,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['reminders'] });
      void queryClient.invalidateQueries({ queryKey: ['notifications'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function useCreateSettlementReminder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: remindersApi.createSettlementReminder,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['reminders'] });
      void queryClient.invalidateQueries({ queryKey: ['notifications'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function useCreateBudgetReminder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: remindersApi.createBudgetReminder,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['reminders'] });
      void queryClient.invalidateQueries({ queryKey: ['notifications'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function useCompleteReminder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: remindersApi.complete,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['reminders'] });
      void queryClient.invalidateQueries({ queryKey: ['notifications'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function usePauseReminder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: remindersApi.pause,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['reminders'] });
      void queryClient.invalidateQueries({ queryKey: ['notifications'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function useResumeReminder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: remindersApi.resume,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['reminders'] });
      void queryClient.invalidateQueries({ queryKey: ['notifications'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function useCancelReminder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      reminderId,
      reason,
    }: {
      reminderId: string;
      reason?: string;
    }) => remindersApi.cancel(reminderId, reason),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['reminders'] });
      void queryClient.invalidateQueries({ queryKey: ['notifications'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function usePingUser() {
  return useMutation({
    mutationFn: remindersApi.pingUser,
  });
}
