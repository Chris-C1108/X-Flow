import type { HttpRequestOptions, HttpResponse, RuntimeAdapter } from './adapter';

const getOrigin = () => {
    const frozen = (window as any).__XFLOW_ORIGIN__;
    if (typeof frozen === 'string' && frozen && frozen !== 'null' && !frozen.includes('about:blank')) return frozen;
    const current = window.location.origin;
    if (current && current !== 'null' && !current.includes('about:blank')) return current;
    return 'https://twihub.link';
};

const parseStorageValue = <T>(raw: unknown, fallback: T): T => {
    if (raw === undefined || raw === null || raw === '') return fallback;
    if (typeof raw !== 'string') return raw as T;
    try {
        return JSON.parse(raw) as T;
    } catch {
        return raw as T;
    }
};

const resolveGmXmlHttpRequest = () => {
    if (typeof GM_xmlhttpRequest === 'function') {
        return GM_xmlhttpRequest;
    }
    if (typeof GM !== 'undefined' && GM && typeof GM.xmlHttpRequest === 'function') {
        return GM.xmlHttpRequest.bind(GM);
    }
    return null;
};

const resolveNativeFetch = () => {
    if (typeof window !== 'undefined' && typeof window.fetch === 'function') {
        return window.fetch.bind(window);
    }
    if (typeof globalThis !== 'undefined' && typeof globalThis.fetch === 'function') {
        return globalThis.fetch.bind(globalThis);
    }
    if (typeof fetch === 'function') {
        return fetch;
    }
    return null;
};

const gmRequest = <T = unknown>(options: HttpRequestOptions): Promise<HttpResponse<T>> => {
    return new Promise((resolve, reject) => {
        const gmXhr = resolveGmXmlHttpRequest();
        if (!gmXhr) {
            reject(new Error('GM_xmlhttpRequest is unavailable'));
            return;
        }
        try {
            gmXhr({
                method: options.method,
                url: options.url,
                headers: options.headers,
                data: options.body,
                responseType: options.responseType === 'json' ? 'json' : undefined,
                timeout: options.timeoutMs,
                onload: (res: { status: number; response: unknown; responseText?: string; finalUrl?: string }) => {
                    const text = res.responseText || (typeof res.response === 'string' ? res.response : '');
                    let data: unknown = text;
                    if (options.responseType === 'json') {
                        if (res.response !== null && typeof res.response === 'object') {
                            data = res.response;
                        } else if (text) {
                            try {
                                data = JSON.parse(text);
                            } catch {
                                data = res.response ?? text;
                            }
                        } else {
                            data = res.response;
                        }
                    }
                    resolve({
                        status: res.status,
                        data: data as T,
                        text,
                        finalUrl: res.finalUrl,
                    });
                },
                onerror: (err: { error?: unknown }) => reject(new Error(`GM_xmlhttpRequest failed: ${err?.error || 'Network error'}`)),
                ontimeout: () => reject(new Error(`Request timeout after ${options.timeoutMs || 0}ms`)),
            });
        } catch (error) {
            reject(error);
        }
    });
};

export const userscriptAdapter: RuntimeAdapter = {
    env: {
        mode: 'userscript',
        get apiBase() {
            return getOrigin();
        },
        get isAnimeHost() {
            return Boolean((window as any).__XFLOW_IS_ANIME__ ?? window.location.hostname.includes('anime'));
        },
    },
    http: {
        request<T = unknown>(options: HttpRequestOptions): Promise<HttpResponse<T>> {
            if (options.preferGm && resolveGmXmlHttpRequest()) {
                return gmRequest<T>(options);
            }

            // Check if the request is same-origin
            const isSameOrigin = (() => {
                try {
                    const u = new URL(options.url, window.location.origin);
                    return u.origin === window.location.origin;
                } catch {
                    return false;
                }
            })();

            if (isSameOrigin) {
                // Use native fetch to automatically inherit cookies (like cf_clearance) and bypass Cloudflare Turnstile/WAF
                const fetchFn = resolveNativeFetch();
                if (!fetchFn) {
                    return gmRequest<T>(options);
                }
                const fetchOpts: RequestInit = {
                    method: options.method,
                    headers: options.headers as HeadersInit,
                    credentials: 'include', // Ensure cookies are sent
                };
                if (options.body && options.method !== 'GET' && options.method !== 'HEAD') {
                    fetchOpts.body = options.body;
                }

                const useAbort = Boolean(options.timeoutMs && options.timeoutMs > 0 && typeof AbortController !== 'undefined');
                const controller = useAbort ? new AbortController() : null;
                const timeoutId = controller
                    ? setTimeout(() => controller.abort(), options.timeoutMs)
                    : null;
                if (controller) {
                    fetchOpts.signal = controller.signal;
                }

                return Promise.resolve()
                    .then(() => fetchFn(options.url, fetchOpts))
                    .then(async (res) => {
                        const text = await res.text();
                        let data: any = text;
                        if (options.responseType === 'json') {
                            try {
                                data = JSON.parse(text);
                            } catch {
                                // Suppress parse error and fall back to raw text
                            }
                        }
                        return {
                            status: res.status,
                            data: data as T,
                            text: text,
                            finalUrl: res.url,
                        };
                    })
                    .catch((err) => {
                        if (err && typeof err === 'object' && (err as { name?: string }).name === 'AbortError') {
                            throw new Error(`Request timeout after ${options.timeoutMs || 0}ms`);
                        }
                        console.warn(`X-Flow: Native fetch failed, falling back to GM_xmlhttpRequest`, err);
                        return gmRequest<T>(options);
                    })
                    .finally(() => {
                        if (timeoutId !== null) clearTimeout(timeoutId);
                    });
            }

            return gmRequest<T>(options);
        }
    },
    storage: {
        get<T>(key: string, fallback: T): T {
            try {
                const raw = GM_getValue(key, '');
                return parseStorageValue(raw, fallback);
            } catch {
                return fallback;
            }
        },
        set<T>(key: string, value: T): void {
            try {
                GM_setValue(key, JSON.stringify(value));
            } catch {
            }
        },
    },
};
