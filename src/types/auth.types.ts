import { IUser } from './user.types';

export interface Session {
  token: string;
  device: string;
  ip: string;
  lastActive: string;
}

export interface AuthResult {
  user: IUser;
  isNewUser?: boolean;
}

export interface AuthState {
  user: IUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}
