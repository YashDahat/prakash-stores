// Typed API layer for Prakash Stores' generated backend (site.shop / site.visit / site.engage).
// Every call goes through the foundation apiClient (JWT + global error toasts). Mutations use withToast.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import apiClient from '@/api/client';
import { withToast } from '@/lib/apiToast';
import { useAuth } from '@/context/AuthContext';
import type { ProductDto } from '@/types/product';
import type { BulkUploadResult } from '@/types/bulkUpload';

// ── Types ──
export type Audience = 'MEN' | 'WOMEN' | 'KIDS' | 'FAMILY';

export interface FacetDto {
  id: number; productId: number; productSlug: string; productName: string;
  audience: Audience | null; brand: string | null; colour: string | null; colourHex: string | null;
  fabric: string | null; occasion: string | null; sizeChartCode: string | null;
  newArrival: boolean; festive: boolean; sortWeight: number | null;
}
export interface ShopItem { product: ProductDto; facet: FacetDto | null }
export interface ShopFacets {
  audiences: string[]; sizes: string[]; colours: { name: string; hex: string | null }[];
  brands: string[]; priceMin: number | null; priceMax: number | null;
}
export interface SizeChartRow { size: string; chest?: string | null; waist?: string | null; length?: string | null; age?: string | null }
export interface SizeChartDto {
  id: number; code: string; title: string; audience: string | null; unit: 'IN' | 'CM';
  rows: SizeChartRow[]; howToMeasure: string | null;
}
export interface ShopProductDetail { product: ProductDto; facet: FacetDto | null; sizeChart: SizeChartDto | null }
export interface ShopQuery {
  audience?: string; size?: string; colour?: string; brand?: string; minPrice?: number; maxPrice?: number;
  q?: string; sort?: string; festive?: boolean; newOnly?: boolean; branchId?: number;
}

export interface PickupWindowDto { id: number; label: string; startTime: string; endTime: string; available: boolean }
export interface PickupPlanDto {
  id: number; orderId: number; pickupDate: string; windowId: number; windowLabel: string;
  branchSlug: string; branchName: string; collectorName: string | null; collectorPhone: string | null;
  note: string | null; editable: boolean; createdAt: string; updatedAt: string;
}
export interface PickupPlanInput {
  pickupDate: string; windowId: number; branchSlug?: string; collectorName?: string; collectorPhone?: string; note?: string;
}

export interface GuideStage {
  code: string; label: string; friendlyLabel: string | null; targetMinutes: number | null;
  cancellable: boolean; initial: boolean; terminal: boolean; refundPolicy: string; refundPercent: number | null;
}
export interface WorkflowGuide { code: string; label: string; staffRole: string | null; stages: GuideStage[] }

export interface VisitOptions {
  shoppingFor: string[]; occasions: string[]; budgetBands: { code: string; label: string }[];
  modes: string[]; branches: { slug: string; name: string }[]; defaultBranchSlug: string;
  peopleMin: number; peopleMax: number; minDaysAhead: number; maxDaysAhead: number;
}
export type VisitMode = 'IN_STORE' | 'WHATSAPP_VIDEO';
export interface AvailabilitySlot {
  slotId: number; startTime: string; durationMinutes: number; mode: 'IN_STORE' | 'WHATSAPP_VIDEO' | 'BOTH';
  capacity: number; remaining: number;
}
export interface AvailabilityDay { date: string; blackout: boolean; blackoutReason: string | null; slots: AvailabilitySlot[] }
export interface VisitInput {
  branchSlug?: string; visitDate: string; slotId: number; mode: VisitMode; shoppingFor: string[];
  occasion: string; budgetBand: string; peopleCount: number; sizesNote?: string; notes?: string;
  whatsappPhone: string; contactConsent: boolean;
}
export interface VisitDto {
  id: number; orderId: number; orderNumber: string; currentStageCode: string | null; stageLabel: string | null;
  branchSlug: string; branchName: string; visitDate: string; slotId: number; slotStart: string;
  durationMinutes: number; mode: VisitMode; shoppingFor: string[]; occasion: string; budgetBand: string;
  budgetBandLabel: string; peopleCount: number; sizesNote: string | null; notes: string | null;
  whatsappPhone: string; contactConsent: boolean; createdAt: string;
}

export interface EarnRule { eventType: string; label: string; points: number; perDayCap: number | null; onceOnly: boolean }
export interface SiteSettingsPublic { seasonalBanner: string; holdHours: number }

