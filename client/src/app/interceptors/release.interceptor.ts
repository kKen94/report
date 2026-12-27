import { HttpErrorResponse, type HttpEvent, type HttpInterceptorFn, HttpResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { tap } from 'rxjs';
import { CONSTANTS } from '@constants';
import { API_RELEASE } from '@helpers';

/**
 * Keeps the release each answer of the api comes from, a refusal included. An answer that does not say it tells nothing:
 * a proxy gave it, such as the page of the login.
 */
export const releaseInterceptor: HttpInterceptorFn = (request, next) => {
  const release = inject(API_RELEASE);
  const read = (answer: unknown): void => {
    if (!(answer instanceof HttpResponse) && !(answer instanceof HttpErrorResponse)) return;
    release.update(last => answer.headers.get(CONSTANTS.RELEASE_HEADER) ?? last);
  };
  return next(request).pipe(tap<HttpEvent<unknown>>({ next: read, error: read }));
};
