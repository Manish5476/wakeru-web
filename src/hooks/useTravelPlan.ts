import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { tripsApi } from '@/api/trips';
import type { IContact, ITravelPlan } from '@/types/travelPlan.types';
import { queryKeys } from './queryKeys';

function planKey(tripId: string) {
  return [...queryKeys.trips.detail(tripId), 'plan'] as const;
}

function unwrapTravelPlanPayload(raw: unknown): ITravelPlan | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as { plan?: ITravelPlan; data?: ITravelPlan };
  if (obj.plan && typeof obj.plan === 'object') return obj.plan;
  if (obj.data && typeof obj.data === 'object') return obj.data;
  return raw as ITravelPlan;
}

function unwrapDirectPayload<T>(raw: unknown): T | null {
  if (raw === undefined || raw === null) return null;
  if (typeof raw === 'object' && !Array.isArray(raw) && 'data' in (raw as Record<string, unknown>)) {
    const inner = (raw as { data?: T }).data;
    if (inner !== undefined) return inner;
  }
  return raw as T;
}

export function useTravelPlan(tripId: string) {
  return useQuery({
    queryKey: planKey(tripId),
    queryFn: async (): Promise<ITravelPlan> => {
      const response = await tripsApi.getTravelPlan(tripId);
      const unwrapped = unwrapTravelPlanPayload(response.data);
      return unwrapped ?? (response.data as ITravelPlan);
    },
    enabled: Boolean(tripId),
    staleTime: Infinity,
  });
}

export function useUpdateTravelPlan(tripId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: Partial<ITravelPlan> & Record<string, unknown>) =>
      tripsApi.updateTravelPlan(tripId, data),
    onSuccess: (response) => {
      const updatedPlan = unwrapTravelPlanPayload(response.data);
      if (updatedPlan) {
        queryClient.setQueryData(planKey(tripId), updatedPlan);
      }
      void queryClient.invalidateQueries({ queryKey: planKey(tripId) });
      void queryClient.invalidateQueries({ queryKey: [...planKey(tripId), 'progress'] });
      void queryClient.invalidateQueries({ queryKey: [...planKey(tripId), 'summary'] });
    },
  });
}

export function useBudgetAnalysis(tripId: string) {
  return useQuery({
    queryKey: [...planKey(tripId), 'budget'],
    queryFn: async () => {
      const response = await tripsApi.getBudgetAnalysis(tripId);
      return unwrapDirectPayload<Record<string, unknown>>(response.data);
    },
    enabled: Boolean(tripId),
  });
}

export function useUpdateBudget(tripId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: Record<string, unknown>) =>
      tripsApi.updateBudget(tripId, data),
    onSuccess: (response) => {
      const updatedPlan = unwrapTravelPlanPayload(response.data);
      if (updatedPlan) {
        queryClient.setQueryData(planKey(tripId), updatedPlan);
      }
      void queryClient.invalidateQueries({ queryKey: planKey(tripId) });
      void queryClient.invalidateQueries({ queryKey: [...planKey(tripId), 'budget'] });
      void queryClient.invalidateQueries({ queryKey: [...planKey(tripId), 'progress'] });
      void queryClient.invalidateQueries({ queryKey: [...planKey(tripId), 'summary'] });
    },
  });
}

export function useAddChecklistItem(tripId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: Record<string, unknown>) =>
      tripsApi.addChecklistItem(tripId, data),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: planKey(tripId) });
    },
  });
}

export function useToggleChecklistItem(tripId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (itemId: string) =>
      tripsApi.toggleChecklistItem(tripId, itemId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: planKey(tripId) });
    },
  });
}

export function useUpdateChecklistItem(tripId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      itemId,
      data,
    }: {
      itemId: string;
      data: Record<string, unknown>;
    }) => tripsApi.updateChecklistItem(tripId, itemId, data),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: planKey(tripId) });
    },
  });
}

export function useDeleteChecklistItem(tripId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (itemId: string) =>
      tripsApi.deleteChecklistItem(tripId, itemId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: planKey(tripId) });
    },
  });
}

export function useAddItineraryDay(tripId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: Record<string, unknown>) =>
      tripsApi.addItineraryDay(tripId, data),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: planKey(tripId) });
    },
  });
}

