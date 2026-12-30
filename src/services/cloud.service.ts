import axios from "axios";

import { api, getApiErrorMessage } from "@/lib/api";
import type { MullaProvider } from "@/lib/mulla-payment";

export type CloudStatus = "awaiting_payment" | "expired" | "preparing" | "active" | "delayed" | "refunded";

export type CloudOrder = {
  id: string;
  label: string;
  product: { name: string; cpu: number; ram_gb: number; disk_gb: number; region: string };
  system: string;
  months: number;
  monthly_rwf: number;
  amount_rwf: number;
  vat_rwf: number;
  status: CloudStatus;
  access: "password" | "ssh";
  user: string;
  ip: string | null;
  password_ready: boolean;
  payment: { status: "pending" | "successful" | "failed" | "expired"; confirming: boolean; provider: string; reference: string | null; message: string | null; can_retry: boolean } | null;
  receipt: string | null;
  refund_reference: string | null;
  expires_at: string;
  paid_at: string | null;
  paid_until: string | null;
};

export type CloudAccount = {
  obstacle: string | null;
  check: { status: "pending" | "approved" | "rejected"; name: string; kind: string; note: string | null } | null;
  systems: Record<string, string>;
  months: number[];
  terms_version: string;
  orders: CloudOrder[];
};

export type CheckForm = { kind: "person" | "business"; name: string; number: string; phone: string };
export type OrderForm = { product: string; months: number; system: string; label: string; access: "password" | "ssh"; ssh_key?: string; amount: number; terms_version: string; accepted: boolean };

export type AdminCloudOrders = {
  sales: { open: boolean; reason: string | null; today: number; daily: number; missing: string[] };
  checks: Array<{ id: number; user: { name: string; email: string }; kind: string; name: string; number: string; phone: string; status: "pending" | "approved" | "rejected"; note: string | null }>;
  orders: Array<{ id: string; user: { name: string; email: string }; label: string; product: string; months: number; receipt: string | null; amount_rwf: number; cost_rwf: number; status: string; problem: string | null; ip: string | null; contabo_id: number | null; contabo_name: string | null; paid_until: string | null; refund_reference: string | null }>;
  reviews: Array<{ id: string; order_id: string; amount_rwf: number; problem: string; reference: string | null; phone: string }>;
};

const messages: Record<string, string> = {
  sales_closed: "Server orders are not open yet.",
  not_ready: "Server orders are not available right now. Please try again later.",
  daily_limit: "All servers for today are sold. Please try again tomorrow.",
  check_required: "We must check your identity before you can order.",
  price_changed: "The price changed. Reload the page and check it again.",
  too_many_open_orders: "You already have 3 unpaid orders. Pay one or wait until they expire.",
  order_expired: "This order expired. Please make a new order.",
  payment_being_checked: "A payment for this order is being checked. Do not pay again.",
  password_not_available: "The password was already shown.",
  system_not_available: "This system is not available right now. Choose another one.",
  server_exists: "A server for this order exists at Contabo. Use Try again, so Vizo links it. Do not refund.",
  contabo_unavailable: "Contabo did not answer, so Vizo cannot check for a server. Try again later.",
  contabo_login_missing: "Enter the Contabo login on the server first.",
  not_held: "This order changed. Reload the page.",
};

export function cloudError(error: unknown): string {
  const code = axios.isAxiosError<{ message?: string }>(error) ? error.response?.data?.message : undefined;
  return (code && messages[code]) || getApiErrorMessage(error);
}

export const obstacleText = (code: string) => messages[code] ?? messages.not_ready;
export const rwf = (amount: number) => `${amount.toLocaleString("en-US")} RWF`;

type Answer<T> = { data: T };
const get = async <T>(url: string) => (await api.get<Answer<T>>(url)).data.data;
const post = async <T>(url: string, body: object = {}) => (await api.post<Answer<T>>(url, body)).data.data;

export const getCloudAccount = () => get<CloudAccount>("/cloud/orders");
export const sendCloudCheck = (form: CheckForm) => post<CloudAccount>("/cloud/check", form);
export const createCloudOrder = (form: OrderForm) => post<CloudOrder>("/cloud/orders", form);
export const getCloudOrder = (id: string) => get<CloudOrder>(`/cloud/orders/${id}`);
export const payCloudOrder = (id: string, provider: MullaProvider, phone: string, amount: number) => post<CloudOrder>(`/cloud/orders/${id}/pay`, { provider, phone_number: phone, amount });
export const showCloudPassword = (id: string) => post<{ password: string }>(`/cloud/orders/${id}/password`);

export const getAdminCloudOrders = () => get<AdminCloudOrders>("/admin/cloud/orders");
export const setCloudSales = async (open: boolean) => (await api.put<Answer<AdminCloudOrders>>("/admin/cloud/sales", { open })).data.data;
export const reviewCloudCheck = (id: number, status: "approved" | "rejected", note?: string) => post<AdminCloudOrders>(`/admin/cloud/checks/${id}`, { status, note });
export const retryCloudOrder = (id: string) => post<AdminCloudOrders>(`/admin/cloud/orders/${id}/retry`);
export const refundCloudOrder = (id: string, reference: string) => post<AdminCloudOrders>(`/admin/cloud/orders/${id}/refund`, { reference });
export const returnCloudPayment = (id: string, reference: string) => post<AdminCloudOrders>(`/admin/cloud/payments/${id}/returned`, { reference });
