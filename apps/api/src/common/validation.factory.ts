import type { ValidationError } from 'class-validator';
import { ApiError } from './errors/api-error';

/** Turns class-validator errors into our documented 400 shape (first message). */
export function validationExceptionFactory(errors: ValidationError[]): ApiError {
  const first = errors[0]?.constraints;
  const message = first ? Object.values(first)[0] : undefined;
  return ApiError.badRequest(message ?? 'The request was invalid.');
}
