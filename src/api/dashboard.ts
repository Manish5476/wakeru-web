import apiClient, { ApiResponse } from './client';
import { ITrip } from '@/types/trip.types';
import { IExpense } from '@/types/expense.types';
import { ISettlement } from '@/types/settlement.types';
import { IUser } from '@/types/user.types';

export interface DashboardData {
  stats?: {
    totalSpent?: number;
    activeTripsCount?: number;
    totalTripsCount?: number;
    pendingSettlementsCount?: number;
    netBalance?: number;
  };
  activeTrips?: ITrip[];
  recentExpenses?: IExpense[];
  pendingSettlements?: ISettlement[];
  user?: IUser;
}

export const dashboardApi = {
  getDashboard: async (
    params?: Record<string, string | number | boolean | undefined>,
  ): Promise<ApiResponse<DashboardData>> => {
    return apiClient.get('/dashboard', { params });
  },
};
