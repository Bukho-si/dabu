export interface PlatformOverview {
  organizations: number;
  members: number;
  verified_payments: number;
  verified_amount_minor: number;
  open_cycles: number;
  pending_requests: number;
}

export interface PlatformOperator {
  user_id: string;
  display_name: string;
  operator_role: 'owner' | 'operator' | 'support';
  granted_at: string;
}

export type OperatorRequestStatus = 'pending' | 'approved' | 'rejected';

export interface OperatorRequest {
  id: string;
  user_id: string;
  status: OperatorRequestStatus;
  requested_at: string;
}

export interface PlatformAdapter {
  amOperator(userId: string): Promise<boolean>;
  overview(): Promise<PlatformOverview>;
  listOperators(): Promise<PlatformOperator[]>;
  listRequests(): Promise<OperatorRequest[]>;
  requestOperator(): Promise<string>;
  reviewRequest(requestId: string, approve: boolean): Promise<void>;
  grantOperator(userId: string): Promise<void>;
  revokeOperator(userId: string): Promise<void>;
}
