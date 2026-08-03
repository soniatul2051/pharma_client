import { apiClient, unwrap } from '@/shared/lib/apiClient';
import type { Business } from '@/shared/types';

export const getMyBusiness = () => unwrap<Business>(apiClient.get('/businesses/me'));

export const updateBusiness = (id: string, payload: Partial<Business>) =>
  unwrap<Business>(apiClient.patch(`/businesses/${id}`, payload));

export const uploadBusinessLogo = (id: string, file: File) => {
  const form = new FormData();
  form.append('file', file);
  return unwrap<Business>(apiClient.patch(`/businesses/${id}/logo`, form));
};

export const uploadBusinessSignature = (id: string, file: File) => {
  const form = new FormData();
  form.append('file', file);
  return unwrap<Business>(apiClient.patch(`/businesses/${id}/signature`, form));
};

export const uploadBusinessDocument = (id: string, key: string, file: File) => {
  const form = new FormData();
  form.append('file', file);
  return unwrap<Business>(apiClient.patch(`/businesses/${id}/documents/${key}`, form));
};
