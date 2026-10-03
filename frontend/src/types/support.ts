// Mirrors backend support DTOs (com.prakashstores.dto.*).

export const SupportStatus = {
  OPEN: 'OPEN',
  IN_PROGRESS: 'IN_PROGRESS',
  RESOLVED: 'RESOLVED',
  CLOSED: 'CLOSED',
} as const;

export type SupportStatus = typeof SupportStatus[keyof typeof SupportStatus];

export const SupportStatusValues = ['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'] as const;

export interface SupportCaseDto {
  id: number;
  userId: number;
  customerName?: string | null;
  customerEmail?: string | null;
  subject: string;
  message: string;
  status: SupportStatus;
  response?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateSupportCaseRequest {
  subject: string;
  message: string;
}

export interface UpdateSupportCaseRequest {
  status: SupportStatus;
  response: string;
}