export interface FamilySize {
  id: number; name: string; relation: string | null; audience: Audience; topSize: string | null;
  bottomSize: string | null; ageBand: string | null; notes: string | null;
}
export type FamilySizeInput = Omit<FamilySize, 'id'>;

export interface FavouriteDto {
  productId: number; slug: string; name: string; price: number; imageUrl: string | null;
  category: string | null; active: boolean; addedAt: string;
}

export type SuggestionCategory = 'RANGE' | 'SIZES' | 'SERVICE' | 'WEBSITE' | 'OTHER';
export type SuggestionStatus = 'NEW' | 'PLANNED' | 'DONE';
export interface SuggestionDto {
  id: number; userId?: number; title: string; details: string | null; category: SuggestionCategory | null;
  status: SuggestionStatus; publicNote: string | null; showPublic: boolean; createdAt?: string; updatedAt: string;
}
export interface PublicSuggestion { id: number; title: string; category: string | null; status: SuggestionStatus; publicNote: string | null; updatedAt: string }

export interface ChecklistItem { key: string; label: string; done: boolean; href: string }
export interface NextStep {
  type: 'UPCOMING_VISIT' | 'READY_PICKUP' | 'ACTIVE_ORDER' | 'REORDER' | 'NONE';
  orderId: number | null; label: string | null; href: string | null; date: string | null;
}

// Admin
export interface PickupWindowAdmin { id: number; label: string; startTime: string; endTime: string; weekdays: number[]; active: boolean; sortOrder: number }
export interface VisitSlotAdmin { id: number; weekday: number; startTime: string; durationMinutes: number; capacity: number; mode: 'IN_STORE' | 'WHATSAPP_VIDEO' | 'BOTH'; active: boolean }
export interface BlackoutAdmin { id: number; date: string; reason: string | null }
export interface SiteSettingAdmin { id: number; key: string; value: string; allowedValues: string[] | null; updatedAt: string }
export interface AdminPickupPlanRow { plan: PickupPlanDto; orderNumber: string; currentStageCode: string | null; paymentState: string; paymentMode: string }

// ── Raw service ──
const get = async <T,>(url: string, params?: object) => (await apiClient.get<T>(url, { params })).data;
const post = async <T,>(url: string, body?: unknown) => (await apiClient.post<T>(url, body)).data;
const put = async <T,>(url: string, body?: unknown) => (await apiClient.put<T>(url, body)).data;
const del = async (url: string) => { await apiClient.delete(url); };
const upload = async (url: string, file: File) => {
  const form = new FormData();
  form.append('file', file);
  return (await apiClient.post<BulkUploadResult>(url, form, { headers: { 'Content-Type': 'multipart/form-data' } })).data;
};

