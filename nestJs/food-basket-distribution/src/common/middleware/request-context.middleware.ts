import { randomUUID } from 'node:crypto';
import { Injectable, type NestMiddleware } from '@nestjs/common';
import type { NextFunction, Response } from 'express';
import type { RequestWithContext } from '../types/request-with-context.type.js';

const SAFE_REQUEST_ID_PATTERN = /^[A-Za-z0-9._:-]{1,100}$/;

@Injectable()
export class RequestContextMiddleware implements NestMiddleware {
  use(
    request: RequestWithContext,
    response: Response,
    next: NextFunction,
  ): void {
    const providedRequestId = request.header('x-request-id')?.trim();
    const requestId =
      providedRequestId && SAFE_REQUEST_ID_PATTERN.test(providedRequestId)
        ? providedRequestId
        : randomUUID();

    request.requestId = requestId;
    request.requestStartedAt = Date.now();
    response.setHeader('x-request-id', requestId);

    next();
  }
}
