import apiClient, { ApiResponse } from './client';
import { ITrip } from '@/types/trip.types';
import { IExpense } from '@/types/expense.types';
import { ISettlement } from '@/types/settlement.types';
import { IUser } from '@/types/user.types';

export interface DashboardBalanceSummary {
  totalOwed?: number;
  totalLent?: number;
  netBalance?: number;
  baseCurrency?: string;
}

export interface DashboardMonthlyTrendItem {
  month?: string;
  monthName?: string;
  total?: number;
}

export interface DashboardCategoryItem {
  category: string;
  totalAmount?: number;
  percentage: number;
}

export interface DashboardPendingAction {
  actionType: string;
  title: string;
  message: string;
  priority?: 'urgent' | 'normal' | string;
  count?: number;
}

export interface DashboardQuickStats {
  totalTrips?: number;
  totalExpenses?: number;
  totalSpent?: number;
  favoriteBuddy?: {
    displayName?: string;
    photoURL?: string;
    avatar?: string;
  };
  mostExpensiveTrip?: {
    _id?: string;
    tripId?: string;
    title?: string;
    totalSpent?: number;
    baseCurrency?: string;
  };
}

export interface DashboardTripPreview {
  _id?: string;
  tripId?: string;
  title: string;
  destination?: string;
  startDate?: string;
  endDate?: string;
  daysLeft?: number;
  totalSpent?: number;
  baseCurrency?: string;
  memberCount?: number;
  memberPreviews?: Array<{
    displayName?: string;
    photoURL?: string;
    avatar?: string;
  }>;
  coverPhoto?: string;
  coverImage?: string;
  status?: string;
}

export interface DashboardData {
  stats?: {
    totalSpent?: number;
    activeTripsCount?: number;
    totalTripsCount?: number;
    pendingSettlementsCount?: number;
    netBalance?: number;
  };
  balances?: DashboardBalanceSummary;
  monthlyTrend?: DashboardMonthlyTrendItem[];
  categories?: DashboardCategoryItem[];
  activeTrips?: Array<ITrip & DashboardTripPreview>;
  recentlyCompleted?: Array<ITrip & DashboardTripPreview>;
  recentExpenses?: Array<
    IExpense & {
      tripTitle?: string;
      direction?: 'you_paid' | 'you_owe' | string;
      paidByName?: string;
    }
  >;
  pendingSettlements?: ISettlement[];
  pendingActions?: DashboardPendingAction[];
  quickStats?: DashboardQuickStats;
  user?: IUser;
}

export const dashboardApi = {
  getDashboard: async (
    params?: Record<string, string | number | boolean | undefined>,
  ): Promise<ApiResponse<DashboardData>> => {
    return apiClient.get('/dashboard', { params });
  },
};
