import { api } from "@/lib/api";

export interface CloudCalculation {
  cost: number;
  vat: number;
  fee: number;
  profit: number;
  price: number;
}

export interface AdminCloudProduct {
  id: number;
  name: string;
  contabo_name: string;
  contabo_product: string;
  region: string;
  cpu: number;
  ram_gb: number;
  disk_gb: number;
  cost_eur: number;
  is_visible: boolean;
  calculation: CloudCalculation;
}

export interface AdminCloudPricing {
  eur_rate: number;
  margin_percent: number;
  fee_percent: number;
  vat_enabled: boolean;
  products: AdminCloudProduct[];
}

export interface CloudHistoryRow extends Omit<AdminCloudPricing, "products"> {
  id: number;
  prices: Record<string, { cost_eur: string; price: number; visible: boolean }> | null;
  by: string | null;
  at: string;
}

export interface CloudPricingForm extends Omit<AdminCloudPricing, "products"> {
  products: Array<Pick<AdminCloudProduct, "id" | "cost_eur" | "is_visible">>;
}

export async function getCloudPricing() {
  return (await api.get<{ data: AdminCloudPricing & { history: CloudHistoryRow[] } }>("/admin/cloud")).data.data;
}

export async function previewCloudPricing(form: CloudPricingForm, signal?: AbortSignal) {
  return (await api.post<{ data: AdminCloudPricing }>("/admin/cloud/preview", form, { signal })).data.data;
}

export async function saveCloudPricing(form: CloudPricingForm) {
  return (await api.put<{ data: AdminCloudPricing & { history: CloudHistoryRow[] } }>("/admin/cloud", form)).data.data;
}
