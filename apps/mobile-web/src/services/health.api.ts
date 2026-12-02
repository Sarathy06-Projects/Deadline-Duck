import type { HealthPayload } from '@app/shared';
import { apiRequest } from './apiClient';

export const healthApi = {
  async check(): Promise<HealthPayload> {
    const res = await apiRequest<HealthPayload>('/api/health');
    return res.data;
  },
};