export const siteApi = {
  shopProducts: (q: ShopQuery) => get<ShopItem[]>('/api/v1/shop/products', q),
  shopFacets: () => get<ShopFacets>('/api/v1/shop/facets'),
  shopProduct: (slug: string) => get<ShopProductDetail>(`/api/v1/shop/products/${encodeURIComponent(slug)}`),
  sizeCharts: () => get<SizeChartDto[]>('/api/v1/size-charts'),
  pickupWindows: (date: string) => get<PickupWindowDto[]>('/api/v1/pickup-windows', { date }),
  pickupPlan: async (orderId: number) => (await get<PickupPlanDto | null | ''>(`/api/v1/pickup-plans/${orderId}`)) || null,
  savePickupPlan: (orderId: number, body: PickupPlanInput) => put<PickupPlanDto>(`/api/v1/pickup-plans/${orderId}`, body),
  workflowGuide: (code: string) => get<WorkflowGuide>(`/api/v1/workflow-guides/${code}`),
  visitOptions: () => get<VisitOptions>('/api/v1/visits/options'),
  availability: (from: string, to: string, branchSlug: string) => get<AvailabilityDay[]>('/api/v1/visits/availability', { from, to, branchSlug }),
  bookVisit: (body: VisitInput) => post<{ orderId: number; orderNumber: string; visit: VisitDto }>('/api/v1/visits', body),
  visit: (orderId: number) => get<VisitDto>(`/api/v1/visits/${orderId}`),
  myVisits: () => get<VisitDto[]>('/api/v1/visits/mine'),
  earnRules: () => get<EarnRule[]>('/api/v1/site/earn-rules'),
  settings: () => get<SiteSettingsPublic>('/api/v1/site-settings/public'),
  familySizes: () => get<FamilySize[]>('/api/v1/me/family-sizes'),
  addFamilySize: (b: FamilySizeInput) => post<FamilySize>('/api/v1/me/family-sizes', b),
  updateFamilySize: (id: number, b: FamilySizeInput) => put<FamilySize>(`/api/v1/me/family-sizes/${id}`, b),
  deleteFamilySize: (id: number) => del(`/api/v1/me/family-sizes/${id}`),
  favourites: () => get<FavouriteDto[]>('/api/v1/me/favourites'),
  favouriteIds: () => get<number[]>('/api/v1/me/favourites/ids'),
  addFavourite: (productId: number) => post<number[]>(`/api/v1/me/favourites/${productId}`),
  removeFavourite: async (productId: number) => (await apiClient.delete<number[]>(`/api/v1/me/favourites/${productId}`)).data,
  suggest: (b: { title: string; details?: string; category?: SuggestionCategory }) =>
    post<{ suggestion: SuggestionDto; rewardEligible: boolean; rewardCoins: number }>('/api/v1/suggestions', b),
  mySuggestions: () => get<SuggestionDto[]>('/api/v1/suggestions/mine'),
  publicSuggestions: () => get<PublicSuggestion[]>('/api/v1/suggestions/public'),
  getStarted: () => get<ChecklistItem[]>('/api/v1/me/get-started'),
  nextStep: () => get<NextStep>('/api/v1/me/next-step'),

  admin: {
    facets: () => get<FacetDto[]>('/api/v1/admin/shop-facets'),
    upsertFacet: (b: Partial<FacetDto> & { productSlug?: string; isNew?: boolean }) => post<FacetDto>('/api/v1/admin/shop-facets', b),
    updateFacet: (id: number, b: Partial<FacetDto> & { isNew?: boolean }) => put<FacetDto>(`/api/v1/admin/shop-facets/${id}`, b),
    deleteFacet: (id: number) => del(`/api/v1/admin/shop-facets/${id}`),
    uploadFacets: (f: File) => upload('/api/v1/admin/shop-facets/bulk-upload', f),
    windows: () => get<PickupWindowAdmin[]>('/api/v1/admin/pickup-windows'),
    createWindow: (b: Omit<PickupWindowAdmin, 'id'>) => post<PickupWindowAdmin>('/api/v1/admin/pickup-windows', b),
    updateWindow: (id: number, b: Omit<PickupWindowAdmin, 'id'>) => put<PickupWindowAdmin>(`/api/v1/admin/pickup-windows/${id}`, b),
    deleteWindow: (id: number) => del(`/api/v1/admin/pickup-windows/${id}`),
    uploadWindows: (f: File) => upload('/api/v1/admin/pickup-windows/bulk-upload', f),
    pickupPlans: (date?: string) => get<AdminPickupPlanRow[]>('/api/v1/admin/pickup-plans', date ? { date } : undefined),
    stockCount: (f: File) => upload('/api/v1/admin/stock-count', f),
    slots: () => get<VisitSlotAdmin[]>('/api/v1/admin/visit-slots'),
    createSlot: (b: Omit<VisitSlotAdmin, 'id'>) => post<VisitSlotAdmin>('/api/v1/admin/visit-slots', b),
    updateSlot: (id: number, b: Omit<VisitSlotAdmin, 'id'>) => put<VisitSlotAdmin>(`/api/v1/admin/visit-slots/${id}`, b),
    deleteSlot: (id: number) => del(`/api/v1/admin/visit-slots/${id}`),
    uploadSlots: (f: File) => upload('/api/v1/admin/visit-slots/bulk-upload', f),
    blackouts: () => get<BlackoutAdmin[]>('/api/v1/admin/blackout-dates'),
    createBlackout: (b: Omit<BlackoutAdmin, 'id'>) => post<BlackoutAdmin>('/api/v1/admin/blackout-dates', b),
    deleteBlackout: (id: number) => del(`/api/v1/admin/blackout-dates/${id}`),
    uploadBlackouts: (f: File) => upload('/api/v1/admin/blackout-dates/bulk-upload', f),
    visits: (from?: string, to?: string) => get<VisitDto[]>('/api/v1/admin/visits', { from, to }),
    suggestions: () => get<SuggestionDto[]>('/api/v1/admin/suggestions'),
    setSuggestionStatus: (id: number, b: { status: SuggestionStatus; publicNote?: string; showPublic?: boolean }) =>
      put<SuggestionDto>(`/api/v1/admin/suggestions/${id}/status`, b),
    deleteSuggestion: (id: number) => del(`/api/v1/admin/suggestions/${id}`),
    uploadSuggestions: (f: File) => upload('/api/v1/admin/suggestions/bulk-upload', f),
    settings: () => get<SiteSettingAdmin[]>('/api/v1/admin/site-settings'),
    setSetting: (key: string, value: string) => put<SiteSettingAdmin>(`/api/v1/admin/site-settings/${key}`, { value }),
    uploadSettings: (f: File) => upload('/api/v1/admin/site-settings/bulk-upload', f),
  },
};

