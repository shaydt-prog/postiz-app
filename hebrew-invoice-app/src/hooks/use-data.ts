'use client';

import useSWR from 'swr';
import { fetcher } from '@/lib/fetcher';
import type { BusinessProfile, Customer, Invoice } from '@/lib/types';

export function useCustomers() {
  return useSWR<{ customers: Customer[] }>('/api/customers', fetcher);
}

export function useInvoices() {
  return useSWR<{ invoices: Invoice[] }>('/api/invoices', fetcher);
}

export function useInvoice(id: string | null) {
  return useSWR<{ invoice: Invoice }>(id ? `/api/invoices/${id}` : null, fetcher);
}

export function useSettings() {
  return useSWR<{ settings: BusinessProfile }>('/api/settings', fetcher);
}
