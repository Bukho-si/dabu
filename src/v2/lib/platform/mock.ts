import type {
  OperatorRequest,
  PlatformAdapter,
  PlatformOperator,
  PlatformOverview,
} from './types';

const now = new Date().toISOString();

let operators: PlatformOperator[] = [
  { user_id: '00000000-0000-0000-0000-000000000099', display_name: 'Demo Operator', operator_role: 'owner', granted_at: now },
];

let requests: OperatorRequest[] = [
  {
    id: '00000000-0000-0000-0000-000000000301',
    user_id: '00000000-0000-0000-0000-000000000302',
    status: 'pending',
    requested_at: now,
  },
];

export const platformMockAdapter: PlatformAdapter = {
  async amOperator(userId: string): Promise<boolean> {
    return operators.some((o) => o.user_id === userId);
  },

  async overview(): Promise<PlatformOverview> {
    return {
      organizations: 3,
      members: 27,
      verified_payments: 41,
      verified_amount_minor: 125500,
      open_cycles: 2,
      pending_requests: requests.filter((r) => r.status === 'pending').length,
    };
  },

  async listOperators(): Promise<PlatformOperator[]> {
    return operators.map((o) => ({ ...o }));
  },

  async listRequests(): Promise<OperatorRequest[]> {
    return requests.map((r) => ({ ...r }));
  },

  async requestOperator(): Promise<string> {
    const id = crypto.randomUUID();
    requests.unshift({
      id,
      user_id: crypto.randomUUID(),
      status: 'pending',
      requested_at: now,
    });
    return id;
  },

  async reviewRequest(requestId: string, approve: boolean): Promise<void> {
    const request = requests.find((r) => r.id === requestId);
    if (!request) throw new Error('request not found');
    request.status = approve ? 'approved' : 'rejected';
    if (approve) {
      operators.push({ user_id: request.user_id, display_name: 'Operator', operator_role: 'operator', granted_at: now });
    }
  },

  async grantOperator(userId: string): Promise<void> {
    if (!operators.some((o) => o.user_id === userId)) {
      operators.push({ user_id: userId, display_name: 'Operator', operator_role: 'operator', granted_at: now });
    }
  },

  async revokeOperator(userId: string): Promise<void> {
    operators = operators.filter((o) => o.user_id !== userId);
  },
};