// ── Hooks (public reads) ──
export const useShopProducts = (q: ShopQuery) =>
  useQuery({ queryKey: ['shop-products', q], queryFn: () => siteApi.shopProducts(q) });
export const useShopFacets = () => useQuery({ queryKey: ['shop-facets'], queryFn: siteApi.shopFacets, staleTime: 300_000 });
export const useShopProduct = (slug: string | undefined) =>
  useQuery({ queryKey: ['shop-product', slug], queryFn: () => siteApi.shopProduct(slug as string), enabled: !!slug });
export const useSizeCharts = () => useQuery({ queryKey: ['size-charts'], queryFn: siteApi.sizeCharts, staleTime: 600_000 });
export const useEarnRules = () => useQuery({ queryKey: ['earn-rules'], queryFn: siteApi.earnRules, staleTime: 300_000 });
export const useSiteSettings = () => useQuery({ queryKey: ['site-settings'], queryFn: siteApi.settings, staleTime: 300_000 });
export const useWorkflowGuide = (code: string) =>
  useQuery({ queryKey: ['workflow-guide', code], queryFn: () => siteApi.workflowGuide(code), staleTime: 600_000 });
export const useVisitOptions = () => useQuery({ queryKey: ['visit-options'], queryFn: siteApi.visitOptions, staleTime: 600_000 });
export const usePublicSuggestions = () => useQuery({ queryKey: ['suggestions-public'], queryFn: siteApi.publicSuggestions });

// ── Hooks (signed-in only; disabled for guests so the global error toast never fires) ──
function useAuthed() { return useAuth().isAuthenticated; }
export function useFamilySizes() {
  const on = useAuthed();
  return useQuery({ queryKey: ['family-sizes'], queryFn: siteApi.familySizes, enabled: on });
}
export function useFavouriteIds() {
  const on = useAuthed();
  return useQuery({ queryKey: ['favourite-ids'], queryFn: siteApi.favouriteIds, enabled: on });
}
export function useFavourites() {
  const on = useAuthed();
  return useQuery({ queryKey: ['favourites'], queryFn: siteApi.favourites, enabled: on });
}
export function useMyVisits() {
  const on = useAuthed();
  return useQuery({ queryKey: ['visits', 'mine'], queryFn: siteApi.myVisits, enabled: on });
}
export function useMySuggestions() {
  const on = useAuthed();
  return useQuery({ queryKey: ['suggestions', 'mine'], queryFn: siteApi.mySuggestions, enabled: on });
}
export function useGetStarted() {
  const on = useAuthed();
  return useQuery({ queryKey: ['get-started'], queryFn: siteApi.getStarted, enabled: on });
}
export function useNextStep() {
  const on = useAuthed();
  return useQuery({ queryKey: ['next-step'], queryFn: siteApi.nextStep, enabled: on });
}

export function useToggleFavourite() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ productId, on }: { productId: number; on: boolean }) =>
      on ? withToast(siteApi.addFavourite(productId), 'Saved to favourites') : withToast(siteApi.removeFavourite(productId), 'Removed from favourites'),
    onSuccess: (ids) => {
      qc.setQueryData(['favourite-ids'], ids);
      qc.invalidateQueries({ queryKey: ['favourites'] });
    },
  });
}

export function useSaveFamilySize() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: number | null; body: FamilySizeInput }) =>
      id == null ? withToast(siteApi.addFamilySize(body), 'Added to your Size Card') : withToast(siteApi.updateFamilySize(id, body), 'Size Card updated'),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['family-sizes'] }); qc.invalidateQueries({ queryKey: ['get-started'] }); },
  });
}
export function useDeleteFamilySize() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => withToast(siteApi.deleteFamilySize(id), 'Removed'),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['family-sizes'] }),
  });
}
