import { api } from '@/api';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

export interface TaskUser {
  accountId: number;
  id: number;
  name: string;
}

export interface Task {
  id: number;
  accountId: number;
  user: TaskUser | null;
  text: string;
  organization: any;
  person: any;
  deal: { id: string; title: string } | null;
  dueDate: string | null;
  finishedAt: string | null;
  finishedBy: TaskUser | null;
  createdAt: string | null;
  updatedAt: string | null;
  assignedUsers: TaskUser[];
  metrics: { id: number; name: string; value: number }[];
  type: string;
  _webUrl: string;
}

export interface TasksResponse {
  data: Task[];
  meta: {
    totalCount: number | null;
  };
  links: {
    self: string;
    next?: string | null;
  };
}

const getThirtyDaysAgoString = (): string => {
  const date = new Date();
  date.setDate(date.getDate() - 30);
  return date.toISOString().substring(0, 10);
};

const fetchTasks = async (personId: number): Promise<Task[]> => {
  const response = await api.get<TasksResponse>(`/people/${personId}/tasks?dueDateGt=${getThirtyDaysAgoString()}`);
  return response.data.data || [];
};

export const useTasks = (personId: number, enabled: boolean) => {
  return useQuery({
    queryKey: ['tasks', personId],
    queryFn: () => fetchTasks(personId),
    enabled,
  });
};

const fetchAllTasks = async (page: number): Promise<TasksResponse> => {
  const response = await api.get<TasksResponse>(`/tasks?dueDateGt=${getThirtyDaysAgoString()}&page=${page}`);
  return response.data;
};

export const useAllTasks = (page: number, enabled: boolean) => {
  return useQuery({
    queryKey: ['tasks', 'all', page],
    queryFn: () => fetchAllTasks(page),
    enabled,
  });
};

export interface CreateTaskPayload {
  text: string;
  type: 'LIGACAO' | 'WHATSAPP' | 'EMAIL' | 'PROPOSTA' | 'REUNIAO' | 'VISITA';
  dueDate?: string;
  assignedUsers?: number[];
}

export const useCreateTask = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ personId, payload }: { personId: number, payload: CreateTaskPayload }) => {
      const response = await api.post(`/people/${personId}/tasks`, payload);
      return response.data;
    },
    onSuccess: (_, { personId }) => {
      queryClient.invalidateQueries({ queryKey: ['tasks', personId] });
      queryClient.invalidateQueries({ queryKey: ['tasks', 'all'] });
    },
  });
};
