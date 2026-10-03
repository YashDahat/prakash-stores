import apiClient from '@/api/client';
import type { UserDto } from '@/types/user';

/** GET /api/v1/admin/users — admin-only list of all registered users (no passwords). */
export const getAllUsers = async (): Promise<UserDto[]> => {
  const response = await apiClient.get<UserDto[]>('/api/v1/admin/users');
  return response.data;
};
