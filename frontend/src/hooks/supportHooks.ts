import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { MutateOptions } from '@tanstack/react-query';
import { createSupportCase, getMyCases, getAllSupportCases, respondSupportCase } from '@/services/supportService';
import type { CreateSupportCaseRequest, SupportCaseDto, UpdateSupportCaseRequest } from '@/types/support';

export function useCreateSupportCase(): { mutateAsync: (vars: CreateSupportCaseRequest, options?: MutateOptions<SupportCaseDto, Error, CreateSupportCaseRequest>) => Promise<SupportCaseDto>; isPending: boolean } {
  const queryClient = useQueryClient();
  const { mutateAsync, isPending } = useMutation({
    mutationFn: (request: CreateSupportCaseRequest) => createSupportCase(request),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['support'] }); },
  });
  return { mutateAsync, isPending };
}

export function useMyCases(): { data: SupportCaseDto[] | undefined; isLoading: boolean; isError: boolean } {
  const { data, isLoading, isError } = useQuery({ queryKey: ['support', 'mine'], queryFn: getMyCases });
  return { data, isLoading, isError };
}

export function useAllSupportCases(): { data: SupportCaseDto[] | undefined; isLoading: boolean; isError: boolean } {
  const { data, isLoading, isError } = useQuery({ queryKey: ['support', 'all'], queryFn: getAllSupportCases });
  return { data, isLoading, isError };
}

export function useRespondSupportCase(): { mutateAsync: (vars: { id: number; request: UpdateSupportCaseRequest }, options?: MutateOptions<SupportCaseDto, Error, { id: number; request: UpdateSupportCaseRequest }>) => Promise<SupportCaseDto>; isPending: boolean } {
  const queryClient = useQueryClient();
  const { mutateAsync, isPending } = useMutation({
    mutationFn: ({ id, request }: { id: number; request: UpdateSupportCaseRequest }) => respondSupportCase(id, request),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['support'] }); },
  });
  return { mutateAsync, isPending };
}
