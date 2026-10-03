import { useQuery } from '@tanstack/react-query';
import { getAllUsers } from '@/services/userService';
import type { UserDto } from '@/types/user';

export function useAdminGetAllUsers(): { data: UserDto[] | undefined; isLoading: boolean; isError: boolean; error: Error | null } {
  const { data, isLoading, isError, error } = useQuery({ queryKey: ['users', 'getAllUsers'], queryFn: getAllUsers });
  return { data, isLoading, isError, error };
}
