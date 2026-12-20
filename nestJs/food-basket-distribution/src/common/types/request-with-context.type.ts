import type { Request } from 'express';
import type { AuthenticatedUser } from '../../auth/types/authenticated-user.type.js';

export interface RequestWithContext extends Request {
  requestId?: string;
  requestStartedAt?: number;
  user?: AuthenticatedUser;
}
