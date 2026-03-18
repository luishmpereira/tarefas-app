import { api } from '@/api';
import { keepPreviousData, useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';

// --- TIPAGENS BASEADAS NO SEU JSON ---

export interface ContactDetails {
  email: string | null;
  work: string | null;
  mobile: string | null;
  whatsapp: string | null;
}

export interface UserInfo {
  accountId: number;
  id: number;
  name: string;
}

export interface Category {
  id: number;
  name: string;
}

export interface Person {
  id: number;
  name: string;
  organization: { id: number; name: string; email?: string | null } | null; // Corresponde à Empresa
  category: Category | null;
  ownerUser: UserInfo | null;  // Corresponde ao Responsável
  contact: ContactDetails;
  ranking: number;
  avatar: string | null;
  role: string | null;
}

export interface PeopleResponse {
  data: Person[];
  meta: {
    totalCount: number;
  };
  links: {
    self: string;
    next: string | null;
  };
}

const fetchPeople = async (page: number, name?: string, role?: string): Promise<PeopleResponse> => {
  let url = `/people?page=${page}&per_page=50`;
  if (name) url += `&name=${encodeURIComponent(name)}`;
  if (role) url += `&role=${encodeURIComponent(role)}`;

  const response = await api.get<PeopleResponse>(url);
  return response.data;
};

export const usePeople = (page: number = 1, name?: string, role?: string) => {
  return useQuery({
    queryKey: ['people', page, name, role],
    queryFn: () => fetchPeople(page, name, role),
    placeholderData: keepPreviousData
  });
};

export const useUpdatePerson = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, payload }: { id: number; payload: { role: string | null } }) => {
      const response = await api.put(`/people/${id}`, payload);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['people'] });
    },
  });
};