export function useUpdateItineraryDay(tripId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      dayId,
      data,
    }: {
      dayId: string;
      data: Record<string, unknown>;
    }) => tripsApi.updateItineraryDay(tripId, dayId, data),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: planKey(tripId) });
    },
  });
}

export function useDeleteItineraryDay(tripId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dayId: string) => tripsApi.deleteItineraryDay(tripId, dayId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: planKey(tripId) });
    },
  });
}

export function useGenerateItinerary(tripId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => tripsApi.generateItinerary(tripId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: planKey(tripId) });
    },
  });
}

export function useAddFlight(tripId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: Record<string, unknown>) =>
      tripsApi.addFlight(tripId, data),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: planKey(tripId) });
    },
  });
}

export function useUpdateFlight(tripId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      flightId,
      data,
    }: {
      flightId: string;
      data: Record<string, unknown>;
    }) => tripsApi.updateFlight(tripId, flightId, data),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: planKey(tripId) });
    },
  });
}

export function useDeleteFlight(tripId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (flightId: string) => tripsApi.deleteFlight(tripId, flightId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: planKey(tripId) });
    },
  });
}

export function useAddAccommodation(tripId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: Record<string, unknown>) =>
      tripsApi.addAccommodation(tripId, data),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: planKey(tripId) });
    },
  });
}

export function useUpdateAccommodation(tripId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      accommodationId,
      data,
    }: {
      accommodationId: string;
      data: Record<string, unknown>;
    }) => tripsApi.updateAccommodation(tripId, accommodationId, data),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: planKey(tripId) });
    },
  });
}

export function useDeleteAccommodation(tripId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (accommodationId: string) =>
      tripsApi.deleteAccommodation(tripId, accommodationId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: planKey(tripId) });
    },
  });
}

export function useAddTransport(tripId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: Record<string, unknown>) =>
      tripsApi.addTransport(tripId, data),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: planKey(tripId) });
    },
  });
}

export function useUpdateTransport(tripId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      transportId,
      data,
    }: {
      transportId: string;
      data: Record<string, unknown>;
    }) => tripsApi.updateTransport(tripId, transportId, data),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: planKey(tripId) });
    },
  });
}

export function useDeleteTransport(tripId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (transportId: string) =>
      tripsApi.deleteTransport(tripId, transportId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: planKey(tripId) });
    },
  });
}

export function useAddPackingItem(tripId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: Record<string, unknown>) =>
      tripsApi.addPackingItem(tripId, data),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: planKey(tripId) });
    },
  });
}

export function useTogglePackingItem(tripId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      categoryId,
      itemId,
    }: {
      categoryId: string;
      itemId: string;
    }) => tripsApi.togglePackingItem(tripId, categoryId, itemId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: planKey(tripId) });
    },
  });
}

export function useDeletePackingItem(tripId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      categoryId,
      itemId,
    }: {
      categoryId: string;
      itemId: string;
    }) => tripsApi.deletePackingItem(tripId, categoryId, itemId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: planKey(tripId) });
    },
  });
}

export function useInitializePackingList(tripId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => tripsApi.initializePackingList(tripId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: planKey(tripId) });
    },
  });
}

export function useAddDocument(tripId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: Record<string, unknown>) =>
      tripsApi.addDocument(tripId, data),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: planKey(tripId) });
    },
  });
}

export function useVerifyDocument(tripId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (documentId: string) =>
      tripsApi.verifyDocument(tripId, documentId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: planKey(tripId) });
    },
  });
}

export function useGetContacts(tripId: string) {
  return useQuery({
    queryKey: [...planKey(tripId), 'contacts'],
    queryFn: async (): Promise<IContact[]> => {
      const response = await tripsApi.getContacts(tripId);
      const unwrapped = unwrapDirectPayload<IContact[]>(response.data);
      return Array.isArray(unwrapped) ? unwrapped : [];
    },
    enabled: Boolean(tripId),
  });
}

export function useAddContact(tripId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: Partial<IContact>) => tripsApi.addContact(tripId, data),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: planKey(tripId) });
      void queryClient.invalidateQueries({
        queryKey: [...planKey(tripId), 'contacts'],
      });
    },
  });
}

export function useUpdateContact(tripId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      contactId,
      data,
    }: {
      contactId: string;
      data: Partial<IContact>;
    }) => tripsApi.updateContact(tripId, contactId, data),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: planKey(tripId) });
      void queryClient.invalidateQueries({
        queryKey: [...planKey(tripId), 'contacts'],
      });
    },
  });
}

