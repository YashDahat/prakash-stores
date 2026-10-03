import apiClient from '@/api/client';
import type { CreateSupportCaseRequest, SupportCaseDto, UpdateSupportCaseRequest } from '@/types/support';

/** POST /api/v1/support — customer opens a support case. */
export const createSupportCase = async (request: CreateSupportCaseRequest): Promise<SupportCaseDto> => {
  const response = await apiClient.post<SupportCaseDto>('/api/v1/support', request);
  return response.data;
};

/** GET /api/v1/support — the current customer's cases. */
export const getMyCases = async (): Promise<SupportCaseDto[]> => {
  const response = await apiClient.get<SupportCaseDto[]>('/api/v1/support');
  return response.data;
};

/** GET /api/v1/admin/support — all cases (admin). */
export const getAllSupportCases = async (): Promise<SupportCaseDto[]> => {
  const response = await apiClient.get<SupportCaseDto[]>('/api/v1/admin/support');
  return response.data;
};

/** PUT /api/v1/admin/support/{id} — admin sets status + response. */
export const respondSupportCase = async (id: number, request: UpdateSupportCaseRequest): Promise<SupportCaseDto> => {
  const response = await apiClient.put<SupportCaseDto>(`/api/v1/admin/support/${id}`, request);
  return response.data;
};
