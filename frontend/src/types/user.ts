// Mirrors backend com.prakashstores.dto.UserDto (admin-safe view; no password).

export type Role = 'ADMIN' | 'USER';

export interface UserDto {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  role: Role;
}