export function useDeleteContact(tripId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (contactId: string) =>
      tripsApi.deleteContact(tripId, contactId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: planKey(tripId) });
      void queryClient.invalidateQueries({
        queryKey: [...planKey(tripId), 'contacts'],
      });
    },
  });
}

export function useSetPrimaryContact(tripId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ contactId, type }: { contactId: string; type: string }) =>
      tripsApi.setPrimaryContact(tripId, contactId, type),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: planKey(tripId) });
      void queryClient.invalidateQueries({
        queryKey: [...planKey(tripId), 'contacts'],
      });
    },
  });
}

export function useActivateTrip(tripId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => tripsApi.activateTravelPlan(tripId),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.trips.detail(tripId),
      });
      void queryClient.invalidateQueries({ queryKey: planKey(tripId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.trips.all });
    },
  });
}

export function useCompleteTrip(tripId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => tripsApi.completeTrip(tripId),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.trips.detail(tripId),
      });
      void queryClient.invalidateQueries({ queryKey: planKey(tripId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.trips.all });
    },
  });
}

export function usePlanningProgress(tripId: string) {
  return useQuery({
    queryKey: [...planKey(tripId), 'progress'],
    queryFn: async () => {
      const response = await tripsApi.getPlanningProgress(tripId);
      return unwrapDirectPayload<Record<string, unknown>>(response.data);
    },
    enabled: Boolean(tripId),
  });
}

export function usePlanSummary(tripId: string) {
  return useQuery({
    queryKey: [...planKey(tripId), 'summary'],
    queryFn: async () => {
      const response = await tripsApi.getPlanSummary(tripId);
      return unwrapDirectPayload<Record<string, unknown>>(response.data);
    },
    enabled: Boolean(tripId),
  });
}

export function usePlanMutations(tripId: string) {
  const updatePlan = useUpdateTravelPlan(tripId);
  const updateBudget = useUpdateBudget(tripId);
  const addChecklist = useAddChecklistItem(tripId);
  const toggleChecklist = useToggleChecklistItem(tripId);
  const updateChecklist = useUpdateChecklistItem(tripId);
  const deleteChecklist = useDeleteChecklistItem(tripId);
  const addItinerary = useAddItineraryDay(tripId);
  const updateItinerary = useUpdateItineraryDay(tripId);
  const deleteItinerary = useDeleteItineraryDay(tripId);
  const generateItinerary = useGenerateItinerary(tripId);
  const addFlight = useAddFlight(tripId);
  const updateFlight = useUpdateFlight(tripId);
  const deleteFlight = useDeleteFlight(tripId);
  const addAccommodation = useAddAccommodation(tripId);
  const updateAccommodation = useUpdateAccommodation(tripId);
  const deleteAccommodation = useDeleteAccommodation(tripId);
  const addTransport = useAddTransport(tripId);
  const updateTransport = useUpdateTransport(tripId);
  const deleteTransport = useDeleteTransport(tripId);
  const addPacking = useAddPackingItem(tripId);
  const togglePacking = useTogglePackingItem(tripId);
  const deletePacking = useDeletePackingItem(tripId);
  const initPacking = useInitializePackingList(tripId);
  const addDocument = useAddDocument(tripId);
  const verifyDocument = useVerifyDocument(tripId);
  const addContact = useAddContact(tripId);
  const updateContact = useUpdateContact(tripId);
  const deleteContact = useDeleteContact(tripId);
  const setPrimaryContact = useSetPrimaryContact(tripId);
  const activateTrip = useActivateTrip(tripId);
  const completeTrip = useCompleteTrip(tripId);

  return {
    updatePlan,
    updateBudget,
    addChecklist,
    toggleChecklist,
    updateChecklist,
    deleteChecklist,
    addItinerary,
    updateItinerary,
    deleteItinerary,
    generateItinerary,
    addFlight,
    updateFlight,
    deleteFlight,
    addAccommodation,
    updateAccommodation,
    deleteAccommodation,
    addTransport,
    updateTransport,
    deleteTransport,
    addPacking,
    togglePacking,
    deletePacking,
    initPacking,
    addDocument,
    verifyDocument,
    addContact,
    updateContact,
    deleteContact,
    setPrimaryContact,
    activateTrip,
    completeTrip,
  };
}
