import { STATUS_CODES } from 'node:http';
import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Response } from 'express';
import type { RequestWithContext } from '../types/request-with-context.type.js';

interface ErrorResponse {
  statusCode: number;
  message: string | string[];
  error: string;
}

interface ErrorWithCode {
  code?: unknown;
  meta?: unknown;
}

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(GlobalExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const request = http.getRequest<RequestWithContext>();
    const response = http.getResponse<Response>();
    const errorResponse = this.toErrorResponse(exception);
    const duration = Date.now() - (request.requestStartedAt ?? Date.now());
    const requestId = request.requestId ?? 'unknown';
    const logContext = `${request.method} ${request.originalUrl} ${errorResponse.statusCode} ${duration}ms requestId=${requestId}`;

    if (errorResponse.statusCode >= HttpStatus.INTERNAL_SERVER_ERROR) {
      const stack = exception instanceof Error ? exception.stack : undefined;
      this.logger.error(logContext, stack);
    } else {
      const message = Array.isArray(errorResponse.message)
        ? errorResponse.message.join(', ')
        : errorResponse.message;
      this.logger.warn(`${logContext} message=${message}`);
    }

    response.status(errorResponse.statusCode).json({
      ...errorResponse,
      timestamp: new Date().toISOString(),
      path: request.originalUrl,
      method: request.method,
      requestId,
    });
  }

  private toErrorResponse(exception: unknown): ErrorResponse {
    if (exception instanceof HttpException) {
      return this.fromHttpException(exception);
    }

    const prismaResponse = this.fromPrismaException(exception);

    if (prismaResponse) {
      return prismaResponse;
    }

    return {
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      message: 'Internal server error',
      error: 'Internal Server Error',
    };
  }

  private fromHttpException(exception: HttpException): ErrorResponse {
    const statusCode = exception.getStatus();
    const response = exception.getResponse();

    if (typeof response === 'string') {
      return {
        statusCode,
        message: response,
        error: STATUS_CODES[statusCode] ?? 'Error',
      };
    }

    const body = response as Record<string, unknown>;

    return {
      statusCode,
      message: this.isMessage(body.message) ? body.message : exception.message,
      error:
        typeof body.error === 'string'
          ? body.error
          : (STATUS_CODES[statusCode] ?? 'Error'),
    };
  }

  private fromPrismaException(exception: unknown): ErrorResponse | null {
    const code = this.getPrismaCode(exception);

    switch (code) {
      case 'P2000':
      case 'P2023':
        return this.createError(
          HttpStatus.BAD_REQUEST,
          'A provided value is invalid or too large for the database',
        );
      case 'P2002':
        return this.createError(
          HttpStatus.CONFLICT,
          this.getUniqueConstraintMessage(exception),
        );
      case 'P2003':
        return this.createError(
          HttpStatus.CONFLICT,
          'The request conflicts with related data',
        );
      case 'P2025':
        return this.createError(
          HttpStatus.NOT_FOUND,
          'The requested record was not found',
        );
      case 'P2034':
        return this.createError(
          HttpStatus.CONFLICT,
          'The request conflicted with another operation; please try again',
        );
      case 'P1000':
      case 'P1001':
      case 'P1002':
      case 'P1008':
      case 'P1017':
        return this.createError(
          HttpStatus.SERVICE_UNAVAILABLE,
          'Database service is temporarily unavailable',
        );
      case 'P2039':
        return this.fromDriverAdapterException(exception);
      default:
        return null;
    }
  }

  private fromDriverAdapterException(exception: unknown): ErrorResponse {
    const originalCode = this.getOriginalDatabaseCode(exception);

    switch (originalCode) {
      case '22003':
      case '22P02':
        return this.createError(
          HttpStatus.BAD_REQUEST,
          'A provided value is invalid or too large for the database',
        );
      case '23505':
        return this.createError(
          HttpStatus.CONFLICT,
          this.getUniqueConstraintMessage(exception),
        );
      case '23503':
        return this.createError(
          HttpStatus.CONFLICT,
          'The request conflicts with related data',
        );
      case '23514':
        return this.createError(
          HttpStatus.BAD_REQUEST,
          'The provided data violates a database constraint',
        );
      default:
        return this.createError(
          HttpStatus.INTERNAL_SERVER_ERROR,
          'Internal server error',
        );
    }
  }

  private getUniqueConstraintMessage(exception: unknown): string {
    const details = this.stringifyDetails(
      (exception as ErrorWithCode | null)?.meta ?? {},
    );

    if (details.includes('email')) {
      return 'Email is already in use';
    }

    if (details.includes('phone')) {
      return 'Phone number is already in use';
    }

    if (
      details.includes('familyid_campaignid') ||
      (details.includes('familyid') && details.includes('campaignid'))
    ) {
      return 'This family has already received a basket from this campaign';
    }

    return 'A record with the same unique value already exists';
  }

  private stringifyDetails(value: unknown): string {
    try {
      return JSON.stringify(value, (_key, item: unknown) =>
        typeof item === 'bigint' ? item.toString() : item,
      ).toLowerCase();
    } catch {
      return String(value).toLowerCase();
    }
  }

  private getPrismaCode(exception: unknown): string | null {
    if (typeof exception !== 'object' || exception === null) {
      return null;
    }

    const code = (exception as ErrorWithCode).code;
    return typeof code === 'string' && /^P\d{4}$/.test(code) ? code : null;
  }

  private getOriginalDatabaseCode(exception: unknown): string | null {
    if (typeof exception !== 'object' || exception === null) {
      return null;
    }

    const meta = (exception as ErrorWithCode).meta;

    if (typeof meta !== 'object' || meta === null) {
      return null;
    }

    const driverAdapterError = (meta as Record<string, unknown>)[
      'driverAdapterError'
    ];

    if (typeof driverAdapterError !== 'object' || driverAdapterError === null) {
      return null;
    }

    const cause = (driverAdapterError as Record<string, unknown>)['cause'];

    if (typeof cause !== 'object' || cause === null) {
      return null;
    }

    const originalCode = (cause as Record<string, unknown>)['originalCode'];
    return typeof originalCode === 'string' ? originalCode : null;
  }

  private createError(statusCode: number, message: string): ErrorResponse {
    return {
      statusCode,
      message,
      error: STATUS_CODES[statusCode] ?? 'Error',
    };
  }

  private isMessage(value: unknown): value is string | string[] {
    return (
      typeof value === 'string' ||
      (Array.isArray(value) && value.every((item) => typeof item === 'string'))
    );
  }
}
