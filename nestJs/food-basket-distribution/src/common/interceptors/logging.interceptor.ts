import {
  CallHandler,
  ExecutionContext,
  Injectable,
  Logger,
  NestInterceptor,
} from '@nestjs/common';
import type { Response } from 'express';
import type { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import type { RequestWithContext } from '../types/request-with-context.type.js';

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger('HTTP');

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    if (context.getType() !== 'http') {
      return next.handle();
    }

    const http = context.switchToHttp();
    const request = http.getRequest<RequestWithContext>();
    const response = http.getResponse<Response>();

    return next.handle().pipe(
      tap(() => {
        const duration = Date.now() - (request.requestStartedAt ?? Date.now());
        const userId = request.user ? ` userId=${request.user.id}` : '';

        this.logger.log(
          `${request.method} ${request.originalUrl} ${response.statusCode} ${duration}ms requestId=${request.requestId ?? 'unknown'}${userId}`,
        );
      }),
    );
  }
}
