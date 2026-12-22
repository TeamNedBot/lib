import type { Logger } from '@teamnedbot/logger';

export type HTTPMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' | 'HEAD' | 'OPTIONS';

export interface HTTPResponse<T = unknown> {
    data: T;
    status: number;
    statusText: string;
    headers: Headers;
    url: string;
}

export interface HTTPClientOptions {
    logger: Logger;
    userAgent: string;
    timeout?: number;
    retries?: number;
    retryDelay?: number;
    retryStatusCodes?: number[];
}

export interface HTTPRequestConfig {
    headers?: HeadersInit;
    params?: Record<string, unknown>;
    query?: Record<string, unknown>;
    timeout?: number;
    signal?: AbortSignal;
    retries?: number;
    retryDelay?: number;
    retryStatusCodes?: number[];
}

export class HTTPClient {
    private readonly logger: Logger;
    private readonly userAgent: string;
    private readonly timeout: number;
    private readonly retries: number;
    private readonly retryDelay: number;
    private readonly retryStatusCodes: number[];

    public constructor(options: HTTPClientOptions) {
        this.logger = options.logger.child({ context: 'HTTP Client' });
        this.userAgent = options.userAgent;
        this.timeout = options.timeout ?? 0;
        this.retries = options.retries ?? 0;
        this.retryDelay = options.retryDelay ?? 500;
        this.retryStatusCodes = options.retryStatusCodes ?? [408, 429, 500, 502, 503, 504];

        if (!Number.isFinite(this.timeout) || this.timeout < 0) {
            throw new RangeError('timeout must be a non-negative number');
        }

        if (!Number.isInteger(this.retries) || this.retries < 0) {
            throw new RangeError('retries must be a non-negative integer');
        }

        if (!Number.isFinite(this.retryDelay) || this.retryDelay < 0) {
            throw new RangeError('retryDelay must be a non-negative number');
        }
    }

    /**
     * Sends a GET request
     */
    public get<T = unknown>(url: string, config?: HTTPRequestConfig): Promise<HTTPResponse<T>> {
        return this.request<T>('GET', url, undefined, config);
    }

    /**
     * Sends a POST request
     */
    public post<T = unknown>(url: string, data?: unknown, config?: HTTPRequestConfig): Promise<HTTPResponse<T>> {
        return this.request<T>('POST', url, data, config);
    }

    /**
     * Sends a PUT request
     */
    public put<T = unknown>(url: string, data?: unknown, config?: HTTPRequestConfig): Promise<HTTPResponse<T>> {
        return this.request<T>('PUT', url, data, config);
    }

    /**
     * Sends a PATCH request
     */
    public patch<T = unknown>(url: string, data?: unknown, config?: HTTPRequestConfig): Promise<HTTPResponse<T>> {
        return this.request<T>('PATCH', url, data, config);
    }

    /**
     * Sends a DELETE request
     */
    public delete<T = unknown>(url: string, config?: HTTPRequestConfig): Promise<HTTPResponse<T>> {
        return this.request<T>('DELETE', url, undefined, config);
    }

    /**
     * Sends a HEAD request
     */
    public head<T = unknown>(url: string, config?: HTTPRequestConfig): Promise<HTTPResponse<T>> {
        return this.request<T>('HEAD', url, undefined, config);
    }

    /**
     * Sends an OPTIONS request
     */
    public options<T = unknown>(url: string, config?: HTTPRequestConfig): Promise<HTTPResponse<T>> {
        return this.request<T>('OPTIONS', url, undefined, config);
    }

    /**
     * Sends an HTTP request
     */
    public async request<T = unknown>(method: HTTPMethod, input: string, data?: unknown, config: HTTPRequestConfig = {}): Promise<HTTPResponse<T>> {
        const url = new URL(input);
        const params = config.params ?? config.query;

        for (const [key, value] of Object.entries(params ?? {})) {
            if (value === undefined || value === null) continue;

            if (Array.isArray(value)) {
                for (const item of value) url.searchParams.append(key, String(item));
            } else {
                url.searchParams.set(key, String(value));
            }
        }

        const headers = new Headers(config.headers);
        headers.set('User-Agent', this.userAgent);
        let body: BodyInit | undefined;

        if (data !== undefined) {
            if (typeof data === 'string' || data instanceof Blob || data instanceof ArrayBuffer || ArrayBuffer.isView(data) || data instanceof URLSearchParams || data instanceof FormData) {
                body = data as BodyInit;
            } else {
                body = JSON.stringify(data);
                if (!headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
            }
        }

        const maxRetries = config.retries ?? this.retries;
        const delay = config.retryDelay ?? this.retryDelay;
        const timeout = config.timeout ?? this.timeout;
        const retryableStatuses = config.retryStatusCodes ?? this.retryStatusCodes;
        const canRetry = ['GET', 'HEAD', 'OPTIONS', 'PUT', 'DELETE'].includes(method);

        if (!Number.isFinite(timeout) || timeout < 0) {
            throw new RangeError('timeout must be a non-negative number');
        }

        if (!Number.isFinite(delay) || delay < 0) {
            throw new RangeError('retryDelay must be a non-negative number');
        }

        if (!Number.isInteger(maxRetries) || maxRetries < 0) {
            throw new RangeError('retries must be a non-negative integer');
        }

        this.logger.verbose(`Sending ${method} request to ${url.toString()}`);

        for (let attempt = 0; ; attempt++) {
            const controller = timeout > 0 ? new AbortController() : undefined;
            const timeoutId = controller && timeout > 0 ? setTimeout(() => controller.abort(new Error('Request timed out')), timeout) : undefined;
            const signal = config.signal && controller
                ? AbortSignal.any([config.signal, controller.signal])
                : config.signal ?? controller?.signal;

            try {
                const response = await fetch(url, {
                    method,
                    headers,
                    ...(body === undefined ? {} : { body }),
                    ...(signal === undefined ? {} : { signal })
                });

                const text = method === 'HEAD' ? '' : await response.text();
                let parsed: unknown = text;

                if (text.length > 0) {
                    try {
                        parsed = JSON.parse(text);
                    } catch {
                        parsed = text;
                    }
                } else {
                    parsed = null;
                }

                if (canRetry && attempt < maxRetries && retryableStatuses.includes(response.status)) {
                    this.logger.warn(`Retrying ${method} ${url.toString()} after status ${response.status}`);
                    await this.wait(delay * (attempt + 1));
                    continue;
                }

                this.logger.verbose(`Received ${response.status} from ${method} ${url.toString()}`);

                return {
                    data: parsed as T,
                    status: response.status,
                    statusText: response.statusText,
                    headers: response.headers,
                    url: response.url
                };
            } catch (error) {
                if (!canRetry || attempt >= maxRetries || config.signal?.aborted) throw error;
                this.logger.warn(`Retrying ${method} ${url.toString()} after request error`);
                await this.wait(delay * (attempt + 1));
            } finally {
                if (timeoutId !== undefined) clearTimeout(timeoutId);
            }
        }
    }

    private wait(milliseconds: number): Promise<void> {
        return new Promise(resolve => setTimeout(resolve, milliseconds));
    }
}