// ==UserScript==
// @name               Twitter排行榜：TikTok版
// @name:zh-CN         Twitter排行榜：TikTok版
// @name:zh-TW         Twitter排行榜：TikTok版
// @name:en            X-Flow: TikTok Mode Media Ranking
// @namespace          xflow.loadingi.local
// @version            6.3.6-beta.007
// @author             Chris_C
// @description        TikTok风格上下滑动切换，PC/移动端双端适配，缩略图先行加载、进度指示、点赞、只看未读、循环播放、长按倍速、广告/弹窗/重定向屏蔽
// @description:zh-CN  TikTok风格上下滑动切换，PC/移动端双端适配，缩略图先行加载、进度指示、点赞、只看未读、循环播放、长按倍速、广告/弹窗/重定向屏蔽
// @description:zh-TW  TikTok風格上下滑動切換，PC/移動端雙端適配，縮略圖先行載入、進度指示、點讚、只看未讀、循環播放、長按倍速、廣告/彈窗/重新導向屏蔽
// @description:en     TikTok-style vertical video browsing experience, optimized for PC/Mobile, preloads, speed control and anti-redirects.
// @license            Apache-2.0
// @downloadURL        https://raw.githubusercontent.com/Chris-C1108/X-Flow/dev/dist/userscript/x-flow.user.js
// @updateURL          https://raw.githubusercontent.com/Chris-C1108/X-Flow/dev/dist/userscript/x-flow.meta.js
// @match              *://pektino.com/*
// @match              *://*.pektino.com/*
// @match              *://x-ero-anime.com/*
// @match              *://*.x-ero-anime.com/*
// @match              *://truvaze.com/*
// @match              *://*.truvaze.com/*
// @match              *://twitter-ero-video-ranking.com/*
// @match              *://*.twitter-ero-video-ranking.com/*
// @match              *://twihub.net/*
// @match              *://*.twihub.net/*
// @match              *://twihub.link/*
// @match              *://*.twihub.link/*
// @match              *://twikeep.com/*
// @match              *://*.twikeep.com/*
// @match              *://twiidol.com/*
// @match              *://*.twiidol.com/*
// @match              *://twiigle.com/*
// @match              *://*.twiigle.com/*
// @match              *://monsnode.com/*
// @match              *://*.monsnode.com/*
// @match              *://twivideo.net/*
// @match              *://*.twivideo.net/*
// @match              *://xiaohuangniao.me/*
// @match              *://*.xiaohuangniao.me/*
// @match              *://twidouga.net/*
// @match              *://*.twidouga.net/*
// @match              *://javtwi.com/*
// @match              *://*.javtwi.com/*
// @match              *://xhotvideo.com/*
// @match              *://*.xhotvideo.com/*
// @match              *://uraaka-times.com/*
// @match              *://*.uraaka-times.com/*
// @match              *://twixive.net/*
// @match              *://*.twixive.net/*
// @connect            pektino.com
// @connect            x-ero-anime.com
// @connect            video.twimg.com
// @connect            pbs.twimg.com
// @connect            truvaze.com
// @connect            twitter-ero-video-ranking.com
// @connect            twihub.net
// @connect            twihub.link
// @connect            twixive.net
// @connect            data.twixive.net
// @connect            api.twixive.net
// @connect            raw.githubusercontent.com
// @connect            *
// @grant              GM.openInTab
// @grant              GM.setClipboard
// @grant              GM.xmlHttpRequest
// @grant              GM_addStyle
// @grant              GM_addValueChangeListener
// @grant              GM_deleteValue
// @grant              GM_getValue
// @grant              GM_info
// @grant              GM_openInTab
// @grant              GM_removeValueChangeListener
// @grant              GM_setClipboard
// @grant              GM_setValue
// @grant              GM_xmlhttpRequest
// @inject-into        auto
// @run-at             document-start
// @noframes
// ==/UserScript==

(function() {
  "use strict";
  (() => {
    try {
      if (window.self !== window.top) return;
      const cfSelector = '#challenge-form,#cf-challenge-running,#challenge-running,#challenge-stage,#turnstile-wrapper,.cf-browser-verification,input[name="cf_chl_tk"],form[action*="__cf_chl_"],script[src*="/cdn-cgi/challenge-platform/"],script[src*="challenges.cloudflare.com/turnstile"]';
      const title = String(document.title || "").trim();
      const isCf = Boolean(
        window._cf_chl_opt || title === "Just a moment..." || title === "\u8BF7\u7A0D\u5019..." || title === "Attention Required! | Cloudflare" || title === "Checking your browser..." || typeof document.querySelector === "function" && document.querySelector(cfSelector)
      );
      if (isCf) {
        console.log("X-Flow: Cloudflare challenge detected, skipping preboot banner");
        return;
      }
      if (window.__XFLOW_PREBOOT__) return;
      window.__XFLOW_PREBOOT__ = true;
      const root = document.documentElement;
      if (!root) return;
      root.style.background = "#000";
      root.style.overflow = "hidden";
      const style = document.createElement("style");
      style.id = "xflow-preboot-banner-style";
      style.textContent = 'html,body{background:#000!important;overflow:hidden!important;}html::before{content:"";position:fixed;inset:0;z-index:2147483646;background:linear-gradient(160deg,#0D0D12 0%,#131320 40%,#0D0D12 100%);pointer-events:none;}html::after{content:"X-FLOW LOADING";position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:2147483647;color:rgba(255,255,255,.86);font:700 14px/1.2 -apple-system,BlinkMacSystemFont,sans-serif;letter-spacing:.36em;pointer-events:none;text-shadow:0 0 24px rgba(130,80,255,.35);}';
      (document.head || root).appendChild(style);
      const cleanup = () => document.getElementById("xflow-preboot-banner-style")?.remove();
      window.addEventListener("xflow:booted", cleanup, { once: true });
      setTimeout(cleanup, 7e3);
    } catch (_) {
    }
  })();
  const getOrigin = () => {
    const frozen = window.__XFLOW_ORIGIN__;
    if (typeof frozen === "string" && frozen && frozen !== "null" && !frozen.includes("about:blank")) return frozen;
    const current = window.location.origin;
    if (current && current !== "null" && !current.includes("about:blank")) return current;
    return "https://twihub.link";
  };
  const parseStorageValue = (raw, fallback) => {
    if (raw === void 0 || raw === null || raw === "") return fallback;
    if (typeof raw !== "string") return raw;
    try {
      return JSON.parse(raw);
    } catch {
      return raw;
    }
  };
  const resolveGmXmlHttpRequest = () => {
    if (typeof GM_xmlhttpRequest === "function") {
      return GM_xmlhttpRequest;
    }
    if (typeof GM !== "undefined" && GM && typeof GM.xmlHttpRequest === "function") {
      return GM.xmlHttpRequest.bind(GM);
    }
    return null;
  };
  const resolveNativeFetch = () => {
    if (typeof window !== "undefined" && typeof window.fetch === "function") {
      return window.fetch.bind(window);
    }
    if (typeof globalThis !== "undefined" && typeof globalThis.fetch === "function") {
      return globalThis.fetch.bind(globalThis);
    }
    if (typeof fetch === "function") {
      return fetch;
    }
    return null;
  };
  const gmRequest = (options) => {
    return new Promise((resolve, reject) => {
      const gmXhr = resolveGmXmlHttpRequest();
      if (!gmXhr) {
        reject(new Error("GM_xmlhttpRequest is unavailable"));
        return;
      }
      try {
        gmXhr({
          method: options.method,
          url: options.url,
          headers: options.headers,
          data: options.body,
          responseType: options.responseType === "json" ? "json" : void 0,
          timeout: options.timeoutMs,
          onload: (res) => {
            const text = res.responseText || (typeof res.response === "string" ? res.response : "");
            let data = text;
            if (options.responseType === "json") {
              if (res.response !== null && typeof res.response === "object") {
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
              data,
              text,
              finalUrl: res.finalUrl
            });
          },
          onerror: (err) => reject(new Error(`GM_xmlhttpRequest failed: ${err?.error || "Network error"}`)),
          ontimeout: () => reject(new Error(`Request timeout after ${options.timeoutMs || 0}ms`))
        });
      } catch (error) {
        reject(error);
      }
    });
  };
  const userscriptAdapter = {
    env: {
      mode: "userscript",
      get apiBase() {
        return getOrigin();
      },
      get isAnimeHost() {
        return Boolean(window.__XFLOW_IS_ANIME__ ?? window.location.hostname.includes("anime"));
      }
    },
    http: {
      request(options) {
        if (options.preferGm && resolveGmXmlHttpRequest()) {
          return gmRequest(options);
        }
        const isSameOrigin = (() => {
          try {
            const u = new URL(options.url, window.location.origin);
            return u.origin === window.location.origin;
          } catch {
            return false;
          }
        })();
        if (isSameOrigin) {
          const fetchFn = resolveNativeFetch();
          if (!fetchFn) {
            return gmRequest(options);
          }
          const fetchOpts = {
            method: options.method,
            headers: options.headers,
            credentials: "include"
          };
          if (options.body && options.method !== "GET" && options.method !== "HEAD") {
            fetchOpts.body = options.body;
          }
          const useAbort = Boolean(options.timeoutMs && options.timeoutMs > 0 && typeof AbortController !== "undefined");
          const controller = useAbort ? new AbortController() : null;
          const timeoutId = controller ? setTimeout(() => controller.abort(), options.timeoutMs) : null;
          if (controller) {
            fetchOpts.signal = controller.signal;
          }
          return Promise.resolve().then(() => fetchFn(options.url, fetchOpts)).then(async (res) => {
            const text = await res.text();
            let data = text;
            if (options.responseType === "json") {
              try {
                data = JSON.parse(text);
              } catch {
              }
            }
            return {
              status: res.status,
              data,
              text,
              finalUrl: res.url
            };
          }).catch((err) => {
            if (err && typeof err === "object" && err.name === "AbortError") {
              throw new Error(`Request timeout after ${options.timeoutMs || 0}ms`);
            }
            console.warn(`X-Flow: Native fetch failed, falling back to GM_xmlhttpRequest`, err);
            return gmRequest(options);
          }).finally(() => {
            if (timeoutId !== null) clearTimeout(timeoutId);
          });
        }
        return gmRequest(options);
      }
    },
    storage: {
      get(key, fallback) {
        try {
          const raw = GM_getValue(key, "");
          return parseStorageValue(raw, fallback);
        } catch {
          return fallback;
        }
      },
      set(key, value) {
        try {
          GM_setValue(key, JSON.stringify(value));
        } catch {
        }
      }
    }
  };
  function getRuntimeAdapter() {
    return userscriptAdapter;
  }
  const SITE_REGISTRY = [
    {
      key: "pektino",
      name: "Pektino",
      url: "https://pektino.com",
      domains: ["pektino.com"],
      mirrorDomains: ["truvaze.com", "x-ero-anime.com", "twitter-ero-video-ranking.com"],
      announcementUrl: "https://t.me/twittervideoranking"
    },
    {
      key: "twihub",
      name: "TwiHub",
      url: "https://twihub.link",
      domains: ["twihub.link"],
      mirrorDomains: ["twihub.net"]
    },
    {
      key: "twikeep",
      name: "TwiKeep",
      url: "https://www.twikeep.com",
      domains: ["twikeep.com"]
    },
    {
      key: "twiidol",
      name: "TwiIdol",
      url: "https://www.twiidol.com",
      domains: ["twiidol.com"]
    },
    {
      key: "twiigle",
      name: "Twiigle",
      url: "https://twiigle.com",
      domains: ["twiigle.com"]
    },
    {
      key: "monsnode",
      name: "Monsnode",
      url: "https://monsnode.com",
      domains: ["monsnode.com"]
    },
    {
      key: "twivideo",
      name: "TwiVideo",
      url: "https://twivideo.net",
      domains: ["twivideo.net"]
    },
    {
      key: "xiaohuangniao",
      name: "\u5C0F\u9EC4\u9E1F",
      nameI18nKey: "siteXiaoHuangNiao",
      url: "https://xiaohuangniao.me",
      domains: ["xiaohuangniao.me"]
    },
    {
      key: "twidouga",
      name: "TwiDouga",
      url: "https://www.twidouga.net",
      domains: ["twidouga.net"]
    },
    {
      key: "javtwi",
      name: "JavTwi",
      url: "https://javtwi.com",
      domains: ["javtwi.com"],
      announcementUrl: "https://twitter.com/JAVTWI_COM"
    },
    {
      key: "xhotvideo",
      name: "XHotVideo",
      url: "https://xhotvideo.com",
      domains: ["xhotvideo.com"]
    },
    {
      key: "uraaka-times",
      name: "UraakaTimes",
      url: "https://uraaka-times.com",
      domains: ["uraaka-times.com"],
      legacyBookmarkKeys: ["uraakatimes"]
    },
    {
      key: "twixive",
      name: "TwiXive",
      url: "https://twixive.net/ranking/24h",
      domains: ["twixive.net"]
    }
  ];
  function matchesSiteDefinition(site, hostname) {
    const cleanHost = (hostname || "").toLowerCase();
    if (!cleanHost) return false;
    const allDomains = site.mirrorDomains ? [...site.domains, ...site.mirrorDomains] : site.domains;
    return allDomains.some((d) => cleanHost === d || cleanHost.endsWith(`.${d}`) || cleanHost.includes(d));
  }
  function resolveSiteByHostname(hostname) {
    return SITE_REGISTRY.find((site) => matchesSiteDefinition(site, hostname));
  }
  function resolveSiteKey(hostname, fallbackKey) {
    return resolveSiteByHostname(hostname)?.key || fallbackKey || "pektino";
  }
  function normalizeBookmarkSiteKey(rawKey) {
    const cleaned = (rawKey || "").trim().toLowerCase();
    if (!cleaned) return "";
    for (const site of SITE_REGISTRY) {
      if (site.key === cleaned || site.legacyBookmarkKeys?.includes(cleaned)) {
        return site.key;
      }
    }
    return cleaned;
  }
  function parseDuration(str) {
    if (!str) return 0;
    const cleaned = str.trim();
    const parts = cleaned.split(":").map(Number);
    if (parts.some(isNaN)) return 0;
    if (parts.length === 3) {
      return parts[0] * 3600 + parts[1] * 60 + parts[2];
    }
    if (parts.length === 2) {
      return parts[0] * 60 + parts[1];
    }
    if (parts.length === 1) {
      return parts[0];
    }
    return 0;
  }
  function parseViews(str) {
    if (!str) return 0;
    const cleaned = str.trim().replace(/[^\d.KMkm万亿]/g, "");
    if (!cleaned) return 0;
    if (cleaned.endsWith("\u4E07")) {
      return parseFloat(cleaned) * 1e4;
    }
    if (cleaned.endsWith("\u4EBF")) {
      return parseFloat(cleaned) * 1e8;
    }
    const lower = cleaned.toLowerCase();
    if (lower.endsWith("m")) {
      return parseFloat(cleaned) * 1e6;
    }
    if (lower.endsWith("k")) {
      return parseFloat(cleaned) * 1e3;
    }
    return parseFloat(cleaned) || 0;
  }
  const RESERVED_TWITTER_PATHS =  new Set([
    "i",
    "intent",
    "share",
    "home",
    "explore",
    "search",
    "hashtag",
    "settings",
    "messages",
    "notifications",
    "compose",
    "login",
    "signup",
    "tos",
    "privacy",
    "web",
    "status"
  ]);
  function parseTwitterHandleFromUrl(url) {
    if (!url) return "unknown";
    try {
      const cleaned = url.trim();
      const statusMatch = cleaned.match(/(?:x|twitter)\.com\/([^/?#]+)\/status\//i);
      if (statusMatch) {
        const candidate = statusMatch[1].replace(/^@/, "");
        if (candidate && !RESERVED_TWITTER_PATHS.has(candidate.toLowerCase())) {
          return candidate;
        }
      }
      const profileMatch = cleaned.match(/(?:x|twitter)\.com\/@?([A-Za-z0-9_]{1,30})(?:[/?#]|$)/i);
      if (profileMatch) {
        const candidate = profileMatch[1];
        if (candidate && !RESERVED_TWITTER_PATHS.has(candidate.toLowerCase())) {
          return candidate;
        }
      }
      return "unknown";
    } catch {
      return "unknown";
    }
  }
  function extractText(el, selector) {
    if (!el) return "";
    const sub = el.querySelector(selector);
    return sub?.textContent?.trim() || "";
  }
  function normalizeVideoUrl(url) {
    if (!url) return "";
    let cleaned = url.trim();
    if (cleaned.startsWith("//")) {
      cleaned = `https:${cleaned}`;
    } else if (cleaned.startsWith("http://")) {
      cleaned = cleaned.replace("http://", "https://");
    }
    cleaned = cleaned.replace(/\?$/, "");
    return cleaned;
  }
  function getCanonicalVideoId(item) {
    if (!item) return "";
    const url = item.url || "";
    if (url && url.includes("video.twimg.com")) {
      try {
        const u = new URL(url);
        const path = u.pathname.replace(/^\/+/, "");
        if (path && path.length > 5) return path;
      } catch {
        const match = url.match(/(amplify_video|ext_tw_video|tweet_video)\/.+$/i);
        if (match) return match[0].split("?")[0].replace(/^\/+/, "");
      }
    }
    return String(item.id || item.url_cd || "");
  }
  function isCloudflareChallengeResponse(text, finalUrl) {
    const urlStr = String(finalUrl || "");
    if (urlStr && (urlStr.includes("/cdn-cgi/") || urlStr.includes("__cf_chl"))) {
      return true;
    }
    const body = String(text || "");
    if (!body) return false;
    return body.includes("<title>Just a moment...</title>") || body.includes("<title>\u8BF7\u7A0D\u5019...</title>") || body.includes("Attention Required! | Cloudflare") || body.includes("/cdn-cgi/challenge-platform/") || body.includes("_cf_chl_opt");
  }
  function isDirectMediaUrl(url) {
    const cleaned = String(url || "").trim();
    if (!cleaned || !cleaned.startsWith("https://") && !cleaned.startsWith("http://")) {
      return false;
    }
    if (cleaned.includes("/cdn-cgi/") || cleaned.includes("__cf_chl")) {
      return false;
    }
    return cleaned.includes("video.twimg.com") || /\.(?:mp4|m3u8|webm)(?:[?#]|$)/i.test(cleaned);
  }
  function isRetryableHttpStatus(status) {
    return status === 408 || status === 429 || status === 500 || status === 502 || status === 503 || status === 504 || status >= 520 && status <= 524;
  }
  async function requestWithRetry(requestFn, opts) {
    const maxRetries = opts?.maxRetries ?? 2;
    const baseDelayMs = opts?.baseDelayMs ?? 450;
    let lastError;
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        const res = await requestFn();
        const shouldRetry = isRetryableHttpStatus(res.status) || Boolean(opts?.shouldRetryResponse?.(res));
        if (shouldRetry && attempt < maxRetries) {
          await new Promise((r) => setTimeout(r, baseDelayMs * (attempt + 1)));
          continue;
        }
        return res;
      } catch (err) {
        lastError = err;
        if (attempt < maxRetries) {
          await new Promise((r) => setTimeout(r, baseDelayMs * (attempt + 1)));
          continue;
        }
        throw err;
      }
    }
    throw lastError instanceof Error ? lastError : new Error("Request failed after retries");
  }
  const _TwiHubAdapter = class _TwiHubAdapter2 {
    constructor() {
      this.id = "twihub";
      this.name = "TwiHub (SvelteKit)";
    }
    matches(hostname) {
      return hostname.includes("twihub.net") || hostname.includes("twihub.link");
    }
    getFilterGroups(isAnime) {
      return [
        {
          id: "range",
          title: "\u8303\u56F4 Range",
          type: "range",
          options: [
            { id: "1d", label: "24\u5C0F\u65F6", en: "24 Hours" },
            { id: "7d", label: "7\u5929\u699C", en: "7 Days" },
            { id: "30d", label: "30\u5929\u699C", en: "30 Days" },
            { id: "realtime", label: "\u6700\u65B0", en: "Latest" }
          ]
        },
        {
          id: "sort",
          title: "\u6392\u5E8F Sort",
          type: "sort",
          options: [
            { id: "pv", label: "\u6781\u9AD8\u64AD\u653E" },
            { id: "favorite", label: "\u6700\u591A\u559C\u6B22" }
          ]
        }
      ];
    }
    getBaseUrl() {
      const runtime = getRuntimeAdapter();
      return runtime.env.apiBase;
    }
    isTwiHubHost(hostname) {
      const h = (hostname || "").toLowerCase();
      return h === "twihub.net" || h.endsWith(".twihub.net") || h === "twihub.link" || h.endsWith(".twihub.link");
    }
    normalizeOriginUrl(rawPath) {
      const trimmed = (rawPath || "").trim();
      if (!trimmed) return "";
      const baseUrl = this.getBaseUrl();
      const normalized = baseUrl.endsWith("/") ? baseUrl.slice(0, -1) : baseUrl;
      try {
        const base = new URL(`${normalized}/`);
        const parsed = new URL(trimmed, base);
        if (this.isTwiHubHost(parsed.hostname) && parsed.origin !== base.origin) {
          return `${base.origin}${parsed.pathname}${parsed.search}${parsed.hash}`;
        }
        return normalizeVideoUrl(parsed.href);
      } catch {
        return normalizeVideoUrl(trimmed);
      }
    }
    buildMediaEndpoint(baseUrl) {
      const normalized = baseUrl.endsWith("/") ? baseUrl.slice(0, -1) : baseUrl;
      if (normalized.endsWith("/api")) {
        return `${normalized}/v1/posts`;
      }
      return `${normalized}/api/v1/posts`;
    }
    async fetchList(params, isAnime) {
      const runtime = getRuntimeAdapter();
      const baseUrl = this.getBaseUrl();
      const mappedRange = _TwiHubAdapter2.RANGE_MAP[params.range || "daily"] ?? params.range ?? "1d";
      const finalParams = {
        type: mappedRange,
        limit: (params.per_page || 80).toString()
      };
      if (params.cursor) {
        finalParams.cursor = params.cursor;
      }
      const url = new URL(this.buildMediaEndpoint(baseUrl), window.location.origin);
      Object.keys(finalParams).forEach((k) => {
        if (finalParams[k] !== void 0) {
          url.searchParams.append(k, finalParams[k].toString());
        }
      });
      const res = await runtime.http.request({
        method: "GET",
        url: url.toString(),
        headers: { Accept: "application/json" },
        responseType: "json",
        timeoutMs: 8e3
      });
      if (res.status >= 200 && res.status < 300) {
        const rawItems = res.data?.posts || [];
        const posts = rawItems.map((item) => {
          const directUrl = normalizeVideoUrl(item.videoUrl || item.mediaUrl || "");
          return {
            id: String(item.postId),
            url_cd: String(item.postId),
            thumbnail: normalizeVideoUrl(item.thumbnailUrl),
            favorite: item.likesCount || 0,
            pv: item.viewsCount || 0,
            duration: item.firstVideoDuration || 0,
            title: "Loading...",
            tweet_account: "loading",
            url: directUrl,
            isDetailsLoaded: Boolean(directUrl),
            originalUrl: `https://x.com/i/status/${item.postId}`
          };
        });
        if (params.sort === "pv") {
          posts.sort((a, b) => b.pv - a.pv);
        } else if (params.sort === "favorite") {
          posts.sort((a, b) => b.favorite - a.favorite);
        }
        return {
          posts,
          nextCursor: res.data?.nextCursor || "",
          hasMore: !!res.data?.hasMore
        };
      }
      throw new Error(`TwiHub API Error: ${res.status}`);
    }
    async fetchDetailHtml(postId) {
      const runtime = getRuntimeAdapter();
      const baseUrl = this.getBaseUrl();
      const normalized = baseUrl.endsWith("/") ? baseUrl.slice(0, -1) : baseUrl;
      const url = `${normalized}/posts/${postId}`;
      const res = await requestWithRetry(
        () => runtime.http.request({
          method: "GET",
          url,
          headers: { Accept: "text/html" },
          responseType: "text",
          timeoutMs: 1e4
        }),
        {
          maxRetries: 2,
          baseDelayMs: 450,
          shouldRetryResponse: (r) => r.status >= 200 && r.status < 300 && !r.text?.trim()
        }
      );
      if (isCloudflareChallengeResponse(res.text, res.finalUrl)) {
        throw new Error("Detail HTML blocked by Cloudflare challenge");
      }
      if (res.status >= 200 && res.status < 300) {
        return res.text;
      }
      throw new Error(`Detail HTML error: ${res.status}`);
    }
    parseDetailHtml(html) {
      if (!html || isCloudflareChallengeResponse(html)) {
        return { title: "", tweetAccount: "", videoPath: "" };
      }
      const doc = new DOMParser().parseFromString(html, "text/html");
      const isBlocked = (u) => !u || u.includes("/cdn-cgi/") || u.includes("__cf_chl");
      const pickCandidate = (...candidates) => {
        for (const c of candidates) {
          const cleaned = (c || "").trim();
          if (!cleaned || isBlocked(cleaned)) continue;
          return cleaned;
        }
        return "";
      };
      let rawVideoPath = pickCandidate(
        doc.getElementById("video-link")?.getAttribute("href"),
        doc.querySelector('a[href*="/r/v/"]')?.getAttribute("href"),
        doc.querySelector("video source[src]")?.getAttribute("src"),
        doc.querySelector("video[src]")?.getAttribute("src"),
        doc.querySelector('a[href*="video.twimg.com"]')?.getAttribute("href")
      );
      if (!rawVideoPath) {
        const twimgMatch = html.match(/https?:(?:\\\/|\/){2}video\.twimg\.com(?:\\\/|\/)(?:[^\s"'<>\\]|\\\/|\\u0026)+\.mp4(?:\?(?:[^\s"'<>\\]|\\u0026)*)?/i);
        if (twimgMatch) {
          const unescaped = twimgMatch[0].replace(/\\\//g, "/").replace(/\\u0026/gi, "&").replace(/&amp;/gi, "&");
          if (!isBlocked(unescaped)) rawVideoPath = unescaped;
        }
      }
      if (!rawVideoPath) {
        const rvMatch = html.match(/["'](\/r\/v\/[A-Za-z0-9_-]+(?:\?[^"']*)?)["']/);
        if (rvMatch && !isBlocked(rvMatch[1])) {
          rawVideoPath = rvMatch[1];
        }
      }
      let videoPath = "";
      if (rawVideoPath) {
        if (/^https?:\/\//i.test(rawVideoPath)) {
          try {
            const parsed = new URL(rawVideoPath);
            videoPath = this.isTwiHubHost(parsed.hostname) ? this.normalizeOriginUrl(rawVideoPath) : normalizeVideoUrl(rawVideoPath);
          } catch {
            videoPath = normalizeVideoUrl(rawVideoPath);
          }
        } else {
          videoPath = this.normalizeOriginUrl(rawVideoPath);
        }
      }
      const authorEl = doc.getElementById("author-handle");
      const rawAuthorText = authorEl?.querySelector("span")?.textContent?.trim() || authorEl?.textContent?.trim() || "";
      let tweetAccount = rawAuthorText.replace(/^@/, "").trim();
      const statusLinkEl = doc.querySelector('a[href*="x.com/"][href*="/status/"], a[href*="twitter.com/"][href*="/status/"]');
      const statusHref = statusLinkEl?.getAttribute("href") || "";
      if (!tweetAccount) {
        const anyXLink = statusHref || doc.querySelector('a[href*="x.com/"], a[href*="twitter.com/"]')?.getAttribute("href") || "";
        const parsedHandle = parseTwitterHandleFromUrl(anyXLink);
        if (parsedHandle !== "unknown") {
          tweetAccount = parsedHandle;
        }
      }
      const titleEl = doc.querySelector(".mt-4 p.text-gray-200");
      const metaDesc = doc.querySelector('meta[property="og:description"]')?.getAttribute("content") || doc.querySelector('meta[name="description"]')?.getAttribute("content") || "";
      const title = titleEl?.textContent?.trim() || metaDesc.trim();
      return {
        title,
        tweetAccount,
        videoPath,
        ...statusHref ? { originalUrl: statusHref } : {}
      };
    }
    async resolveVideoUrl(videoPath) {
      if (!videoPath || videoPath.includes("/cdn-cgi/") || videoPath.includes("__cf_chl")) {
        return "";
      }
      let url = "";
      if (/^https?:\/\//i.test(videoPath)) {
        try {
          const parsed = new URL(videoPath);
          url = this.isTwiHubHost(parsed.hostname) ? this.normalizeOriginUrl(videoPath) : normalizeVideoUrl(videoPath);
        } catch {
          url = normalizeVideoUrl(videoPath);
        }
      } else {
        url = this.normalizeOriginUrl(videoPath);
      }
      if (!url || url.includes("/cdn-cgi/") || url.includes("__cf_chl")) {
        return "";
      }
      if (isDirectMediaUrl(url)) {
        return normalizeVideoUrl(url);
      }
      const runtime = getRuntimeAdapter();
      try {
        const res = await runtime.http.request({
          method: "HEAD",
          url,
          responseType: "text",
          timeoutMs: 8e3,
          preferGm: true
        });
        if (res.finalUrl && !isCloudflareChallengeResponse("", res.finalUrl) && isDirectMediaUrl(res.finalUrl)) {
          return normalizeVideoUrl(res.finalUrl);
        }
        return url;
      } catch {
        return url;
      }
    }
    async fetchAuthorVideos(username, cursor) {
      return { posts: [], nextCursor: "", hasMore: false };
    }
  };
  _TwiHubAdapter.RANGE_MAP = {
    daily: "1d",
    weekly: "7d",
    monthly: "30d",
    all: "30d",
    "1d": "1d",
    "7d": "7d",
    "30d": "30d",
    realtime: "realtime"
  };
  let TwiHubAdapter = _TwiHubAdapter;
  function getCommentBaseUrl() {
    const base = getRuntimeAdapter().env.apiBase;
    return base.endsWith("/api") ? base.slice(0, -4) : base;
  }
  function fetchComments(urlCd) {
    return new Promise((resolve) => {
      const runtime = getRuntimeAdapter();
      const baseUrl = getCommentBaseUrl();
      const pageUrl = `${baseUrl}/zh-CN/movie/${urlCd}`;
      runtime.http.request({
        method: "GET",
        url: pageUrl,
        headers: { Accept: "text/html" },
        responseType: "text",
        timeoutMs: 1e4
      }).then((res) => {
        if (res.status < 200 || res.status >= 300) {
          resolve([]);
          return;
        }
        try {
          const doc = new DOMParser().parseFromString(res.text, "text/html");
          const rows = doc.querySelectorAll(".comment .space-y-2 > div.border-b");
          const comments = Array.from(rows).map((el) => ({
            time: el.querySelector("span")?.textContent?.trim() || "",
            content: el.querySelector("p")?.textContent?.trim() || ""
          })).filter((c) => c.content);
          resolve(comments);
        } catch {
          resolve([]);
        }
      }).catch(() => resolve([]));
    });
  }
  function postComment(urlCd, message) {
    const runtime = getRuntimeAdapter();
    const baseUrl = getCommentBaseUrl();
    return runtime.http.request({
      method: "POST",
      url: `${baseUrl}/api/media/${urlCd}/comments`,
      headers: {
        "Content-Type": "application/json",
        Accept: "*/*",
        Origin: baseUrl
      },
      body: JSON.stringify({ message }),
      timeoutMs: 8e3
    }).then((res) => res.status >= 200 && res.status < 300).catch(() => false);
  }
  const _PektinoAdapter = class _PektinoAdapter2 {
    constructor() {
      this.id = "pektino";
      this.name = "Pektino (Next.js API)";
      this.capabilities = {
        comments: true,
        animeChannel: true
      };
    }
    matches(hostname) {
      return hostname.includes("pektino.com") || hostname.includes("x-ero-anime.com") || hostname.includes("truvaze.com") || hostname.includes("twitter-ero-video-ranking.com");
    }
    getSiteKey() {
      return "pektino";
    }
    getFilterGroups(isAnime) {
      return [
        {
          id: "range",
          title: "\u8303\u56F4 Range",
          type: "range",
          options: [
            { id: "daily", label: "24\u5C0F\u65F6", en: "24 Hours" },
            { id: "weekly", label: "\u5468\u699C", en: "Weekly" },
            { id: "monthly", label: "\u6708\u699C", en: "Monthly" },
            { id: "all", label: "\u603B\u699C", en: "All Time" },
            { id: "trending", label: "\u70ED\u95E8\u8D8B\u52BF", en: "Trending" },
            { id: "treasure", label: "\u5B9D\u85CF\u89C6\u9891", en: "Hidden Gems" },
            { id: "random", label: "\u968F\u673A\u53D1\u73B0", en: "Random" }
          ]
        },
        {
          id: "sort",
          title: "\u6392\u5E8F Sort",
          type: "sort",
          options: [
            { id: "favorite", label: "\u6309\u70B9\u8D5E", en: "Likes" },
            { id: "pv", label: "\u6309\u89C2\u770B\u6570", en: "Views" },
            { id: "time", label: "\u6309\u65F6\u957F", en: "Duration" },
            { id: "created", label: "\u6700\u8FD1\u6DFB\u52A0", en: "Recently Added" }
          ]
        },
        {
          id: "duration",
          title: "\u65F6\u957F Duration",
          type: "tag",
          options: [
            { id: "0,0", label: "\u5168\u90E8", en: "All" },
            { id: "0,300", label: "0-5\u5206\u949F", en: "0-5 min" },
            { id: "300,900", label: "5-15\u5206\u949F", en: "5-15 min" },
            { id: "900,1800", label: "15-30\u5206\u949F", en: "15-30 min" },
            { id: "1800,3600", label: "30\u5206\u949F-1\u5C0F\u65F6", en: "30 min - 1 hr" },
            { id: "3600,0", label: "1\u5C0F\u65F6\u4EE5\u4E0A", en: "Over 1 hr" }
          ]
        }
      ];
    }
    async fetchList(params, isAnime) {
      const runtime = getRuntimeAdapter();
      const origin = window.location.origin;
      const mappedRange = _PektinoAdapter2.RANGE_MAP[params.range || "daily"] ?? "";
      const page = params.cursor || "1";
      const perPage = params.per_page || 50;
      const url = new URL("/api/media", origin);
      url.searchParams.append("page", page);
      url.searchParams.append("per_page", String(perPage));
      url.searchParams.append("isAnimeOnly", isAnime ? "1" : "0");
      if (mappedRange !== "") {
        url.searchParams.append("range", mappedRange);
      }
      if (params.sort) {
        url.searchParams.append("sort", params.sort);
      }
      if (params.duration && params.duration !== "0,0") {
        const [minTime, maxTime] = params.duration.split(",").map(Number);
        if (minTime > 0) {
          url.searchParams.append("min_time", String(minTime));
        }
        if (maxTime > 0) {
          url.searchParams.append("max_time", String(maxTime));
        }
      }
      const res = await runtime.http.request({
        method: "GET",
        url: url.toString(),
        headers: { Accept: "application/json" },
        responseType: "json",
        timeoutMs: 8e3
      });
      if (res.status >= 200 && res.status < 300 && res.data) {
        const rawItems = res.data.items || [];
        const currentPage = Number(res.data.currentPage || 1);
        const lastPage = Number(res.data.lastPage || 1);
        const posts = rawItems.map((item) => {
          const urlCd = String(item.url_cd || item.id);
          const normUrl = normalizeVideoUrl(item.url);
          const canonicalId = getCanonicalVideoId({ id: urlCd, url: normUrl });
          return {
            id: canonicalId,
            url_cd: urlCd,
            thumbnail: normalizeVideoUrl(item.thumbnail || ""),
            title: item.anime_title || (item.tweet_account ? `@${item.tweet_account} \u7684\u89C6\u9891` : "\u514D\u8D39\u89C6\u9891"),
            tweet_account: item.tweet_account || "unknown",
            favorite: Math.round(Number(item.favorite || 0)),
            pv: Math.round(Number(item.pv || 0)),
            duration: Math.round(Number(item.time || 0)),
            commentCount: Math.round(Number(item.commentCount ?? item._count?.comments ?? 0)),
            publishedAt: item.posted_at || item.created_at || void 0,
            url: normUrl,
            isDetailsLoaded: !!item.url,
            originalUrl: item.tweet_url || `https://x.com/i/status/${urlCd}`
          };
        });
        return {
          posts,
          nextCursor: String(currentPage + 1),
          hasMore: currentPage < lastPage
        };
      }
      throw new Error(`Pektino API Error: ${res.status}`);
    }
    async fetchAuthorVideos(_username, _cursor) {
      return { posts: [], nextCursor: "", hasMore: false };
    }
    async fetchComments(item) {
      if (!item?.url_cd) return [];
      return fetchComments(item.url_cd);
    }
    async postComment(item, message) {
      if (!item?.url_cd) return false;
      return postComment(item.url_cd, message);
    }
  };
  _PektinoAdapter.RANGE_MAP = {
    daily: "",
    weekly: "weekly",
    monthly: "monthly",
    all: "all",
    trending: "trending",
    treasure: "treasure",
    random: "random"
  };
  let PektinoAdapter = _PektinoAdapter;
  const _NextApiAdapter = class _NextApiAdapter2 {
    constructor() {
      this.id = "nextapi";
      this.name = "Next.js API (TwiKeep / TwiIdol)";
    }
    matches(hostname) {
      return hostname.includes("twikeep.com") || hostname.includes("twiidol.com");
    }
    getSiteKey(hostname = window.location.hostname) {
      return hostname.includes("twiidol.com") ? "twiidol" : "twikeep";
    }
    getFilterGroups(_isAnime) {
      const isIdol = window.location.hostname.includes("twiidol.com");
      return [
        {
          id: "range",
          title: "\u8303\u56F4 Range",
          type: "range",
          options: [
            { id: "daily", label: "24\u5C0F\u65F6", en: "24 Hours" },
            { id: "weekly", label: "1\u5468", en: "1 Week" },
            { id: "monthly", label: "1\u4E2A\u6708", en: "1 Month" },
            { id: "all", label: "1\u5E74", en: "1 Year" }
          ]
        },
        {
          id: "sort",
          title: "\u6392\u5E8F Sort",
          type: "sort",
          options: isIdol ? [
            { id: "downloads", label: "\u4E0B\u8F7D\u6700\u591A" },
            { id: "recent", label: "\u6700\u65B0\u89C6\u9891" },
            { id: "favorite", label: "\u6700\u591A\u70B9\u8D5E" },
            { id: "pv", label: "\u6700\u591A\u64AD\u653E" },
            { id: "random", label: "\u968F\u673A\u53D1\u73B0" }
          ] : [
            { id: "pv", label: "\u6700\u591A\u64AD\u653E" },
            { id: "favorite", label: "\u6700\u591A\u70B9\u8D5E" },
            { id: "downloads", label: "\u4E0B\u8F7D\u6700\u591A" },
            { id: "recent", label: "\u6700\u65B0\u89C6\u9891" },
            { id: "random", label: "\u968F\u673A\u53D1\u73B0" }
          ]
        }
      ];
    }
    mapItems(rawItems, metric) {
      return rawItems.map((item) => {
        const tweetId = String(item.tweetId || item.mediaKey || Date.now());
        const username = item.userName || "unknown";
        const normUrl = normalizeVideoUrl(item.bestVideoUrl);
        const canonicalId = getCanonicalVideoId({ id: tweetId, url: normUrl });
        const hasCount = item.count !== void 0 && item.count !== null;
        const countVal = hasCount ? Math.round(Number(item.count || 0)) : 0;
        const favorite = hasCount && metric === "likes" ? countVal : 0;
        const pv = hasCount && (metric === "views" || metric === "downloads") ? countVal : 0;
        const publishedAt = item.createdAt || item.updatedAt || (typeof item.ts === "number" ? new Date(item.ts).toISOString() : void 0);
        return {
          id: canonicalId,
          url_cd: tweetId,
          thumbnail: normalizeVideoUrl(item.thumbnailUrl),
          title: item.userDisplayName ? `${item.userDisplayName} (@${username})` : `@${username} \u7684\u89C6\u9891`,
          tweet_account: username,
          authorDisplayName: item.userDisplayName || void 0,
          authorId: item.userId ? String(item.userId) : void 0,
          favorite,
          pv,
          duration: 0,
          url: normUrl,
          publishedAt,
          isDetailsLoaded: !!normUrl,
          originalUrl: username !== "unknown" ? `https://x.com/${username}/status/${tweetId}` : `https://x.com/i/status/${tweetId}`
        };
      });
    }
    async fetchList(params, _isAnime) {
      const runtime = getRuntimeAdapter();
      const origin = window.location.origin;
      const mappedRange = _NextApiAdapter2.RANGE_MAP[params.range || "daily"] ?? "24h";
      const mappedMetric = _NextApiAdapter2.METRIC_MAP[params.sort || "favorite"] ?? "likes";
      const cursor = params.cursor || "0";
      const fetchJson = async (url2) => {
        return runtime.http.request({
          method: "GET",
          url: url2,
          headers: { Accept: "application/json" },
          responseType: "json",
          timeoutMs: 8e3
        });
      };
      let url;
      if (params.sort === "recent") {
        url = `${origin}/api/history?cursor=${encodeURIComponent(cursor)}`;
      } else if (params.sort === "random") {
        url = `${origin}/api/history?cursor=${encodeURIComponent(cursor)}&random=1`;
      } else {
        url = `${origin}/api/ranking?range=${mappedRange}&metric=${mappedMetric}&cursor=${encodeURIComponent(cursor)}`;
      }
      let res = await fetchJson(url);
      if (res.status >= 200 && res.status < 300 && res.data?.ok) {
        let rawItems = res.data.items || [];
        let nextCursor = res.data.nextCursor;
        let resolvedMetric = params.sort === "recent" || params.sort === "random" ? "none" : mappedMetric;
        if (rawItems.length === 0 && cursor === "0" && params.sort !== "recent" && params.sort !== "random") {
          if (mappedMetric !== "downloads") {
            const dlRes = await fetchJson(
              `${origin}/api/ranking?range=${mappedRange}&metric=downloads&cursor=0`
            ).catch(() => null);
            if (dlRes && dlRes.status >= 200 && dlRes.status < 300 && dlRes.data?.ok && dlRes.data.items?.length > 0) {
              rawItems = dlRes.data.items;
              nextCursor = dlRes.data.nextCursor;
              resolvedMetric = "downloads";
            }
          }
          if (rawItems.length === 0) {
            const histRes = await fetchJson(`${origin}/api/history?cursor=0`).catch(() => null);
            if (histRes && histRes.status >= 200 && histRes.status < 300 && histRes.data?.ok && histRes.data.items?.length > 0) {
              rawItems = histRes.data.items;
              nextCursor = histRes.data.nextCursor;
              resolvedMetric = "none";
            }
          }
        }
        const posts = this.mapItems(rawItems, resolvedMetric);
        return {
          posts,
          nextCursor: nextCursor || "",
          hasMore: nextCursor !== null && nextCursor !== void 0 && nextCursor !== ""
        };
      }
      throw new Error(`Next.js API Error: ${res.status}`);
    }
    async fetchAuthorVideos(_username, _cursor) {
      return { posts: [], nextCursor: "", hasMore: false };
    }
  };
  _NextApiAdapter.RANGE_MAP = {
    daily: "24h",
    weekly: "1w",
    monthly: "1m",
    all: "1y"
  };
  _NextApiAdapter.METRIC_MAP = {
    favorite: "likes",
    pv: "views",
    downloads: "downloads"
  };
  let NextApiAdapter = _NextApiAdapter;
  const _XHotVideoAdapter = class _XHotVideoAdapter2 {
    constructor() {
      this.id = "xhotvideo";
      this.name = "XHotVideo (HTML Scraper)";
      this.capabilities = {
        similarVideos: true
      };
      this.similarCache =  new Map();
    }
    matches(hostname) {
      return hostname.includes("xhotvideo.com");
    }
    getFilterGroups(isAnime) {
      return [
        {
          id: "range",
          title: "\u699C\u5355 Period",
          type: "range",
          options: [
            { id: "all", label: "\u5168\u90E8\u70ED\u95E8", en: "All" },
            { id: "day", label: "\u4ECA\u65E5\u70ED\u95E8", en: "Daily" },
            { id: "week", label: "\u672C\u5468\u70ED\u95E8", en: "Weekly" },
            { id: "month", label: "\u672C\u6708\u70ED\u95E8", en: "Monthly" },
            { id: "total", label: "\u603B\u70ED\u95E8", en: "Total" }
          ]
        },
        {
          id: "sort",
          title: "\u6392\u5E8F Sort",
          type: "sort",
          options: [
            { id: "views", label: "\u64AD\u653E\u6700\u591A" },
            { id: "new", label: "\u6700\u65B0\u53D1\u5E03" },
            { id: "duration", label: "\u65F6\u957F\u6700\u957F" },
            { id: "old", label: "\u6700\u65E9\u6536\u5F55" }
          ]
        },
        {
          id: "duration",
          title: "\u65F6\u957F Duration",
          type: "duration",
          options: [
            { id: "all", label: "\u5168\u90E8\u65F6\u957F" },
            { id: "short", label: "5 \u5206\u949F\u5185" },
            { id: "medium", label: "5-30 \u5206\u949F" },
            { id: "long", label: "30 \u5206\u949F\u4EE5\u4E0A" }
          ]
        },
        {
          id: "tag",
          title: "\u6807\u7B7E Tags",
          type: "tag",
          options: [
            { id: "all", label: "\u5168\u90E8\u6807\u7B7E" },
            { id: "anime", label: "\u52A8\u6F2B\u4E8C\u6B21\u5143" },
            { id: "jk", label: "\u5973\u9AD8\u4E2D\u751F" },
            { id: "kyonyu", label: "\u4E30\u6EE1\u80F8\u90E8" },
            { id: "lolita", label: "\u5C11\u5973\u841D\u8389" },
            { id: "shaved", label: "\u5149\u6ED1\u767D\u864E" },
            { id: "beautiful-girl", label: "\u7F8E\u5C11\u5973" },
            { id: "hamedori", label: "\u771F\u5B9E\u81EA\u62CD" },
            { id: "personal-filming", label: "\u79C1\u4EBA\u62CD\u6444" },
            { id: "sm", label: "SM \u9898\u6750" },
            { id: "small-breasts", label: "\u5C0F\u80F8" },
            { id: "masturbation", label: "\u81EA\u6211\u6EE1\u8DB3" },
            { id: "fellatio", label: "\u6DF1\u5589" },
            { id: "outdoor", label: "\u6237\u5916\u573A\u666F" },
            { id: "shirouto", label: "\u7D20\u4EBA" },
            { id: "cosplay", label: "\u89D2\u8272\u626E\u6F14" },
            { id: "married-woman", label: "\u4EBA\u59BB" }
          ]
        }
      ];
    }
    parseCards(doc) {
      const cards = doc.querySelectorAll("a.video-card");
      const posts = [];
      cards.forEach((card) => {
        const href = card.getAttribute("href") || "";
        const id = href.replace(/^\/video\//, "").replace(/\/$/, "");
        if (!id) return;
        const img = card.querySelector(".thumb img");
        const thumb = normalizeVideoUrl(img?.getAttribute("src") || "");
        const durationEl = card.querySelector(".thumb .duration");
        const durationStr = durationEl?.textContent?.trim() || "";
        const duration = parseDuration(durationStr);
        const titleEl = card.querySelector(".card-title");
        const title = titleEl?.textContent?.trim() || id;
        const metaEl = card.querySelector(".card-meta");
        const metaStr = metaEl?.textContent?.trim() || "";
        const pv = parseViews(metaStr);
        posts.push({
          id,
          url_cd: id,
          thumbnail: thumb,
          title,
          tweet_account: "unknown",
          favorite: 0,
          pv,
          duration,
          url: "",
          isDetailsLoaded: false,
          originalUrl: `https://xhotvideo.com/video/${id}`
        });
      });
      return posts;
    }
    setSimilarCache(postId, items) {
      if (this.similarCache.size >= _XHotVideoAdapter2.MAX_SIMILAR_CACHE) {
        const oldest = this.similarCache.keys().next().value;
        if (oldest !== void 0) this.similarCache.delete(oldest);
      }
      this.similarCache.set(postId, items);
    }
    async fetchList(params, isAnime) {
      const runtime = getRuntimeAdapter();
      const origin = window.location.origin;
      const page = params.cursor || "1";
      let path = "/videos";
      const tag = params.tag;
      const duration = params.duration;
      const sortKey = params.sort;
      const rangeKey = params.range;
      const mappedSort = sortKey === "recent" ? "new" : sortKey;
      const hasActiveSort = !!mappedSort && mappedSort !== "views" && mappedSort !== "favorite" && mappedSort !== "pv";
      const hasActiveDuration = !!duration && duration !== "all" && duration !== "0,0";
      if (tag && tag !== "all") {
        path = `/videos/tag/${tag}/page/${page}`;
      } else if (hasActiveSort && hasActiveDuration) {
        path = `/videos/sort/${mappedSort}/duration/${duration}/page/${page}`;
      } else if (hasActiveDuration) {
        path = `/videos/duration/${duration}/page/${page}`;
      } else if (hasActiveSort) {
        path = `/videos/sort/${mappedSort}/page/${page}`;
      } else if (rangeKey && rangeKey !== "all") {
        const mappedRange = _XHotVideoAdapter2.RANGE_MAP[rangeKey] ?? rangeKey;
        if (mappedRange) {
          path = `/videos/period/${mappedRange}/page/${page}`;
        } else {
          path = `/videos/page/${page}`;
        }
      } else {
        path = `/videos/page/${page}`;
      }
      const res = await runtime.http.request({
        method: "GET",
        url: `${origin}${path}`,
        headers: { Accept: "text/html" },
        responseType: "text",
        timeoutMs: 8e3
      });
      if (res.status >= 200 && res.status < 300) {
        const doc = new DOMParser().parseFromString(res.text, "text/html");
        const posts = this.parseCards(doc);
        const nextPage = String(parseInt(page) + 1);
        return {
          posts,
          nextCursor: nextPage,
          hasMore: posts.length > 0
        };
      }
      throw new Error(`XHotVideo Scrape Error: ${res.status}`);
    }
    async fetchDetailHtml(postId) {
      const runtime = getRuntimeAdapter();
      const origin = window.location.origin;
      const url = `${origin}/video/${postId}`;
      const res = await requestWithRetry(
        () => runtime.http.request({
          method: "GET",
          url,
          headers: { Accept: "text/html" },
          responseType: "text",
          timeoutMs: 8e3
        }),
        { maxRetries: 2, baseDelayMs: 450 }
      );
      if (isCloudflareChallengeResponse(res.text, res.finalUrl)) {
        throw new Error(`Detail HTML blocked by Cloudflare challenge for ${postId}`);
      }
      if (res.status >= 200 && res.status < 300) {
        try {
          const doc = new DOMParser().parseFromString(res.text, "text/html");
          const related = this.parseCards(doc).filter((item) => item.id !== postId);
          this.setSimilarCache(postId, related);
        } catch {
        }
        return res.text;
      }
      throw new Error(`Detail HTML error for ${postId}: ${res.status}`);
    }
    parseDetailHtml(html) {
      if (!html || isCloudflareChallengeResponse(html)) {
        return {};
      }
      const doc = new DOMParser().parseFromString(html, "text/html");
      const isBlocked = (u) => !u || u.includes("/cdn-cgi/") || u.includes("__cf_chl");
      const candidates = [
        doc.querySelector("video#mainPlayer source")?.getAttribute("src"),
        doc.querySelector("video#mainPlayer")?.getAttribute("src"),
        doc.querySelector("a.download-action")?.getAttribute("href"),
        doc.querySelector("video source[src]")?.getAttribute("src"),
        doc.querySelector("video[src]")?.getAttribute("src")
      ];
      let rawVideoPath = "";
      for (const c of candidates) {
        const cleaned = (c || "").trim();
        if (cleaned && !isBlocked(cleaned)) {
          rawVideoPath = cleaned;
          break;
        }
      }
      if (!rawVideoPath) {
        const twimgMatch = html.match(/https?:(?:\\\/|\/){2}video\.twimg\.com(?:\\\/|\/)(?:[^\s"'<>\\]|\\\/|\\u0026)+\.mp4(?:\?(?:[^\s"'<>\\]|\\u0026)*)?/i);
        if (twimgMatch) {
          const unescaped = twimgMatch[0].replace(/\\\//g, "/").replace(/\\u0026/gi, "&").replace(/&amp;/gi, "&");
          if (!isBlocked(unescaped)) rawVideoPath = unescaped;
        }
      }
      const videoPath = normalizeVideoUrl(rawVideoPath);
      const titleEl = doc.querySelector("h1") || doc.querySelector(".card-title");
      const title = titleEl?.textContent?.trim() || "";
      const tagSet =  new Set();
      doc.querySelectorAll('a[href*="/tag/"]').forEach((el) => {
        const raw = (el.textContent || "").replace(/^#\s*/, "").trim();
        if (raw) tagSet.add(raw);
      });
      const tags = Array.from(tagSet);
      return {
        title,
        tweetAccount: void 0,
        videoPath,
        tags: tags.length > 0 ? tags : void 0
      };
    }
    async fetchSimilarVideos(item) {
      const postId = item.url_cd || item.id;
      if (!postId) return [];
      const cached = this.similarCache.get(postId);
      if (cached) return cached;
      try {
        await this.fetchDetailHtml(postId);
        return this.similarCache.get(postId) || [];
      } catch {
        return [];
      }
    }
    async resolveVideoUrl(videoPath) {
      return normalizeVideoUrl(videoPath);
    }
  };
  _XHotVideoAdapter.MAX_SIMILAR_CACHE = 30;
  _XHotVideoAdapter.RANGE_MAP = {
    daily: "day",
    weekly: "week",
    monthly: "month",
    all: "total",
    day: "day",
    week: "week",
    month: "month",
    total: "total"
  };
  let XHotVideoAdapter = _XHotVideoAdapter;
  const _MonsnodeAdapter = class _MonsnodeAdapter2 {
    constructor() {
      this.id = "monsnode";
      this.name = "Monsnode (HTML Scraper & Redirect resolver)";
    }
    matches(hostname) {
      return hostname.includes("monsnode.com");
    }
    getFilterGroups(isAnime) {
      return [
        {
          id: "range",
          title: "\u8303\u56F4 Period",
          type: "range",
          options: [
            { id: "24h", label: "24\u5C0F\u65F6\u699C", en: "24 Hours" },
            { id: "3d", label: "3\u5929\u699C", en: "3 Days" },
            { id: "7d", label: "\u5468\u699C", en: "Weekly" }
          ]
        },
        {
          id: "sort",
          title: "\u6392\u5E8F Sort",
          type: "sort",
          options: [
            { id: "pv", label: "\u7EFC\u5408\u6392\u884C" },
            { id: "favorite", label: "\u63A8\u8350\u6392\u884C" }
          ]
        }
      ];
    }
    async fetchList(params, isAnime) {
      const runtime = getRuntimeAdapter();
      const origin = window.location.origin;
      const page = String(Math.max(0, parseInt(params.cursor || "0")));
      const urlParams = new URLSearchParams();
      urlParams.set("page", page);
      const rangeKey = params.range || "daily";
      const mappedPeriod = _MonsnodeAdapter2.RANGE_MAP[rangeKey] ?? rangeKey ?? "24h";
      const mappedRanking = params.sort === "pv" ? "8" : "1";
      urlParams.set("period", mappedPeriod);
      urlParams.set("ranking", mappedRanking);
      const res = await runtime.http.request({
        method: "GET",
        url: `${origin}/?${urlParams.toString()}`,
        headers: { Accept: "text/html" },
        responseType: "text",
        timeoutMs: 8e3
      });
      if (res.status >= 200 && res.status < 300) {
        const doc = new DOMParser().parseFromString(res.text, "text/html");
        const cards = doc.querySelectorAll(".listn");
        const posts = [];
        cards.forEach((card) => {
          const redirectLink = card.querySelector('a[href*="redirect.php?v="], a[href*="twjn.php?v="]');
          const redirectHref = redirectLink?.getAttribute("href") || "";
          const vIdMatch = redirectHref.match(/v=(\d+)/);
          const vId = vIdMatch ? vIdMatch[1] : "";
          if (!vId) return;
          const id = vId;
          const img = card.querySelector("img");
          const thumb = normalizeVideoUrl(img?.getAttribute("src") || "");
          const userLink = card.querySelector(".user a");
          const author = userLink?.textContent?.trim()?.replace(/^@/, "") || "unknown";
          const rawAlt = img?.getAttribute("alt") || "";
          const cleanedAlt = rawAlt.replace(/https?:\/\/t\.co\/\S+/gi, "").replace(/\s+/g, " ").trim();
          const title = cleanedAlt ? cleanedAlt.length > 120 ? cleanedAlt.slice(0, 120) + "..." : cleanedAlt : `@${author} \u7684 Monsnode \u89C6\u9891`;
          const cardId = card.getAttribute("id") || vId;
          posts.push({
            id,
            url_cd: vId,
            thumbnail: thumb,
            title,
            tweet_account: author,
            favorite: 0,
            pv: 0,
            duration: 0,
            url: "",
            isDetailsLoaded: false,
            originalUrl: `https://monsnode.com/v${cardId}`
          });
        });
        const nextPage = String(parseInt(page) + 1);
        return {
          posts,
          nextCursor: nextPage,
          hasMore: posts.length > 0
        };
      }
      throw new Error(`Monsnode Scrape Error: ${res.status}`);
    }
    async fetchDetailHtml(postId) {
      const runtime = getRuntimeAdapter();
      const origin = window.location.origin;
      const url = `${origin}/twjn.php?v=${postId}`;
      const res = await requestWithRetry(
        () => runtime.http.request({
          method: "GET",
          url,
          headers: { Accept: "text/html" },
          responseType: "text",
          timeoutMs: 8e3
        }),
        { maxRetries: 2, baseDelayMs: 450 }
      );
      if (isCloudflareChallengeResponse(res.text, res.finalUrl)) {
        throw new Error("Monsnode redirect blocked by Cloudflare challenge");
      }
      if (res.status >= 200 && res.status < 300) {
        return res.text;
      }
      throw new Error(`Monsnode redirect file fetch error: ${res.status}`);
    }
    parseDetailHtml(html) {
      if (!html || isCloudflareChallengeResponse(html)) {
        return {};
      }
      let videoUrl = "";
      let tweetUrl = "";
      const atobRe = /atob\(\s*['"]([^'"]+)['"]\s*\)/g;
      const decodedUrls = [];
      let match;
      while ((match = atobRe.exec(html)) !== null) {
        try {
          const decoded = atob(match[1]).trim();
          if (decoded && !decoded.includes("/cdn-cgi/content") && !decoded.includes("__cf_chl")) {
            decodedUrls.push(decoded);
          }
        } catch {
        }
      }
      const vidCandidate = decodedUrls.find((u) => u.includes("video.twimg.com") || u.includes(".mp4")) || decodedUrls.find((u) => /^https?:\/\//i.test(u) && !/(?:x|twitter)\.com\//i.test(u));
      if (vidCandidate) {
        videoUrl = normalizeVideoUrl(vidCandidate);
      }
      const tweetCandidate = decodedUrls.find((u) => /(?:x|twitter)\.com\//i.test(u));
      if (tweetCandidate) {
        tweetUrl = tweetCandidate;
      }
      if (!videoUrl || !tweetUrl) {
        try {
          const doc = new DOMParser().parseFromString(html, "text/html");
          const origin = window.location.origin;
          if (!videoUrl) {
            const directEl = doc.querySelector("video source[src], video[src], a#main_link[href]");
            const rawHref = directEl?.getAttribute("src") || directEl?.getAttribute("href") || "";
            if (rawHref && !rawHref.includes("/cdn-cgi/content") && !rawHref.includes("__cf_chl")) {
              videoUrl = normalizeVideoUrl(rawHref.startsWith("http") ? rawHref : `${origin}${rawHref}`);
            }
          }
          if (!tweetUrl) {
            const extraHref = doc.querySelector("a#extra_link[href]")?.getAttribute("href") || "";
            if (extraHref && /(?:x|twitter)\.com\//i.test(extraHref)) {
              tweetUrl = extraHref;
            }
          }
        } catch {
        }
      }
      const handle = parseTwitterHandleFromUrl(tweetUrl);
      return {
        title: "",
        tweetAccount: handle !== "unknown" ? handle : void 0,
        videoPath: videoUrl,
        originalUrl: tweetUrl || void 0
      };
    }
    async resolveVideoUrl(videoPath) {
      if (!videoPath || videoPath.includes("/cdn-cgi/content") || videoPath.includes("__cf_chl")) return "";
      if (videoPath.startsWith("http://") || videoPath.startsWith("https://")) {
        return normalizeVideoUrl(videoPath);
      }
      const parsed = this.parseDetailHtml(videoPath);
      if (parsed.videoPath && parsed.videoPath !== videoPath && !parsed.videoPath.includes("/cdn-cgi/content") && !parsed.videoPath.includes("__cf_chl")) {
        return normalizeVideoUrl(parsed.videoPath);
      }
      return "";
    }
  };
  _MonsnodeAdapter.RANGE_MAP = {
    daily: "24h",
    weekly: "3d",
    monthly: "7d",
    all: "7d",
    "24h": "24h",
    "3d": "3d",
    "7d": "7d"
  };
  let MonsnodeAdapter = _MonsnodeAdapter;
  const _TwiigleAdapter = class _TwiigleAdapter2 {
    constructor() {
      this.id = "twiigle";
      this.name = "Twiigle (HTML Scraper)";
    }
    matches(hostname) {
      return hostname.includes("twiigle.com");
    }
    getFilterGroups(isAnime) {
      return [
        {
          id: "category",
          title: "\u5206\u7C7B Category",
          type: "category",
          options: [
            { id: "index", label: "24\u5C0F\u65F6", en: "24 Hours" },
            { id: "1w", label: "\u5468\u699C", en: "Weekly" },
            { id: "realtime", label: "\u5B9E\u65F6", en: "Realtime" },
            { id: "realtime2", label: "\u968F\u673A", en: "Random" },
            { id: "popular", label: "AV1", en: "AV1" },
            { id: "trend", label: "AV2", en: "AV2" },
            { id: "new", label: "\u89D2\u8272\u626E\u6F14", en: "Cosplay" },
            { id: "best", label: "\u660E\u661F", en: "Talent" },
            { id: "amature", label: "\u5199\u771F", en: "Gravure" },
            { id: "hot", label: "\u91CC\u7AD9", en: "Underground" },
            { id: "secret", label: "TikTok", en: "TikTok" },
            { id: "3d", label: "\u6BBF\u5802", en: "Hall of Fame" },
            { id: "fera", label: "\u6DF1\u5589", en: "Blowjob" },
            { id: "ona", label: "\u81EA\u6211\u6EE1\u8DB3", en: "Masturbation" },
            { id: "ama", label: "\u7D20\u4EBA", en: "Amateur" },
            { id: "op", label: "\u79C1\u5904", en: "Genitals" }
          ]
        }
      ];
    }
    async fetchList(params, isAnime) {
      const runtime = getRuntimeAdapter();
      const origin = window.location.origin;
      const key = params.category || params.range || "index";
      const mapped = _TwiigleAdapter2.RANGE_MAP[key] ?? key;
      const path = mapped.endsWith(".html") ? mapped : `/${mapped}.html`;
      const res = await runtime.http.request({
        method: "GET",
        url: `${origin}${path}`,
        headers: { Accept: "text/html" },
        responseType: "text",
        timeoutMs: 8e3
      });
      if (res.status >= 200 && res.status < 300) {
        const doc = new DOMParser().parseFromString(res.text, "text/html");
        const cards = doc.querySelectorAll(".art_li");
        const posts = [];
        cards.forEach((card, i) => {
          const img = card.querySelector(".item_image img");
          const thumb = normalizeVideoUrl(img?.getAttribute("src") || "");
          if (!thumb) return;
          const videoLink = card.querySelector(".item_image a");
          const videoHref = videoLink?.getAttribute("href") || "";
          let videoUrl = "";
          if (videoHref.includes("#contents=")) {
            videoUrl = videoHref.split("#contents=")[1] || "";
          }
          const normVideoUrl = normalizeVideoUrl(videoUrl);
          if (!normVideoUrl) return;
          const twitterLink = card.querySelector(".tw_icon a");
          const twitterHref = twitterLink?.getAttribute("href") || "";
          const author = parseTwitterHandleFromUrl(twitterHref);
          const statusId = twitterHref.match(/\/status\/(\d+)/)?.[1] || "";
          const dataId = videoLink?.getAttribute("data-id") || "";
          const idMatch = statusId || normVideoUrl.match(/\/amplify_video\/(\d+)/)?.[1] || thumb.match(/\/amplify_video_thumb\/(\d+)/)?.[1] || dataId;
          const id = idMatch || `twiigle_${i}`;
          const urlCd = statusId || dataId || id;
          const canonicalId = getCanonicalVideoId({ id, url: normVideoUrl });
          const rankingEl = card.querySelector(".item_ranking");
          const rankText = rankingEl?.textContent?.trim() || "";
          const title = rankText ? `${rankText} - @${author} \u7684\u63A8\u7279\u89C6\u9891` : `@${author} \u7684\u63A8\u7279\u89C6\u9891`;
          posts.push({
            id: canonicalId,
            url_cd: urlCd,
            thumbnail: thumb,
            title,
            tweet_account: author,
            favorite: 0,
            pv: 0,
            duration: 0,
            url: normVideoUrl,
            isDetailsLoaded: true,
            originalUrl: twitterHref || void 0
          });
        });
        return {
          posts,
          nextCursor: "",
          hasMore: false
        };
      }
      throw new Error(`Twiigle Scrape Error: ${res.status}`);
    }
    async fetchDetailHtml(postId) {
      return "";
    }
    async resolveVideoUrl(videoPath) {
      return videoPath;
    }
  };
  _TwiigleAdapter.RANGE_MAP = {
    daily: "index",
    weekly: "1w",
    monthly: "3d",
    all: "best"
  };
  let TwiigleAdapter = _TwiigleAdapter;
  class XiaoHuangNiaoAdapter {
    constructor() {
      this.id = "xiaohuangniao";
      this.name = "XiaoHuangNiao (JSON API)";
    }
    matches(hostname) {
      return hostname.includes("xiaohuangniao.me");
    }
    getFilterGroups(_isAnime) {
      return [
        {
          id: "sort",
          title: "\u6392\u5E8F Sort",
          type: "sort",
          options: [
            { id: "recent", label: "\u6700\u65B0", en: "Latest" },
            { id: "favorite", label: "\u6700\u591A\u70B9\u8D5E", en: "Most Liked" },
            { id: "pv", label: "\u6700\u591A\u64AD\u653E", en: "Most Viewed" }
          ]
        }
      ];
    }
    pickBestVideoUrl(tweet) {
      const candidates = [];
      const seen =  new Set();
      const pushCandidate = (rawUrl, bitrate, width, height) => {
        const url = normalizeVideoUrl(rawUrl);
        if (!url || seen.has(url)) return;
        seen.add(url);
        const br = Number(bitrate || 0) || void 0;
        const w = Number(width || 0) || void 0;
        const h = Number(height || 0) || void 0;
        candidates.push({ url, bitrate: br, width: w, height: h });
      };
      const mediaUrls = Array.isArray(tweet?.mediaUrls) ? tweet.mediaUrls : [];
      const videoEntries = mediaUrls.filter((m) => m && m.url && (m.type === "video" || String(m.url).includes(".mp4"))).sort((a, b) => Number(b.bitrate || 0) - Number(a.bitrate || 0));
      videoEntries.forEach((m) => pushCandidate(m.url, m.bitrate, m.width, m.height));
      const extMedia = Array.isArray(tweet?.extendedEntities?.media) ? tweet.extendedEntities.media : [];
      const extWithVideo = extMedia.find((m) => Array.isArray(m?.video_info?.variants));
      const extVariants = (extWithVideo?.video_info?.variants || []).filter((v) => v && v.url && (v.content_type === "video/mp4" || String(v.url).includes(".mp4"))).sort((a, b) => Number(b.bitrate || 0) - Number(a.bitrate || 0));
      extVariants.forEach((v) => pushCandidate(v.url, v.bitrate));
      const legacyMedia = tweet?.mediaEntities?.[0];
      const legacyVariants = (legacyMedia?.videoInfo?.variants || []).filter((v) => v && v.url && (v.contentType === "video/mp4" || String(v.url).includes(".mp4"))).sort((a, b) => Number(b.bitrate || 0) - Number(a.bitrate || 0));
      legacyVariants.forEach((v) => pushCandidate(v.url, v.bitrate));
      candidates.sort((a, b) => (b.bitrate || 0) - (a.bitrate || 0));
      candidates.forEach((v, idx) => {
        v.quality = idx === 0 ? "hd" : idx === candidates.length - 1 ? "low" : "sd";
      });
      const videoUrl = candidates[0]?.url || "";
      const lowest = candidates.length > 1 ? candidates[candidates.length - 1].url : "";
      const previewUrl = lowest && lowest !== videoUrl ? lowest : void 0;
      const durationMs = Number(
        extWithVideo?.video_info?.duration_millis || videoEntries[0]?.duration || legacyMedia?.videoInfo?.durationMillis || 0
      );
      return { videoUrl, previewUrl, variants: candidates, durationMs };
    }
    async fetchList(params, _isAnime) {
      const runtime = getRuntimeAdapter();
      const origin = window.location.origin;
      const pageNum = Math.max(1, parseInt(params.cursor || "1", 10) || 1);
      const page = String(pageNum);
      const limit = String(params.per_page || 40);
      const q = new URLSearchParams();
      q.append("page", page);
      q.append("limit", limit);
      q.append("minDuration", "1000");
      if (params.sort === "favorite") {
        q.append("order", "likeCount");
      } else if (params.sort === "pv") {
        q.append("order", "viewCount");
      } else {
        q.append("order", "tweetId");
      }
      if (params.range && params.range !== "daily") {
        q.append("range", params.range);
      }
      const res = await runtime.http.request({
        method: "GET",
        url: `${origin}/api/tweet?${q.toString()}`,
        headers: { Accept: "application/json" },
        responseType: "text",
        timeoutMs: 8e3
      });
      if (res.status >= 200 && res.status < 300) {
        let data;
        try {
          data = JSON.parse(res.text);
        } catch {
          throw new Error("Failed to parse XiaoHuangNiao JSON response");
        }
        const rawTweets = Array.isArray(data) ? data : data?.data?.tweets || data?.data || data?.tweets || [];
        const posts = [];
        rawTweets.forEach((t2) => {
          if (t2.isPinned && pageNum > 1) return;
          const { videoUrl, previewUrl, variants, durationMs } = this.pickBestVideoUrl(t2);
          if (!videoUrl) return;
          const extMedia = t2.extendedEntities?.media?.[0];
          const legacyMedia = t2.mediaEntities?.[0];
          const thumb = normalizeVideoUrl(
            extMedia?.media_url_https || extMedia?.media_url || legacyMedia?.media_url_https || legacyMedia?.media_url || ""
          );
          const ar = extMedia?.video_info?.aspect_ratio;
          const aspectRatio = Array.isArray(ar) && Number(ar[0]) > 0 && Number(ar[1]) > 0 ? Number(ar[0]) / Number(ar[1]) : void 0;
          const author = t2.author?.userName || "unknown";
          const authorDisplayName = t2.author?.name || author;
          const authorAvatar = normalizeVideoUrl(t2.author?.profilePicture || "") || void 0;
          const duration = durationMs > 0 ? Math.round(durationMs / 1e3) : 0;
          const normVideoUrl = normalizeVideoUrl(videoUrl);
          const tweetIdStr = String(t2.tweetId || t2.id);
          posts.push({
            id: getCanonicalVideoId({ id: tweetIdStr, url: normVideoUrl }),
            url_cd: tweetIdStr,
            thumbnail: thumb,
            title: t2.text || `\u5C0F\u9EC4\u9E1F\u89C6\u9891 ${tweetIdStr}`,
            tweet_account: author,
            authorDisplayName,
            authorAvatar,
            favorite: Number(t2.likeCount || 0),
            pv: Number(t2.viewCount || 0),
            duration,
            url: normVideoUrl,
            previewUrl,
            variants: variants.length > 0 ? variants : void 0,
            publishedAt: t2.tweetCreatedAt || void 0,
            aspectRatio,
            isDetailsLoaded: true,
            originalUrl: `https://x.com/${author}/status/${tweetIdStr}`
          });
        });
        const totalPages = Number(data?.data?.totalPages || 0);
        const hasMore = totalPages > 0 ? pageNum < totalPages : rawTweets.length > 0;
        return {
          posts,
          nextCursor: String(pageNum + 1),
          hasMore
        };
      }
      throw new Error(`XiaoHuangNiao API Error: ${res.status}`);
    }
    async fetchDetailHtml(_postId) {
      return "";
    }
    async resolveVideoUrl(videoPath) {
      return normalizeVideoUrl(videoPath);
    }
  }
  const _TwivideoAdapter = class _TwivideoAdapter2 {
    constructor() {
      this.id = "twivideo";
      this.name = "TwiVideo (AJAX HTML Hybrid)";
      this.viewTokenPromise = null;
      this.recentFallbackHeads =  new Map();
    }
    matches(hostname) {
      return hostname.includes("twivideo.net");
    }
    getFilterGroups(_isAnime) {
      return [
        {
          id: "range",
          title: "\u6392\u884C Period",
          type: "range",
          options: [
            { id: "ranking_24", label: "24\u5C0F\u65F6\u699C", en: "24 Hours" },
            { id: "ranking_72", label: "3\u5929\u699C", en: "3 Days" },
            { id: "ranking_168", label: "\u5468\u699C", en: "Weekly" },
            { id: "realtime", label: "\u5B9E\u65F6\u6392\u884C", en: "Realtime" },
            { id: "trending", label: "\u6025\u4E0A\u5347", en: "Trending" },
            { id: "likeranking", label: "\u9AD8\u8BC4\u4EF7", en: "Top Likes" },
            { id: "archives", label: "\u8BDD\u9898\u6392\u884C", en: "Archives" }
          ]
        }
      ];
    }
    fetchViewToken(forceRefresh = false) {
      if (forceRefresh) {
        this.viewTokenPromise = null;
      }
      if (this.viewTokenPromise) return this.viewTokenPromise;
      this.viewTokenPromise = (async () => {
        try {
          const runtime = getRuntimeAdapter();
          const origin = window.location.origin;
          const res = await runtime.http.request({
            method: "POST",
            url: `${origin}/templates/ajax_view_token.php`,
            headers: {
              "X-Requested-With": "XMLHttpRequest",
              "Accept": "application/json, text/javascript, */*; q=0.01"
            },
            responseType: "json",
            timeoutMs: 8e3
          });
          if (res.status >= 200 && res.status < 300) {
            const obj = typeof res.data === "object" && res.data !== null ? res.data : JSON.parse(res.text || "{}");
            const token = obj?.token?.trim() || obj?.view_token?.trim() || "";
            if (token) return token;
          }
        } catch (e) {
          console.error("Failed to fetch Twivideo token", e);
        }
        this.viewTokenPromise = null;
        return "";
      })();
      return this.viewTokenPromise;
    }
    buildListBody(mode, offset, limit, viewToken) {
      const bodyParams = new URLSearchParams();
      bodyParams.append("offset", offset);
      bodyParams.append("limit", limit);
      bodyParams.append("tag", "null");
      switch (mode) {
        case "ranking_72":
          bodyParams.append("type", "ranking");
          bodyParams.append("order", "72");
          bodyParams.append("le", "1000");
          bodyParams.append("ty", "p6");
          bodyParams.append("offset_int", offset);
          break;
        case "ranking_168":
          bodyParams.append("type", "ranking");
          bodyParams.append("order", "168");
          bodyParams.append("le", "1000");
          bodyParams.append("ty", "p6");
          bodyParams.append("offset_int", offset);
          break;
        case "realtime":
          bodyParams.append("type", "0");
          bodyParams.append("order", "post_date");
          bodyParams.append("le", "1000");
          bodyParams.append("ty", "p4");
          break;
        case "trending":
          bodyParams.append("type", "trending");
          bodyParams.append("order", "r_count");
          bodyParams.append("le", "1015");
          bodyParams.append("ty", "p7");
          bodyParams.append("offset_int", offset);
          bodyParams.append("offset_count", offset);
          break;
        case "likeranking":
          bodyParams.append("type", "likeranking");
          bodyParams.append("order", "24");
          bodyParams.append("le", "1000");
          bodyParams.append("ty", "p6");
          bodyParams.append("offset_int", offset);
          break;
        case "archives":
          bodyParams.append("type", "1");
          bodyParams.append("order", "post_date");
          bodyParams.append("le", "1000");
          bodyParams.append("ty", "p5");
          break;
        case "ranking_24":
        default:
          bodyParams.append("type", "ranking");
          bodyParams.append("order", "24");
          bodyParams.append("le", "1000");
          bodyParams.append("ty", "p6");
          bodyParams.append("offset_int", offset);
          break;
      }
      bodyParams.append("myarray", "[]");
      bodyParams.append("view_token", viewToken);
      return bodyParams.toString();
    }
    async fetchList(params, _isAnime) {
      const runtime = getRuntimeAdapter();
      const origin = window.location.origin;
      const offset = params.cursor || "0";
      const limitNum = params.per_page || 50;
      const limit = String(limitNum);
      const rangeKey = params.range || "ranking_24";
      const mode = _TwivideoAdapter2.RANGE_MAP[rangeKey] ?? "ranking_24";
      let viewToken = await this.fetchViewToken();
      const requestLists = (token) => runtime.http.request({
        method: "POST",
        url: `${origin}/templates/view_lists.php`,
        body: this.buildListBody(mode, offset, limit, token),
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          "X-Requested-With": "XMLHttpRequest",
          "Accept": "*/*"
        },
        responseType: "text",
        timeoutMs: 8e3
      });
      let res = await requestLists(viewToken);
      if ((res.status < 200 || res.status >= 300 || !res.text?.trim()) && offset === "0") {
        viewToken = await this.fetchViewToken(true);
        if (viewToken) {
          res = await requestLists(viewToken);
        }
      }
      if (res.status >= 200 && res.status < 300) {
        const doc = new DOMParser().parseFromString(`<div>${res.text}</div>`, "text/html");
        const cards = doc.querySelectorAll(".art_li");
        const posts = [];
        cards.forEach((card, i) => {
          if (card.className && card.className.includes("item_add")) return;
          const videoLink = card.querySelector(".item_image a");
          const rawHref = videoLink?.getAttribute("href") || "";
          const snsLinkDirect = card.querySelector('.tw_icon a[href*="link.php"]') || card.querySelector(".tw_icon a");
          const snsLinkHref = snsLinkDirect?.getAttribute("href") || "";
          const snsLegacySpan = card.querySelector(".tw_icon span.sns_link");
          const itemId = videoLink?.getAttribute("data-id") || rawHref.match(/[?&]id=(\d+)/)?.[1] || snsLinkHref.match(/[?&]id=(\d+)/)?.[1] || snsLegacySpan?.getAttribute("data-link-id") || "";
          if (!itemId && !rawHref) return;
          const isDirectMp4 = rawHref.includes("video.twimg.com") || rawHref.includes(".mp4");
          const directVideoUrl = isDirectMp4 ? normalizeVideoUrl(rawHref) : "";
          const img = card.querySelector(".item_image img");
          const thumb = normalizeVideoUrl(img?.getAttribute("src") || "");
          const likesStr = extractText(card, ".like_count_int");
          const likes = parseInt(likesStr, 10) || 0;
          const fallbackId = itemId || `twivideo_${offset}_${i}`;
          const canonicalId = directVideoUrl ? getCanonicalVideoId({ id: fallbackId, url: directVideoUrl }) : fallbackId;
          const snsDirectHref = snsLinkHref && !snsLinkHref.includes("link.php") ? snsLinkHref : itemId ? `${origin}/api/link.php?id=${itemId}` : void 0;
          posts.push({
            id: canonicalId,
            url_cd: itemId,
            thumbnail: thumb,
            title: `TwiVideo #${itemId || i + 1}`,
            tweet_account: "loading",
            favorite: likes,
            pv: 0,
            duration: 0,
            url: directVideoUrl,
            isDetailsLoaded: false,
            originalUrl: snsDirectHref
          });
        });
        const nextOffset = String((parseInt(offset, 10) || 0) + (posts.length > 0 ? limitNum : 0));
        return {
          posts,
          nextCursor: posts.length > 0 ? nextOffset : "",
          hasMore: posts.length > 0
        };
      }
      throw new Error(`TwiVideo List Fetch Error: ${res.status}`);
    }
    async fetchDetailHtml(postId) {
      if (!postId || !/^\d+$/.test(postId)) return "";
      const runtime = getRuntimeAdapter();
      const origin = window.location.origin;
      const [vRes, lRes] = await Promise.all([
        runtime.http.request({
          method: "HEAD",
          url: `${origin}/api/video.php?id=${postId}`,
          responseType: "text",
          timeoutMs: 8e3,
          preferGm: true
        }).catch(() => null),
        runtime.http.request({
          method: "HEAD",
          url: `${origin}/api/link.php?id=${postId}`,
          responseType: "text",
          timeoutMs: 8e3,
          preferGm: true
        }).catch(() => null)
      ]);
      let videoUrl = "";
      if (vRes?.finalUrl && !vRes.finalUrl.includes("/api/video.php") && !isCloudflareChallengeResponse("", vRes.finalUrl) && isDirectMediaUrl(vRes.finalUrl)) {
        videoUrl = normalizeVideoUrl(vRes.finalUrl);
      }
      let tweetUrl = "";
      if (lRes) {
        const safeFinal = lRes.finalUrl && !isCloudflareChallengeResponse("", lRes.finalUrl) ? lRes.finalUrl : "";
        const candidate = safeFinal && /(?:x|twitter)\.com\//i.test(safeFinal) ? safeFinal : (lRes.text || "").trim();
        if (/(?:x|twitter)\.com\//i.test(candidate)) {
          tweetUrl = candidate;
        }
      }
      if (!videoUrl) {
        videoUrl = `${origin}/api/video.php?id=${postId}`;
        this.recentFallbackHeads.set(videoUrl, Date.now());
      }
      if (!tweetUrl) {
        tweetUrl = `${origin}/api/link.php?id=${postId}`;
      }
      return JSON.stringify({ postId, videoUrl, tweetUrl });
    }
    parseDetailHtml(html) {
      let postId = "";
      let videoUrl = "";
      let tweetUrl = "";
      if (html) {
        try {
          const parsed = JSON.parse(html);
          if (parsed && typeof parsed === "object") {
            postId = String(parsed.postId || "");
            videoUrl = parsed.videoUrl || "";
            tweetUrl = parsed.tweetUrl || "";
          }
        } catch {
          tweetUrl = html.trim();
        }
      }
      const isTweetStatusUrl = /(?:x|twitter)\.com\//i.test(tweetUrl);
      const username = isTweetStatusUrl ? parseTwitterHandleFromUrl(tweetUrl) : "unknown";
      const validHandle = username !== "unknown" ? username : void 0;
      return {
        title: validHandle ? `@${validHandle} \u7684\u63A8\u7279\u89C6\u9891` : postId ? `TwiVideo #${postId}` : void 0,
        tweetAccount: validHandle || "unknown",
        videoPath: videoUrl,
        originalUrl: isTweetStatusUrl || tweetUrl.includes("/api/link.php") ? tweetUrl : void 0
      };
    }
    async resolveVideoUrl(videoPath) {
      if (!videoPath) return "";
      if (videoPath.includes("/api/video.php")) {
        const runtime = getRuntimeAdapter();
        const origin = window.location.origin;
        const fullUrl = normalizeVideoUrl(videoPath.startsWith("http") ? videoPath : `${origin}${videoPath}`);
        const cachedFallbackAt = this.recentFallbackHeads.get(fullUrl);
        if (cachedFallbackAt !== void 0) {
          if (Date.now() - cachedFallbackAt < 5e3) {
            return fullUrl;
          }
          this.recentFallbackHeads.delete(fullUrl);
        }
        try {
          const res = await runtime.http.request({
            method: "HEAD",
            url: fullUrl,
            responseType: "text",
            timeoutMs: 8e3,
            preferGm: true
          });
          if (res.finalUrl && !res.finalUrl.includes("/api/video.php") && !isCloudflareChallengeResponse("", res.finalUrl) && isDirectMediaUrl(res.finalUrl)) {
            return normalizeVideoUrl(res.finalUrl);
          }
        } catch {
        }
        return fullUrl;
      }
      return normalizeVideoUrl(videoPath);
    }
  };
  _TwivideoAdapter.RANGE_MAP = {
    daily: "ranking_24",
    weekly: "ranking_168",
    monthly: "ranking_168",
    all: "ranking_168",
    ranking_24: "ranking_24",
    ranking_72: "ranking_72",
    ranking_168: "ranking_168",
    realtime: "realtime",
    trending: "trending",
    likeranking: "likeranking",
    archives: "archives"
  };
  let TwivideoAdapter = _TwivideoAdapter;
  class TwidougaAdapter {
    constructor() {
      this.id = "twidouga";
      this.name = "TwiDouga (HTML / JSON Hybrid)";
    }
    matches(hostname) {
      return hostname.includes("twidouga.net");
    }
    getFilterGroups(_isAnime) {
      return [
        {
          id: "range",
          title: "\u6392\u884C Period",
          type: "range",
          options: [
            { id: "realtime", label: "\u5B9E\u65F6\u6392\u884C", en: "Realtime" },
            { id: "daily", label: "24\u5C0F\u65F6\u699C", en: "24 Hours" },
            { id: "weekly", label: "\u5468\u699C", en: "Weekly" },
            { id: "monthly", label: "\u6708\u699C", en: "Monthly" },
            { id: "hot", label: "\u6025\u4E0A\u5347", en: "Trending" }
          ]
        },
        {
          id: "tag",
          title: "\u5206\u7C7B Genre",
          type: "tag",
          options: [
            { id: "all", label: "\u5168\u90E8\u6807\u7B7E", en: "All" },
            { id: "kyonyu", label: "\u4E30\u6EE1\u80F8\u90E8", en: "Big Boobs" },
            { id: "av", label: "AV1", en: "AV" },
            { id: "hame", label: "\u771F\u5B9E\u81EA\u62CD", en: "Amateur Sex" },
            { id: "hitozuma", label: "\u4EBA\u59BB", en: "Married" },
            { id: "ntr", label: "NTR", en: "NTR" },
            { id: "ona", label: "\u81EA\u6211\u6EE1\u8DB3", en: "Solo" },
            { id: "ura", label: "\u91CC\u7AD9", en: "Underground" },
            { id: "sm", label: "SM", en: "SM" },
            { id: "fera", label: "\u6DF1\u5589", en: "Blowjob" },
            { id: "cos", label: "\u89D2\u8272\u626E\u6F14", en: "Cosplay" },
            { id: "shio", label: "\u6F6E\u5439", en: "Squirt" }
          ]
        }
      ];
    }
    buildItem(input) {
      const normVideo = normalizeVideoUrl(input.videoUrl);
      if (!normVideo) return null;
      const normThumb = normalizeVideoUrl(input.thumbUrl);
      const normPreview = normalizeVideoUrl(input.previewUrl);
      const previewUrl = normPreview && normPreview !== normVideo ? normPreview : void 0;
      const tweetUrl = (input.tweetUrl || "").trim();
      const author = parseTwitterHandleFromUrl(tweetUrl);
      const statusId = tweetUrl.match(/\/status\/(\d+)/)?.[1] || "";
      const itemId = input.rawId && String(input.rawId).trim() || statusId || normVideo.match(/\/amplify_video\/(\d+)/)?.[1] || normVideo.match(/\/ext_tw_video\/(\d+)/)?.[1] || normThumb.match(/\/img\/([^.?]+)/)?.[1] || input.fallbackId;
      const canonicalId = getCanonicalVideoId({ id: itemId, url: normVideo });
      const prefix = input.rankText ? `${input.rankText} - ` : "";
      return {
        id: canonicalId,
        url_cd: itemId,
        thumbnail: normThumb,
        title: `${prefix}@${author} \u7684\u89C6\u9891`,
        tweet_account: author,
        authorId: input.authorId || void 0,
        favorite: input.favorite ?? 0,
        pv: 0,
        duration: 0,
        url: normVideo,
        previewUrl,
        extraVideos: input.extraVideos && input.extraVideos.length > 0 ? input.extraVideos : void 0,
        tags: input.tags && input.tags.length > 0 ? input.tags : void 0,
        publishedAt: input.publishedAt || void 0,
        aspectRatio: input.aspectRatio,
        isDetailsLoaded: true,
        originalUrl: tweetUrl || void 0
      };
    }
    extractExtraVideosFromElement(el) {
      const extras = [];
      for (const n of [2, 3, 4]) {
        const rawVid = el.getAttribute(`data-video${n}`) || el.getAttribute(`data-video${n}-lq`) || "";
        const normVid = normalizeVideoUrl(rawVid);
        if (!normVid) continue;
        const normImg = normalizeVideoUrl(el.getAttribute(`data-image${n}`) || "");
        extras.push({
          url: normVid,
          ...normImg ? { thumbnail: normImg } : {}
        });
      }
      return extras;
    }
    parseRankHtml(html, prefix) {
      const doc = new DOMParser().parseFromString(html, "text/html");
      const cards = doc.querySelectorAll(".rank-item[data-id]");
      const posts = [];
      cards.forEach((card, i) => {
        if (card.getAttribute("id") === "tdg-cnry-rk") return;
        const videoUrl = card.getAttribute("data-video") || card.getAttribute("data-video-lq") || "";
        const previewUrl = card.getAttribute("data-video-lq") || "";
        const thumbUrl = card.getAttribute("data-image") || card.querySelector("img")?.getAttribute("src") || "";
        const tweetUrl = card.getAttribute("data-url") || card.querySelector('a[href*="x.com"], a[href*="twitter.com"]')?.getAttribute("href") || "";
        const statusId = tweetUrl.match(/\/status\/(\d+)/)?.[1] || "";
        const rawId = card.getAttribute("data-tweetid") || statusId || card.getAttribute("data-id") || "";
        const authorId = card.getAttribute("data-userid") || "";
        const rankText = card.querySelector(".rank-badge")?.textContent?.trim() || "";
        const metaText = card.querySelector(".rank-meta")?.textContent || "";
        const savesMatch = metaText.match(/([\d,]+)\s*回保存/);
        const favorite = savesMatch ? parseInt(savesMatch[1].replace(/,/g, ""), 10) || 0 : 0;
        const item = this.buildItem({
          rawId,
          videoUrl,
          previewUrl,
          thumbUrl,
          tweetUrl,
          rankText,
          authorId,
          favorite,
          extraVideos: this.extractExtraVideosFromElement(card),
          fallbackId: `${prefix}_${i}`
        });
        if (item) posts.push(item);
      });
      return posts;
    }
    async fetchList(params, _isAnime) {
      const runtime = getRuntimeAdapter();
      const origin = window.location.origin;
      if (params.tag && params.tag !== "all") {
        const res2 = await runtime.http.request({
          method: "GET",
          url: `${origin}/jp/genre.php?g=${encodeURIComponent(params.tag)}`,
          headers: { Accept: "text/html" },
          responseType: "text",
          timeoutMs: 8e3
        });
        if (res2.status >= 200 && res2.status < 300) {
          const posts = this.parseRankHtml(res2.text, `twidouga_genre_${params.tag}`);
          return { posts, nextCursor: "", hasMore: false };
        }
        throw new Error(`TwiDouga Genre Error: ${res2.status}`);
      }
      const mode = params.range || "realtime";
      const page = Math.max(1, parseInt(params.cursor || "1", 10) || 1);
      if (mode === "realtime") {
        if (page >= 2) {
          const res3 = await runtime.http.request({
            method: "GET",
            url: `${origin}/jp/api/videos.php?page=${page}`,
            headers: { Accept: "application/json" },
            responseType: "json",
            timeoutMs: 8e3
          });
          if (res3.status >= 200 && res3.status < 300) {
            let rawList = [];
            if (Array.isArray(res3.data)) {
              rawList = res3.data;
            } else if (typeof res3.text === "string" && res3.text.trim()) {
              try {
                const parsed = JSON.parse(res3.text);
                if (Array.isArray(parsed)) rawList = parsed;
              } catch {
                rawList = [];
              }
            }
            const posts = [];
            rawList.forEach((entry, i) => {
              const extras = [];
              for (const n of [2, 3, 4]) {
                const v = normalizeVideoUrl(entry?.[`video${n}`] || entry?.[`video${n}_lq`]);
                if (!v) continue;
                const img = normalizeVideoUrl(entry?.[`image${n}`]);
                extras.push({ url: v, ...img ? { thumbnail: img } : {} });
              }
              const rawTags =  new Set();
              if (typeof entry?.hashtag === "string" && entry.hashtag.trim()) {
                entry.hashtag.split(/[\s#]+/).map((t2) => t2.trim()).filter(Boolean).forEach((t2) => rawTags.add(t2));
              }
              if (typeof entry?.actress_name === "string" && entry.actress_name.trim()) {
                rawTags.add(entry.actress_name.trim());
              }
              if (typeof entry?.hinban === "string" && entry.hinban.trim()) {
                rawTags.add(entry.hinban.trim());
              }
              const w = Number(entry?.image_w || 0);
              const h = Number(entry?.image_h || 0);
              const aspectRatio = w > 0 && h > 0 ? w / h : void 0;
              const built = this.buildItem({
                rawId: entry?.tweetid || entry?.id,
                videoUrl: entry?.video || entry?.video_lq,
                previewUrl: entry?.video_lq,
                thumbUrl: entry?.image,
                tweetUrl: entry?.url,
                authorId: entry?.userid ? String(entry.userid) : void 0,
                publishedAt: entry?.date || void 0,
                aspectRatio,
                extraVideos: extras,
                tags: Array.from(rawTags),
                fallbackId: `twidouga_rt_${page}_${i}`
              });
              if (built) posts.push(built);
            });
            return {
              posts,
              nextCursor: String(page + 1),
              hasMore: rawList.length > 0
            };
          }
          throw new Error(`TwiDouga API Error: ${res3.status}`);
        }
        const res2 = await runtime.http.request({
          method: "GET",
          url: `${origin}/jp/realtime_t1.php`,
          headers: { Accept: "text/html" },
          responseType: "text",
          timeoutMs: 8e3
        });
        if (res2.status >= 200 && res2.status < 300) {
          const doc = new DOMParser().parseFromString(res2.text, "text/html");
          const gridCards = doc.querySelectorAll(".grid-item[data-id]");
          const posts = [];
          if (gridCards.length > 0) {
            gridCards.forEach((card, i) => {
              const videoUrl = card.getAttribute("data-video") || card.getAttribute("data-video-lq") || "";
              const previewUrl = card.getAttribute("data-video-lq") || "";
              const thumbUrl = card.getAttribute("data-image") || card.querySelector("img")?.getAttribute("src") || "";
              const tweetUrl = card.getAttribute("data-url") || card.querySelector('a[href*="x.com"], a[href*="twitter.com"]')?.getAttribute("href") || "";
              const rawId = card.getAttribute("data-tweetid") || card.getAttribute("data-id") || "";
              const authorId = card.getAttribute("data-userid") || "";
              const built = this.buildItem({
                rawId,
                videoUrl,
                previewUrl,
                thumbUrl,
                tweetUrl,
                authorId,
                extraVideos: this.extractExtraVideosFromElement(card),
                fallbackId: `twidouga_1_${i}`
              });
              if (built) posts.push(built);
            });
          } else {
            const legacyCards = doc.querySelectorAll(".item");
            legacyCards.forEach((card, i) => {
              const videoLink = card.querySelector("a");
              const videoUrl = videoLink?.getAttribute("href") || "";
              const thumbUrl = card.querySelector("a img")?.getAttribute("src") || "";
              const authorHref = card.querySelector(".saisei a")?.getAttribute("href") || "";
              const built = this.buildItem({
                videoUrl,
                thumbUrl,
                tweetUrl: authorHref,
                fallbackId: `twidouga_legacy_${page}_${i}`
              });
              if (built) posts.push(built);
            });
          }
          return {
            posts,
            nextCursor: "2",
            hasMore: posts.length > 0
          };
        }
        throw new Error(`TwiDouga Scrape Error: ${res2.status}`);
      }
      if (mode === "daily") {
        if (page > 2) {
          return { posts: [], nextCursor: "", hasMore: false };
        }
        const path = page === 1 ? "/jp/ranking_t1.php" : "/jp/ranking_t2.php";
        const res2 = await runtime.http.request({
          method: "GET",
          url: `${origin}${path}`,
          headers: { Accept: "text/html" },
          responseType: "text",
          timeoutMs: 8e3
        });
        if (res2.status >= 200 && res2.status < 300) {
          const posts = this.parseRankHtml(res2.text, `twidouga_daily_${page}`);
          return {
            posts,
            nextCursor: page === 1 ? "2" : "",
            hasMore: page === 1 && posts.length > 0
          };
        }
        throw new Error(`TwiDouga Daily Ranking Error: ${res2.status}`);
      }
      const rankPaths = {
        weekly: "/jp/ranking_tweek.php",
        monthly: "/jp/ranking_tmonth.php",
        hot: "/jp/ranking_hot.php"
      };
      const targetPath = rankPaths[mode] || "/jp/ranking_t1.php";
      const res = await runtime.http.request({
        method: "GET",
        url: `${origin}${targetPath}`,
        headers: { Accept: "text/html" },
        responseType: "text",
        timeoutMs: 8e3
      });
      if (res.status >= 200 && res.status < 300) {
        const posts = this.parseRankHtml(res.text, `twidouga_${mode}`);
        return {
          posts,
          nextCursor: "",
          hasMore: false
        };
      }
      throw new Error(`TwiDouga Ranking Error: ${res.status}`);
    }
    async fetchDetailHtml(_postId) {
      return "";
    }
    async resolveVideoUrl(videoPath) {
      return normalizeVideoUrl(videoPath);
    }
  }
  class JavtwiAdapter {
    constructor() {
      this.id = "javtwi";
      this.name = "JavTwi (HTML Scraper)";
    }
    matches(hostname) {
      return hostname.includes("javtwi.com");
    }
    getFilterGroups(isAnime) {
      return [
        {
          id: "category",
          title: "\u5206\u7C7B Category",
          type: "category",
          options: [
            { id: "top", label: "\u63A8\u8350", en: "Top" },
            { id: "index", label: "\u6700\u65B0", en: "Index" },
            { id: "best", label: "\u7CBE\u54C1", en: "Best" },
            { id: "rank", label: "\u6392\u884C", en: "Rank" },
            { id: "new", label: "\u65B0\u54C1", en: "New" }
          ]
        }
      ];
    }
    async fetchList(params, isAnime) {
      const runtime = getRuntimeAdapter();
      const origin = window.location.origin;
      const key = params.category || params.range || "top";
      const mapped = key === "daily" ? "top" : key;
      const path = mapped.endsWith(".html") ? mapped : `/${mapped}.html`;
      const res = await runtime.http.request({
        method: "GET",
        url: `${origin}${path}`,
        headers: { Accept: "text/html" },
        responseType: "text",
        timeoutMs: 8e3
      });
      if (res.status >= 200 && res.status < 300) {
        const doc = new DOMParser().parseFromString(res.text, "text/html");
        const videoLinks = doc.querySelectorAll('a.center_contents[href*="video.twimg.com"]');
        const posts = [];
        videoLinks.forEach((link, i) => {
          const videoUrl = link.getAttribute("href") || "";
          const normUrl = normalizeVideoUrl(videoUrl);
          if (!normUrl) return;
          const img = link.querySelector("img.center_contents") || link.querySelector("img");
          const thumb = normalizeVideoUrl(img?.getAttribute("src") || "");
          const idMatch = normUrl.match(/\/amplify_video\/(\d+)/) || normUrl.match(/\/ext_tw_video\/(\d+)/) || thumb.match(/\/img\/([^.?]+)/);
          const id = idMatch ? idMatch[1] : `javtwi_${i}`;
          let rankText = "";
          let next = link.nextElementSibling ?? null;
          for (let step = 0; step < 6 && next; step++) {
            if (next.tagName === "A" && next.classList?.contains("center_contents")) break;
            if (next.classList?.contains("center_text_rank")) {
              rankText = next.textContent?.trim() || "";
              break;
            }
            next = next.nextElementSibling ?? null;
          }
          if (!rankText) {
            let prev = link.previousElementSibling;
            for (let step = 0; step < 3 && prev; step++) {
              if (prev.tagName === "A") break;
              if (prev.classList?.contains("center_text_rank")) {
                rankText = prev.textContent?.trim() || "";
                break;
              }
              prev = prev.previousElementSibling;
            }
          }
          const title = rankText ? `${rankText} - JAVTWI Video ${id}` : `JAVTWI Video ${id}`;
          const canonicalId = getCanonicalVideoId({ id, url: normUrl });
          posts.push({
            id: canonicalId,
            url_cd: id,
            thumbnail: thumb,
            title,
            tweet_account: "unknown",
            favorite: 0,
            pv: 0,
            duration: 0,
            url: normUrl,
            isDetailsLoaded: true,
            originalUrl: void 0
          });
        });
        return {
          posts,
          nextCursor: "",
          hasMore: false
        };
      }
      throw new Error(`JavTwi Scrape Error: ${res.status}`);
    }
    async fetchDetailHtml(postId) {
      return "";
    }
    async resolveVideoUrl(videoPath) {
      return videoPath;
    }
  }
  const _UraakaTimesAdapter = class _UraakaTimesAdapter2 {
    constructor() {
      this.id = "uraaka-times";
      this.name = "\u88CF\u57A2\u30BF\u30A4\u30E0\u30BA (REST API)";
      this.capabilities = {
        authorVideos: true,
        similarVideos: true
      };
    }
    matches(hostname) {
      return hostname.includes("uraaka-times.com");
    }
    getFilterGroups(_isAnime) {
      return [
        {
          id: "range",
          title: "\u699C\u5355 Period",
          type: "range",
          options: [
            { id: "new", label: "\u6700\u65B0", en: "Latest" },
            { id: "daily", label: "\u65E5\u699C", en: "Daily" },
            { id: "weekly", label: "\u5468\u699C", en: "Weekly" },
            { id: "monthly", label: "\u6708\u699C", en: "Monthly" },
            { id: "all", label: "\u6BBF\u5802\u699C", en: "All Time" },
            { id: "popular", label: "\u4EBA\u6C17", en: "Popular" }
          ]
        }
      ];
    }
    mapTweetList(rawItems) {
      const posts = [];
      rawItems.forEach((item) => {
        if (!item || !Array.isArray(item.video) || item.video.length === 0) return;
        const tweetIdStr = String(item.tweet_id || "");
        if (!tweetIdStr || tweetIdStr.startsWith("promoted_")) return;
        if (item.is_super_promoted) return;
        const directVid = item.video.find(
          (v) => !v.is_myfans_sample && typeof v.video_link === "string" && v.video_link.includes("video.twimg.com")
        );
        if (!directVid && item.has_playable_video !== true) return;
        const firstVid = directVid || item.video[0];
        const normVideoUrl = directVid ? normalizeVideoUrl(directVid.video_link) : "";
        const thumb = normalizeVideoUrl(firstVid?.video_thumbnail || firstVid?.video_webp || "");
        const handle = item.user?.twitter_id || item.twitter_id || "unknown";
        const rawText = item.seo_title || item.tweet || item.posted_text || "";
        const title = (rawText.length > 120 ? rawText.substring(0, 120) + "..." : rawText) || `@${handle}`;
        const isNumericId = /^\d+$/.test(tweetIdStr);
        const canonicalId = normVideoUrl ? getCanonicalVideoId({ id: tweetIdStr, url: normVideoUrl }) : tweetIdStr;
        const previewUrl = directVid?.video_link_low && directVid.video_link_low.includes("video.twimg.com") ? normalizeVideoUrl(directVid.video_link_low) : void 0;
        const tags = (item.tags || []).map((t2) => t2.tag_name?.trim()).filter((x) => Boolean(x));
        posts.push({
          id: canonicalId,
          url_cd: tweetIdStr,
          thumbnail: thumb,
          title,
          tweet_account: handle,
          authorDisplayName: item.user?.twitter_name,
          authorAvatar: normalizeVideoUrl(item.user?.user_thumbnail) || void 0,
          favorite: Number(item.favorite ?? item.good ?? 0),
          pv: Number(item.views || 0),
          duration: Math.round(Number(directVid?.duration || 0)),
          url: normVideoUrl,
          previewUrl: previewUrl && previewUrl !== normVideoUrl ? previewUrl : void 0,
          tags: tags.length > 0 ? tags : void 0,
          publishedAt: item.tweet_time || void 0,
          isDetailsLoaded: Boolean(normVideoUrl),
          originalUrl: isNumericId ? `https://x.com/${handle}/status/${tweetIdStr}` : `https://uraaka-times.com/detail/${tweetIdStr}`
        });
      });
      return posts;
    }
    async fetchList(params, _isAnime) {
      const runtime = getRuntimeAdapter();
      const origin = window.location.origin;
      const mode = params.range || params.sort || "new";
      if (_UraakaTimesAdapter2.RANKING_PERIODS.has(mode)) {
        const url2 = `${origin}/api/tweets/ranking?period=${encodeURIComponent(mode)}&playable=1`;
        const res2 = await runtime.http.request({
          method: "GET",
          url: url2,
          headers: { Accept: "application/json" },
          responseType: "json",
          timeoutMs: 1e4
        });
        if (res2.status >= 200 && res2.status < 300) {
          const rawItems = Array.isArray(res2.data) ? res2.data : [];
          return {
            posts: this.mapTweetList(rawItems),
            nextCursor: "",
            hasMore: false
          };
        }
        throw new Error(`UraakaTimes Ranking API Error: ${res2.status}`);
      }
      const sort = _UraakaTimesAdapter2.SORT_MAP[mode] ?? "new";
      const pageNum = Math.max(1, parseInt(params.cursor || "1", 10) || 1);
      const limitNum = params.per_page || 50;
      const url = `${origin}/api/tweets?sort=${encodeURIComponent(sort)}&page=${pageNum}&limit=${limitNum}&playable=1`;
      const res = await runtime.http.request({
        method: "GET",
        url,
        headers: { Accept: "application/json" },
        responseType: "json",
        timeoutMs: 1e4
      });
      if (res.status >= 200 && res.status < 300) {
        const rawItems = Array.isArray(res.data) ? res.data : [];
        const posts = this.mapTweetList(rawItems);
        return {
          posts,
          nextCursor: String(pageNum + 1),
          hasMore: rawItems.length >= Math.min(limitNum, 20)
        };
      }
      throw new Error(`UraakaTimes API Error: ${res.status}`);
    }
    async fetchDetailHtml(postId) {
      if (!postId) return "";
      const runtime = getRuntimeAdapter();
      const origin = window.location.origin;
      const res = await requestWithRetry(
        () => runtime.http.request({
          method: "GET",
          url: `${origin}/api/tweets/${encodeURIComponent(postId)}`,
          headers: { Accept: "application/json" },
          responseType: "text",
          timeoutMs: 8e3
        }),
        { maxRetries: 2, baseDelayMs: 450 }
      );
      if (res.status >= 200 && res.status < 300) {
        return res.text;
      }
      return "";
    }
    parseDetailHtml(html) {
      if (!html) return {};
      try {
        const data = JSON.parse(html);
        const videos = Array.isArray(data?.video) ? data.video : [];
        const isSafeLink = (u) => typeof u === "string" && !u.includes("/cdn-cgi/") && !u.includes("__cf_chl");
        const vid = videos.find(
          (v) => !v.is_myfans_sample && isSafeLink(v.video_link) && v.video_link.includes("video.twimg.com")
        ) || videos.find((v) => !v.is_myfans_sample && isSafeLink(v.video_link) && v.video_link.includes(".mp4")) || videos.find((v) => isSafeLink(v.video_link) && v.video_link.includes(".mp4"));
        const twSrc = data.twitter_source;
        const rawVideoLink = vid?.video_link || (isSafeLink(twSrc?.video_link) ? twSrc.video_link : "") || "";
        const videoPath = normalizeVideoUrl(rawVideoLink);
        const rawDuration = vid?.duration || twSrc?.duration;
        const duration = rawDuration ? Math.round(Number(rawDuration)) : void 0;
        const tweetAccount = vid?.twitter_id || twSrc?.twitter_id || data.user?.twitter_id || data.twitter_id || void 0;
        const rawTweetId = String(vid?.tweet_id || twSrc?.tweet_id || "");
        const originalUrl = twSrc?.tweet_url || (rawTweetId && /^\d+$/.test(rawTweetId) ? `https://x.com/${tweetAccount || "i"}/status/${rawTweetId}` : void 0);
        const rawText = data.seo_title || data.tweet || data.posted_text || "";
        const title = rawText ? rawText.length > 120 ? rawText.substring(0, 120) + "..." : rawText : void 0;
        return {
          title,
          tweetAccount,
          videoPath,
          originalUrl,
          duration
        };
      } catch {
        return {};
      }
    }
    async resolveVideoUrl(videoPath) {
      return normalizeVideoUrl(videoPath);
    }
    async fetchAuthorVideos(username, cursor) {
      if (!username || username === "unknown" || username === "loading") {
        return { posts: [], nextCursor: "", hasMore: false };
      }
      const runtime = getRuntimeAdapter();
      const origin = window.location.origin;
      const pageNum = Math.max(1, parseInt(cursor || "1", 10) || 1);
      const url = `${origin}/api/tweets?page=${pageNum}&limit=20&playable=1&user_id=${encodeURIComponent(username)}`;
      const res = await runtime.http.request({
        method: "GET",
        url,
        headers: { Accept: "application/json" },
        responseType: "json",
        timeoutMs: 1e4
      });
      if (res.status >= 200 && res.status < 300) {
        const rawItems = Array.isArray(res.data) ? res.data : [];
        return {
          posts: this.mapTweetList(rawItems),
          nextCursor: String(pageNum + 1),
          hasMore: rawItems.length >= 20
        };
      }
      return { posts: [], nextCursor: "", hasMore: false };
    }
    async fetchSimilarVideos(item) {
      const id = item.url_cd || item.id;
      if (!id) return [];
      const runtime = getRuntimeAdapter();
      const origin = window.location.origin;
      try {
        const res = await runtime.http.request({
          method: "GET",
          url: `${origin}/api/tweets/${encodeURIComponent(id)}/similar?limit=20`,
          headers: { Accept: "application/json" },
          responseType: "json",
          timeoutMs: 8e3
        });
        if (res.status >= 200 && res.status < 300) {
          const rawItems = Array.isArray(res.data) ? res.data : [];
          return this.mapTweetList(rawItems);
        }
      } catch {
      }
      return [];
    }
  };
  _UraakaTimesAdapter.RANKING_PERIODS =  new Set(["daily", "weekly", "monthly", "all"]);
  _UraakaTimesAdapter.SORT_MAP = {
    new: "new",
    recent: "new",
    popular: "popular",
    recommend: "recommend",
    favorite: "popular",
    pv: "popular"
  };
  let UraakaTimesAdapter = _UraakaTimesAdapter;
  const _TwiXiveAdapter = class _TwiXiveAdapter2 {
    constructor() {
      this.id = "twixive";
      this.name = "TwiXive (Next.js CDN JSON & API)";
      this.capabilities = {
        authorVideos: true
      };
      this.rankingCache =  new Map();
    }
    matches(hostname) {
      return hostname.includes("twixive.net");
    }
    getSiteKey() {
      return "twixive";
    }
    getFilterGroups(_isAnime) {
      return [
        {
          id: "range",
          title: "\u6392\u884C\u8303\u56F4",
          type: "range",
          options: [
            { id: "24h", label: "24\u5C0F\u65F6\u699C", en: "24 Hours" },
            { id: "3days", label: "3\u5929\u699C", en: "3 Days" },
            { id: "7days", label: "7\u5929\u699C", en: "7 Days" },
            { id: "trend", label: "\u70ED\u95E8\u8D8B\u52BF", en: "Trending" },
            { id: "new", label: "\u6700\u65B0\u89C6\u9891", en: "Latest" }
          ]
        },
        {
          id: "category",
          title: "\u5730\u533A Region",
          type: "category",
          options: [
            { id: "JP", label: "\u65E5\u672C\u533A", en: "Japan" },
            { id: "OTHER", label: "\u56FD\u9645\u533A", en: "Global" }
          ]
        }
      ];
    }
    parseJsonBody(data, text) {
      if (data && typeof data === "object") {
        return data;
      }
      if (typeof text === "string" && text.trim()) {
        try {
          return JSON.parse(text);
        } catch {
          return null;
        }
      }
      return null;
    }
    setCache(key, items) {
      if (this.rankingCache.has(key)) {
        this.rankingCache.delete(key);
      } else if (this.rankingCache.size >= _TwiXiveAdapter2.MAX_CACHE_KEYS) {
        const oldest = this.rankingCache.keys().next().value;
        if (oldest !== void 0) {
          this.rankingCache.delete(oldest);
        }
      }
      this.rankingCache.set(key, {
        items,
        expiresAt: Date.now() + _TwiXiveAdapter2.CACHE_TTL_MS
      });
    }
    mapVideoEntry(video, metrics, fallbackAuthor, fallbackId = "") {
      if (!video) return null;
      const normVideo = normalizeVideoUrl(video.url);
      if (!normVideo || normVideo.includes("/cdn-cgi/") || normVideo.includes("__cf_chl")) {
        return null;
      }
      const normThumb = normalizeVideoUrl(video.thumbnail);
      const author = video.author || fallbackAuthor;
      const username = (author?.username || "").replace(/^@/, "").trim() || "unknown";
      const authorDisplayName = author?.name?.trim() || void 0;
      const authorAvatar = normalizeVideoUrl(author?.avatar) || void 0;
      const authorId = author?.id ? String(author.id) : video.authorId ? String(video.authorId) : void 0;
      const postId = String(video.postId || "").trim();
      const rawId = String(video.id || postId || fallbackId).trim();
      const canonicalId = getCanonicalVideoId({ id: rawId, url: normVideo });
      const w = Number(video.width || 0);
      const h = Number(video.height || 0);
      const aspectRatio = w > 0 && h > 0 ? w / h : void 0;
      const favorite = Math.round(Number(metrics?.archives || 0));
      const pv = Math.round(Number(metrics?.downloads || 0));
      const title = authorDisplayName ? `${authorDisplayName} (@${username})` : username !== "unknown" ? `@${username}` : `TwiXive #${rawId}`;
      const originalUrl = postId && /^\d+$/.test(postId) ? username !== "unknown" ? `https://x.com/${username}/status/${postId}` : `https://x.com/i/status/${postId}` : `https://twixive.net/video/${encodeURIComponent(rawId)}`;
      return {
        id: canonicalId,
        url_cd: rawId,
        thumbnail: normThumb,
        title,
        tweet_account: username,
        authorDisplayName,
        authorAvatar,
        authorId,
        favorite,
        pv,
        duration: 0,
        url: normVideo,
        publishedAt: video.createdAt || void 0,
        aspectRatio,
        isDetailsLoaded: true,
        originalUrl
      };
    }
    slicePage(items, offset, limit) {
      const posts = items.slice(offset, offset + limit);
      const nextOffset = offset + limit;
      const hasMore = nextOffset < items.length;
      return {
        posts,
        nextCursor: hasMore ? String(nextOffset) : "",
        hasMore
      };
    }
    async fetchList(params, _isAnime) {
      const runtime = getRuntimeAdapter();
      const origin = typeof window !== "undefined" && window.location?.origin || runtime.env.apiBase || "https://twixive.net";
      const mode = _TwiXiveAdapter2.RANGE_MAP[params.range || "24h"] ?? "24h";
      const spec = _TwiXiveAdapter2.MODE_SPECS[mode] || _TwiXiveAdapter2.MODE_SPECS["24h"];
      const region = params.category === "OTHER" ? "OTHER" : "JP";
      const offset = Math.max(0, parseInt(params.cursor || "0", 10) || 0);
      const limit = Math.max(1, params.per_page || 50);
      const cacheKey = `${region}:${mode}`;
      const cached = this.rankingCache.get(cacheKey);
      if (cached && Date.now() < cached.expiresAt) {
        return this.slicePage(cached.items, offset, limit);
      }
      const cdnPath = region === "OTHER" ? `other/${spec.file}` : spec.file;
      const cdnUrl = `${_TwiXiveAdapter2.CDN_BASE}/ranking/${cdnPath}`;
      try {
        const cdnRes = await requestWithRetry(
          () => runtime.http.request({
            method: "GET",
            url: cdnUrl,
            headers: { Accept: "application/json" },
            responseType: "json",
            timeoutMs: 1e4
          }),
          { maxRetries: 2, baseDelayMs: 450 }
        );
        if (cdnRes.status >= 200 && cdnRes.status < 300) {
          const payload = this.parseJsonBody(cdnRes.data, cdnRes.text);
          if (payload && Array.isArray(payload.items)) {
            const mapped = [];
            payload.items.forEach((entry, idx) => {
              const item = this.mapVideoEntry(entry?.video, entry?.metrics, void 0, `${mode}_${idx}`);
              if (item) mapped.push(item);
            });
            this.setCache(cacheKey, mapped);
            return this.slicePage(mapped, offset, limit);
          }
        }
      } catch {
      }
      const q = new URLSearchParams({
        kind: spec.kind,
        region,
        limit: String(limit),
        offset: String(offset)
      });
      if (spec.days !== void 0) {
        q.set("days", String(spec.days));
      }
      const apiRes = await requestWithRetry(
        () => runtime.http.request({
          method: "GET",
          url: `${origin}/api/rankings/video?${q.toString()}`,
          headers: {
            Accept: "application/json",
            Referer: `${origin}/ranking/24h`
          },
          responseType: "json",
          timeoutMs: 1e4,
          preferGm: true
        }),
        { maxRetries: 2, baseDelayMs: 450 }
      );
      if (apiRes.status >= 200 && apiRes.status < 300) {
        const payload = this.parseJsonBody(apiRes.data, apiRes.text);
        const rawItems = Array.isArray(payload?.items) ? payload.items : [];
        const posts = [];
        rawItems.forEach((entry, idx) => {
          const item = this.mapVideoEntry(entry?.video, entry?.metrics, void 0, `${mode}_${offset + idx}`);
          if (item) posts.push(item);
        });
        const hasMore = posts.length >= limit;
        return {
          posts,
          nextCursor: hasMore ? String(offset + posts.length) : "",
          hasMore
        };
      }
      throw new Error(`TwiXive API Error: ${apiRes.status}`);
    }
    async fetchAuthorVideos(username, cursor) {
      const cleanUser = (username || "").replace(/^@/, "").trim();
      if (!cleanUser || cleanUser === "unknown" || cleanUser === "loading") {
        return { posts: [], nextCursor: "", hasMore: false };
      }
      const runtime = getRuntimeAdapter();
      const origin = typeof window !== "undefined" && window.location?.origin || runtime.env.apiBase || "https://twixive.net";
      const q = new URLSearchParams({ limit: "20" });
      if (cursor) {
        q.set("cursor", cursor);
      }
      try {
        const res = await requestWithRetry(
          () => runtime.http.request({
            method: "GET",
            url: `${origin}/api/users/${encodeURIComponent(cleanUser)}/videos?${q.toString()}`,
            headers: {
              Accept: "application/json",
              Referer: `${origin}/user/${encodeURIComponent(cleanUser)}`
            },
            responseType: "json",
            timeoutMs: 1e4,
            preferGm: true
          }),
          { maxRetries: 1, baseDelayMs: 450 }
        );
        if (res.status >= 200 && res.status < 300) {
          const payload = this.parseJsonBody(res.data, res.text);
          const rawVideos = Array.isArray(payload?.videos) ? payload.videos : [];
          const posts = [];
          rawVideos.forEach((video, idx) => {
            const item = this.mapVideoEntry(video, void 0, payload?.user, `${cleanUser}_${idx}`);
            if (item) posts.push(item);
          });
          const nextCursor = payload?.pageInfo?.hasNextPage && payload?.pageInfo?.nextCursor ? String(payload.pageInfo.nextCursor) : "";
          return {
            posts,
            nextCursor,
            hasMore: Boolean(nextCursor)
          };
        }
      } catch {
      }
      return { posts: [], nextCursor: "", hasMore: false };
    }
  };
  _TwiXiveAdapter.CDN_BASE = "https://data.twixive.net";
  _TwiXiveAdapter.CACHE_TTL_MS = 5 * 6e4;
  _TwiXiveAdapter.MAX_CACHE_KEYS = 10;
  _TwiXiveAdapter.RANGE_MAP = {
    daily: "24h",
    "24h": "24h",
    "3days": "3days",
    "3d": "3days",
    weekly: "7days",
    "7days": "7days",
    "7d": "7days",
    monthly: "7days",
    all: "7days",
    trend: "trend",
    trending: "trend",
    new: "new",
    recent: "new"
  };
  _TwiXiveAdapter.MODE_SPECS = {
    "24h": { file: "day-1.json", kind: "day", days: 1 },
    "3days": { file: "day-3.json", kind: "day", days: 3 },
    "7days": { file: "day-7.json", kind: "day", days: 7 },
    trend: { file: "trend.json", kind: "trend" },
    new: { file: "new.json", kind: "new" }
  };
  let TwiXiveAdapter = _TwiXiveAdapter;
  class AdapterManager {
    constructor() {
      this.adapters = [];
      this.adapters = [
        new PektinoAdapter(),
        new TwiHubAdapter(),
        new NextApiAdapter(),
        new XHotVideoAdapter(),
        new MonsnodeAdapter(),
        new TwiigleAdapter(),
        new XiaoHuangNiaoAdapter(),
        new TwivideoAdapter(),
        new TwidougaAdapter(),
        new JavtwiAdapter(),
        new UraakaTimesAdapter(),
        new TwiXiveAdapter()
      ];
      const hostname = window.location.hostname;
      const matched = this.adapters.find((adapter) => adapter.matches(hostname));
      this.activeAdapter = matched || this.adapters[0];
    }
    static getInstance() {
      if (!AdapterManager.instance) {
        AdapterManager.instance = new AdapterManager();
      }
      return AdapterManager.instance;
    }
    getActiveAdapter() {
      return this.activeAdapter;
    }
    getActiveSiteKey() {
      const hostname = typeof window !== "undefined" ? window.location.hostname : "";
      return this.activeAdapter.getSiteKey?.(hostname) || resolveSiteKey(hostname, this.activeAdapter.id);
    }
    getActiveCapabilities() {
      const cap = this.activeAdapter.capabilities || {};
      return {
        comments: !!cap.comments,
        authorVideos: !!cap.authorVideos,
        similarVideos: !!cap.similarVideos,
        animeChannel: !!cap.animeChannel
      };
    }
  }
  class ApiClient {
    constructor(runtime = getRuntimeAdapter()) {
      this.runtime = runtime;
      this.baseUrl = runtime.env.apiBase;
      this.isAnime = runtime.env.isAnimeHost ? 1 : 0;
    }
    setChannel(isAnimeChannel) {
      this.isAnime = isAnimeChannel ? 1 : 0;
    }
    stampSiteKey(items, siteKey) {
      items.forEach((item) => {
        if (!item.siteKey) item.siteKey = siteKey;
      });
    }
    getFilterGroups() {
      const adapter = AdapterManager.getInstance().getActiveAdapter();
      return adapter.getFilterGroups ? adapter.getFilterGroups(this.isAnime === 1) : [];
    }
    getCapabilities() {
      return AdapterManager.getInstance().getActiveCapabilities();
    }
    getSiteKey() {
      return AdapterManager.getInstance().getActiveSiteKey();
    }
    async fetchList(params = {}) {
      const manager = AdapterManager.getInstance();
      const adapter = manager.getActiveAdapter();
      const result = await adapter.fetchList(params, this.isAnime === 1);
      this.stampSiteKey(result.posts, manager.getActiveSiteKey());
      return result;
    }
    async fetchDetailHtml(postId) {
      const adapter = AdapterManager.getInstance().getActiveAdapter();
      if (adapter.fetchDetailHtml) {
        return adapter.fetchDetailHtml(postId);
      }
      return "";
    }
    async resolveVideoUrl(videoPath) {
      const adapter = AdapterManager.getInstance().getActiveAdapter();
      if (adapter.resolveVideoUrl) {
        return adapter.resolveVideoUrl(videoPath);
      }
      return videoPath;
    }
    async fetchAuthorVideos(username, cursor, authorId) {
      const manager = AdapterManager.getInstance();
      const adapter = manager.getActiveAdapter();
      if (!adapter.fetchAuthorVideos) {
        return { posts: [], nextCursor: "", hasMore: false };
      }
      const result = await adapter.fetchAuthorVideos(username, cursor, authorId);
      this.stampSiteKey(result.posts, manager.getActiveSiteKey());
      return result;
    }
    async fetchSimilarVideos(item) {
      const manager = AdapterManager.getInstance();
      const adapter = manager.getActiveAdapter();
      if (!adapter.fetchSimilarVideos) return [];
      const items = await adapter.fetchSimilarVideos(item);
      this.stampSiteKey(items, manager.getActiveSiteKey());
      return items;
    }
    async fetchComments(item) {
      const adapter = AdapterManager.getInstance().getActiveAdapter();
      if (!adapter.fetchComments) return [];
      return adapter.fetchComments(item);
    }
    async postComment(item, message) {
      const adapter = AdapterManager.getInstance().getActiveAdapter();
      if (!adapter.postComment) return false;
      return adapter.postComment(item, message);
    }
    getIsAnime() {
      return this.isAnime === 1;
    }
  }
  function log(...args) {
    console.log("\u{1F680}[X-Flow]", ...args);
  }
  const DEFAULT_TTL = 5 * 6e4;
  const STORAGE_CACHE_PREFIX = "xflow_cache_v3_";
  const CACHE_INDEX_KEY = "xflow_cache_v3_lru_index";
  const MAX_CACHE_ENTRIES = 20;
  function resolveDefaultStorage() {
    try {
      return typeof sessionStorage !== "undefined" ? sessionStorage : null;
    } catch {
      return null;
    }
  }
  class CacheManager {
    constructor(storage, maxEntries = MAX_CACHE_ENTRIES) {
      this.store =  new Map();
      this.storage = storage === void 0 ? resolveDefaultStorage() : storage;
      this.maxEntries = Math.max(1, maxEntries);
    }
    makeKey(q) {
      const parts = [
        q.isAnimeOnly ? "1" : "0",
        q.range || "daily",
        q.sort || "favorite",
        q.category || "",
        q.perPage ?? 50
      ];
      const extraKeys = Object.keys(q).filter(
        (k) => k !== "isAnimeOnly" && k !== "range" && k !== "sort" && k !== "category" && k !== "perPage"
      ).sort();
      extraKeys.forEach((k) => {
        if (q[k] !== void 0 && q[k] !== null) {
          parts.push(`${k}:${q[k]}`);
        }
      });
      return parts.join("|");
    }
    get(q, ttlMs = DEFAULT_TTL) {
      const key = this.makeKey(q);
      let entry = this.store.get(key);
      if (!entry && this.storage) {
        try {
          const raw = this.storage.getItem(STORAGE_CACHE_PREFIX + key);
          if (raw) {
            const parsed = JSON.parse(raw);
            if (parsed && typeof parsed === "object" && Array.isArray(parsed.items) && typeof parsed.updatedAt === "number") {
              entry = parsed;
              log(`CacheManager: SessionStorage HIT for ${key}`);
            }
          }
        } catch (err) {
          log(`CacheManager: Failed to read session cache: ${err}`);
        }
      }
      if (!entry) return null;
      if (Date.now() - entry.updatedAt > ttlMs) {
        log(`CacheManager: Cache expired for ${key}`);
        this.delete(q);
        return null;
      }
      this.touchMemory(key, entry);
      this.touchStorageLru(key);
      return entry;
    }
    set(q, entry) {
      const key = this.makeKey(q);
      const newEntry = { ...entry, updatedAt: Date.now() };
      this.touchMemory(key, newEntry);
      if (!this.storage) return;
      const payload = JSON.stringify(newEntry);
      let written = false;
      try {
        this.storage.setItem(STORAGE_CACHE_PREFIX + key, payload);
        written = true;
      } catch {
        const evicted = this.evictOldestFromStorage();
        if (evicted) {
          try {
            this.storage.setItem(STORAGE_CACHE_PREFIX + key, payload);
            written = true;
          } catch (retryErr) {
            log(`CacheManager: Failed to write session cache after eviction: ${retryErr}`);
          }
        }
      }
      if (written) {
        this.touchStorageLru(key);
        log(`CacheManager: Cached ${key} (${entry.items.length} items) in sessionStorage`);
      }
    }
    delete(q) {
      const key = this.makeKey(q);
      this.store.delete(key);
      if (!this.storage) return;
      try {
        this.storage.removeItem(STORAGE_CACHE_PREFIX + key);
        const nextIndex = this.readLruIndex().filter((k) => k !== key);
        this.writeLruIndex(nextIndex);
      } catch {
      }
    }
    clear() {
      const keys = new Set(this.store.keys());
      this.store.clear();
      if (!this.storage) return;
      try {
        for (const k of this.readLruIndex()) {
          keys.add(k);
        }
        for (const k of keys) {
          this.storage.removeItem(STORAGE_CACHE_PREFIX + k);
        }
        this.storage.removeItem(CACHE_INDEX_KEY);
      } catch {
      }
    }
    hasFresh(q, ttlMs) {
      return !!this.get(q, ttlMs);
    }
    touchMemory(key, entry) {
      this.store.delete(key);
      this.store.set(key, entry);
      while (this.store.size > this.maxEntries) {
        const oldestKey = this.store.keys().next().value;
        if (oldestKey === void 0) break;
        this.store.delete(oldestKey);
      }
    }
    readLruIndex() {
      if (!this.storage) return [];
      try {
        const raw = this.storage.getItem(CACHE_INDEX_KEY);
        if (!raw) return [];
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed.filter((k) => typeof k === "string") : [];
      } catch {
        return [];
      }
    }
    writeLruIndex(index) {
      if (!this.storage) return;
      try {
        if (index.length === 0) {
          this.storage.removeItem(CACHE_INDEX_KEY);
        } else {
          this.storage.setItem(CACHE_INDEX_KEY, JSON.stringify(index));
        }
      } catch {
      }
    }
    touchStorageLru(key) {
      if (!this.storage) return;
      const index = this.readLruIndex().filter((k) => k !== key);
      index.push(key);
      while (index.length > this.maxEntries) {
        const evicted = index.shift();
        if (evicted !== void 0) {
          this.store.delete(evicted);
          try {
            this.storage.removeItem(STORAGE_CACHE_PREFIX + evicted);
          } catch {
          }
        }
      }
      this.writeLruIndex(index);
    }
    evictOldestFromStorage() {
      if (!this.storage) return null;
      const index = this.readLruIndex();
      const oldest = index.shift() ?? null;
      if (oldest) {
        this.store.delete(oldest);
        try {
          this.storage.removeItem(STORAGE_CACHE_PREFIX + oldest);
        } catch {
        }
        this.writeLruIndex(index);
      }
      return oldest;
    }
  }
  class PoolManager {
    constructor(runtime = getRuntimeAdapter()) {
      this.dataPool = [];
      this.isLoading = false;
      this.hasMore = true;
      this.listeners = [];
      this.detailListeners = [];
      this.activeRequestId = 0;
      this.preloadInFlight =  new Set();
      this.detailInFlight =  new Map();
      this.prefetchBackoffUntil = 0;
      this.currentQuery = {
        isAnimeOnly: false,
        range: "daily",
        sort: "favorite",
        perPage: 50
      };
      this.nextCursor = "";
      this.customDataPool = null;
      this.prefetchAbortId = 0;
      this.runtime = runtime;
      this.api = new ApiClient(runtime);
      this.cache = new CacheManager();
      this.currentQuery.isAnimeOnly = this.api.getIsAnime();
    }
    async loadInitialData(params = {}) {
      const requestId = ++this.activeRequestId;
      this.currentQuery = {
        ...this.currentQuery,
        ...params
      };
      this.nextCursor = "";
      this.dataPool = [];
      this.hasMore = true;
      this.isLoading = false;
      this.api.setChannel(this.currentQuery.isAnimeOnly);
      log(`PoolManager: loadInitialData for ${this.cache.makeKey(this.currentQuery)}`);
      const cached = this.cache.get(this.currentQuery);
      if (cached) {
        log(`PoolManager: Cache HIT \u2014 ${cached.items.length} items`);
        this.dataPool = [...cached.items];
        this.nextCursor = cached.nextCursor;
        this.hasMore = cached.hasMore;
        this.listeners.forEach((cb) => cb(this.dataPool));
        return { fromCache: true };
      }
      log("PoolManager: Cache MISS \u2014 fetching page 1");
      await this.fetchPageInternal(requestId);
      return { fromCache: false };
    }
    async fetchNextPage() {
      if (this.isLoading || !this.hasMore) return [];
      const requestId = this.activeRequestId;
      return this.fetchPageInternal(requestId);
    }
    async fetchPageInternal(requestId) {
      if (this.isLoading) return [];
      this.isLoading = true;
      const queryKey = this.cache.makeKey(this.currentQuery);
      log(`PoolManager: Fetching page for ${queryKey} with cursor ${this.nextCursor}`);
      try {
        const { isAnimeOnly: _isAnime, perPage: _perPage, ...extraParams } = this.currentQuery;
        const fetchParams = {
          ...extraParams,
          range: this.currentQuery.range,
          sort: this.currentQuery.sort,
          category: this.currentQuery.category || "",
          cursor: this.nextCursor,
          per_page: this.currentQuery.perPage || 80
        };
        const data = await this.api.fetchList(fetchParams);
        if (requestId !== this.activeRequestId) {
          log("PoolManager: Stale response discarded");
          return [];
        }
        if (data?.posts?.length > 0) {
          const newItems = data.posts;
          this.dataPool = [...this.dataPool, ...newItems];
          this.nextCursor = data.nextCursor || "";
          this.hasMore = data.hasMore || false;
          if (!this.nextCursor) {
            this.hasMore = false;
          }
          this.cache.set(this.currentQuery, {
            items: [...this.dataPool],
            nextCursor: this.nextCursor,
            hasMore: this.hasMore,
            updatedAt: Date.now()
          });
          this.listeners.forEach((cb) => cb(newItems));
          return newItems;
        } else {
          this.hasMore = false;
          return [];
        }
      } catch (e) {
        log("\u52A0\u8F7D\u66F4\u591A\u6570\u636E\u5931\u8D25", e);
        throw e;
      } finally {
        this.isLoading = false;
      }
    }
    async preload(query) {
      if (this.cache.hasFresh(query)) return;
      const key = this.cache.makeKey(query);
      if (this.preloadInFlight.has(key)) return;
      this.preloadInFlight.add(key);
      log(`PoolManager: Preloading ${key}...`);
      try {
        const tempApi = new ApiClient(this.runtime);
        tempApi.setChannel(query.isAnimeOnly);
        const { isAnimeOnly: _isAnime, perPage: _perPage, ...extraQueryParams } = query;
        const data = await tempApi.fetchList({
          ...extraQueryParams,
          range: query.range,
          sort: query.sort,
          category: query.category || "",
          cursor: "",
          per_page: query.perPage || 80
        });
        const items = data?.posts || [];
        this.cache.set(query, {
          items,
          nextCursor: data?.nextCursor || "",
          hasMore: data?.hasMore || false,
          updatedAt: Date.now()
        });
        log(`PoolManager: Preload done for ${key} (${items.length} items)`);
      } catch (e) {
        log(`PoolManager: Preload failed for ${key}`, e);
      } finally {
        this.preloadInFlight.delete(key);
      }
    }
    supportsLazyDetails() {
      const adapter = AdapterManager.getInstance().getActiveAdapter();
      return typeof adapter.fetchDetailHtml === "function" && typeof adapter.parseDetailHtml === "function";
    }
    async loadDetails(item, options) {
      const force = Boolean(options?.force);
      if (!item) return item;
      if (!force && item.isDetailsLoaded && item.url) return item;
      if (force && !this.supportsLazyDetails()) return item;
      const lookupId = item.url_cd || item.id;
      const flightKey = `${this.getSiteKey()}:${lookupId}`;
      const existing = this.detailInFlight.get(flightKey);
      if (existing) return existing;
      const task = (async () => {
        try {
          log(`PoolManager: Loading details for post ${lookupId}`);
          const html = await this.api.fetchDetailHtml(lookupId);
          const adapter = AdapterManager.getInstance().getActiveAdapter();
          const parsed = adapter.parseDetailHtml ? adapter.parseDetailHtml(html) : {};
          if (parsed.tweetAccount && parsed.tweetAccount !== "unknown" && parsed.tweetAccount !== "loading") {
            item.tweet_account = parsed.tweetAccount;
          } else if (!item.tweet_account || item.tweet_account === "loading") {
            item.tweet_account = "unknown";
          }
          if (parsed.title && parsed.title !== "Loading...") {
            item.title = parsed.title;
          } else if (!item.title || item.title === "Loading...") {
            item.title = item.tweet_account && item.tweet_account !== "unknown" ? `@${item.tweet_account}` : String(item.id || lookupId);
          }
          if (parsed.originalUrl) {
            item.originalUrl = parsed.originalUrl;
          }
          if (typeof parsed.duration === "number" && parsed.duration > 0) {
            item.duration = Math.round(parsed.duration);
          }
          if (Array.isArray(parsed.tags) && parsed.tags.length > 0) {
            item.tags = parsed.tags;
          }
          if (parsed.authorAvatar) {
            item.authorAvatar = parsed.authorAvatar;
          }
          const videoPath = parsed.videoPath || "";
          if (videoPath) {
            log(`PoolManager: Resolving video URL for ${videoPath}`);
            let resolved = await this.api.resolveVideoUrl(videoPath);
            if (resolved && resolved.startsWith("http://")) {
              resolved = resolved.replace("http://", "https://");
            }
            if (resolved) {
              item.url = resolved;
              item.id = getCanonicalVideoId(item);
            }
          }
          item.isDetailsLoaded = Boolean(item.url);
          this.detailListeners.forEach((cb) => cb(item));
          log(`PoolManager: Loaded details for ${item.id} (resolved=${Boolean(item.url)})`);
        } catch (e) {
          if (!item.url) {
            item.isDetailsLoaded = false;
          }
          log(`PoolManager: Failed to load details for ${item.id}`, e);
        } finally {
          this.detailInFlight.delete(flightKey);
        }
        return item;
      })();
      this.detailInFlight.set(flightKey, task);
      return task;
    }
    getFilterGroups() {
      return this.api.getFilterGroups();
    }
    getCapabilities() {
      return this.api.getCapabilities();
    }
    getSiteKey() {
      return this.api.getSiteKey();
    }
    async fetchAuthorVideos(username, cursor, authorId) {
      return this.api.fetchAuthorVideos(username, cursor, authorId);
    }
    async fetchSimilarVideos(item) {
      return this.api.fetchSimilarVideos(item);
    }
    async fetchComments(item) {
      return this.api.fetchComments(item);
    }
    async postComment(item, message) {
      return this.api.postComment(item, message);
    }
    hasFreshCache(params) {
      const query = { ...this.currentQuery, ...params };
      return this.cache.hasFresh(query);
    }
    getCachedItems(params) {
      const query = { ...this.currentQuery, ...params };
      const entry = this.cache.get(query);
      return entry?.items || [];
    }
    onDataAdded(cb) {
      this.listeners.push(cb);
    }
    onDetailLoaded(cb) {
      this.detailListeners.push(cb);
    }
    getIsLoading() {
      return this.isLoading;
    }
    hasMoreData() {
      return this.hasMore;
    }
    getDataPool() {
      return this.customDataPool || this.dataPool;
    }
    getCurrentQuery() {
      return { ...this.currentQuery };
    }
    getApiClient() {
      return this.api;
    }
    setCustomDataPool(list) {
      this.customDataPool = list;
    }
    clearCustomDataPool() {
      this.customDataPool = null;
    }
    getRawDataPool() {
      return this.dataPool;
    }
    getCustomDataPool() {
      return this.customDataPool;
    }
    stopPrefetching() {
      this.prefetchAbortId++;
      log("PoolManager: Prefetching stopped");
    }
    async startPrefetching(currentIndex, count = 3, delayMs = 1200) {
      if (Date.now() < this.prefetchBackoffUntil) return;
      const abortId = ++this.prefetchAbortId;
      const pool = this.getDataPool();
      const itemsToPrefetch = [];
      for (let offset = 1; offset <= count; offset++) {
        const idx = currentIndex + offset;
        if (idx >= pool.length) break;
        const item = pool[idx];
        if (item && !item.isDetailsLoaded) {
          itemsToPrefetch.push(item);
        }
      }
      if (itemsToPrefetch.length === 0) return;
      for (let i = 0; i < itemsToPrefetch.length; i++) {
        if (abortId !== this.prefetchAbortId) break;
        const item = itemsToPrefetch[i];
        try {
          const loaded = await this.loadDetails(item);
          if (!loaded?.url) {
            this.prefetchBackoffUntil = Date.now() + 5e3;
            break;
          }
        } catch {
          this.prefetchBackoffUntil = Date.now() + 5e3;
          break;
        }
        if (i < itemsToPrefetch.length - 1 && abortId === this.prefetchAbortId) {
          await new Promise((r) => setTimeout(r, delayMs));
        }
      }
    }
  }
  const LOCAL_BACKUP_PREFIX = "xflow_gm_bak_";
  class ReactiveStoreManager {
    constructor() {
      this.listeners =  new Map();
      this.gmListenerIds =  new Map();
    }
    subscribe(key, listener) {
      if (!this.listeners.has(key)) {
        this.listeners.set(key,  new Set());
        this.bindGmListener(key);
      }
      this.listeners.get(key).add(listener);
      return () => {
        const set = this.listeners.get(key);
        if (set) {
          set.delete(listener);
          if (set.size === 0) {
            this.listeners.delete(key);
            this.unbindGmListener(key);
          }
        }
      };
    }
    get(key, fallback) {
      const gmAvailable = typeof GM_getValue === "function";
      if (gmAvailable) {
        try {
          const raw = GM_getValue(key, void 0);
          if (raw !== void 0 && raw !== null && raw !== "") {
            return this.safeParse(raw);
          }
        } catch {
        }
      }
      if (typeof localStorage !== "undefined") {
        try {
          const backupRaw = localStorage.getItem(LOCAL_BACKUP_PREFIX + key);
          if (backupRaw !== null && backupRaw !== "") {
            const parsed = this.safeParse(backupRaw);
            if (typeof GM_setValue === "function") {
              try {
                GM_setValue(key, backupRaw);
              } catch {
              }
            }
            return parsed;
          }
        } catch {
        }
      }
      return fallback;
    }
    set(key, value) {
      let serialized;
      try {
        serialized = JSON.stringify(value);
      } catch (err) {
        console.warn(`ReactiveStore: failed to serialize key ${key}`, err);
        return;
      }
      if (serialized === void 0) return;
      if (typeof GM_setValue === "function") {
        try {
          GM_setValue(key, serialized);
        } catch (err) {
          console.warn(`ReactiveStore: failed to write GM key ${key}`, err);
        }
      }
      if (typeof localStorage !== "undefined") {
        try {
          localStorage.setItem(LOCAL_BACKUP_PREFIX + key, serialized);
        } catch {
        }
      }
    }
    remove(key) {
      if (typeof GM_deleteValue === "function") {
        try {
          GM_deleteValue(key);
        } catch {
        }
      } else if (typeof GM_setValue === "function") {
        try {
          GM_setValue(key, "");
        } catch {
        }
      }
      if (typeof localStorage !== "undefined") {
        try {
          localStorage.removeItem(LOCAL_BACKUP_PREFIX + key);
        } catch {
        }
      }
    }
    bindGmListener(key) {
      if (typeof GM_addValueChangeListener !== "function") return;
      try {
        const id = GM_addValueChangeListener(key, (_name, oldValue, newValue, remote) => {
          const parsedOld = this.safeParse(oldValue);
          const parsedNew = this.safeParse(newValue);
          const callbacks = this.listeners.get(key);
          if (callbacks) {
            for (const cb of callbacks) {
              try {
                cb(parsedNew, parsedOld, remote);
              } catch (e) {
                console.error(`ReactiveStore listener error for ${key}:`, e);
              }
            }
          }
        });
        this.gmListenerIds.set(key, id);
      } catch (e) {
        console.warn(`ReactiveStore: could not register GM_addValueChangeListener for ${key}`, e);
      }
    }
    unbindGmListener(key) {
      const id = this.gmListenerIds.get(key);
      if (id !== void 0 && typeof GM_removeValueChangeListener === "function") {
        try {
          GM_removeValueChangeListener(id);
        } catch {
        }
        this.gmListenerIds.delete(key);
      }
    }
    safeParse(raw) {
      if (typeof raw !== "string") return raw;
      try {
        return JSON.parse(raw);
      } catch {
        return raw;
      }
    }
  }
  const ReactiveStore = new ReactiveStoreManager();
  const STORAGE_KEYS = {
    LOOP: "xflow_loop",
    BOOKMARKS_V2: "xflow_bookmarks_v2",
    DOWNLOADED: "xflow_downloaded_v1",
    LIKES: "xflow_likes_v1",
    VOLUME: "xflow_volume",
    VOLUME_LEASE: "xflow_volume_lease_v1",
    PLAYBACK_RATE: "xflow_playback_rate"
  };
  function loadJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }
  function saveJSON(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
    }
  }
  function loadGM(key, fallback) {
    return ReactiveStore.get(key, fallback);
  }
  function saveGM(key, value) {
    ReactiveStore.set(key, value);
  }
  function subscribeStorage(key, listener) {
    return ReactiveStore.subscribe(key, listener);
  }
  const TRANSLATIONS = {
    "zh-CN": {
      brand: "X-Flow",
      trending: "\u8D8B\u52BF\u63A2\u7D22",
      emptyTitle: "\u6D41\u5A92\u4F53\u8352\u539F",
      emptyDesc: "\u5F53\u524D\u9891\u9053\u6216\u8303\u56F4\u5C1A\u672A\u4EA7\u751F\u6570\u636E<br>\u8BF7\u5207\u6362\u6761\u4EF6\u8BD5\u8BD5\u5427",
      loadError: "\u53D1\u73B0\u65B0\u7684\u5185\u5BB9\uFF0C\u4F46\u52A0\u8F7D\u5931\u8D25\u4E86",
      retry: "\u7EE7\u7EED\u52A0\u8F7D",
      authorWorks: "\u4F5C\u8005\u4F5C\u54C1",
      relatedRecs: "\u76F8\u4F3C\u63A8\u8350",
      visitProfile: "\u8BBF\u95EE X \u4E3B\u9875",
      myBookmarks: "\u6211\u7684\u6536\u85CF",
      includeDownloaded: "\u5305\u542B\u5DF2\u4E0B\u8F7D",
      copyLinks: "\u590D\u5236\u89C6\u9891\u94FE\u63A5",
      copied: "\u5DF2\u590D\u5236!",
      noAuthorVideos: "\u8BE5\u4F5C\u8005\u5C1A\u672A\u53D1\u5E03\u5176\u4ED6\u89C6\u9891",
      noRelatedVideos: "\u6682\u65E0\u76F8\u5173\u63A8\u8350\u89C6\u9891",
      videoDeleted: "\u89C6\u9891\u5DF2\u88AB\u4F5C\u8005\u6216 Twitter \u5220\u9664",
      channelReal: "\u6B21\u5143\u5B9E\u5883",
      channelAnime: "\u4E8C\u6B21\u5143\u52A8\u6F2B",
      collapseSidebar: "\u6536\u8D77\u4FA7\u8FB9\u680F",
      expandSidebar: "\u5C55\u5F00\u4FA7\u8FB9\u680F",
      language: "\u8BED\u8A00\u5207\u6362",
      search: "\u641C\u7D22",
      filter: "\u7B5B\u9009",
      filter_range: "\u8303\u56F4",
      filter_sort: "\u6392\u5E8F",
      filter_duration: "\u65F6\u957F",
      filter_tag: "\u6807\u7B7E",
      filter_category: "\u5206\u7C7B",
      all: "\u5168\u90E8",
      errorTitle: "\u7F51\u7EDC\u94FE\u8DEF\u4E2D\u65AD",
      errorDesc: "\u8DE8\u8D8A\u6B21\u5143\u58C1\u7684\u8FC7\u7A0B\u9047\u5230\u4E86\u4E00\u70B9\u5E72\u6270",
      retryConnect: "\u91CD\u8BD5\u8FDE\u63A5",
      commentsTitle: "\u8BC4\u8BBA",
      commentPlaceholder: "\u8F93\u5165\u8BC4\u8BBA...",
      send: "\u53D1\u9001",
      authorProfileTitle: "\u535A\u4E3B\u4E3B\u9875 / \u63A8\u8350",
      viewOnTwitter: "\u5728 X.com (Twitter) \u67E5\u770B",
      speedTip: "\u23E9 \u957F\u6309\u52A0\u901F\u4E2D",
      actionBookmark: "\u6536\u85CF",
      actionProfile: "\u4E3B\u9875",
      actionDownload: "\u4E0B\u8F7D",
      confirmYes: "\u662F",
      confirmNo: "\u5426",
      markDownloadedTitle: "\u6807\u8BB0\u5DF2\u4E0B\u8F7D",
      markDownloadedMessage: "\u5DF2\u590D\u5236 {count} \u4E2A\u89C6\u9891\u94FE\u63A5\u3002\u662F\u5426\u5C06\u8FD9\u4E9B\u89C6\u9891\u6807\u8BB0\u4E3A\u5DF2\u4E0B\u8F7D\uFF1F",
      downloadedBadge: "\u2713 \u5DF2\u4E0B\u8F7D",
      batchActions: "\u6279\u91CF\u64CD\u4F5C",
      selectAll: "\u5168\u9009",
      cancel: "\u53D6\u6D88",
      backPlaylist: "\u2190 \u8FD4\u56DE",
      backToRankings: "\u2190 \u8FD4\u56DE\u6392\u884C\u699C",
      allSites: "\u5168\u90E8\u7AD9\u70B9",
      sortRecentBookmark: "\u6700\u8FD1\u6536\u85CF",
      sortOldestBookmark: "\u6700\u65E9\u6536\u85CF",
      siteXiaoHuangNiao: "\u5C0F\u9EC4\u9E1F",
      justNow: "\u521A\u521A",
      noCommentsYet: "\u6682\u65E0\u8BC4\u8BBA\uFF0C\u5FEB\u6765\u62A2\u6C99\u53D1\uFF01",
      commentLoadFailed: "\u52A0\u8F7D\u8BC4\u8BBA\u5931\u8D25\uFF0C\u8BF7\u91CD\u8BD5",
      commentPostFailed: "\u53D1\u9001\u8BC4\u8BBA\u5931\u8D25",
      authorFallback: "\u535A\u4E3B",
      loadingText: "\u52A0\u8F7D\u4E2D...",
      gestureFastForward: "2x \u5FEB\u8FDB\u4E2D \u25B6\u25B6",
      netBannerTitle: "\u26A0 \u7F51\u7EDC\u73AF\u5883\u5F02\u5E38",
      netBannerDesc: "\u5F53\u524D\u7F51\u7EDC\u73AF\u5883\u4E0D\u7A33\u5B9A\uFF0C\u8BF7\u5408\u6CD5\u5408\u89C4\u8BBF\u95EE\u5883\u5916\u7F51\u7AD9",
      splashTagline: "\u6781\u5883\u6D41\u5A92\u4F53\u6392\u884C\u699C",
      splashInit: "\u6B63\u5728\u521D\u59CB\u5316 \xB7\xB7\xB7",
      checkUpdate: "\u68C0\u67E5\u66F4\u65B0",
      checkingUpdate: "\u68C0\u67E5\u4E2D...",
      upToDate: "\u5DF2\u662F\u6700\u65B0",
      updateAvailableTitle: "\u53D1\u73B0\u65B0\u7248\u672C",
      updateAvailableMessage: "\u53D1\u73B0\u65B0\u7248\u672C v{version}\uFF0C\u662F\u5426\u524D\u5F80\u5B89\u88C5\u66F4\u65B0\uFF1F",
      updateCheckFailed: "\u68C0\u67E5\u5931\u8D25",
      daily: "\u65E5\u699C",
      weekly: "\u5468\u699C",
      monthly: "\u6708\u699C",
      yearly: "\u5E74\u699C",
      allTime: "\u603B\u699C",
      mostLiked: "\u6700\u591A\u559C\u6B22",
      mostViews: "\u6700\u591A\u64AD\u653E",
      recent: "\u6700\u65B0\u53D1\u5E03",
      threeDays: "3\u5929\u699C",
      recommended: "\u63A8\u8350\u6392\u884C",
      best: "\u7CBE\u54C1",
      rank: "\u6392\u884C",
      new: "\u65B0\u54C1",
      realtime: "\u5B9E\u65F6",
      trendingLabel: "\u8D8B\u52BF",
      gravure: "\u5199\u771F",
      underground: "\u91CC\u7AD9",
      onanism: "\u81EA\u6211\u6EE1\u8DB3",
      blowjob: "\u6DF1\u5589",
      cosplay: "\u89D2\u8272\u626E\u6F14",
      talent: "\u660E\u661F",
      random: "\u968F\u673A",
      sortByDuration: "\u6309\u65F6\u957F",
      recentlyAdded: "\u6700\u8FD1\u6DFB\u52A0",
      dur0to5: "0-5\u5206\u949F",
      dur5to15: "5-15\u5206\u949F",
      dur15to30: "15-30\u5206\u949F",
      dur30to60: "30\u5206\u949F-1\u5C0F\u65F6",
      durOver60: "1\u5C0F\u65F6\u4EE5\u4E0A",
      amateur: "\u7D20\u4EBA",
      genitals: "\u79C1\u5904",
      archivesRank: "\u8BDD\u9898\u6392\u884C",
      popular: "\u70ED\u95E8",
      mostDownloaded: "\u4E0B\u8F7D\u6700\u591A",
      randomDiscovery: "\u968F\u673A\u53D1\u73B0",
      hiddenGems: "\u5B9D\u85CF\u89C6\u9891",
      risingHot: "\u6025\u4E0A\u5347",
      topLikes: "\u9AD8\u8BC4\u4EF7",
      earliestAdded: "\u6700\u65E9\u6536\u5F55",
      allHot: "\u5168\u90E8\u70ED\u95E8",
      todayHot: "\u4ECA\u65E5\u70ED\u95E8",
      weekHot: "\u672C\u5468\u70ED\u95E8",
      monthHot: "\u672C\u6708\u70ED\u95E8",
      totalHot: "\u603B\u70ED\u95E8",
      longest: "\u65F6\u957F\u6700\u957F",
      oldest: "\u6700\u65E9\u53D1\u5E03",
      allDurations: "\u5168\u90E8\u65F6\u957F",
      shortDuration: "5\u5206\u949F\u5185",
      mediumDuration: "5-30\u5206\u949F",
      longDuration: "30\u5206\u949F\u4EE5\u4E0A",
      allTags: "\u5168\u90E8\u6807\u7B7E",
      tagAnime: "\u52A8\u6F2B\u4E8C\u6B21\u5143",
      tagJk: "\u5973\u9AD8\u4E2D\u751F",
      tagBigBoobs: "\u4E30\u6EE1\u80F8\u90E8",
      tagLoli: "\u5C11\u5973\u841D\u8389",
      tagShaved: "\u5149\u6ED1\u767D\u864E",
      tagBeautiful: "\u7F8E\u5C11\u5973",
      tagSelfie: "\u771F\u5B9E\u81EA\u62CD",
      regionJp: "\u65E5\u672C\u533A",
      regionGlobal: "\u56FD\u9645\u533A"
    },
    "zh-TW": {
      brand: "X-Flow",
      trending: "\u8DA8\u52E2\u63A2\u7D22",
      emptyTitle: "\u6D41\u5A92\u9AD4\u8352\u539F",
      emptyDesc: "\u7576\u524D\u983B\u9053\u6216\u7BC4\u570D\u5C1A\u672A\u7522\u751F\u6578\u64DA<br>\u8ACB\u5207\u63DB\u689D\u4EF6\u8A66\u8A66\u5427",
      loadError: "\u767C\u73FE\u65B0\u7684\u5167\u5BB9\uFF0C\u4F46\u52A0\u8F09\u5931\u6557\u4E86",
      retry: "\u7E7C\u7E8C\u52A0\u8F09",
      authorWorks: "\u4F5C\u8005\u4F5C\u54C1",
      relatedRecs: "\u76F8\u4F3C\u63A8\u85A6",
      visitProfile: "\u8A2A\u554F X \u4E3B\u9801",
      myBookmarks: "\u6211\u7684\u6536\u85CF",
      includeDownloaded: "\u5305\u542B\u5DF2\u4E0B\u8F09",
      copyLinks: "\u8907\u88FD\u5F71\u7247\u9023\u7D50",
      copied: "\u5DF2\u8907\u88FD!",
      noAuthorVideos: "\u8A72\u4F5C\u8005\u5C1A\u672A\u767C\u4F48\u5176\u4ED6\u8996\u983B",
      noRelatedVideos: "\u66AB\u7121\u76F8\u95DC\u63A8\u85A6\u8996\u983B",
      videoDeleted: "\u8996\u983B\u5DF2\u88AB\u4F5C\u8005\u6216 Twitter \u522A\u9664",
      channelReal: "\u6B21\u5143\u5BE6\u5883",
      channelAnime: "\u4E8C\u6B21\u5143\u52D5\u6F2B",
      collapseSidebar: "\u6536\u8D77\u5074\u908A\u6B04",
      expandSidebar: "\u5C55\u958B\u5074\u908A\u6B04",
      language: "\u8A9E\u8A00\u5207\u63DB",
      search: "\u641C\u5C0B",
      filter: "\u7BE9\u9078",
      filter_range: "\u7BC4\u570D",
      filter_sort: "\u6392\u5E8F",
      filter_duration: "\u6642\u9577",
      filter_tag: "\u6A19\u7C64",
      filter_category: "\u5206\u985E",
      all: "\u5168\u90E8",
      errorTitle: "\u7DB2\u7D61\u93C8\u8DEF\u4E2D\u65B7",
      errorDesc: "\u8DE8\u8D8A\u6B21\u5143\u58C1\u7684\u904E\u7A0B\u9047\u5230\u4E86\u4E00\u9EDE\u5E72\u64FE",
      retryConnect: "\u91CD\u8A66\u9023\u63A5",
      commentsTitle: "\u8A55\u8AD6",
      commentPlaceholder: "\u8F38\u5165\u8A55\u8AD6...",
      send: "\u767C\u9001",
      authorProfileTitle: "\u535A\u4E3B\u4E3B\u9801 / \u63A8\u85A6",
      viewOnTwitter: "\u5728 X.com (Twitter) \u67E5\u770B",
      speedTip: "\u23E9 \u9577\u6309\u52A0\u901F\u4E2D",
      actionBookmark: "\u6536\u85CF",
      actionProfile: "\u4E3B\u9801",
      actionDownload: "\u4E0B\u8F09",
      confirmYes: "\u662F",
      confirmNo: "\u5426",
      markDownloadedTitle: "\u6A19\u8A18\u5DF2\u4E0B\u8F09",
      markDownloadedMessage: "\u5DF2\u8907\u88FD {count} \u500B\u5F71\u7247\u9023\u7D50\u3002\u662F\u5426\u5C07\u9019\u4E9B\u5F71\u7247\u6A19\u8A18\u70BA\u5DF2\u4E0B\u8F09\uFF1F",
      downloadedBadge: "\u2713 \u5DF2\u4E0B\u8F09",
      batchActions: "\u6279\u91CF\u64CD\u4F5C",
      selectAll: "\u5168\u9078",
      cancel: "\u53D6\u6D88",
      backPlaylist: "\u2190 \u8FD4\u56DE",
      backToRankings: "\u2190 \u8FD4\u56DE\u6392\u884C\u699C",
      allSites: "\u5168\u90E8\u7AD9\u9EDE",
      sortRecentBookmark: "\u6700\u8FD1\u6536\u85CF",
      sortOldestBookmark: "\u6700\u65E9\u6536\u85CF",
      siteXiaoHuangNiao: "\u5C0F\u9EC3\u9CE5",
      justNow: "\u525B\u525B",
      noCommentsYet: "\u66AB\u7121\u8A55\u8AD6\uFF0C\u5FEB\u4F86\u6436\u6C99\u767C\uFF01",
      commentLoadFailed: "\u52A0\u8F09\u8A55\u8AD6\u5931\u6557\uFF0C\u8ACB\u91CD\u8A66",
      commentPostFailed: "\u767C\u9001\u8A55\u8AD6\u5931\u6557",
      authorFallback: "\u535A\u4E3B",
      loadingText: "\u52A0\u8F09\u4E2D...",
      gestureFastForward: "2x \u5FEB\u9032\u4E2D \u25B6\u25B6",
      netBannerTitle: "\u26A0 \u7DB2\u7D61\u74B0\u5883\u7570\u5E38",
      netBannerDesc: "\u7576\u524D\u7DB2\u7D61\u74B0\u5883\u4E0D\u7A69\u5B9A\uFF0C\u8ACB\u5408\u6CD5\u5408\u898F\u8A2A\u554F\u5883\u5916\u7DB2\u7AD9",
      splashTagline: "\u6975\u5883\u6D41\u5A92\u9AD4\u6392\u884C\u699C",
      splashInit: "\u6B63\u5728\u521D\u59CB\u5316 \xB7\xB7\xB7",
      checkUpdate: "\u6AA2\u67E5\u66F4\u65B0",
      checkingUpdate: "\u6AA2\u67E5\u4E2D...",
      upToDate: "\u5DF2\u662F\u6700\u65B0",
      updateAvailableTitle: "\u767C\u73FE\u65B0\u7248\u672C",
      updateAvailableMessage: "\u767C\u73FE\u65B0\u7248\u672C v{version}\uFF0C\u662F\u5426\u524D\u5F80\u5B89\u88DD\u66F4\u65B0\uFF1F",
      updateCheckFailed: "\u6AA2\u67E5\u5931\u6557",
      daily: "\u65E5\u699C",
      weekly: "\u5468\u699C",
      monthly: "\u6708\u699C",
      yearly: "\u5E74\u699C",
      allTime: "\u7E3D\u699C",
      mostLiked: "\u6700\u591A\u9EDE\u8B9A",
      mostViews: "\u6700\u591A\u64AD\u653E",
      recent: "\u6700\u65B0\u767C\u4F48",
      threeDays: "3\u5929\u699C",
      recommended: "\u63A8\u85A6\u6392\u884C",
      best: "\u7CBE\u54C1",
      rank: "\u6392\u884C",
      new: "\u65B0\u54C1",
      realtime: "\u5BE6\u6642",
      trendingLabel: "\u8DA8\u52E2",
      gravure: "\u5BEB\u771F",
      underground: "\u88CF\u7AD9",
      onanism: "\u81EA\u6211\u6EFF\u8DB3",
      blowjob: "\u6DF1\u5589",
      cosplay: "\u89D2\u8272\u626E\u6F14",
      talent: "\u660E\u661F",
      random: "\u96A8\u6A5F",
      sortByDuration: "\u6309\u6642\u9577",
      recentlyAdded: "\u6700\u8FD1\u6DFB\u52A0",
      dur0to5: "0-5\u5206\u9418",
      dur5to15: "5-15\u5206\u9418",
      dur15to30: "15-30\u5206\u9418",
      dur30to60: "30\u5206\u9418-1\u5C0F\u6642",
      durOver60: "1\u5C0F\u6642\u4EE5\u4E0A",
      amateur: "\u7D20\u4EBA",
      genitals: "\u79C1\u8655",
      archivesRank: "\u8A71\u984C\u6392\u884C",
      popular: "\u71B1\u9580",
      mostDownloaded: "\u4E0B\u8F09\u6700\u591A",
      randomDiscovery: "\u96A8\u6A5F\u767C\u73FE",
      hiddenGems: "\u5BF6\u85CF\u5F71\u7247",
      risingHot: "\u6025\u4E0A\u5347",
      topLikes: "\u9AD8\u8A55\u50F9",
      earliestAdded: "\u6700\u65E9\u6536\u9304",
      allHot: "\u5168\u90E8\u71B1\u9580",
      todayHot: "\u4ECA\u65E5\u71B1\u9580",
      weekHot: "\u672C\u9031\u71B1\u9580",
      monthHot: "\u672C\u6708\u71B1\u9580",
      totalHot: "\u7E3D\u71B1\u9580",
      longest: "\u6642\u9577\u6700\u9577",
      oldest: "\u6700\u65E9\u767C\u4F48",
      allDurations: "\u5168\u90E8\u6642\u9577",
      shortDuration: "5\u5206\u9418\u5167",
      mediumDuration: "5-30\u5206\u9418",
      longDuration: "30\u5206\u9418\u4EE5\u4E0A",
      allTags: "\u5168\u90E8\u6A19\u7C64",
      tagAnime: "\u52D5\u6F2B\u4E8C\u6B21\u5143",
      tagJk: "\u5973\u9AD8\u4E2D\u751F",
      tagBigBoobs: "\u8C50\u6EFF\u80F8\u90E8",
      tagLoli: "\u5C11\u5973\u863F\u8389",
      tagShaved: "\u5149\u6ED1\u767D\u864E",
      tagBeautiful: "\u7F8E\u5C11\u5973",
      tagSelfie: "\u771F\u5BE6\u81EA\u62CD",
      regionJp: "\u65E5\u672C\u5340",
      regionGlobal: "\u570B\u969B\u5340"
    },
    "ja": {
      brand: "X-Flow",
      trending: "\u30C8\u30EC\u30F3\u30C9\u63A2\u7D22",
      emptyTitle: "\u30B3\u30F3\u30C6\u30F3\u30C4\u304C\u3042\u308A\u307E\u305B\u3093",
      emptyDesc: "\u73FE\u5728\u306E\u30C1\u30E3\u30F3\u30CD\u30EB\u307E\u305F\u306F\u30D5\u30A3\u30EB\u30BF\u30FC\u306B\u306F\u30C7\u30FC\u30BF\u304C\u3042\u308A\u307E\u305B\u3093<br>\u4ED6\u306E\u6761\u4EF6\u3092\u8A66\u3057\u3066\u304F\u3060\u3055\u3044",
      loadError: "\u65B0\u3057\u3044\u30B3\u30F3\u30C6\u30F3\u30C4\u304C\u898B\u3064\u304B\u308A\u307E\u3057\u305F\u304C\u3001\u8AAD\u307F\u8FBC\u307F\u306B\u5931\u6557\u3057\u307E\u3057\u305F",
      retry: "\u518D\u8AAD\u307F\u8FBC\u307F",
      authorWorks: "\u6295\u7A3F\u8005\u306E\u52D5\u753B",
      relatedRecs: "\u95A2\u9023\u52D5\u753B",
      visitProfile: "X \u30D7\u30ED\u30D5\u30A3\u30FC\u30EB\u3078",
      myBookmarks: "\u30DE\u30A4\u30D6\u30C3\u30AF\u30DE\u30FC\u30AF",
      includeDownloaded: "\u30C0\u30A6\u30F3\u30ED\u30FC\u30C9\u6E08\u3092\u542B\u3080",
      copyLinks: "\u52D5\u753B\u30EA\u30F3\u30AF\u3092\u30B3\u30D4\u30FC",
      copied: "\u30B3\u30D4\u30FC\u3057\u307E\u3057\u305F!",
      noAuthorVideos: "\u3053\u306E\u6295\u7A3F\u8005\u306E\u4ED6\u306E\u52D5\u753B\u306F\u3042\u308A\u307E\u305B\u3093",
      noRelatedVideos: "\u95A2\u9023\u52D5\u753B\u306F\u3042\u308A\u307E\u305B\u3093",
      videoDeleted: "\u52D5\u753B\u306F\u6295\u7A3F\u8005\u307E\u305F\u306F Twitter \u306B\u3088\u3063\u3066\u524A\u9664\u3055\u308C\u307E\u3057\u305F",
      channelReal: "\u30EA\u30A2\u30EB\u6B21\u5143",
      channelAnime: "\u30A2\u30CB\u30E1\u6B21\u5143",
      collapseSidebar: "\u30B5\u30A4\u30C9\u30D0\u30FC\u3092\u9589\u3058\u308B",
      expandSidebar: "\u30B5\u30A4\u30C9\u30D0\u30FC\u3092\u958B\u304F",
      language: "\u8A00\u8A9E\u5207\u66FF",
      search: "\u691C\u7D22",
      filter: "\u30D5\u30A3\u30EB\u30BF\u30FC",
      filter_range: "\u671F\u9593",
      filter_sort: "\u4E26\u3073\u66FF\u3048",
      filter_duration: "\u9577\u3055",
      filter_tag: "\u30BF\u30B0",
      filter_category: "\u30AB\u30C6\u30B4\u30EA",
      all: "\u3059\u3079\u3066",
      errorTitle: "\u30CD\u30C3\u30C8\u30EF\u30FC\u30AF\u30A8\u30E9\u30FC",
      errorDesc: "\u30C7\u30FC\u30BF\u306E\u53D6\u5F97\u4E2D\u306B\u30A8\u30E9\u30FC\u304C\u767A\u751F\u3057\u307E\u3057\u305F",
      retryConnect: "\u518D\u8A66\u884C",
      commentsTitle: "\u30B3\u30E1\u30F3\u30C8",
      commentPlaceholder: "\u30B3\u30E1\u30F3\u30C8\u3092\u5165\u529B...",
      send: "\u9001\u4FE1",
      authorProfileTitle: "\u6295\u7A3F\u8005\u30D7\u30ED\u30D5\u30A3\u30FC\u30EB / \u304A\u3059\u3059\u3081",
      viewOnTwitter: "X.com (Twitter) \u3067\u898B\u308B",
      speedTip: "\u23E9 \u9577\u62BC\u3057\u3067\u500D\u901F\u518D\u751F\u4E2D",
      actionBookmark: "\u304A\u6C17\u306B\u5165\u308A",
      actionProfile: "\u30D7\u30ED\u30D5\u30A3\u30FC\u30EB",
      actionDownload: "\u30C0\u30A6\u30F3\u30ED\u30FC\u30C9",
      confirmYes: "\u306F\u3044",
      confirmNo: "\u3044\u3044\u3048",
      markDownloadedTitle: "\u30C0\u30A6\u30F3\u30ED\u30FC\u30C9\u6E08\u307F\u306B\u3059\u308B",
      markDownloadedMessage: "{count} \u4EF6\u306E\u52D5\u753B\u30EA\u30F3\u30AF\u3092\u30B3\u30D4\u30FC\u3057\u307E\u3057\u305F\u3002\u30C0\u30A6\u30F3\u30ED\u30FC\u30C9\u6E08\u307F\u3068\u3057\u3066\u30DE\u30FC\u30AF\u3057\u307E\u3059\u304B\uFF1F",
      downloadedBadge: "\u2713 \u30C0\u30A6\u30F3\u30ED\u30FC\u30C9\u6E08",
      batchActions: "\u4E00\u62EC\u64CD\u4F5C",
      selectAll: "\u3059\u3079\u3066\u9078\u629E",
      cancel: "\u30AD\u30E3\u30F3\u30BB\u30EB",
      backPlaylist: "\u2190 \u623B\u308B",
      backToRankings: "\u2190 \u30E9\u30F3\u30AD\u30F3\u30B0\u306B\u623B\u308B",
      allSites: "\u3059\u3079\u3066\u306E\u30B5\u30A4\u30C8",
      sortRecentBookmark: "\u6700\u8FD1\u306E\u4FDD\u5B58",
      sortOldestBookmark: "\u6700\u53E4\u306E\u4FDD\u5B58",
      siteXiaoHuangNiao: "\u5C0F\u9EC4\u9CE5",
      justNow: "\u305F\u3063\u305F\u4ECA",
      noCommentsYet: "\u30B3\u30E1\u30F3\u30C8\u306F\u307E\u3060\u3042\u308A\u307E\u305B\u3093",
      commentLoadFailed: "\u30B3\u30E1\u30F3\u30C8\u306E\u8AAD\u307F\u8FBC\u307F\u306B\u5931\u6557\u3057\u307E\u3057\u305F",
      commentPostFailed: "\u30B3\u30E1\u30F3\u30C8\u306E\u9001\u4FE1\u306B\u5931\u6557\u3057\u307E\u3057\u305F",
      authorFallback: "\u6295\u7A3F\u8005",
      loadingText: "\u8AAD\u307F\u8FBC\u307F\u4E2D...",
      gestureFastForward: "2x \u65E9\u9001\u308A\u4E2D \u25B6\u25B6",
      netBannerTitle: "\u26A0 \u30CD\u30C3\u30C8\u30EF\u30FC\u30AF\u7570\u5E38",
      netBannerDesc: "\u901A\u4FE1\u74B0\u5883\u304C\u4E0D\u5B89\u5B9A\u3067\u3059\u3002\u9069\u5207\u306A\u30CD\u30C3\u30C8\u30EF\u30FC\u30AF\u74B0\u5883\u3067\u30A2\u30AF\u30BB\u30B9\u3057\u3066\u304F\u3060\u3055\u3044",
      splashTagline: "\u30E1\u30C7\u30A3\u30A2\u30E9\u30F3\u30AD\u30F3\u30B0",
      splashInit: "\u521D\u671F\u5316\u4E2D \xB7\xB7\xB7",
      checkUpdate: "\u66F4\u65B0\u3092\u78BA\u8A8D",
      checkingUpdate: "\u78BA\u8A8D\u4E2D...",
      upToDate: "\u6700\u65B0\u3067\u3059",
      updateAvailableTitle: "\u65B0\u3057\u3044\u30D0\u30FC\u30B8\u30E7\u30F3",
      updateAvailableMessage: "\u65B0\u3057\u3044\u30D0\u30FC\u30B8\u30E7\u30F3 v{version} \u304C\u5229\u7528\u53EF\u80FD\u3067\u3059\u3002\u66F4\u65B0\u30DA\u30FC\u30B8\u3092\u958B\u304D\u307E\u3059\u304B\uFF1F",
      updateCheckFailed: "\u78BA\u8A8D\u5931\u6557",
      daily: "\u65E5\u699C",
      weekly: "\u9031\u9593",
      monthly: "\u6708\u9593",
      yearly: "\u5E74\u9593",
      allTime: "\u6BBF\u5802",
      mostLiked: "\u3044\u3044\u306D\u9806",
      mostViews: "\u518D\u751F\u6570\u9806",
      recent: "\u6700\u65B0\u6295\u7A3F",
      threeDays: "3\u65E5\u9593",
      recommended: "\u304A\u3059\u3059\u3081",
      best: "\u30D9\u30B9\u30C8",
      rank: "\u30E9\u30F3\u30AD\u30F3\u30B0",
      new: "\u65B0\u4F5C",
      realtime: "\u30EA\u30A2\u30EB\u30BF\u30A4\u30E0",
      trendingLabel: "\u30C8\u30EC\u30F3\u30C9",
      gravure: "\u30B0\u30E9\u30D3\u30A2",
      underground: "\u88CF\u57A2",
      onanism: "\u30AA\u30CA\u30CB\u30FC",
      blowjob: "\u30D5\u30A7\u30E9",
      cosplay: "\u30B3\u30B9\u30D7\u30EC",
      talent: "\u30BF\u30EC\u30F3\u30C8",
      random: "\u30E9\u30F3\u30C0\u30E0",
      sortByDuration: "\u9577\u3055\u9806",
      recentlyAdded: "\u65B0\u7740\u8FFD\u52A0",
      dur0to5: "0-5\u5206",
      dur5to15: "5-15\u5206",
      dur15to30: "15-30\u5206",
      dur30to60: "30\u5206-1\u6642\u9593",
      durOver60: "1\u6642\u9593\u4EE5\u4E0A",
      amateur: "\u7D20\u4EBA",
      genitals: "\u5C40\u90E8",
      archivesRank: "\u30A2\u30FC\u30AB\u30A4\u30D6",
      popular: "\u4EBA\u6C17",
      mostDownloaded: "\u30C0\u30A6\u30F3\u30ED\u30FC\u30C9\u9806",
      randomDiscovery: "\u30E9\u30F3\u30C0\u30E0\u767A\u898B",
      hiddenGems: "\u6398\u308A\u51FA\u3057\u7269",
      risingHot: "\u6025\u4E0A\u6607",
      topLikes: "\u9AD8\u8A55\u4FA1",
      earliestAdded: "\u6700\u53E4\u8FFD\u52A0",
      allHot: "\u3059\u3079\u3066\u306E\u4EBA\u6C17",
      todayHot: "\u672C\u65E5\u306E\u4EBA\u6C17",
      weekHot: "\u4ECA\u9031\u306E\u4EBA\u6C17",
      monthHot: "\u4ECA\u6708\u306E\u4EBA\u6C17",
      totalHot: "\u7DCF\u5408\u4EBA\u6C17",
      longest: "\u6700\u9577\u52D5\u753B",
      oldest: "\u6700\u3082\u53E4\u3044",
      allDurations: "\u3059\u3079\u3066\u306E\u9577\u3055",
      shortDuration: "5\u5206\u4EE5\u5185",
      mediumDuration: "5-30\u5206",
      longDuration: "30\u5206\u4EE5\u4E0A",
      allTags: "\u3059\u3079\u3066\u306E\u30BF\u30B0",
      tagAnime: "\u30A2\u30CB\u30E1",
      tagJk: "\u5973\u5B50\u9AD8\u751F",
      tagBigBoobs: "\u5DE8\u4E73",
      tagLoli: "\u30ED\u30EA",
      tagShaved: "\u30D1\u30A4\u30D1\u30F3",
      tagBeautiful: "\u7F8E\u5C11\u5973",
      tagSelfie: "\u81EA\u64AE\u308A",
      regionJp: "\u65E5\u672C",
      regionGlobal: "\u6D77\u5916"
    },
    "ko": {
      brand: "X-Flow",
      trending: "\uD2B8\uB80C\uB4DC \uD0D0\uC0C9",
      emptyTitle: "\uCF58\uD150\uCE20\uAC00 \uC5C6\uC2B5\uB2C8\uB2E4",
      emptyDesc: "\uD604\uC7AC \uCC44\uB110 \uB610\uB294 \uD544\uD130\uC5D0 \uB370\uC774\uD130\uAC00 \uC5C6\uC2B5\uB2C8\uB2E4<br>\uB2E4\uB978 \uC870\uAC74\uC744 \uC120\uD0DD\uD574 \uBCF4\uC138\uC694",
      loadError: "\uC0C8\uB85C\uC6B4 \uCF58\uD150\uCE20\uB97C \uCC3E\uC558\uC73C\uB098 \uB85C\uB4DC\uD558\uC9C0 \uBABB\uD588\uC2B5\uB2C8\uB2E4",
      retry: "\uB2E4\uC2DC \uC2DC\uB3C4",
      authorWorks: "\uC791\uC131\uC790 \uB3D9\uC601\uC0C1",
      relatedRecs: "\uCD94\uCC9C \uB3D9\uC601\uC0C1",
      visitProfile: "X \uD504\uB85C\uD544 \uBC29\uBB38",
      myBookmarks: "\uB9C8\uC774 \uBD81\uB9C8\uD06C",
      includeDownloaded: "\uB2E4\uC6B4\uB85C\uB4DC \uC644\uB8CC \uD3EC\uD568",
      copyLinks: "\uBE44\uB514\uC624 \uB9C1\uD06C \uBCF5\uC0AC",
      copied: "\uBCF5\uC0AC \uC644\uB8CC!",
      noAuthorVideos: "\uC774 \uC791\uC131\uC790\uC758 \uB2E4\uB978 \uB3D9\uC601\uC0C1\uC774 \uC5C6\uC2B5\uB2C8\uB2E4",
      noRelatedVideos: "\uAD00\uB828 \uCD94\uCC9C \uB3D9\uC601\uC0C1\uC774 \uC5C6\uC2B5\uB2C8\uB2E4",
      videoDeleted: "\uB3D9\uC601\uC0C1\uC774 \uC791\uC131\uC790 \uB610\uB294 Twitter\uC5D0 \uC758\uD574 \uC0AD\uC81C\uB418\uC5C8\uC2B5\uB2C8\uB2E4",
      channelReal: "\uB9AC\uC5BC \uCC44\uB110",
      channelAnime: "\uC560\uB2C8 \uCC44\uB110",
      collapseSidebar: "\uC0AC\uC774\uB4DC\uBC14 \uC811\uAE30",
      expandSidebar: "\uC0AC\uC774\uB4DC\uBC14 \uD3BC\uCE58\uAE30",
      language: "\uC5B8\uC5B4 \uBCC0\uACBD",
      search: "\uAC80\uC0C9",
      filter: "\uD544\uD130",
      filter_range: "\uAE30\uAC04",
      filter_sort: "\uC815\uB82C",
      filter_duration: "\uC7AC\uC0DD \uC2DC\uAC04",
      filter_tag: "\uD0DC\uADF8",
      filter_category: "\uCE74\uD14C\uACE0\uB9AC",
      all: "\uC804\uCCB4",
      errorTitle: "\uB124\uD2B8\uC6CC\uD06C \uC624\uB958",
      errorDesc: "\uB370\uC774\uD130\uB97C \uBD88\uB7EC\uC624\uB294 \uC911 \uC624\uB958\uAC00 \uBC1C\uC0DD\uD588\uC2B5\uB2C8\uB2E4",
      retryConnect: "\uC7AC\uC2DC\uB3C4",
      commentsTitle: "\uB313\uAE00",
      commentPlaceholder: "\uB313\uAE00 \uC785\uB825...",
      send: "\uC804\uC1A1",
      authorProfileTitle: "\uC791\uC131\uC790 \uD504\uB85C\uD544 / \uCD94\uCC9C",
      viewOnTwitter: "X.com (Twitter) \uC5D0\uC11C \uBCF4\uAE30",
      speedTip: "\u23E9 \uAE38\uAC8C \uB204\uB974\uBA74 \uBC30\uC18D \uC7AC\uC0DD",
      actionBookmark: "\uBD81\uB9C8\uD06C",
      actionProfile: "\uD504\uB85C\uD544",
      actionDownload: "\uB2E4\uC6B4\uB85C\uB4DC",
      confirmYes: "\uC608",
      confirmNo: "\uC544\uB2C8\uC694",
      markDownloadedTitle: "\uB2E4\uC6B4\uB85C\uB4DC \uC644\uB8CC \uD45C\uC2DC",
      markDownloadedMessage: "{count}\uAC1C\uC758 \uB3D9\uC601\uC0C1 \uB9C1\uD06C\uB97C \uBCF5\uC0AC\uD588\uC2B5\uB2C8\uB2E4. \uB2E4\uC6B4\uB85C\uB4DC \uC644\uB8CC\uB85C \uD45C\uC2DC\uD558\uC2DC\uACA0\uC2B5\uB2C8\uAE4C?",
      downloadedBadge: "\u2713 \uB2E4\uC6B4\uB85C\uB4DC\uB428",
      batchActions: "\uC77C\uAD04 \uC791\uC5C5",
      selectAll: "\uC804\uCCB4 \uC120\uD0DD",
      cancel: "\uCDE8\uC18C",
      backPlaylist: "\u2190 \uB4A4\uB85C",
      backToRankings: "\u2190 \uB7AD\uD0B9\uC73C\uB85C \uB3CC\uC544\uAC00\uAE30",
      allSites: "\uC804\uCCB4 \uC0AC\uC774\uD2B8",
      sortRecentBookmark: "\uCD5C\uADFC \uBD81\uB9C8\uD06C",
      sortOldestBookmark: "\uC624\uB798\uB41C \uBD81\uB9C8\uD06C",
      siteXiaoHuangNiao: "\uC0E4\uC624\uD669\uB0D0\uC624",
      justNow: "\uBC29\uAE08 \uC804",
      noCommentsYet: "\uC544\uC9C1 \uB313\uAE00\uC774 \uC5C6\uC2B5\uB2C8\uB2E4",
      commentLoadFailed: "\uB313\uAE00\uC744 \uBD88\uB7EC\uC624\uC9C0 \uBABB\uD588\uC2B5\uB2C8\uB2E4",
      commentPostFailed: "\uB313\uAE00 \uC804\uC1A1 \uC2E4\uD328",
      authorFallback: "\uC791\uC131\uC790",
      loadingText: "\uBD88\uB7EC\uC624\uB294 \uC911...",
      gestureFastForward: "2x \uBE68\uB9AC\uAC10\uAE30 \u25B6\u25B6",
      netBannerTitle: "\u26A0 \uB124\uD2B8\uC6CC\uD06C \uC5F0\uACB0 \uBD88\uC548\uC815",
      netBannerDesc: "\uD604\uC7AC \uB124\uD2B8\uC6CC\uD06C \uD658\uACBD\uC774 \uBD88\uC548\uC815\uD569\uB2C8\uB2E4. \uC5F0\uACB0 \uC0C1\uD0DC\uB97C \uD655\uC778\uD574 \uC8FC\uC138\uC694",
      splashTagline: "\uBBF8\uB514\uC5B4 \uB7AD\uD0B9 \uD53C\uB4DC",
      splashInit: "\uCD08\uAE30\uD654 \uC911 \xB7\xB7\xB7",
      checkUpdate: "\uC5C5\uB370\uC774\uD2B8 \uD655\uC778",
      checkingUpdate: "\uD655\uC778 \uC911...",
      upToDate: "\uCD5C\uC2E0 \uBC84\uC804",
      updateAvailableTitle: "\uC0C8 \uBC84\uC804 \uBC1C\uACAC",
      updateAvailableMessage: "\uC0C8 \uBC84\uC804 v{version}\uC774 \uC788\uC2B5\uB2C8\uB2E4. \uC5C5\uB370\uC774\uD2B8 \uD398\uC774\uC9C0\uB85C \uC774\uB3D9\uD560\uAE4C\uC694?",
      updateCheckFailed: "\uD655\uC778 \uC2E4\uD328",
      daily: "\uC77C\uAC04",
      weekly: "\uC8FC\uAC04",
      monthly: "\uC6D4\uAC04",
      yearly: "\uC5F0\uAC04",
      allTime: "\uC804\uCCB4",
      mostLiked: "\uC88B\uC544\uC694 \uC21C",
      mostViews: "\uC870\uD68C\uC218 \uC21C",
      recent: "\uCD5C\uC2E0 \uB4F1\uB85D",
      threeDays: "3\uC77C\uAC04",
      recommended: "\uCD94\uCC9C \uB7AD\uD0B9",
      best: "\uBCA0\uC2A4\uD2B8",
      rank: "\uB7AD\uD0B9",
      new: "\uC2E0\uC791",
      realtime: "\uC2E4\uC2DC\uAC04",
      trendingLabel: "\uD2B8\uB80C\uB4DC",
      gravure: "\uD654\uBCF4",
      underground: "\uBE44\uACF5\uAC1C",
      onanism: "\uC194\uB85C",
      blowjob: "\uD3A0\uB77C",
      cosplay: "\uCF54\uC2A4\uD504\uB808",
      talent: "\uC5F0\uC608\uC778",
      random: "\uB79C\uB364",
      sortByDuration: "\uAE38\uC774 \uC21C",
      recentlyAdded: "\uCD5C\uADFC \uCD94\uAC00",
      dur0to5: "0-5\uBD84",
      dur5to15: "5-15\uBD84",
      dur15to30: "15-30\uBD84",
      dur30to60: "30\uBD84-1\uC2DC\uAC04",
      durOver60: "1\uC2DC\uAC04 \uC774\uC0C1",
      amateur: "\uC77C\uBC18\uC778",
      genitals: "\uC2E0\uCCB4",
      archivesRank: "\uC544\uCE74\uC774\uBE0C",
      popular: "\uC778\uAE30",
      mostDownloaded: "\uB2E4\uC6B4\uB85C\uB4DC \uC21C",
      randomDiscovery: "\uB79C\uB364 \uD0D0\uC0C9",
      hiddenGems: "\uC228\uC740 \uBA85\uC791",
      risingHot: "\uAE09\uC0C1\uC2B9",
      topLikes: "\uB192\uC740 \uD3C9\uAC00",
      earliestAdded: "\uCD5C\uCD08 \uB4F1\uB85D",
      allHot: "\uC804\uCCB4 \uC778\uAE30",
      todayHot: "\uC624\uB298 \uC778\uAE30",
      weekHot: "\uC774\uBC88 \uC8FC \uC778\uAE30",
      monthHot: "\uC774\uBC88 \uB2EC \uC778\uAE30",
      totalHot: "\uC885\uD569 \uC778\uAE30",
      longest: "\uAC00\uC7A5 \uAE34 \uC601\uC0C1",
      oldest: "\uAC00\uC7A5 \uC624\uB798\uB41C",
      allDurations: "\uBAA8\uB4E0 \uC2DC\uAC04",
      shortDuration: "5\uBD84 \uC774\uB0B4",
      mediumDuration: "5-30\uBD84",
      longDuration: "30\uBD84 \uC774\uC0C1",
      allTags: "\uBAA8\uB4E0 \uD0DC\uADF8",
      tagAnime: "\uC560\uB2C8\uBA54\uC774\uC158",
      tagJk: "\uC5EC\uACE0\uC0DD",
      tagBigBoobs: "\uD48D\uB9CC\uD55C \uAC00\uC2B4",
      tagLoli: "\uB85C\uB9AC",
      tagShaved: "\uC81C\uBAA8",
      tagBeautiful: "\uBBF8\uC18C\uB140",
      tagSelfie: "\uC140\uCE74",
      regionJp: "\uC77C\uBCF8",
      regionGlobal: "\uAE00\uB85C\uBC8C"
    },
    "en": {
      brand: "X-Flow",
      trending: "Trending Now",
      emptyTitle: "No Content Found",
      emptyDesc: "No media matches the current filters.<br>Please select another category.",
      loadError: "Discovered new content, but failed to load.",
      retry: "Load More",
      authorWorks: "Author Works",
      relatedRecs: "Related Videos",
      visitProfile: "Visit X Profile",
      myBookmarks: "My Library",
      includeDownloaded: "Include Downloaded",
      copyLinks: "Copy Links",
      copied: "Copied!",
      noAuthorVideos: "No other videos from this author",
      noRelatedVideos: "No related recommendations",
      videoDeleted: "This video has been deleted by the author or Twitter",
      channelReal: "Real Channel",
      channelAnime: "Anime Channel",
      collapseSidebar: "Collapse Sidebar",
      expandSidebar: "Expand Sidebar",
      language: "Language",
      search: "Search",
      filter: "Filter",
      filter_range: "Period",
      filter_sort: "Sort",
      filter_duration: "Duration",
      filter_tag: "Tags",
      filter_category: "Category",
      all: "All",
      errorTitle: "Network Error",
      errorDesc: "Something went wrong while retrieving content.",
      retryConnect: "Retry Connection",
      commentsTitle: "Comments",
      commentPlaceholder: "Write a comment...",
      send: "Send",
      authorProfileTitle: "Profile & Recommendations",
      viewOnTwitter: "View on X.com (Twitter)",
      speedTip: "\u23E9 Long-press to speed up",
      actionBookmark: "Bookmark",
      actionProfile: "Profile",
      actionDownload: "Download",
      confirmYes: "Yes",
      confirmNo: "No",
      markDownloadedTitle: "Mark as Downloaded",
      markDownloadedMessage: "Copied {count} video links. Mark these videos as downloaded?",
      downloadedBadge: "\u2713 Downloaded",
      batchActions: "Batch Actions",
      selectAll: "Select All",
      cancel: "Cancel",
      backPlaylist: "\u2190 Back",
      backToRankings: "\u2190 Back to Rankings",
      allSites: "All Sites",
      sortRecentBookmark: "Recently Saved",
      sortOldestBookmark: "Oldest Saved",
      siteXiaoHuangNiao: "XiaoHuangNiao",
      justNow: "Just now",
      noCommentsYet: "No comments yet. Be the first!",
      commentLoadFailed: "Failed to load comments",
      commentPostFailed: "Failed to post comment",
      authorFallback: "Author",
      loadingText: "Loading...",
      gestureFastForward: "2x Speed \u25B6\u25B6",
      netBannerTitle: "\u26A0 Network Anomaly",
      netBannerDesc: "Network connection is unstable; please check access to media hosts",
      splashTagline: "Media Ranking Stream",
      splashInit: "Initializing \xB7\xB7\xB7",
      checkUpdate: "Check Updates",
      checkingUpdate: "Checking...",
      upToDate: "Up to Date",
      updateAvailableTitle: "Update Available",
      updateAvailableMessage: "New version v{version} is available. Open the install link?",
      updateCheckFailed: "Check Failed",
      daily: "Daily",
      weekly: "Weekly",
      monthly: "Monthly",
      yearly: "Yearly",
      allTime: "All-Time",
      mostLiked: "Most Liked",
      mostViews: "Most Viewed",
      recent: "Latest",
      threeDays: "3 Days",
      recommended: "Recommended",
      best: "Featured",
      rank: "Ranked",
      new: "New Releases",
      realtime: "Real-Time",
      trendingLabel: "Trending",
      gravure: "Gravure",
      underground: "Underground",
      onanism: "Solo",
      blowjob: "Blowjob",
      cosplay: "Cosplay",
      talent: "Talent",
      random: "Random",
      sortByDuration: "Duration",
      recentlyAdded: "Recently Added",
      dur0to5: "0-5 min",
      dur5to15: "5-15 min",
      dur15to30: "15-30 min",
      dur30to60: "30m - 1h",
      durOver60: "Over 1 hr",
      amateur: "Amateur",
      genitals: "Explicit",
      archivesRank: "Archives",
      popular: "Popular",
      mostDownloaded: "Most Downloaded",
      randomDiscovery: "Discover",
      hiddenGems: "Hidden Gems",
      risingHot: "Rising",
      topLikes: "Top Rated",
      earliestAdded: "Oldest Added",
      allHot: "All Popular",
      todayHot: "Today's Hot",
      weekHot: "Weekly Hot",
      monthHot: "Monthly Hot",
      totalHot: "Total Hot",
      longest: "Longest",
      oldest: "Oldest",
      allDurations: "All Durations",
      shortDuration: "Under 5m",
      mediumDuration: "5-30m",
      longDuration: "Over 30m",
      allTags: "All Tags",
      tagAnime: "Anime",
      tagJk: "High School",
      tagBigBoobs: "Big Breasts",
      tagLoli: "Loli",
      tagShaved: "Shaved",
      tagBeautiful: "Beautiful",
      tagSelfie: "Selfie",
      regionJp: "Japan",
      regionGlobal: "Global"
    },
    "vi": {
      brand: "X-Flow",
      trending: "Xu H\u01B0\u1EDBng M\u1EDBi",
      emptyTitle: "Kh\xF4ng C\xF3 N\u1ED9i Dung",
      emptyDesc: "Kh\xF4ng c\xF3 d\u1EEF li\u1EC7u cho b\u1ED9 l\u1ECDc hi\u1EC7n t\u1EA1i.<br>Vui l\xF2ng th\u1EED \u0111i\u1EC1u ki\u1EC7n kh\xE1c.",
      loadError: "Ph\xE1t hi\u1EC7n n\u1ED9i dung m\u1EDBi nh\u01B0ng t\u1EA3i th\u1EA5t b\u1EA1i.",
      retry: "T\u1EA3i L\u1EA1i",
      authorWorks: "Video T\xE1c Gi\u1EA3",
      relatedRecs: "Video Li\xEAn Quan",
      visitProfile: "Xem Trang C\xE1 Nh\xE2n X",
      myBookmarks: "Th\u01B0 vi\u1EC7n",
      includeDownloaded: "G\u1ED3m \u0111\xE3 t\u1EA3i",
      copyLinks: "Sao ch\xE9p li\xEAn k\u1EBFt",
      copied: "\u0110\xE3 sao ch\xE9p!",
      noAuthorVideos: "Kh\xF4ng c\xF3 video n\xE0o kh\xE1c t\u1EEB t\xE1c gi\u1EA3 n\xE0y",
      noRelatedVideos: "Kh\xF4ng c\xF3 \u0111\u1EC1 xu\u1EA5t li\xEAn quan",
      videoDeleted: "Video n\xE0y \u0111\xE3 b\u1ECB x\xF3a b\u1EDFi t\xE1c gi\u1EA3 ho\u1EB7c Twitter",
      channelReal: "K\xEAnh \u0110\u1EDDi Th\u1EF1c",
      channelAnime: "K\xEAnh Ho\u1EA1t H\xECnh",
      collapseSidebar: "Thu g\u1ECDn thanh b\xEAn",
      expandSidebar: "M\u1EDF r\u1ED9ng thanh b\xEAn",
      language: "Ng\xF4n ng\u1EEF",
      search: "T\xECm ki\u1EBFm",
      filter: "B\u1ED9 l\u1ECDc",
      filter_range: "Kho\u1EA3ng th\u1EDDi gian",
      filter_sort: "S\u1EAFp x\u1EBFp",
      filter_duration: "Th\u1EDDi l\u01B0\u1EE3ng",
      filter_tag: "Th\u1EBB",
      filter_category: "Danh m\u1EE5c",
      all: "T\u1EA5t c\u1EA3",
      errorTitle: "L\u1ED7i K\u1EBFt N\u1ED1i",
      errorDesc: "\u0110\xE3 x\u1EA3y ra l\u1ED7i trong qu\xE1 tr\xECnh t\u1EA3i d\u1EEF li\u1EC7u.",
      retryConnect: "Th\u1EED L\u1EA1i",
      commentsTitle: "B\xECnh lu\u1EADn",
      commentPlaceholder: "Vi\u1EBFt b\xECnh lu\u1EADn...",
      send: "G\u1EEDi",
      authorProfileTitle: "Trang C\xE1 Nh\xE2n & G\u1EE3i \xDD",
      viewOnTwitter: "Xem tr\xEAn X.com (Twitter)",
      speedTip: "\u23E9 Nh\u1EA5n gi\u1EEF \u0111\u1EC3 t\u0103ng t\u1ED1c",
      actionBookmark: "L\u01B0u",
      actionProfile: "C\xE1 nh\xE2n",
      actionDownload: "T\u1EA3i xu\u1ED1ng",
      confirmYes: "C\xF3",
      confirmNo: "Kh\xF4ng",
      markDownloadedTitle: "\u0110\xE1nh d\u1EA5u \u0111\xE3 t\u1EA3i",
      markDownloadedMessage: "\u0110\xE3 sao ch\xE9p {count} li\xEAn k\u1EBFt video. \u0110\xE1nh d\u1EA5u c\xE1c video n\xE0y l\xE0 \u0111\xE3 t\u1EA3i?",
      downloadedBadge: "\u2713 \u0110\xE3 t\u1EA3i",
      batchActions: "Thao t\xE1c h\xE0ng lo\u1EA1t",
      selectAll: "Ch\u1ECDn t\u1EA5t c\u1EA3",
      cancel: "H\u1EE7y",
      backPlaylist: "\u2190 Quay l\u1EA1i",
      backToRankings: "\u2190 V\u1EC1 b\u1EA3ng x\u1EBFp h\u1EA1ng",
      allSites: "T\u1EA5t c\u1EA3 trang",
      sortRecentBookmark: "M\u1EDBi l\u01B0u",
      sortOldestBookmark: "L\u01B0u c\u0169 nh\u1EA5t",
      siteXiaoHuangNiao: "XiaoHuangNiao",
      justNow: "V\u1EEBa xong",
      noCommentsYet: "Ch\u01B0a c\xF3 b\xECnh lu\u1EADn n\xE0o",
      commentLoadFailed: "T\u1EA3i b\xECnh lu\u1EADn th\u1EA5t b\u1EA1i",
      commentPostFailed: "G\u1EEDi b\xECnh lu\u1EADn th\u1EA5t b\u1EA1i",
      authorFallback: "T\xE1c gi\u1EA3",
      loadingText: "\u0110ang t\u1EA3i...",
      gestureFastForward: "2x Tua nhanh \u25B6\u25B6",
      netBannerTitle: "\u26A0 L\u1ED7i \u0110\u01B0\u1EDDng Truy\u1EC1n",
      netBannerDesc: "K\u1EBFt n\u1ED1i m\u1EA1ng kh\xF4ng \u1ED5n \u0111\u1ECBnh, vui l\xF2ng ki\u1EC3m tra quy\u1EC1n truy c\u1EADp",
      splashTagline: "B\u1EA3ng X\u1EBFp H\u1EA1ng Video",
      splashInit: "\u0110ang kh\u1EDFi t\u1EA1o \xB7\xB7\xB7",
      checkUpdate: "Ki\u1EC3m tra c\u1EADp nh\u1EADt",
      checkingUpdate: "\u0110ang ki\u1EC3m tra...",
      upToDate: "\u0110\xE3 m\u1EDBi nh\u1EA5t",
      updateAvailableTitle: "C\xF3 phi\xEAn b\u1EA3n m\u1EDBi",
      updateAvailableMessage: "\u0110\xE3 c\xF3 phi\xEAn b\u1EA3n m\u1EDBi v{version}. M\u1EDF li\xEAn k\u1EBFt c\xE0i \u0111\u1EB7t?",
      updateCheckFailed: "Ki\u1EC3m tra th\u1EA5t b\u1EA1i",
      daily: "24 Gi\u1EDD",
      weekly: "H\xE0ng Tu\u1EA7n",
      monthly: "H\xE0ng Th\xE1ng",
      yearly: "H\xE0ng N\u0103m",
      allTime: "To\xE0n B\u1ED9",
      mostLiked: "Nhi\u1EC1u Th\xEDch Nh\u1EA5t",
      mostViews: "Xem Nhi\u1EC1u Nh\u1EA5t",
      recent: "M\u1EDBi Nh\u1EA5t",
      threeDays: "3 Ng\xE0y",
      recommended: "G\u1EE3i \xDD",
      best: "Tuy\u1EC3n Ch\u1ECDn",
      rank: "X\u1EBFp H\u1EA1ng",
      new: "M\u1EDBi Ph\xE1t H\xE0nh",
      realtime: "Th\u1EDDi Gian Th\u1EF1c",
      trendingLabel: "Xu H\u01B0\u1EDBng",
      gravure: "Nhi\u1EBFp \u1EA2nh",
      underground: "K\xEAnh \u1EA8n",
      onanism: "Solo",
      blowjob: "Blowjob",
      cosplay: "Cosplay",
      talent: "N\u1ED5i Ti\u1EBFng",
      random: "Ng\u1EABu Nhi\xEAn",
      sortByDuration: "Th\u1EDDi l\u01B0\u1EE3ng",
      recentlyAdded: "M\u1EDBi th\xEAm",
      dur0to5: "0-5 ph\xFAt",
      dur5to15: "5-15 ph\xFAt",
      dur15to30: "15-30 ph\xFAt",
      dur30to60: "30p - 1 gi\u1EDD",
      durOver60: "Tr\xEAn 1 gi\u1EDD",
      amateur: "Nghi\u1EC7p d\u01B0",
      genitals: "Nh\u1EA1y c\u1EA3m",
      archivesRank: "L\u01B0u tr\u1EEF",
      popular: "Ph\u1ED5 bi\u1EBFn",
      mostDownloaded: "T\u1EA3i nhi\u1EC1u nh\u1EA5t",
      randomDiscovery: "Kh\xE1m ph\xE1",
      hiddenGems: "Video hay",
      risingHot: "\u0110ang n\u1ED5i",
      topLikes: "\u0110\xE1nh gi\xE1 cao",
      earliestAdded: "Th\xEAm s\u1EDBm nh\u1EA5t",
      allHot: "T\u1EA5t C\u1EA3 N\u1ED5i B\u1EADt",
      todayHot: "N\u1ED5i B\u1EADt H\xF4m Nay",
      weekHot: "N\u1ED5i B\u1EADt Tu\u1EA7n N\xE0y",
      monthHot: "N\u1ED5i B\u1EADt Th\xE1ng N\xE0y",
      totalHot: "T\u1ED5ng N\u1ED5i B\u1EADt",
      longest: "D\xE0i Nh\u1EA5t",
      oldest: "C\u0169 Nh\u1EA5t",
      allDurations: "M\u1ECDi Th\u1EDDi L\u01B0\u1EE3ng",
      shortDuration: "D\u01B0\u1EDBi 5 ph\xFAt",
      mediumDuration: "5-30 ph\xFAt",
      longDuration: "Tr\xEAn 30 ph\xFAt",
      allTags: "T\u1EA5t C\u1EA3 Th\u1EBB",
      tagAnime: "Ho\u1EA1t H\xECnh",
      tagJk: "N\u1EEF Sinh",
      tagBigBoobs: "Ng\u1EF1c Kh\u1EE7ng",
      tagLoli: "Loli",
      tagShaved: "C\u1EA1o S\u1EA1ch",
      tagBeautiful: "G\xE1i Xinh",
      tagSelfie: "T\u1EF1 Ch\u1EE5p",
      regionJp: "Nh\u1EADt B\u1EA3n",
      regionGlobal: "Qu\u1ED1c T\u1EBF"
    }
  };
  const LANG_NAMES = {
    "zh-CN": "\u7B80\u4F53\u4E2D\u6587",
    "zh-TW": "\u7E41\u9AD4\u4E2D\u6587",
    "ja": "\u65E5\u672C\u8A9E",
    "ko": "\uD55C\uAD6D\uC5B4",
    "en": "English",
    "vi": "Ti\u1EBFng Vi\u1EC7t"
  };
  const LABEL_KEY_MAP = {
    "\u65E5\u699C": "daily",
    "24\u5C0F\u65F6": "daily",
    "24\u5C0F\u65F6\u699C": "daily",
    "\u5468\u699C": "weekly",
    "1\u5468": "weekly",
    "7\u5929": "weekly",
    "7\u5929\u699C": "weekly",
    "\u6708\u699C": "monthly",
    "1\u4E2A\u6708": "monthly",
    "30\u5929": "monthly",
    "30\u5929\u699C": "monthly",
    "\u5E74\u699C": "yearly",
    "1\u5E74": "yearly",
    "\u603B\u699C": "allTime",
    "\u6BBF\u5802": "allTime",
    "\u6BBF\u5802\u699C": "allTime",
    "\u6700\u591A\u559C\u6B22": "mostLiked",
    "\u6700\u591A\u70B9\u8D5E": "mostLiked",
    "\u6309\u70B9\u8D5E": "mostLiked",
    "\u6700\u591A\u64AD\u653E": "mostViews",
    "\u6781\u9AD8\u64AD\u653E": "mostViews",
    "\u7EFC\u5408\u6392\u884C": "mostViews",
    "\u6309\u89C2\u770B\u6570": "mostViews",
    "\u6700\u65B0": "recent",
    "\u6700\u65B0\u53D1\u5E03": "recent",
    "\u6700\u65B0\u89C6\u9891": "recent",
    "3\u5929\u699C": "threeDays",
    "\u63A8\u8350": "recommended",
    "\u63A8\u8350\u6392\u884C": "recommended",
    "\u304A\u3059\u3059\u3081": "recommended",
    "\u7CBE\u54C1": "best",
    "\u6392\u884C": "rank",
    "\u65B0\u54C1": "new",
    "\u5B9E\u65F6": "realtime",
    "\u5B9E\u65F6\u6392\u884C": "realtime",
    "\u8BDD\u9898": "trendingLabel",
    "\u70ED\u95E8\u8D8B\u52BF": "trendingLabel",
    "\u5199\u771F": "gravure",
    "\u91CC\u7AD9": "underground",
    "\u81EA\u6211\u6EE1\u8DB3": "onanism",
    "\u6DF1\u5589": "blowjob",
    "\u89D2\u8272\u626E\u6F14": "cosplay",
    "\u660E\u661F": "talent",
    "\u968F\u673A": "random",
    "\u6309\u65F6\u957F": "sortByDuration",
    "\u6700\u8FD1\u6DFB\u52A0": "recentlyAdded",
    "\u5168\u90E8": "all",
    "0-5\u5206\u949F": "dur0to5",
    "5-15\u5206\u949F": "dur5to15",
    "15-30\u5206\u949F": "dur15to30",
    "30\u5206\u949F-1\u5C0F\u65F6": "dur30to60",
    "1\u5C0F\u65F6\u4EE5\u4E0A": "durOver60",
    "\u7D20\u4EBA": "amateur",
    "\u79C1\u5904": "genitals",
    "\u8BDD\u9898\u6392\u884C": "archivesRank",
    "\u4EBA\u6C17": "popular",
    "\u4E0B\u8F7D\u6700\u591A": "mostDownloaded",
    "\u968F\u673A\u53D1\u73B0": "randomDiscovery",
    "\u5B9D\u85CF\u89C6\u9891": "hiddenGems",
    "\u6025\u4E0A\u5347": "risingHot",
    "\u9AD8\u8BC4\u4EF7": "topLikes",
    "\u6700\u65E9\u6536\u5F55": "earliestAdded",
    "\u6392\u884C\u8303\u56F4": "filter_range",
    "\u6392\u5E8F": "filter_sort",
    "\u5168\u90E8\u70ED\u95E8": "allHot",
    "\u4ECA\u65E5\u70ED\u95E8": "todayHot",
    "\u672C\u5468\u70ED\u95E8": "weekHot",
    "\u672C\u6708\u70ED\u95E8": "monthHot",
    "\u603B\u70ED\u95E8": "totalHot",
    "\u64AD\u653E\u6700\u591A": "mostViews",
    "\u65F6\u957F\u6700\u957F": "longest",
    "\u6700\u65E9\u53D1\u5E03": "oldest",
    "\u5168\u90E8\u65F6\u957F": "allDurations",
    "5 \u5206\u949F\u5185": "shortDuration",
    "5-30 \u5206\u949F": "mediumDuration",
    "30 \u5206\u949F\u4EE5\u4E0A": "longDuration",
    "\u5168\u90E8\u6807\u7B7E": "allTags",
    "\u52A8\u6F2B\u4E8C\u6B21\u5143": "tagAnime",
    "\u5973\u9AD8\u4E2D\u751F": "tagJk",
    "\u4E30\u6EE1\u80F8\u90E8": "tagBigBoobs",
    "\u5C11\u5973\u841D\u8389": "tagLoli",
    "\u5149\u6ED1\u767D\u864E": "tagShaved",
    "\u7F8E\u5C11\u5973": "tagBeautiful",
    "\u771F\u5B9E\u81EA\u62CD": "tagSelfie",
    "\u65E5\u672C\u533A": "regionJp",
    "\u56FD\u9645\u533A": "regionGlobal"
  };
  let currentLang = "en";
  function initI18n() {
    const saved = loadGM("xflow_language", "");
    if (saved && TRANSLATIONS[saved]) {
      currentLang = saved;
      return;
    }
    const navLangs = typeof navigator !== "undefined" && (navigator.languages || (navigator.language ? [navigator.language] : [])) || [];
    for (const lang of navLangs) {
      const clean = String(lang).toLowerCase();
      if (clean.startsWith("zh-cn") || clean === "zh" || clean.startsWith("zh-sg")) {
        currentLang = "zh-CN";
        return;
      }
      if (clean.startsWith("zh-tw") || clean.startsWith("zh-hk") || clean.startsWith("zh-mo")) {
        currentLang = "zh-TW";
        return;
      }
      if (clean.startsWith("ja")) {
        currentLang = "ja";
        return;
      }
      if (clean.startsWith("ko")) {
        currentLang = "ko";
        return;
      }
      if (clean.startsWith("vi")) {
        currentLang = "vi";
        return;
      }
    }
    currentLang = "en";
  }
  function getLang() {
    return currentLang;
  }
  function setLang(lang) {
    if (TRANSLATIONS[lang]) {
      currentLang = lang;
      saveGM("xflow_language", lang);
    }
  }
  function t(key) {
    return TRANSLATIONS[currentLang][key] ?? TRANSLATIONS["en"][key] ?? key;
  }
  function tFormat(key, params) {
    let text = t(key);
    for (const [paramKey, paramValue] of Object.entries(params)) {
      text = text.replace(new RegExp(`\\{${paramKey}\\}`, "g"), String(paramValue));
    }
    return text;
  }
  function tLabel(label) {
    const clean = label.trim();
    const key = LABEL_KEY_MAP[clean];
    if (key) {
      return t(key);
    }
    return clean;
  }
  const escapeMap = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  };
  function escapeHtml(str) {
    return String(str ?? "").replace(/[&<>"']/g, (s) => escapeMap[s] || s);
  }
  function sanitizeHttpUrl(raw) {
    const s = String(raw ?? "").trim();
    if (!s) return "";
    if (s.startsWith("/") && !s.startsWith("//")) return s;
    try {
      const u = new URL(s);
      return u.protocol === "https:" || u.protocol === "http:" ? u.href : "";
    } catch {
      return "";
    }
  }
  function sanitizeCssUrl(raw) {
    const safeUrl = sanitizeHttpUrl(raw);
    if (!safeUrl) return "";
    return safeUrl.replace(/["'\\()]/g, "\\$&");
  }
  function formatTime(seconds) {
    if (!isFinite(seconds) || seconds < 0) return "0:00";
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}:${String(s).padStart(2, "0")}`;
  }
  function formatCount(num, lang = getLang()) {
    const value = Number(num || 0);
    if (!isFinite(value) || value < 0) return "0";
    if (lang === "en" || lang === "vi") {
      if (value >= 1e9) return (value / 1e9).toFixed(1).replace(/\.0$/, "") + "B";
      if (value >= 1e6) return (value / 1e6).toFixed(1).replace(/\.0$/, "") + "M";
      if (value >= 1e3) return (value / 1e3).toFixed(1).replace(/\.0$/, "") + "K";
      return String(value);
    }
    const wanUnit = lang === "zh-TW" ? "\u842C" : lang === "ko" ? "\uB9CC" : "\u4E07";
    const yiUnit = lang === "zh-TW" || lang === "ja" ? "\u5104" : lang === "ko" ? "\uC5B5" : "\u4EBF";
    if (value >= 1e8) return (value / 1e8).toFixed(1).replace(/\.0$/, "") + yiUnit;
    if (value >= 1e4) return (value / 1e4).toFixed(1).replace(/\.0$/, "") + wanUnit;
    return String(value);
  }
  const SCRIPT_VERSION = "6.3.6-beta.007";
  function getScriptVersion() {
    try {
      if (typeof GM_info !== "undefined" && GM_info?.script?.version) {
        return String(GM_info.script.version);
      }
    } catch {
    }
    return SCRIPT_VERSION;
  }
  const DEFAULT_FILTER_GROUPS = [
    {
      id: "range",
      title: "\u6392\u884C\u8303\u56F4",
      type: "range",
      options: [
        { id: "daily", label: "\u65E5\u699C", icon: `<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm.5-13H11v6l5.25 3.15.75-1.23-4.5-2.67z"/></svg>` },
        { id: "weekly", label: "\u5468\u699C", icon: `<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z"/></svg>` },
        { id: "monthly", label: "\u6708\u699C", icon: `<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M19 3h-1V1h-2v2H8V1H6v2H5c-1.11 0-1.99.9-1.99 2L3 19c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H5V8h14v11zM7 10h5v5H7z"/></svg>` },
        { id: "all", label: "\u603B\u699C", icon: `<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>` }
      ]
    },
    {
      id: "sort",
      title: "\u6392\u5E8F",
      type: "sort",
      options: [
        { id: "favorite", label: "\u6700\u591A\u559C\u6B22", icon: `<svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>` },
        { id: "pv", label: "\u6781\u9AD8\u64AD\u653E", icon: `<svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0-8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3z"/></svg>` },
        { id: "recent", label: "\u6700\u65B0\u53D1\u5E03", icon: `<svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm.5-13H11v6l5.25 3.15.75-1.23-4.5-2.67z"/></svg>` }
      ]
    }
  ];
  const getGroupTitle = (group) => {
    const i18nKey = `filter_${group.id}`;
    const translated = t(i18nKey);
    if (translated !== i18nKey) return translated;
    return tLabel(group.title);
  };
  const Components = {
    getSidebarHTML(filters = DEFAULT_FILTER_GROUPS, activeParams = {}, isBookmarksActive = false) {
      const primaryGroup = filters[0] || DEFAULT_FILTER_GROUPS[0];
      const activeId = isBookmarksActive ? null : activeParams[primaryGroup.id] || primaryGroup.options[0]?.id;
      const itemsHtml = primaryGroup.options.map((opt) => {
        const activeClass = opt.id === activeId ? "active" : "";
        const icon = opt.icon || `<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/></svg>`;
        return `
                <button type="button" class="nav-item ${activeClass}" 
                        data-filter-group="${escapeHtml(primaryGroup.id)}" 
                        data-filter-value="${escapeHtml(opt.id)}" 
                        tabindex="0">
                    ${icon}
                    <span class="nav-item-label">${escapeHtml(tLabel(opt.label))}</span>
                </button>
            `;
      }).join("");
      return `
            <aside class="sidebar">
                <div class="sidebar-head">
                    <div class="brand">
                        <svg viewBox="0 0 24 24" width="28" height="28" fill="url(#brand-grad)" aria-hidden="true"><defs><linearGradient id="brand-grad" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#00F0FF"/><stop offset="100%" stop-color="#FF1053"/></linearGradient></defs><path d="M12 2L2 22h20L12 2zm0 6l6 12H6l6-12z"/></svg>
                        <span class="brand-text">${escapeHtml(t("brand"))}</span>
                    </div>
                    <button type="button" class="sidebar-toggle-btn" id="sidebar-toggle-btn" aria-label="${escapeHtml(t("collapseSidebar"))}" aria-expanded="true" title="${escapeHtml(t("collapseSidebar"))}">
                        <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M15.41 7.41 14 6l-6 6 6 6 1.41-1.41L10.83 12z"/></svg>
                    </button>
                </div>
                <nav class="nav-group" aria-label="${escapeHtml(getGroupTitle(primaryGroup))}">
                    <div class="nav-title">${escapeHtml(getGroupTitle(primaryGroup))}</div>
                    <div class="nav-items-scroll">${itemsHtml}</div>
                </nav>
                <div class="sidebar-divider"></div>
                <nav class="nav-group" aria-label="Library">
                    <button type="button" class="nav-item ${isBookmarksActive ? "active" : ""}" id="my-bookmarks-btn" tabindex="0">
                        <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M17 3H7c-1.1 0-2 .9-2 2v16l7-3 7 3V5c0-1.1-.9-2-2-2zm0 15-5-2.18L7 18V5h10v13z"/></svg>
                        <span class="nav-item-label">${escapeHtml(t("myBookmarks"))}</span>
                    </button>
                    <button type="button" class="nav-item sidebar-version-btn" id="xflow-version-btn" tabindex="0">
                        <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M12 4V1L8 5l4 4V6c3.31 0 6 2.69 6 6 0 1.01-.25 1.97-.7 2.8l1.46 1.46A7.93 7.93 0 0 0 20 12c0-4.42-3.58-8-8-8zm0 14c-3.31 0-6-2.69-6-6 0-1.01.25-1.97.7-2.8L5.24 7.74A7.93 7.93 0 0 0 4 12c0 4.42 3.58 8 8 8v3l4-4-4-4v3z"/></svg>
                        <span class="nav-item-label sidebar-version-label">v${escapeHtml(getScriptVersion())} \xB7 ${escapeHtml(t("checkUpdate"))}</span>
                    </button>
                </nav>
            </aside>
        `;
    },
    getSiteSwitchHTML() {
      const hostname = window.location.hostname;
      const currentSite = resolveSiteByHostname(hostname);
      const currentSiteName = currentSite ? currentSite.nameI18nKey ? t(currentSite.nameI18nKey) : currentSite.name : "Pektino";
      const listItems = SITE_REGISTRY.map((s) => {
        const isActive = matchesSiteDefinition(s, hostname);
        const label = s.nameI18nKey ? t(s.nameI18nKey) : s.name;
        const safeUrl = sanitizeHttpUrl(s.url);
        return `<a href="${escapeHtml(safeUrl || "#")}" class="site-dd-item ${isActive ? "active" : ""}" target="_blank" rel="noopener noreferrer">${escapeHtml(label)}</a>`;
      }).join("");
      return `
            <div class="site-switch-wrap" id="site-switch-wrap">
                <button type="button" class="site-switch-btn" id="site-switch-btn" aria-label="Switch Site">
                    <svg class="switch-icon" viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M4 6H2v14c0 1.1.9 2 2 2h14v-2H4V6zm16-4H8c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h12c1.1 0-2-.9-2-2V4c0-1.1-.9-2-2-2zm0 14H8V4h12v12z"/></svg>
                    <span class="switch-label">${escapeHtml(currentSiteName)}</span>
                    <svg class="arrow-icon" viewBox="0 0 24 24" width="12" height="12" fill="currentColor"><path d="M7 10l5 5 5-5z"/></svg>
                </button>
                <div class="site-switch-dropdown" id="site-switch-dropdown">
                    ${listItems}
                </div>
            </div>
        `;
    },
    getLangSwitchHTML() {
      const lang = getLang();
      const langName = LANG_NAMES[lang];
      const listItems = Object.keys(LANG_NAMES).map((l) => {
        const isActive = l === lang;
        return `<button type="button" class="site-dd-item ${isActive ? "active" : ""}" data-lang="${escapeHtml(l)}">${escapeHtml(LANG_NAMES[l])}</button>`;
      }).join("");
      return `
            <div class="site-switch-wrap lang-switch-wrap" id="lang-switch-wrap">
                <button type="button" class="site-switch-btn lang-icon-btn" id="lang-switch-btn" aria-label="Switch Language" title="${escapeHtml(langName)}">
                    <svg class="switch-icon" viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M12.87 15.07l-2.54-2.51.03-.03c1.74-1.94 2.98-4.17 3.71-6.53H17V4h-7V2H8v2H1v1.99h11.17C11.5 7.92 10.44 9.75 9 11.35 8.07 10.32 7.3 9.19 6.69 8h-2c.73 1.63 1.73 3.17 2.98 4.56l-5.09 5.02L4 19l5-5 3.11 3.11.76-2.04zM18.5 10h-2L12 22h2l1.12-3h4.75L21 22h2l-4.5-12zm-2.62 7l1.62-4.33L19.12 17h-3.24z"/></svg>
                </button>
                <div class="site-switch-dropdown" id="lang-switch-dropdown">
                    ${listItems}
                </div>
            </div>
        `;
    },
    getTopBarHTML(isAnimeActive = false, filters = DEFAULT_FILTER_GROUPS, activeParams = {}) {
      const primaryGroup = filters[0];
      let primaryActiveId = "";
      let mobileRangeItems = "";
      if (primaryGroup) {
        primaryActiveId = activeParams[primaryGroup.id] || primaryGroup.options[0]?.id;
        mobileRangeItems = primaryGroup.options.map((opt) => {
          const activeClass = opt.id === primaryActiveId ? "active" : "";
          return `<button type="button" class="mobile-dd-item ${activeClass}" data-filter-group="${escapeHtml(primaryGroup.id)}" data-filter-value="${escapeHtml(opt.id)}">${escapeHtml(tLabel(opt.label))}</button>`;
        }).join("");
      }
      const secondaryGroup = filters[1];
      let desktopSecondaryHtml = "";
      if (secondaryGroup) {
        const secActiveId = activeParams[secondaryGroup.id] || secondaryGroup.options[0]?.id;
        desktopSecondaryHtml = `<div class="sort-filters" role="group" aria-label="Sort options">`;
        desktopSecondaryHtml += secondaryGroup.options.map((opt) => {
          const activeClass = opt.id === secActiveId ? "active" : "";
          const icon = opt.icon || "";
          return `
                    <button type="button" class="sort-btn ${activeClass}" 
                            data-filter-group="${escapeHtml(secondaryGroup.id)}" 
                            data-filter-value="${escapeHtml(opt.id)}" 
                            tabindex="0">
                        ${icon} ${escapeHtml(tLabel(opt.label))}
                    </button>
                `;
        }).join("");
        desktopSecondaryHtml += `</div>`;
      }
      let mobileSortItems = "";
      if (filters[1]) {
        const group = filters[1];
        const activeId = activeParams[group.id] || group.options[0]?.id;
        mobileSortItems += `<div class="mobile-dd-group-title">${escapeHtml(getGroupTitle(group))}</div>`;
        mobileSortItems += group.options.map((opt) => {
          const activeClass = opt.id === activeId ? "active" : "";
          return `<button type="button" class="mobile-dd-item ${activeClass}" data-filter-group="${escapeHtml(group.id)}" data-filter-value="${escapeHtml(opt.id)}">${escapeHtml(tLabel(opt.label))}</button>`;
        }).join("");
      }
      const siteSwitchHtml = Components.getSiteSwitchHTML();
      const langSwitchHtml = Components.getLangSwitchHTML();
      return `
            <header class="topbar">
                <div class="pulse-wave" id="topbar-pulse"></div>
                <div class="topbar-left">
                    ${siteSwitchHtml}
                    ${langSwitchHtml}
                </div>
                <div class="topbar-center">
                    ${primaryGroup ? `
                    <div class="mobile-menu-btn-wrap" id="range-menu-wrap">
                        <button type="button" class="mobile-circle-btn" id="mobile-range-btn" aria-label="${escapeHtml(getGroupTitle(primaryGroup))}" aria-expanded="false">
                            <svg viewBox="0 0 24 24" width="18" height="18" fill="#fff"><path d="M3 18h6v-2H3v2zM3 6v2h18V6H3zm0 7h12v-2H3v2z"/></svg>
                        </button>
                        <div class="mobile-dropdown" id="range-dropdown">
                            ${mobileRangeItems}
                        </div>
                    </div>
                    ` : ""}
                    <div class="mobile-switches-row">
                        ${siteSwitchHtml}
                        ${langSwitchHtml}
                    </div>
                    ${mobileSortItems ? `
                    <div class="mobile-menu-btn-wrap" id="sort-menu-wrap">
                        <button type="button" class="mobile-circle-btn" id="mobile-sort-btn" aria-label="${escapeHtml(t("filter_sort"))}" aria-expanded="false">
                            <svg viewBox="0 0 24 24" width="18" height="18" fill="#fff"><path d="M10 18h4v-2h-4v2zM3 6v2h18V6H3zm3 7h12v-2H6v2z"/></svg>
                        </button>
                        <div class="mobile-dropdown" id="sort-dropdown">
                            ${mobileSortItems}
                        </div>
                    </div>` : ""}
                </div>
                ${desktopSecondaryHtml}
            </header>
        `;
    }
  };
  class VirtualList {
    constructor() {
      this.container = document.createElement("div");
      this.container.className = "vl-container";
      this.nodes = [];
      for (let i = 0; i < 5; i++) {
        const node = document.createElement("div");
        node.className = "tm-video-stage";
        node.innerHTML = `
                <img class="tm-thumb hidden" alt="" referrerpolicy="no-referrer">
                <video class="tm-video" playsinline webkit-playsinline preload="metadata"></video>
                <div class="tm-error-overlay hidden">
                    <svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/></svg>
                    <span class="tm-error-msg">${escapeHtml(t("videoDeleted"))}</span>
                    <span class="tm-error-retry-hint">${escapeHtml(t("retry"))}</span>
                </div>
            `;
        this.container.appendChild(node);
        this.nodes.push(node);
      }
    }
    getNodes() {
      return this.nodes;
    }
    retranslateUI() {
      this.nodes.forEach((node) => {
        const msgSpan = node.querySelector(".tm-error-msg");
        if (msgSpan) msgSpan.textContent = t("videoDeleted");
        const retrySpan = node.querySelector(".tm-error-retry-hint");
        if (retrySpan) retrySpan.textContent = t("retry");
      });
    }
    getNodeIndex(logicalIndex) {
      return (logicalIndex % 5 + 5) % 5;
    }
    getNode(logicalIndex) {
      return this.nodes[this.getNodeIndex(logicalIndex)];
    }
    setTransition(enable) {
      this.nodes.forEach((node) => {
        node.style.transition = enable ? "transform 0.35s cubic-bezier(0.16, 1, 0.3, 1)" : "none";
      });
    }
    updateTransforms(currentIndex, offsetPx = 0) {
      const curr = this.getNodeIndex(currentIndex);
      const prev = this.getNodeIndex(currentIndex - 1);
      const next = this.getNodeIndex(currentIndex + 1);
      const prev2 = this.getNodeIndex(currentIndex - 2);
      const next2 = this.getNodeIndex(currentIndex + 2);
      this.nodes[prev2].style.transform = `translateY(calc(-200% + ${offsetPx}px))`;
      this.nodes[prev2].style.zIndex = "1";
      this.nodes[prev].style.transform = `translateY(calc(-100% + ${offsetPx}px))`;
      this.nodes[prev].style.zIndex = "1";
      this.nodes[curr].style.transform = `translateY(${offsetPx}px)`;
      this.nodes[curr].style.zIndex = "2";
      this.nodes[next].style.transform = `translateY(calc(100% + ${offsetPx}px))`;
      this.nodes[next].style.zIndex = "1";
      this.nodes[next2].style.transform = `translateY(calc(200% + ${offsetPx}px))`;
      this.nodes[next2].style.zIndex = "1";
    }
  }
  class PlaybackControls {
    constructor(host) {
      this.isDraggingProgress = false;
      this.idleTimer = null;
      this.centerIconTimer = null;
      this.longPressTimer = null;
      this.isLongPressing = false;
      this.savedPlaybackRate = 1;
      this.lastTapTime = 0;
      this.lastTapX = 0;
      this.doubleTapTimer = null;
      this.highlightMarkers = [];
      this.volWrapEl = null;
      this.volBtnEl = null;
      this.volFillEl = null;
      this.volIconEl = null;
      this.eventsBound = false;
      this.host = host;
      this.playbackRate = loadJSON(STORAGE_KEYS.PLAYBACK_RATE, 1);
      const savedVol = loadJSON(STORAGE_KEYS.VOLUME, { volume: 0.7, muted: false });
      this.volume = typeof savedVol?.volume === "number" ? savedVol.volume : 0.7;
      this.isMuted = !!savedVol?.muted;
      this.progressFill = this.host.uiLayer.querySelector("#tm-progress-fill");
      this.timeText = this.host.uiLayer.querySelector("#tm-time");
    }
    init() {
      if (this.eventsBound) return;
      this.eventsBound = true;
      this.bindSpeedAndModalButtons();
      this.bindSwipeMask();
      this.bindKeyboard();
      this.bindProgressBar();
      this.bindVolumeControls();
      this.setupIdleTracker();
    }
    getPlaybackRate() {
      return this.playbackRate;
    }
    getVolume() {
      return this.volume;
    }
    getIsMuted() {
      return this.isMuted;
    }
    setMuted(muted, persist = true) {
      if (!muted && this.volume <= 0) {
        this.volume = 0.7;
      }
      this.isMuted = muted;
      const video = this.host.getCurrentVideo();
      if (video) {
        video.volume = this.isMuted ? 0 : this.volume;
        video.muted = this.isMuted;
      }
      if (this.volFillEl) {
        this.volFillEl.style.width = `${(this.isMuted ? 0 : this.volume) * 100}%`;
      }
      this.updateVolIcon();
      if (persist) {
        saveJSON(STORAGE_KEYS.VOLUME, { volume: this.volume, muted: this.isMuted });
      }
    }
    applyAudioStateToVideo(video) {
      video.playbackRate = this.playbackRate;
      video.volume = this.isMuted ? 0 : this.volume;
      video.muted = this.isMuted;
    }
    updateProgressDisplay(currentTime, duration) {
      if (!duration || !isFinite(duration)) return;
      const p = currentTime / duration * 100;
      if (this.progressFill) {
        this.progressFill.style.width = `${p}%`;
      }
      if (this.timeText) {
        this.timeText.textContent = `${formatTime(currentTime)} / ${formatTime(duration)}`;
      }
      const progressWrap = this.host.uiLayer.querySelector("#tm-progress-wrap");
      if (progressWrap) {
        progressWrap.setAttribute("aria-valuenow", String(Math.round(p)));
      }
    }
    resetProgress() {
      if (this.progressFill) {
        this.progressFill.style.width = "0%";
      }
      if (this.timeText) {
        this.timeText.textContent = "0:00 / 0:00";
      }
      const progressWrap = this.host.uiLayer.querySelector("#tm-progress-wrap");
      if (progressWrap) {
        progressWrap.setAttribute("aria-valuenow", "0");
      }
      this.clearHighlightMarkers();
    }
    showCenterPlayPauseIcon(paused) {
      const centerIcon = this.host.uiLayer.querySelector("#tm-center-icon");
      const centerSvg = this.host.uiLayer.querySelector("#tm-center-svg");
      if (centerSvg) {
        centerSvg.innerHTML = paused ? '<path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/>' : '<path d="M8 5v14l11-7z"/>';
      }
      if (centerIcon) {
        centerIcon.classList.remove("show");
        void centerIcon.offsetWidth;
        centerIcon.classList.add("show");
        if (this.centerIconTimer) clearTimeout(this.centerIconTimer);
        this.centerIconTimer = setTimeout(() => centerIcon.classList.remove("show"), 600);
      }
    }
    closeSpeedPanel() {
      this.host.uiLayer.querySelector("#tm-speed-panel")?.classList.remove("active");
    }
    clearHighlightMarkers() {
      for (const m of this.highlightMarkers) {
        m.remove();
      }
      this.highlightMarkers = [];
    }
    clearIdleTimer() {
      if (this.idleTimer) {
        clearTimeout(this.idleTimer);
        this.idleTimer = null;
      }
      this.host.modal.classList.remove("tm-idle");
    }
    clearTimers() {
      this.clearIdleTimer();
      if (this.longPressTimer) {
        clearTimeout(this.longPressTimer);
        this.longPressTimer = null;
      }
      if (this.doubleTapTimer) {
        clearTimeout(this.doubleTapTimer);
        this.doubleTapTimer = null;
      }
      if (this.centerIconTimer) {
        clearTimeout(this.centerIconTimer);
        this.centerIconTimer = null;
      }
    }
    bindSpeedAndModalButtons() {
      const speedBtn = this.host.uiLayer.querySelector("#tm-speed-btn");
      const speedPanel = this.host.uiLayer.querySelector("#tm-speed-panel");
      const speedLabel = this.host.uiLayer.querySelector("#tm-speed-label");
      if (speedLabel) {
        speedLabel.textContent = this.playbackRate === 1 ? "1\xD7" : `${this.playbackRate}\xD7`;
      }
      speedBtn?.addEventListener("click", (e) => {
        e.stopPropagation();
        speedPanel?.classList.toggle("active");
      });
      speedPanel?.addEventListener("click", (e) => {
        e.stopPropagation();
        const target = e.target.closest(".tm-speed-option");
        if (!target) return;
        const rate = parseFloat(target.dataset.rate || "1");
        this.playbackRate = rate;
        saveJSON(STORAGE_KEYS.PLAYBACK_RATE, rate);
        speedPanel.querySelectorAll(".tm-speed-option").forEach((o) => o.classList.remove("active"));
        target.classList.add("active");
        if (speedLabel) speedLabel.textContent = rate === 1 ? "1\xD7" : `${rate}\xD7`;
        speedPanel.classList.remove("active");
        const video = this.host.getCurrentVideo();
        if (video) video.playbackRate = rate;
      });
      this.host.modal.addEventListener("click", () => {
        speedPanel?.classList.remove("active");
      });
      const pipBtn = this.host.uiLayer.querySelector("#tm-pip-btn");
      if (pipBtn && document.pictureInPictureEnabled) {
        pipBtn.classList.remove("is-hidden");
        pipBtn.addEventListener("click", async (e) => {
          e.stopPropagation();
          try {
            const video = this.host.getCurrentVideo();
            if (document.pictureInPictureElement) {
              await document.exitPictureInPicture();
            } else if (video) {
              await video.requestPictureInPicture();
            }
          } catch (err) {
            console.log("PiP not available", err);
          }
        });
      }
      this.host.uiLayer.querySelector("#tm-close-btn")?.addEventListener("click", () => this.host.onClose());
    }
    bindSwipeMask() {
      const swipeMask = this.host.uiLayer.querySelector("#tm-swipe-mask");
      const speedTip = this.host.uiLayer.querySelector("#tm-speed-tip");
      if (!swipeMask) return;
      let startY = 0;
      let startX = 0;
      let isMoving = false;
      let touchScrolled = false;
      swipeMask.addEventListener("touchstart", (e) => {
        const te = e;
        const touchY = te.touches[0].clientY;
        const touchX = te.touches[0].clientX;
        const screenH = window.innerHeight;
        touchScrolled = false;
        startX = touchX;
        if (touchY > screenH * 0.85) {
          isMoving = false;
          return;
        }
        startY = touchY;
        isMoving = true;
        this.host.onSetSwipeTransition(false);
        if (this.longPressTimer) clearTimeout(this.longPressTimer);
        this.longPressTimer = setTimeout(() => {
          if (!touchScrolled && this.host.isModalOpen()) {
            this.isLongPressing = true;
            const video = this.host.getCurrentVideo();
            if (video) {
              this.savedPlaybackRate = video.playbackRate;
              video.playbackRate = 1.5;
            }
            speedTip?.classList.add("show");
          }
        }, 450);
      }, { passive: true });
      swipeMask.addEventListener("touchmove", (e) => {
        const te = e;
        const deltaX = Math.abs(te.touches[0].clientX - startX);
        const deltaYMove = Math.abs(te.touches[0].clientY - startY);
        if (deltaX > 10 || deltaYMove > 10) {
          touchScrolled = true;
          if (this.longPressTimer) {
            clearTimeout(this.longPressTimer);
            this.longPressTimer = null;
          }
          if (this.isLongPressing) this.cancelLongPress(speedTip);
        }
        if (!isMoving) return;
        const deltaY = te.touches[0].clientY - startY;
        this.host.onUpdateSwipeTransform(deltaY);
      }, { passive: false });
      swipeMask.addEventListener("touchend", (e) => {
        const te = e;
        if (this.longPressTimer) {
          clearTimeout(this.longPressTimer);
          this.longPressTimer = null;
        }
        if (this.isLongPressing) {
          this.cancelLongPress(speedTip);
          isMoving = false;
          return;
        }
        if (!isMoving) return;
        isMoving = false;
        const deltaX = te.changedTouches[0].clientX - startX;
        const deltaY = te.changedTouches[0].clientY - startY;
        if (deltaX < -60 && Math.abs(deltaY) < 60) {
          this.host.onUpdateSwipeTransform(0);
          this.host.onOpenAuthorPanel();
          return;
        }
        if (deltaX > 60 && Math.abs(deltaY) < 60) {
          this.host.onUpdateSwipeTransform(0);
          this.host.onClose();
          return;
        }
        this.host.onSetSwipeTransition(true);
        if (deltaY < -70) {
          this.host.onNavigate(1);
        } else if (deltaY > 70) {
          this.host.onNavigate(-1);
        } else {
          this.host.onUpdateSwipeTransform(0);
        }
      }, { passive: true });
      swipeMask.addEventListener("touchcancel", () => {
        if (this.longPressTimer) {
          clearTimeout(this.longPressTimer);
          this.longPressTimer = null;
        }
        if (this.isLongPressing) this.cancelLongPress(speedTip);
      }, { passive: true });
      swipeMask.addEventListener("wheel", (e) => {
        if (!this.host.isModalOpen()) return;
        const we = e;
        we.preventDefault();
        this.host.onNavigate(we.deltaY > 0 ? 1 : -1);
      }, { passive: false });
      swipeMask.addEventListener("click", (e) => {
        if (this.isLongPressing) return;
        this.closeSpeedPanel();
        const me = e;
        const now = Date.now();
        const screenW = window.innerWidth;
        const tapX = me.clientX;
        if (now - this.lastTapTime < 300 && Math.abs(tapX - this.lastTapX) < 80) {
          if (this.doubleTapTimer) {
            clearTimeout(this.doubleTapTimer);
            this.doubleTapTimer = null;
          }
          const video = this.host.getCurrentVideo();
          if (!video || !video.duration) return;
          const ratio = tapX / screenW;
          if (ratio < 0.333) {
            video.currentTime = Math.max(0, video.currentTime - 10);
            this.showDoubleTapFeedback("left");
          } else if (ratio > 0.666) {
            video.currentTime = Math.min(video.duration, video.currentTime + 10);
            this.showDoubleTapFeedback("right");
          }
          this.lastTapTime = 0;
        } else {
          this.lastTapTime = now;
          this.lastTapX = tapX;
          this.doubleTapTimer = setTimeout(() => {
            this.host.onTogglePlay();
            this.doubleTapTimer = null;
          }, 300);
        }
      });
    }
    bindKeyboard() {
      document.addEventListener("keydown", (e) => {
        if (!this.host.isModalOpen()) return;
        if (e.key === "Escape") this.host.onClose();
        else if (e.key === "ArrowUp") this.host.onNavigate(-1);
        else if (e.key === "ArrowDown") this.host.onNavigate(1);
        else if (e.key === " ") {
          e.preventDefault();
          this.host.onTogglePlay();
        } else if (e.key === "ArrowLeft") {
          const v = this.host.getCurrentVideo();
          if (v) v.currentTime = Math.max(0, v.currentTime - 5);
        } else if (e.key === "ArrowRight") {
          const v = this.host.getCurrentVideo();
          if (v && v.duration) v.currentTime = Math.min(v.duration, v.currentTime + 5);
        }
      });
    }
    bindProgressBar() {
      const progressWrap = this.host.uiLayer.querySelector("#tm-progress-wrap");
      if (!progressWrap) return;
      progressWrap.addEventListener("click", (e) => {
        e.stopPropagation();
        this.seekToPosition(e.clientX);
      });
      progressWrap.addEventListener("touchstart", (e) => {
        e.stopPropagation();
        this.isDraggingProgress = true;
        progressWrap.classList.add("dragging");
        this.seekToPosition(e.touches[0].clientX);
      }, { passive: false });
      progressWrap.addEventListener("touchmove", (e) => {
        if (!this.isDraggingProgress) return;
        e.preventDefault();
        e.stopPropagation();
        this.seekToPosition(e.touches[0].clientX);
      }, { passive: false });
      progressWrap.addEventListener("touchend", (e) => {
        if (!this.isDraggingProgress) return;
        e.stopPropagation();
        this.isDraggingProgress = false;
        progressWrap.classList.remove("dragging");
      }, { passive: true });
      progressWrap.addEventListener("mousedown", (e) => {
        const me = e;
        me.stopPropagation();
        me.preventDefault();
        this.isDraggingProgress = true;
        progressWrap.classList.add("dragging");
        this.seekToPosition(me.clientX);
        const onMouseMove = (ev) => {
          if (!this.isDraggingProgress) return;
          this.seekToPosition(ev.clientX);
        };
        const onMouseUp = () => {
          this.isDraggingProgress = false;
          progressWrap.classList.remove("dragging");
          document.removeEventListener("mousemove", onMouseMove);
          document.removeEventListener("mouseup", onMouseUp);
        };
        document.addEventListener("mousemove", onMouseMove);
        document.addEventListener("mouseup", onMouseUp);
      });
    }
    bindVolumeControls() {
      this.volWrapEl = this.host.uiLayer.querySelector("#tm-volume-wrap");
      this.volBtnEl = this.host.uiLayer.querySelector("#tm-vol-btn");
      const volSliderWrap = this.host.uiLayer.querySelector(".tm-vol-slider-wrap");
      this.volFillEl = this.host.uiLayer.querySelector("#tm-vol-fill");
      this.volIconEl = this.host.uiLayer.querySelector("#tm-vol-icon");
      const applyVolume = () => {
        this.setMuted(this.isMuted, true);
        this.host.onAudioStateChange?.(this.isMuted || this.volume <= 0 ? "mute" : "unmute");
      };
      this.volBtnEl?.addEventListener("click", (e) => {
        e.stopPropagation();
        const currentlyMuted = this.isMuted || this.volume <= 0;
        if (currentlyMuted) {
          if (this.volume <= 0) this.volume = 0.7;
          this.isMuted = false;
        } else {
          this.isMuted = true;
        }
        applyVolume();
      });
      const setVolFromX = (clientX) => {
        if (!volSliderWrap) return;
        const rect = volSliderWrap.getBoundingClientRect();
        this.volume = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
        this.isMuted = this.volume <= 0;
        applyVolume();
      };
      volSliderWrap?.addEventListener("click", (e) => {
        e.stopPropagation();
        setVolFromX(e.clientX);
      });
      volSliderWrap?.addEventListener("mousedown", (e) => {
        const me = e;
        me.stopPropagation();
        me.preventDefault();
        setVolFromX(me.clientX);
        const onMove = (ev) => setVolFromX(ev.clientX);
        const onUp = () => {
          document.removeEventListener("mousemove", onMove);
          document.removeEventListener("mouseup", onUp);
        };
        document.addEventListener("mousemove", onMove);
        document.addEventListener("mouseup", onUp);
      });
      if (this.volFillEl) {
        this.volFillEl.style.width = `${(this.isMuted ? 0 : this.volume) * 100}%`;
      }
      this.updateVolIcon();
    }
    updateVolIcon() {
      const effectivelyMuted = this.isMuted || this.volume <= 0;
      this.volBtnEl?.classList.toggle("is-muted", effectivelyMuted);
      this.volWrapEl?.classList.toggle("is-muted", effectivelyMuted);
      this.volBtnEl?.setAttribute("aria-pressed", effectivelyMuted ? "true" : "false");
      if (!this.volIconEl) return;
      if (effectivelyMuted) {
        this.volIconEl.innerHTML = '<path d="M11 5L6 9H2V15H6L11 19V5Z" fill="currentColor" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M23 9L17 15" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M17 9L23 15" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>';
      } else if (this.volume < 0.5) {
        this.volIconEl.innerHTML = '<path d="M11 5L6 9H2V15H6L11 19V5Z" fill="currentColor" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M15.54 8.46C16.4774 9.39764 17.004 10.6692 17.004 11.995C17.004 13.3208 16.4774 14.5924 15.54 15.53" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>';
      } else {
        this.volIconEl.innerHTML = '<path d="M11 5L6 9H2V15H6L11 19V5Z" fill="currentColor" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M15.54 8.46C16.4774 9.39764 17.004 10.6692 17.004 11.995C17.004 13.3208 16.4774 14.5924 15.54 15.53" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M18.54 5.46C20.4246 7.34535 21.4681 9.90302 21.4681 12.575C21.4681 15.247 20.4246 17.8047 18.54 19.69" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>';
      }
    }
    seekToPosition(clientX) {
      const progressTrack = this.host.uiLayer.querySelector(".tm-progress");
      if (!progressTrack) return;
      const rect = progressTrack.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      const video = this.host.getCurrentVideo();
      if (video && video.duration && isFinite(video.duration)) {
        video.currentTime = ratio * video.duration;
        this.updateProgressDisplay(video.currentTime, video.duration);
      }
    }
    cancelLongPress(speedTip) {
      this.isLongPressing = false;
      const video = this.host.getCurrentVideo();
      if (video) {
        video.playbackRate = this.savedPlaybackRate;
      }
      speedTip?.classList.remove("show");
    }
    showDoubleTapFeedback(side) {
      const el = document.createElement("div");
      el.className = `tm-doubletap-feedback ${side}`;
      el.innerHTML = side === "left" ? '<svg viewBox="0 0 24 24"><path d="M15.41 16.59L10.83 12l4.58-4.59L14 6l-6 6 6 6z"/></svg> 10s' : '10s <svg viewBox="0 0 24 24"><path d="M8.59 16.59L13.17 12 8.59 7.41 10 6l6 6-6 6z"/></svg>';
      this.host.uiLayer.appendChild(el);
      el.addEventListener("animationend", () => el.remove());
    }
    resetIdleTimer() {
      if (!this.host.isModalOpen()) return;
      const modal = this.host.modal;
      modal.classList.remove("tm-idle");
      if (this.idleTimer) {
        clearTimeout(this.idleTimer);
        this.idleTimer = null;
      }
      const video = this.host.getCurrentVideo();
      const isPaused = video ? video.paused : true;
      const isPanelOpen = !!modal.querySelector(".tm-comment-panel.active, .tm-author-panel.active, .tm-settings.active, .tm-speed-panel.active");
      if (!isPaused && !isPanelOpen) {
        this.idleTimer = setTimeout(() => {
          const currentPanelOpen = !!modal.querySelector(".tm-comment-panel.active, .tm-author-panel.active, .tm-settings.active, .tm-speed-panel.active");
          if (this.host.isModalOpen() && video && !video.paused && !currentPanelOpen) {
            modal.classList.add("tm-idle");
          }
        }, 3e3);
      }
    }
    setupIdleTracker() {
      ["mousemove", "mousedown", "touchstart", "touchmove", "keydown"].forEach((evt) => {
        this.host.modal.addEventListener(evt, () => this.resetIdleTimer(), { passive: true });
      });
      this.host.getVideoNodes().forEach((n) => {
        const v = n.querySelector(".tm-video");
        if (v) {
          v.addEventListener("play", () => this.resetIdleTimer());
          v.addEventListener("pause", () => {
            this.clearIdleTimer();
          });
        }
      });
    }
  }
  class CommentDrawer {
    constructor(host) {
      this.panel = null;
      this.listEl = null;
      this.inputEl = null;
      this.sendBtn = null;
      this.bound = false;
      this.host = host;
    }
    static getTemplate() {
      return `
            <div class="tm-comment-panel" id="tm-comment-panel">
                <div class="tm-comment-header">
                    <span id="tm-comment-title">${escapeHtml(t("commentsTitle"))}</span>
                    <button type="button" class="tm-comment-close" id="tm-comment-close" aria-label="Close comments">
                        <svg viewBox="0 0 24 24"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>
                    </button>
                </div>
                <div class="tm-comment-body" id="tm-comment-list"></div>
                <div class="tm-comment-footer">
                    <input type="text" class="tm-comment-input" id="tm-comment-input" placeholder="${escapeHtml(t("commentPlaceholder"))}" />
                    <button type="button" class="tm-comment-send" id="tm-comment-send" disabled>${escapeHtml(t("send"))}</button>
                </div>
            </div>
        `;
    }
    init() {
      if (this.bound) return;
      this.bound = true;
      this.panel = this.host.uiLayer.querySelector("#tm-comment-panel");
      this.listEl = this.host.uiLayer.querySelector("#tm-comment-list");
      this.inputEl = this.host.uiLayer.querySelector("#tm-comment-input");
      this.sendBtn = this.host.uiLayer.querySelector("#tm-comment-send");
      if (this.inputEl) {
        this.inputEl.disabled = true;
      }
      const commentBtn = this.host.uiLayer.querySelector("#tm-comment-btn");
      const commentClose = this.host.uiLayer.querySelector("#tm-comment-close");
      commentBtn?.addEventListener("click", (e) => {
        e.stopPropagation();
        this.open();
      });
      commentClose?.addEventListener("click", () => {
        this.close();
      });
      if (this.panel) {
        const stopLeak = (e) => e.stopPropagation();
        ["touchstart", "touchmove", "touchend", "touchcancel", "pointerdown", "wheel", "contextmenu"].forEach((evt) => {
          this.panel.addEventListener(evt, stopLeak, { passive: true });
        });
      }
      this.inputEl?.addEventListener("input", () => {
        if (this.sendBtn && this.inputEl) {
          this.sendBtn.disabled = !this.inputEl.value.trim();
        }
      });
      this.inputEl?.addEventListener("keypress", (e) => {
        if (e.key === "Enter" && this.sendBtn && !this.sendBtn.disabled) {
          this.sendBtn.click();
        }
      });
      this.sendBtn?.addEventListener("click", () => {
        void this.handleSubmit();
      });
      this.bindVisualViewport();
    }
    open() {
      if (!this.panel) return;
      this.host.onBeforeOpen?.();
      if (this.inputEl) {
        this.inputEl.disabled = false;
      }
      this.panel.classList.add("active");
      void this.loadComments();
    }
    close() {
      if (!this.panel) return;
      this.panel.classList.remove("active");
      if (this.inputEl) {
        this.inputEl.blur();
        this.inputEl.disabled = true;
      }
      this.panel.style.setProperty("--keyboard-height", "0px");
    }
    isOpen() {
      return !!this.panel?.classList.contains("active");
    }
    updateCountBadge(item) {
      const commentCountTxt = this.host.uiLayer.querySelector("#tm-comment-count");
      if (!commentCountTxt) return;
      const count = item?.commentCount || 0;
      commentCountTxt.textContent = count > 0 ? formatCount(count) : t("commentsTitle");
    }
    retranslateUI() {
      const titleEl = this.host.uiLayer.querySelector("#tm-comment-title");
      if (titleEl) titleEl.textContent = t("commentsTitle");
      if (this.inputEl) this.inputEl.placeholder = t("commentPlaceholder");
      if (this.sendBtn) this.sendBtn.textContent = t("send");
      const commentSpan = this.host.uiLayer.querySelector("#tm-comment-btn .txt");
      if (commentSpan) commentSpan.textContent = t("commentsTitle");
    }
    async loadComments() {
      const item = this.host.getCurrentItem();
      if (!this.listEl || !item || !(item.url_cd || item.id)) return;
      this.listEl.innerHTML = '<div class="tm-comment-loading"><div class="spinner"></div></div>';
      try {
        const comments = await this.host.fetchComments(item);
        if (!comments || comments.length === 0) {
          this.listEl.innerHTML = `<div class="tm-comment-empty">${escapeHtml(t("noCommentsYet"))}</div>`;
          return;
        }
        this.listEl.innerHTML = comments.map((c) => `
                <div class="tm-comment-item">
                    <span class="tm-comment-time">${escapeHtml(c.time)}</span>
                    <div class="tm-comment-content">${escapeHtml(c.content)}</div>
                </div>
            `).join("");
      } catch {
        this.listEl.innerHTML = `<div class="tm-comment-empty">${escapeHtml(t("commentLoadFailed"))}</div>`;
      }
    }
    async handleSubmit() {
      if (!this.inputEl || !this.sendBtn || !this.listEl) return;
      const msg = this.inputEl.value.trim();
      if (!msg) return;
      const item = this.host.getCurrentItem();
      if (!item || !(item.url_cd || item.id)) return;
      this.sendBtn.disabled = true;
      const originalText = this.sendBtn.textContent;
      this.sendBtn.textContent = "...";
      try {
        const success = await this.host.postComment(item, msg);
        if (success) {
          this.inputEl.value = "";
          const newCommentHtml = `<div class="tm-comment-item tm-comment-item--new">
                    <span class="tm-comment-time">${escapeHtml(t("justNow"))}</span>
                    <div class="tm-comment-content">${escapeHtml(msg)}</div>
                </div>`;
          const emptyState = this.listEl.querySelector(".tm-comment-empty");
          if (emptyState) emptyState.remove();
          this.listEl.insertAdjacentHTML("afterbegin", newCommentHtml);
          const countEl = this.host.uiLayer.querySelector("#tm-comment-count");
          if (countEl) {
            const countText = countEl.textContent === t("commentsTitle") ? "0" : countEl.textContent;
            const count = (parseInt(countText || "0", 10) || 0) + 1;
            countEl.textContent = formatCount(count);
            item.commentCount = (item.commentCount || 0) + 1;
          }
        } else {
          alert(t("commentPostFailed"));
        }
      } catch (err) {
        alert(`${t("commentPostFailed")}: ${err}`);
      } finally {
        this.sendBtn.textContent = originalText;
        this.sendBtn.disabled = !this.inputEl.value.trim();
      }
    }
    bindVisualViewport() {
      if (typeof window === "undefined" || !window.visualViewport || !this.panel) return;
      const vv = window.visualViewport;
      const syncKeyboardHeight = () => {
        if (!this.panel || !this.isOpen()) return;
        const rawDiff = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
        const kbHeight = rawDiff > 60 ? Math.round(rawDiff) : 0;
        this.panel.style.setProperty("--keyboard-height", `${kbHeight}px`);
      };
      vv.addEventListener("resize", syncKeyboardHeight);
      vv.addEventListener("scroll", syncKeyboardHeight);
    }
  }
  const confirmDialogCss = `
:host {
    position: fixed;
    inset: 0;
    z-index: 70;
    display: flex;
    align-items: center;
    justify-content: center;
    pointer-events: auto;
    touch-action: none;
    contain: layout style;
}
.xflow-confirm-overlay {
    position: fixed;
    inset: 0;
    background: rgba(0, 0, 0, 0.75);
    backdrop-filter: blur(8px);
    -webkit-backdrop-filter: blur(8px);
    opacity: 0;
    transition: opacity 0.25s cubic-bezier(0.16, 1, 0.3, 1);
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 16px;
    box-sizing: border-box;
    width: 100vw;
    height: 100vh;
}
.xflow-confirm-overlay.show {
    opacity: 1;
}
.xflow-confirm-modal {
    background: #181824;
    border: 1px solid rgba(255, 255, 255, 0.12);
    border-radius: 16px;
    padding: 24px;
    max-width: 420px;
    width: 100%;
    box-shadow: 0 20px 50px rgba(0, 0, 0, 0.6), 0 0 0 1px rgba(255, 255, 255, 0.05);
    transform: scale(0.92) translateY(8px);
    transition: transform 0.25s cubic-bezier(0.16, 1, 0.3, 1);
    color: #fff;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    box-sizing: border-box;
}
.xflow-confirm-overlay.show .xflow-confirm-modal {
    transform: scale(1) translateY(0);
}
.xflow-confirm-modal h3 {
    margin: 0 0 10px 0;
    font-size: 18px;
    font-weight: 700;
    color: #fff;
}
.xflow-confirm-modal p {
    margin: 0 0 24px 0;
    font-size: 14px;
    color: rgba(255, 255, 255, 0.75);
    line-height: 1.5;
}
.xflow-confirm-actions {
    display: flex;
    gap: 12px;
    justify-content: flex-end;
}
.xflow-confirm-btn {
    padding: 10px 18px;
    border-radius: 10px;
    font-size: 14px;
    font-weight: 600;
    cursor: pointer;
    border: none;
    transition: all 0.2s ease;
    outline: none;
}
.xflow-confirm-btn.cancel-btn {
    background: rgba(255, 255, 255, 0.08);
    color: rgba(255, 255, 255, 0.85);
}
.xflow-confirm-btn.cancel-btn:hover {
    background: rgba(255, 255, 255, 0.14);
}
.xflow-confirm-btn.confirm-btn {
    background: #00F0FF;
    color: #000;
    font-weight: 700;
}
.xflow-confirm-btn.confirm-btn:hover {
    background: #38f5ff;
    box-shadow: 0 0 16px rgba(0, 240, 255, 0.4);
}
.xflow-confirm-btn:active {
    transform: scale(0.96);
}
@media (prefers-reduced-motion: reduce) {
    .xflow-confirm-overlay,
    .xflow-confirm-modal,
    .xflow-confirm-btn {
        transition: opacity 0.12s ease-out;
        transform: none;
    }
}
`;
  const BaseHTMLElement = typeof HTMLElement === "function" ? HTMLElement : class {
  };
  class ConfirmModalElement extends BaseHTMLElement {
    constructor() {
      super();
      this.activeKeyHandler = null;
      this.shadow = this.attachShadow({ mode: "open" });
    }
    disconnectedCallback() {
      if (this.activeKeyHandler) {
        document.removeEventListener("keydown", this.activeKeyHandler, true);
        this.activeKeyHandler = null;
      }
    }
    open(title, message, onConfirm, onCancel) {
      this.shadow.innerHTML = "";
      let attachedSheet = false;
      if (typeof CSSStyleSheet !== "undefined" && "adoptedStyleSheets" in this.shadow) {
        try {
          const sheet = new CSSStyleSheet();
          sheet.replaceSync(confirmDialogCss);
          this.shadow.adoptedStyleSheets = [sheet];
          attachedSheet = true;
        } catch {
          attachedSheet = false;
        }
      }
      if (!attachedSheet) {
        const style = document.createElement("style");
        style.textContent = confirmDialogCss;
        this.shadow.appendChild(style);
      }
      const overlay = document.createElement("div");
      overlay.className = "xflow-confirm-overlay";
      overlay.setAttribute("role", "dialog");
      overlay.setAttribute("aria-modal", "true");
      overlay.innerHTML = `
            <div class="xflow-confirm-modal">
                <h3></h3>
                <p></p>
                <div class="xflow-confirm-actions">
                    <button type="button" class="xflow-confirm-btn cancel-btn" id="confirm-cancel">${escapeHtml(t("confirmNo"))}</button>
                    <button type="button" class="xflow-confirm-btn confirm-btn" id="confirm-ok">${escapeHtml(t("confirmYes"))}</button>
                </div>
            </div>
        `;
      overlay.querySelector("h3").textContent = title;
      overlay.querySelector("p").textContent = message;
      this.shadow.appendChild(overlay);
      requestAnimationFrame(() => {
        overlay.classList.add("show");
      });
      let settled = false;
      const cleanup = () => {
        if (this.activeKeyHandler) {
          document.removeEventListener("keydown", this.activeKeyHandler, true);
          this.activeKeyHandler = null;
        }
        overlay.classList.remove("show");
        setTimeout(() => {
          this.remove();
        }, 250);
      };
      const finish = (callback) => {
        if (settled) return;
        settled = true;
        try {
          callback?.();
        } finally {
          cleanup();
        }
      };
      const stopLeak = (e) => {
        e.stopPropagation();
      };
      ["touchstart", "touchmove", "touchend", "touchcancel", "pointerdown", "wheel", "contextmenu"].forEach((evt) => {
        overlay.addEventListener(evt, stopLeak, { passive: true });
      });
      this.activeKeyHandler = (e) => {
        if (e.key === "Escape") {
          e.preventDefault();
          e.stopPropagation();
          finish(onCancel);
        }
      };
      document.addEventListener("keydown", this.activeKeyHandler, true);
      overlay.querySelector("#confirm-ok")?.addEventListener("click", () => {
        finish(onConfirm);
      });
      overlay.querySelector("#confirm-cancel")?.addEventListener("click", () => {
        finish(onCancel);
      });
      overlay.addEventListener("click", (e) => {
        const path = typeof e.composedPath === "function" ? e.composedPath() : [];
        if (e.target === overlay || path.length > 0 && path[0] === overlay) {
          finish(onCancel);
        }
      });
    }
  }
  function ensureConfirmModalElement() {
    try {
      if (typeof customElements !== "undefined" && customElements !== null && typeof customElements.get === "function" && typeof customElements.define === "function") {
        if (!customElements.get("xflow-confirm-dialog")) {
          customElements.define("xflow-confirm-dialog", ConfirmModalElement);
        }
        return !!customElements.get("xflow-confirm-dialog");
      }
    } catch {
    }
    return false;
  }
  function showConfirmModal(title, message, onConfirm, onCancel) {
    const registered = ensureConfirmModalElement();
    const dialog = registered ? document.createElement("xflow-confirm-dialog") : null;
    if (dialog && typeof dialog.open === "function") {
      const openDialog = typeof document.querySelector === "function" ? document.querySelector("dialog[open]") : null;
      const mountRoot = openDialog && openDialog.isConnected !== false ? openDialog : document.body || document.documentElement;
      mountRoot?.appendChild(dialog);
      dialog.open(title, message, onConfirm, onCancel);
      return;
    }
    if (typeof window !== "undefined" && typeof window.confirm === "function") {
      if (window.confirm(`${title}
${message}`)) {
        onConfirm();
      }
    }
  }
  function openExternalTab(rawUrl) {
    const safeUrl = sanitizeHttpUrl(rawUrl);
    if (!safeUrl) return false;
    if (typeof GM_openInTab === "function") {
      try {
        GM_openInTab(safeUrl, { active: true, insert: true });
        return true;
      } catch {
      }
    }
    if (typeof GM !== "undefined" && GM && typeof GM.openInTab === "function") {
      try {
        GM.openInTab(safeUrl, { active: true, insert: true });
        return true;
      } catch {
      }
    }
    if (typeof window !== "undefined") {
      const origOpen = window.__XFLOW_ORIG_OPEN__;
      const opener = typeof origOpen === "function" ? origOpen : typeof window.open === "function" ? window.open.bind(window) : null;
      if (typeof opener === "function") {
        try {
          const win = opener(safeUrl, "_blank", "noopener,noreferrer");
          if (win) return true;
        } catch {
        }
      }
    }
    if (typeof document !== "undefined" && typeof document.createElement === "function") {
      const a = document.createElement("a");
      a.href = safeUrl;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.click();
      return true;
    }
    return false;
  }
  function isIOSWebKit() {
    if (typeof navigator === "undefined") return false;
    const ua = navigator.userAgent || "";
    if (/iPad|iPhone|iPod/i.test(ua)) return true;
    return navigator.platform === "MacIntel" && (navigator.maxTouchPoints || 0) > 1;
  }
  function getActiveCopyMountRoot() {
    if (typeof document === "undefined") return null;
    const openDialog = typeof document.querySelector === "function" ? document.querySelector("dialog[open]") : null;
    if (openDialog && openDialog.isConnected !== false) {
      return openDialog;
    }
    return document.body || document.documentElement || null;
  }
  function copyViaExecCommand(text) {
    if (typeof document === "undefined") return false;
    const value = text == null ? "" : String(text);
    if (!value) return false;
    const mountRoot = getActiveCopyMountRoot();
    if (!mountRoot) return false;
    const ios = isIOSWebKit();
    const selection = typeof window !== "undefined" && typeof window.getSelection === "function" ? window.getSelection() : null;
    const savedRanges = [];
    if (selection && selection.rangeCount > 0) {
      for (let i = 0; i < selection.rangeCount; i += 1) {
        savedRanges.push(selection.getRangeAt(i));
      }
    }
    const prevActive = document.activeElement;
    const textarea = document.createElement("textarea");
    textarea.value = value;
    textarea.readOnly = true;
    textarea.setAttribute("readonly", "");
    textarea.setAttribute("aria-hidden", "true");
    Object.assign(textarea.style, {
      position: "fixed",
      top: "0",
      left: "-9999px",
      fontSize: "16px",
      opacity: "0",
      pointerEvents: "none"
    });
    let copied = false;
    try {
      mountRoot.appendChild(textarea);
      if (ios) {
        if (typeof document.createRange === "function" && selection) {
          const range = document.createRange();
          range.selectNodeContents(textarea);
          selection.removeAllRanges();
          selection.addRange(range);
        }
        if (typeof textarea.setSelectionRange === "function") {
          textarea.setSelectionRange(0, value.length);
        }
        copied = Boolean(typeof document.execCommand === "function" && document.execCommand("copy"));
      } else {
        try {
          textarea.focus?.({ preventScroll: true });
        } catch {
          textarea.focus?.();
        }
        textarea.select?.();
        if (typeof textarea.setSelectionRange === "function") {
          textarea.setSelectionRange(0, value.length);
        }
        copied = Boolean(typeof document.execCommand === "function" && document.execCommand("copy"));
      }
    } catch (err) {
      console.error("[clipboard] execCommand \u590D\u5236\u5931\u8D25:", err);
      copied = false;
    } finally {
      if (textarea.parentNode) {
        textarea.parentNode.removeChild(textarea);
      }
      if (selection) {
        try {
          selection.removeAllRanges();
          for (const r of savedRanges) {
            selection.addRange(r);
          }
        } catch {
        }
      }
      if (!ios && prevActive && prevActive !== document.body && typeof prevActive.focus === "function") {
        try {
          prevActive.focus({ preventScroll: true });
        } catch {
        }
      }
    }
    return copied;
  }
  async function tryGmSetClipboard(text, { strictPromiseOnly = false } = {}) {
    const g = globalThis;
    const gmFn = typeof g.GM_setClipboard === "function" ? g.GM_setClipboard : typeof g.GM !== "undefined" && typeof g.GM?.setClipboard === "function" ? g.GM.setClipboard : null;
    if (!gmFn) return false;
    try {
      const ret = gmFn(text, "text");
      if (ret && typeof ret.then === "function") {
        const resolved = await ret;
        return resolved !== false;
      }
      if (strictPromiseOnly) {
        return false;
      }
      return ret !== false;
    } catch {
      return false;
    }
  }
  async function copyToClipboard(textOrPromise) {
    const isPromise = Boolean(textOrPromise && typeof textOrPromise.then === "function");
    const isSecure = typeof window === "undefined" || window.isSecureContext !== false;
    if (isSecure && typeof navigator !== "undefined" && navigator.clipboard) {
      if (isPromise) {
        if (typeof ClipboardItem === "function" && typeof navigator.clipboard.write === "function" && typeof Blob === "function") {
          try {
            const clipboardItem = new ClipboardItem({
              "text/plain": textOrPromise.then((t2) => {
                const resolvedText = t2 == null ? "" : String(t2);
                return new Blob([resolvedText], { type: "text/plain" });
              })
            });
            await navigator.clipboard.write([clipboardItem]);
            return true;
          } catch {
          }
        }
      } else {
        const syncValue = textOrPromise == null ? "" : String(textOrPromise);
        if (!syncValue) return false;
        if (typeof navigator.clipboard.writeText === "function") {
          try {
            await navigator.clipboard.writeText(syncValue);
            return true;
          } catch {
          }
        }
      }
    }
    let value = "";
    if (isPromise) {
      try {
        const resolved = await textOrPromise;
        value = resolved == null ? "" : String(resolved);
      } catch (err) {
        console.error("[clipboard] \u5F02\u6B65\u83B7\u53D6\u590D\u5236\u6587\u672C\u5931\u8D25:", err);
        return false;
      }
    } else {
      value = textOrPromise == null ? "" : String(textOrPromise);
    }
    if (!value) return false;
    if (isIOSWebKit()) {
      if (copyViaExecCommand(value)) {
        return true;
      }
      return tryGmSetClipboard(value, { strictPromiseOnly: true });
    }
    if (await tryGmSetClipboard(value, { strictPromiseOnly: false })) {
      return true;
    }
    return copyViaExecCommand(value);
  }
  class AuthorPanel {
    constructor(host) {
      this.panel = null;
      this.currentAuthorVideos = [];
      this.bound = false;
      this.host = host;
    }
    static getTemplate() {
      return `
            <div class="tm-author-panel" id="tm-author-panel">
                <div class="tm-author-header">
                    <span class="tm-author-title">${escapeHtml(t("authorProfileTitle"))}</span>
                    <button type="button" class="tm-author-close" id="tm-author-close" aria-label="Close author panel">
                        <svg viewBox="0 0 24 24"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>
                    </button>
                </div>
                <div class="tm-author-profile">
                    <div class="tm-author-profile-top">
                        <div class="tm-author-avatar-big" id="tm-author-avatar">U</div>
                        <div class="tm-author-info-text">
                            <div class="tm-author-name-big" id="tm-author-panel-name">User</div>
                            <div class="tm-author-handle-big" id="tm-author-handle">@username</div>
                        </div>
                    </div>
                    <a href="#" class="tm-author-external-btn" id="tm-author-external-link" target="_blank" rel="noopener noreferrer">
                        <svg class="tm-author-external-icon" viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M19 19H5V5h7V3H5c-1.11 0-2 .9-2 2v14c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2v-7h-2v7zM14 3v2h3.59l-9.83 9.83 1.41 1.41L19 6.41V10h2V3h-7z"/></svg>
                        <span>${escapeHtml(t("viewOnTwitter"))}</span>
                    </a>
                </div>
                <div class="tm-author-batch-row">
                    <label class="bookmark-chk-label">
                        <input type="checkbox" class="bookmark-chk-input" id="tm-author-batch-downloaded-chk" checked>
                        <span class="tm-author-include-label">${escapeHtml(t("includeDownloaded"))}</span>
                    </label>
                    <div class="tm-author-batch-actions">
                        <button type="button" class="bookmark-copy-btn" id="tm-author-select-all-btn">${escapeHtml(t("selectAll"))}</button>
                        <button type="button" class="bookmark-copy-btn is-hidden" id="tm-author-batch-copy-btn">${escapeHtml(t("copyLinks"))}</button>
                        <button type="button" class="bookmark-copy-btn bookmark-copy-btn--secondary is-hidden" id="tm-author-cancel-select-btn">${escapeHtml(t("cancel"))}</button>
                    </div>
                </div>
                <div class="tm-author-videos-grid" id="tm-author-videos-grid"></div>
            </div>
        `;
    }
    init() {
      if (this.bound) return;
      this.bound = true;
      this.panel = this.host.uiLayer.querySelector("#tm-author-panel");
      if (!this.panel) return;
      const stopLeak = (e) => e.stopPropagation();
      ["touchstart", "touchmove", "touchend", "touchcancel", "pointerdown", "wheel", "contextmenu"].forEach((evt) => {
        this.panel.addEventListener(evt, stopLeak, { passive: true });
      });
      this.panel.querySelector("#tm-author-close")?.addEventListener("click", () => {
        this.close();
      });
      this.panel.querySelector("#tm-author-external-link")?.addEventListener("click", (e) => {
        const link = e.currentTarget;
        if (!link) return;
        e.preventDefault();
        e.stopPropagation();
        openExternalTab(link.href);
      });
      let startX = 0;
      let startY = 0;
      this.panel.addEventListener("touchstart", (e) => {
        const te = e;
        startX = te.touches[0].clientX;
        startY = te.touches[0].clientY;
      }, { passive: true });
      this.panel.addEventListener("touchend", (e) => {
        const te = e;
        const deltaX = te.changedTouches[0].clientX - startX;
        const deltaY = te.changedTouches[0].clientY - startY;
        if (deltaX > 60 && Math.abs(deltaY) < 60) {
          this.close();
        }
      }, { passive: true });
      this.bindBatchActions();
    }
    isOpen() {
      return !!this.panel?.classList.contains("active");
    }
    close() {
      this.panel?.classList.remove("active");
    }
    async open() {
      if (!this.panel) return;
      this.panel.classList.add("active");
      this.resetBatchControls();
      this.host.onBeforeOpen?.();
      const list = this.host.getPoolItems();
      if (!list.length) return;
      const item = this.host.getCurrentItem();
      if (!item) return;
      const avatarEl = this.panel.querySelector("#tm-author-avatar");
      const nameEl = this.panel.querySelector("#tm-author-panel-name");
      const handleEl = this.panel.querySelector("#tm-author-handle");
      const externalLinkEl = this.panel.querySelector("#tm-author-external-link");
      const gridEl = this.panel.querySelector("#tm-author-videos-grid");
      const username = item.tweet_account || "unknown";
      const displayName = item.authorDisplayName || username;
      if (avatarEl) {
        const safeAvatar = sanitizeHttpUrl(item.authorAvatar || "");
        const initial = displayName.charAt(0);
        avatarEl.textContent = "";
        if (safeAvatar) {
          const img = document.createElement("img");
          img.className = "tm-author-avatar-img";
          img.src = safeAvatar;
          img.alt = displayName;
          img.referrerPolicy = "no-referrer";
          img.onerror = () => {
            avatarEl.textContent = initial;
          };
          avatarEl.appendChild(img);
        } else {
          avatarEl.textContent = initial;
        }
      }
      if (nameEl) nameEl.textContent = displayName;
      if (handleEl) handleEl.textContent = username !== "unknown" && username !== "loading" ? `@${username}` : "";
      if (externalLinkEl) {
        if (username !== "unknown" && username !== "loading") {
          const safeExternalUrl = sanitizeHttpUrl(`https://x.com/${encodeURIComponent(username)}`);
          externalLinkEl.classList.toggle("is-hidden", !safeExternalUrl);
          externalLinkEl.href = safeExternalUrl || "#";
        } else {
          externalLinkEl.classList.add("is-hidden");
        }
      }
      if (!gridEl) return;
      gridEl.innerHTML = '<div class="tm-comment-loading"><div class="spinner"></div></div>';
      try {
        let videos = [];
        if (username && username !== "unknown" && username !== "loading") {
          const result = await this.host.loadAuthorVideos(username, item.authorId);
          if (result && result.posts && result.posts.length > 0) {
            videos = result.posts;
          }
        }
        if (videos.length === 0 && this.host.loadSimilarVideos) {
          const similar = await this.host.loadSimilarVideos(item);
          if (similar && similar.length > 0) {
            videos = similar;
          }
        }
        if (videos.length === 0) {
          videos = list.slice(0, 15);
        }
        this.currentAuthorVideos = videos;
        if (videos.length === 0) {
          gridEl.innerHTML = `<div class="tm-comment-empty">${escapeHtml(t("noRelatedVideos"))}</div>`;
          return;
        }
        this.renderAuthorGrid(gridEl, videos);
      } catch (err) {
        console.error("Failed to load author videos", err);
        this.currentAuthorVideos = [];
        gridEl.innerHTML = `<div class="tm-comment-empty">${escapeHtml(t("loadError"))}</div>`;
      }
    }
    retranslateUI() {
      const authorTitle = this.host.uiLayer.querySelector(".tm-author-title");
      if (authorTitle) authorTitle.textContent = t("authorProfileTitle");
      const externalLinkSpan = this.host.uiLayer.querySelector("#tm-author-external-link span");
      if (externalLinkSpan) externalLinkSpan.textContent = t("viewOnTwitter");
      const copyBtn = this.host.uiLayer.querySelector("#tm-author-batch-copy-btn");
      if (copyBtn) copyBtn.textContent = t("copyLinks");
      const selectBtn = this.host.uiLayer.querySelector("#tm-author-select-all-btn");
      if (selectBtn) selectBtn.textContent = t("selectAll");
      const cancelBtn = this.host.uiLayer.querySelector("#tm-author-cancel-select-btn");
      if (cancelBtn) cancelBtn.textContent = t("cancel");
      const includeLabel = this.host.uiLayer.querySelector(".tm-author-include-label");
      if (includeLabel) includeLabel.textContent = t("includeDownloaded");
    }
    resetBatchControls() {
      const selectAllBtn = this.host.uiLayer.querySelector("#tm-author-select-all-btn");
      const authorCopyBtn = this.host.uiLayer.querySelector("#tm-author-batch-copy-btn");
      const cancelBtn = this.host.uiLayer.querySelector("#tm-author-cancel-select-btn");
      selectAllBtn?.classList.remove("is-hidden");
      authorCopyBtn?.classList.add("is-hidden");
      cancelBtn?.classList.add("is-hidden");
    }
    renderAuthorGrid(gridEl, videos) {
      const includeDownloadedChk = this.host.uiLayer.querySelector("#tm-author-batch-downloaded-chk");
      const includeDownloaded = includeDownloadedChk ? includeDownloadedChk.checked : true;
      const downloadedSet = new Set(loadGM(STORAGE_KEYS.DOWNLOADED, []));
      const visibleVideos = includeDownloaded ? videos : videos.filter((v) => !downloadedSet.has(String(v.id)));
      if (visibleVideos.length === 0) {
        gridEl.innerHTML = `<div class="tm-comment-empty">${escapeHtml(t("noRelatedVideos"))}</div>`;
        return;
      }
      gridEl.innerHTML = visibleVideos.map((video, idx) => {
        const durationStr = video.duration > 0 ? this.formatDuration(video.duration) : "";
        const isDownloaded = downloadedSet.has(String(video.id));
        const safeThumb = sanitizeHttpUrl(video.thumbnail);
        return `
                <div class="tm-author-video-card" data-id="${escapeHtml(String(video.id ?? ""))}" data-index="${idx}">
                    <img src="${escapeHtml(safeThumb)}" alt="Thumbnail" loading="lazy" referrerpolicy="no-referrer" />
                    ${durationStr ? `<span class="duration">${escapeHtml(durationStr)}</span>` : ""}
                    ${isDownloaded ? `<div class="tm-downloaded-badge">${escapeHtml(t("downloadedBadge"))}</div>` : ""}
                </div>
            `;
      }).join("");
      gridEl.querySelectorAll(".tm-author-video-card").forEach((card) => {
        card.addEventListener("click", (e) => {
          e.stopPropagation();
          const chk = card.querySelector(".tm-author-select-chk");
          if (chk && !chk.classList.contains("is-hidden")) {
            if (e.target !== chk) {
              chk.checked = !chk.checked;
            }
            return;
          }
          const targetId = card.getAttribute("data-id") || "";
          if (!targetId) return;
          this.close();
          const clickedIndex = visibleVideos.findIndex((v) => String(v.id) === targetId);
          this.host.onSelectVideo(visibleVideos, clickedIndex >= 0 ? clickedIndex : 0);
        });
      });
    }
    bindBatchActions() {
      const authorCopyBtn = this.host.uiLayer.querySelector("#tm-author-batch-copy-btn");
      const selectAllBtn = this.host.uiLayer.querySelector("#tm-author-select-all-btn");
      const cancelBtn = this.host.uiLayer.querySelector("#tm-author-cancel-select-btn");
      const includeChk = this.host.uiLayer.querySelector("#tm-author-batch-downloaded-chk");
      includeChk?.addEventListener("change", () => {
        const gridEl = this.host.uiLayer.querySelector("#tm-author-videos-grid");
        if (gridEl && this.currentAuthorVideos.length > 0) {
          this.resetBatchControls();
          this.renderAuthorGrid(gridEl, this.currentAuthorVideos);
        }
      });
      selectAllBtn?.addEventListener("click", (e) => {
        e.stopPropagation();
        const gridEl = this.host.uiLayer.querySelector("#tm-author-videos-grid");
        if (!gridEl) return;
        gridEl.querySelectorAll(".tm-author-video-card").forEach((card) => {
          let chk = card.querySelector(".tm-author-select-chk");
          if (!chk) {
            chk = document.createElement("input");
            chk.type = "checkbox";
            chk.className = "tm-author-select-chk";
            chk.checked = true;
            card.appendChild(chk);
          } else {
            chk.checked = true;
            chk.classList.remove("is-hidden");
          }
        });
        selectAllBtn.classList.add("is-hidden");
        authorCopyBtn?.classList.remove("is-hidden");
        cancelBtn?.classList.remove("is-hidden");
      });
      cancelBtn?.addEventListener("click", (e) => {
        e.stopPropagation();
        const gridEl = this.host.uiLayer.querySelector("#tm-author-videos-grid");
        gridEl?.querySelectorAll(".tm-author-select-chk").forEach((chk) => {
          chk.classList.add("is-hidden");
        });
        selectAllBtn?.classList.remove("is-hidden");
        authorCopyBtn?.classList.add("is-hidden");
        cancelBtn.classList.add("is-hidden");
      });
      authorCopyBtn?.addEventListener("click", async (e) => {
        e.stopPropagation();
        if (!this.currentAuthorVideos.length) return;
        const gridEl = this.host.uiLayer.querySelector("#tm-author-videos-grid");
        if (!gridEl) return;
        const selectedIds =  new Set();
        gridEl.querySelectorAll(".tm-author-video-card").forEach((card) => {
          const chk = card.querySelector(".tm-author-select-chk");
          if (chk && chk.checked) {
            const id = card.getAttribute("data-id");
            if (id) selectedIds.add(id);
          }
        });
        const links = [];
        const copiedIds = [];
        selectedIds.forEach((id) => {
          const video = this.currentAuthorVideos.find((v) => String(v.id) === id);
          if (video) {
            const url = video.originalUrl || video.url || "";
            if (url) links.push(url);
            copiedIds.push(String(video.id));
          }
        });
        if (links.length === 0) return;
        try {
          const copied = await copyToClipboard(links.join("\n"));
          if (!copied) throw new Error("Clipboard copy failed");
          const originalText = authorCopyBtn.textContent;
          authorCopyBtn.textContent = t("copied");
          authorCopyBtn.classList.add("is-copied");
          setTimeout(() => {
            authorCopyBtn.textContent = originalText;
            authorCopyBtn.classList.remove("is-copied");
          }, 1500);
          showConfirmModal(
            t("markDownloadedTitle"),
            tFormat("markDownloadedMessage", { count: links.length }),
            () => {
              const downloaded = new Set(loadGM(STORAGE_KEYS.DOWNLOADED, []));
              copiedIds.forEach((id) => downloaded.add(id));
              saveGM(STORAGE_KEYS.DOWNLOADED, Array.from(downloaded));
              gridEl.querySelectorAll(".tm-author-video-card").forEach((card) => {
                const id = card.getAttribute("data-id") || "";
                if (downloaded.has(id) && !card.querySelector(".tm-downloaded-badge")) {
                  const badge = document.createElement("div");
                  badge.className = "tm-downloaded-badge";
                  badge.textContent = t("downloadedBadge");
                  card.appendChild(badge);
                }
              });
              cancelBtn?.click();
            }
          );
        } catch (err) {
          console.error("Failed to copy blogger links:", err);
        }
      });
    }
    formatDuration(seconds) {
      const h = Math.floor(seconds / 3600);
      const m = Math.floor(seconds % 3600 / 60);
      const s = Math.floor(seconds % 60);
      if (h > 0) {
        return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
      }
      return `${m}:${String(s).padStart(2, "0")}`;
    }
  }
  class ProgressManager {
    constructor() {
      this.cache =  new Map();
      this.STORAGE_KEY = "xflow_play_progress_lru";
      this.MAX_ENTRIES = 200;
      this.TTL_MS = 7 * 24 * 60 * 60 * 1e3;
      this.saveTimer = null;
      this.loadFromStorage();
    }
    static getInstance() {
      if (!ProgressManager.instance) {
        ProgressManager.instance = new ProgressManager();
      }
      return ProgressManager.instance;
    }
    loadFromStorage() {
      const raw = loadJSON(this.STORAGE_KEY, {});
      const now = Date.now();
      for (const [id, item] of Object.entries(raw)) {
        const pItem = item;
        if (now - pItem.updatedAt < this.TTL_MS) {
          this.cache.set(id, pItem);
        }
      }
    }
    saveToStorage() {
      const obj = {};
      for (const [id, item] of this.cache.entries()) {
        obj[id] = item;
      }
      saveJSON(this.STORAGE_KEY, obj);
    }
    saveProgress(videoId, time, duration, immediate = false) {
      if (!videoId || time <= 0 || !duration) return;
      if (duration - time < 2) {
        this.clearProgress(videoId);
        return;
      }
      if (!this.cache.has(videoId) && this.cache.size >= this.MAX_ENTRIES) {
        let oldestId = null;
        let oldestTime = Infinity;
        for (const [id, item] of this.cache.entries()) {
          if (item.updatedAt < oldestTime) {
            oldestTime = item.updatedAt;
            oldestId = id;
          }
        }
        if (oldestId) {
          this.cache.delete(oldestId);
        }
      }
      this.cache.set(videoId, {
        time,
        duration,
        updatedAt: Date.now()
      });
      if (immediate) {
        if (this.saveTimer) {
          clearTimeout(this.saveTimer);
          this.saveTimer = null;
        }
        this.saveToStorage();
      } else {
        if (!this.saveTimer) {
          this.saveTimer = setTimeout(() => {
            this.saveToStorage();
            this.saveTimer = null;
          }, 2e3);
        }
      }
    }
    getProgress(videoId) {
      const item = this.cache.get(videoId);
      if (!item) return 0;
      item.updatedAt = Date.now();
      this.saveToStorage();
      return item.time;
    }
    getProgressItem(videoId) {
      const item = this.cache.get(videoId);
      if (!item) return void 0;
      item.updatedAt = Date.now();
      this.saveToStorage();
      return item;
    }
    clearProgress(videoId) {
      if (this.cache.delete(videoId)) {
        this.saveToStorage();
      }
    }
  }
  const AUDIBLE_LEASE_MS = 5 * 6e4;
  const DEFAULT_LEASE = {
    lastUnmutedTime: 0,
    lastExplicitMuteTime: 0
  };
  function checkShouldDefaultMute(input) {
    const now = input.now ?? Date.now();
    const leaseDurationMs = input.leaseDurationMs ?? AUDIBLE_LEASE_MS;
    const remoteUnmuted = Number(input.lease?.lastUnmutedTime || 0);
    const remoteExplicitMute = Number(input.lease?.lastExplicitMuteTime || 0);
    const localAudible = Number(input.localAudibleTime || 0);
    const latestAudible = Math.max(remoteUnmuted, localAudible);
    if (latestAudible <= 0) return true;
    if (remoteExplicitMute > latestAudible) return true;
    if (now - latestAudible > leaseDurationMs) return true;
    return false;
  }
  class VolumeLeaseController {
    constructor() {
      this.localAudibleTime = 0;
      this.listenersAttached = false;
    }
    readLease() {
      const raw = loadGM(STORAGE_KEYS.VOLUME_LEASE, DEFAULT_LEASE);
      return {
        lastUnmutedTime: Number(raw?.lastUnmutedTime || 0),
        lastExplicitMuteTime: Number(raw?.lastExplicitMuteTime || 0)
      };
    }
    getLocalAudibleTime() {
      return this.localAudibleTime;
    }
    recordAudible(now = Date.now()) {
      const prev = this.readLease();
      this.localAudibleTime = now;
      const next = {
        lastUnmutedTime: Math.max(prev.lastUnmutedTime, now),
        lastExplicitMuteTime: prev.lastExplicitMuteTime
      };
      saveGM(STORAGE_KEYS.VOLUME_LEASE, next);
      return next;
    }
    recordExplicitMute(now = Date.now()) {
      const prev = this.readLease();
      this.localAudibleTime = 0;
      const next = {
        lastUnmutedTime: prev.lastUnmutedTime,
        lastExplicitMuteTime: Math.max(prev.lastExplicitMuteTime, now)
      };
      saveGM(STORAGE_KEYS.VOLUME_LEASE, next);
      return next;
    }
    recordBackgroundLeave(isCurrentlyAudible, now = Date.now()) {
      if (isCurrentlyAudible) {
        this.recordAudible(now);
      } else {
        this.localAudibleTime = 0;
      }
    }
    shouldDefaultMute(now = Date.now()) {
      return checkShouldDefaultMute({
        lease: this.readLease(),
        localAudibleTime: this.localAudibleTime,
        now
      });
    }
    attachLifecycleListeners(hooks) {
      if (this.listenersAttached) return;
      this.listenersAttached = true;
      if (typeof document !== "undefined") {
        document.addEventListener("visibilitychange", () => {
          if (document.visibilityState === "hidden") {
            this.recordBackgroundLeave(hooks.isOpen() && hooks.isActivelyPlayingAudible());
            return;
          }
          if (document.visibilityState === "visible") {
            if (hooks.isOpen() && !hooks.isActivelyPlayingAudible() && this.shouldDefaultMute()) {
              hooks.applyDefaultMute();
            }
          }
        });
      }
      if (typeof window !== "undefined") {
        window.addEventListener("pagehide", () => {
          this.recordBackgroundLeave(hooks.isOpen() && hooks.isActivelyPlayingAudible());
        });
      }
    }
  }
  function perfMark(name) {
    try {
      if (typeof performance !== "undefined" && typeof performance.mark === "function") {
        performance.mark(name);
      }
    } catch {
    }
  }
  function perfMeasure(name, startMark, endMark) {
    try {
      if (typeof performance !== "undefined" && typeof performance.measure === "function") {
        const entry = endMark ? performance.measure(name, startMark, endMark) : performance.measure(name, startMark);
        return typeof entry?.duration === "number" ? entry.duration : null;
      }
    } catch {
    }
    return null;
  }
  class TikTokMode {
    constructor(pool) {
      this.isOpen = false;
      this.volumeLease = new VolumeLeaseController();
      this.currentIndex = 0;
      this.bookmarksList = [];
      this.preloadTimer = null;
      this.activeRecoveryTimer = null;
      this.nodeLoadSeq = 0;
      this.onCloseCallback = null;
      this.onLibraryClickCallback = null;
      this.tagsEl = null;
      this.pendingStartTime = 0;
      this.hasBackup = false;
      this.backupCustomPool = null;
      this.backupIndex = 0;
      this.pool = pool;
      this.vl = new VirtualList();
      this.loop = !!loadJSON(STORAGE_KEYS.LOOP, false);
      this.bookmarksList = loadGM(STORAGE_KEYS.BOOKMARKS_V2, []);
      this.bookmarks = new Set(this.bookmarksList.map((b) => b.id));
      subscribeStorage(STORAGE_KEYS.BOOKMARKS_V2, (newList) => {
        if (Array.isArray(newList)) {
          this.bookmarksList = newList;
          this.bookmarks = new Set(newList.map((b) => b.id));
          this.updateActionButtons();
        }
      });
      this.modal = document.createElement("div");
      this.modal.id = "tm-tiktok-modal";
      this.modal.style.display = "none";
      this.modal.appendChild(this.vl.container);
      this.uiLayer = document.createElement("div");
      this.uiLayer.className = "tm-ui-layer";
      this.uiLayer.innerHTML = this.buildUiTemplate();
      this.modal.appendChild(this.uiLayer);
      this.titleText = this.uiLayer.querySelector("#tm-title");
      this.authorText = this.uiLayer.querySelector("#tm-author-name");
      this.tagsEl = this.uiLayer.querySelector("#tm-tags");
      this.controls = new PlaybackControls({
        modal: this.modal,
        uiLayer: this.uiLayer,
        isModalOpen: () => this.isOpen,
        getCurrentVideo: () => this.getCurrentVideo(),
        getVideoNodes: () => this.vl.getNodes(),
        onNavigate: (delta) => this.navigate(delta),
        onClose: () => this.closeModal(),
        onOpenAuthorPanel: () => {
          void this.authorPanel.open();
        },
        onTogglePlay: () => this.togglePlayCurrent(),
        onUpdateSwipeTransform: (deltaY) => this.vl.updateTransforms(this.currentIndex, deltaY),
        onSetSwipeTransition: (enable) => this.vl.setTransition(enable),
        onAudioStateChange: (action) => {
          if (action === "unmute") this.volumeLease.recordAudible();
          else this.volumeLease.recordExplicitMute();
        }
      });
      this.commentDrawer = new CommentDrawer({
        uiLayer: this.uiLayer,
        getCurrentItem: () => this.pool.getDataPool()[this.currentIndex] ?? null,
        fetchComments: (item) => this.pool.fetchComments(item),
        postComment: (item, message) => this.pool.postComment(item, message),
        onBeforeOpen: () => this.authorPanel.close()
      });
      this.authorPanel = new AuthorPanel({
        uiLayer: this.uiLayer,
        getPoolItems: () => this.pool.getDataPool(),
        getCurrentItem: () => this.pool.getDataPool()[this.currentIndex] ?? null,
        loadAuthorVideos: (username, authorId) => this.pool.fetchAuthorVideos(username, void 0, authorId),
        loadSimilarVideos: (item) => this.pool.fetchSimilarVideos(item),
        onBeforeOpen: () => this.commentDrawer.close(),
        onSelectVideo: (videos, clickedIndex) => {
          if (!this.hasBackup) {
            this.backupCustomPool = this.pool.getCustomDataPool();
            this.backupIndex = this.currentIndex;
            this.hasBackup = true;
          }
          this.uiLayer.querySelector("#tm-back-playlist-btn")?.classList.remove("is-hidden");
          this.pool.setCustomDataPool(videos);
          this.openModal(clickedIndex);
        }
      });
      this.pool.onDataAdded(() => {
        if (this.isOpen) this.updateCountUI();
      });
    }
    ensureInDom() {
      const root = document.getElementById("xflow-app-root") || document.body;
      if (!root) return;
      if (!root.contains(this.modal)) root.appendChild(this.modal);
    }
    init() {
      this.ensureInDom();
      this.controls.init();
      this.commentDrawer.init();
      this.authorPanel.init();
      this.bindActionButtons();
      this.bindVolumeLease();
    }
    openModal(index, startTime) {
      perfMark("xf:modal-open");
      this.ensureInDom();
      this.isOpen = true;
      this.modal.style.display = "block";
      setTimeout(() => {
        if (this.isOpen) this.modal.classList.add("active");
      }, 20);
      if (this.volumeLease.shouldDefaultMute()) {
        this.controls.setMuted(true, false);
      }
      this.currentIndex = index;
      this.pendingStartTime = startTime || 0;
      this.controls.resetProgress();
      this.vl.setTransition(false);
      this.vl.updateTransforms(this.currentIndex, 0);
      this.pool.stopPrefetching();
      void this.loadNode(this.currentIndex);
      this.playCurrent();
      this.scheduleNeighborLoad(this.currentIndex - 1, this.currentIndex + 1);
      perfMeasure("xf:modal-open-ready", "xf:modal-open");
    }
    closeModal() {
      this.clearPreloadTimer();
      this.clearRecoveryTimer();
      this.controls.clearTimers();
      this.commentDrawer.close();
      this.authorPanel.close();
      if (document.pictureInPictureElement) document.exitPictureInPicture().catch(() => {
      });
      this.isOpen = false;
      this.modal.classList.remove("active");
      setTimeout(() => {
        if (!this.isOpen) {
          this.modal.style.display = "none";
          this.unloadAllVideos();
        }
      }, 200);
      this.pauseAll();
      this.pool.stopPrefetching();
      this.backupCustomPool = null;
      this.backupIndex = 0;
      this.hasBackup = false;
      this.uiLayer.querySelector("#tm-back-playlist-btn")?.classList.add("is-hidden");
      this.onCloseCallback?.();
    }
    onClose(cb) {
      this.onCloseCallback = cb;
    }
    onLibraryClick(cb) {
      this.onLibraryClickCallback = cb;
    }
    retranslateUI() {
      if (!this.uiLayer) return;
      this.commentDrawer.retranslateUI();
      this.authorPanel.retranslateUI();
      this.vl.retranslateUI();
      [
        ["#tm-back-playlist-btn", "backPlaylist"],
        ["#tm-speed-tip", "speedTip"],
        ["#tm-bookmark-btn .txt", "actionBookmark"],
        ["#tm-author-btn .txt", "actionProfile"],
        ["#tm-download-btn .txt", "actionDownload"],
        ["#tm-library-btn .txt", "myBookmarks"]
      ].forEach(([sel, key]) => {
        const el = this.uiLayer.querySelector(sel);
        if (el) el.textContent = t(key);
      });
    }
    buildUiTemplate() {
      return `
            <div class="tm-topbar">
                <div class="tm-pill" id="tm-count" aria-live="polite">1 / 1</div>
                <div class="tm-top-actions">
                    <button type="button" class="tm-btn tm-back-playlist-btn is-hidden" id="tm-back-playlist-btn" aria-label="Back to previous playlist" tabindex="0">${escapeHtml(t("backPlaylist"))}</button>
                    <button type="button" class="tm-btn tm-speed-btn" id="tm-speed-btn" aria-label="Playback speed" tabindex="0"><span id="tm-speed-label">1\xD7</span></button>
                    <button type="button" class="tm-btn is-hidden" id="tm-pip-btn" aria-label="Picture in picture" tabindex="0"><svg viewBox="0 0 24 24"><path d="M19 7h-8v6h8V7zm2-4H3c-1.1 0-2 .9-2 2v14c0 1.1.9 1.98 2 1.98h18c1.1 0 2-.88 2-1.98V5c0-1.1-.9-2-2-2zm0 16.01H3V4.99h18v14.02z"/></svg></button>
                    <button type="button" class="tm-btn" id="tm-close-btn" aria-label="Close" tabindex="0"><svg viewBox="0 0 24 24"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg></button>
                </div>
            </div>
            <div class="tm-speed-panel" id="tm-speed-panel">${[0.5, 0.75, 1, 1.25, 1.5, 2].map(
        (r) => `<button type="button" class="tm-speed-option${r === 1 ? " active" : ""}" data-rate="${r}">${r}\xD7</button>`
      ).join("")}</div>
            <div class="tm-center-icon" id="tm-center-icon"><svg id="tm-center-svg" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg></div>
            <div class="tm-info"><div class="tm-author-name" id="tm-author-name"></div><h2 class="tm-title" id="tm-title"></h2><div class="tm-tags is-hidden" id="tm-tags"></div></div>
            <div class="tm-volume-wrap" id="tm-volume-wrap">
                <button type="button" class="tm-vol-btn" id="tm-vol-btn" aria-label="Toggle mute"><svg id="tm-vol-icon" viewBox="0 0 24 24" width="18" height="18" fill="none"><path d="M11 5L6 9H2V15H6L11 19V5Z" fill="currentColor" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M15.54 8.46C16.4774 9.39764 17.004 10.6692 17.004 11.995C17.004 13.3208 16.4774 14.5924 15.54 15.53" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M18.54 5.46C20.4246 7.34535 21.4681 9.90302 21.4681 12.575C21.4681 15.247 20.4246 17.8047 18.54 19.69" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
                <div class="tm-vol-slider-wrap"><div class="tm-vol-fill" id="tm-vol-fill"></div></div>
            </div>
            <div class="tm-progress-wrap" id="tm-progress-wrap" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" tabindex="0">
                <div class="tm-progress"><div class="tm-progress-fill" id="tm-progress-fill"></div></div>
                <div class="tm-time" id="tm-time">0:00 / 0:00</div>
            </div>
            <div class="tm-actions" id="tm-actions" role="group" aria-label="Video actions">
                <button type="button" class="tm-action author" id="tm-author-btn" aria-label="Author" tabindex="0"><div class="icon"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/></svg></div><span class="txt">${escapeHtml(t("actionProfile"))}</span></button>
                <button type="button" class="tm-action comment${this.pool.getCapabilities().comments ? "" : " is-hidden"}" id="tm-comment-btn" aria-label="Comments" tabindex="0"><div class="icon"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M21.99 4c0-1.1-.89-2-1.99-2H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h14l4 4-.01-18zM18 14H6v-2h12v2zm0-3H6V9h12v2zm0-3H6V6h12v2z"/></svg></div><span class="txt" id="tm-comment-count">${escapeHtml(t("commentsTitle"))}</span></button>
                <button type="button" class="tm-action bookmark" id="tm-bookmark-btn" aria-label="Bookmark" tabindex="0"><div class="icon"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M17 3H7c-1.1 0-2 .9-2 2v16l7-3 7 3V5c0-1.1-.9-2-2-2z"/></svg></div><span class="txt">${escapeHtml(t("actionBookmark"))}</span></button>
                <button type="button" class="tm-action download" id="tm-download-btn" aria-label="Download" tabindex="0"><div class="icon"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z"/></svg></div><span class="txt">${escapeHtml(t("actionDownload"))}</span></button>
                <button type="button" class="tm-action library" id="tm-library-btn" aria-label="My Library" tabindex="0"><div class="icon"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4 6H2v14c0 1.1.9 2 2 2h14v-2H4V6zm16-4H8c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm0 14H8V4h12v12z"/></svg></div><span class="txt">${escapeHtml(t("myBookmarks"))}</span></button>
            </div>
            <div class="tm-speed-tip" id="tm-speed-tip">${escapeHtml(t("speedTip"))}</div>
            <div class="tm-swipe-mask" id="tm-swipe-mask"></div>
            ${CommentDrawer.getTemplate()}
            ${AuthorPanel.getTemplate()}
        `;
    }
    bindActionButtons() {
      const bookmarkBtn = this.uiLayer.querySelector("#tm-bookmark-btn");
      bookmarkBtn?.addEventListener("click", (e) => {
        e.stopPropagation();
        const list = this.pool.getDataPool();
        if (!list.length) return;
        const item = list[this.currentIndex];
        const id = String(item.id);
        if (this.bookmarks.has(id)) {
          this.bookmarks.delete(id);
          this.bookmarksList = this.bookmarksList.filter((b) => b.id !== id);
          bookmarkBtn.classList.remove("active");
        } else {
          this.bookmarks.add(id);
          const currentSiteKey = item.siteKey || this.pool.getSiteKey();
          this.bookmarksList.push({
            bookmarkTime: Date.now(),
            authorId: item.tweet_account || "",
            videoUrl: item.originalUrl || item.url || "",
            tweetTitle: item.title || "",
            currentRankingSite: currentSiteKey,
            id,
            url_cd: item.url_cd || "",
            thumbnail: item.thumbnail || "",
            duration: item.duration || 0,
            url: item.url || "",
            pv: item.pv || 0
          });
          bookmarkBtn.classList.add("active");
        }
        saveGM(STORAGE_KEYS.BOOKMARKS_V2, this.bookmarksList);
      });
      this.uiLayer.querySelector("#tm-library-btn")?.addEventListener("click", (e) => {
        e.stopPropagation();
        this.closeModal();
        this.onLibraryClickCallback?.();
      });
      this.uiLayer.querySelector("#tm-back-playlist-btn")?.addEventListener("click", (e) => {
        e.stopPropagation();
        this.restorePlaylist();
      });
      this.uiLayer.querySelector("#tm-download-btn")?.addEventListener("click", (e) => {
        e.stopPropagation();
        const list = this.pool.getDataPool();
        if (!list.length) return;
        const item = list[this.currentIndex];
        const safeUrl = sanitizeHttpUrl(item.url);
        if (safeUrl && openExternalTab(safeUrl)) {
          const id = String(item.id);
          const downloaded = new Set(loadGM(STORAGE_KEYS.DOWNLOADED, []));
          downloaded.add(id);
          saveGM(STORAGE_KEYS.DOWNLOADED, Array.from(downloaded));
        }
      });
    }
    navigate(delta) {
      perfMark("xf:switch-start");
      this.clearPreloadTimer();
      this.clearRecoveryTimer();
      this.pool.stopPrefetching();
      const list = this.pool.getDataPool();
      if (!list.length) return;
      this.pauseAll();
      this.controls.resetProgress();
      let nextIndex = this.currentIndex + delta;
      if (nextIndex < 0) {
        nextIndex = list.length - 1;
      } else if (nextIndex >= list.length) {
        if (this.pool.hasMoreData()) {
          if (!this.pool.getIsLoading()) void this.pool.fetchNextPage();
          return;
        }
        nextIndex = 0;
      }
      this.currentIndex = nextIndex;
      this.vl.setTransition(true);
      this.vl.updateTransforms(this.currentIndex, 0);
      void this.loadNode(this.currentIndex);
      perfMeasure("xf:switch-duration", "xf:switch-start");
      this.scheduleNeighborLoad(this.currentIndex + delta, this.currentIndex - delta);
      setTimeout(() => {
        if (this.isOpen) this.playCurrent();
      }, 350);
      if (this.currentIndex >= list.length - 5) void this.pool.fetchNextPage();
    }
    clearPreloadTimer() {
      if (this.preloadTimer) {
        clearTimeout(this.preloadTimer);
        this.preloadTimer = null;
      }
    }
    clearRecoveryTimer() {
      if (this.activeRecoveryTimer) {
        clearTimeout(this.activeRecoveryTimer);
        this.activeRecoveryTimer = null;
      }
    }
    scheduleNeighborLoad(firstIdx, secondIdx) {
      this.clearPreloadTimer();
      this.preloadTimer = setTimeout(() => {
        if (!this.isOpen) return;
        void this.loadNode(firstIdx);
        void this.loadNode(secondIdx);
        void this.pool.startPrefetching(this.currentIndex, 3, 1200);
        this.schedulePreload();
      }, 1500);
    }
    restorePlaylist() {
      if (!this.hasBackup) return;
      if (this.backupCustomPool) this.pool.setCustomDataPool(this.backupCustomPool);
      const idx = this.backupIndex;
      this.backupCustomPool = null;
      this.backupIndex = 0;
      this.hasBackup = false;
      this.uiLayer.querySelector("#tm-back-playlist-btn")?.classList.add("is-hidden");
      this.openModal(idx);
    }
    async loadNode(logicalIndex, forceReload = false) {
      const list = this.pool.getDataPool();
      if (logicalIndex < 0 || logicalIndex >= list.length) return;
      const item = list[logicalIndex];
      const node = this.vl.getNode(logicalIndex);
      const video = node.querySelector(".tm-video");
      const thumb = node.querySelector(".tm-thumb");
      const errorOverlay = node.querySelector(".tm-error-overlay");
      const idxStr = logicalIndex.toString();
      const isSameNode = video.getAttribute("data-index") === idxStr;
      const needsReset = !isSameNode || forceReload || Boolean(errorOverlay && !errorOverlay.classList.contains("hidden")) || Boolean(video.error);
      const loadSeq = needsReset ? ++this.nodeLoadSeq : Number(video.dataset.loadSeq || 0);
      if (needsReset) {
        video.dataset.loadSeq = String(loadSeq);
      }
      const isStale = () => video.getAttribute("data-index") !== idxStr || video.dataset.loadSeq !== String(loadSeq);
      const showError = () => {
        if (isStale()) return;
        thumb.classList.add("hidden");
        video.style.opacity = "0";
        errorOverlay?.classList.remove("hidden");
      };
      if (needsReset) {
        video.pause();
        video.removeAttribute("src");
        try {
          video.load();
        } catch {
        }
        video.setAttribute("data-index", idxStr);
        video.loop = this.loop;
        video.preload = logicalIndex === this.currentIndex ? "auto" : "metadata";
        const safeThumb = sanitizeHttpUrl(item.thumbnail);
        thumb.src = safeThumb;
        node.style.backgroundImage = safeThumb ? `url("${sanitizeCssUrl(safeThumb)}")` : "none";
        node.style.backgroundSize = "cover";
        node.style.backgroundPosition = "center";
        thumb.classList.remove("hidden");
        video.style.opacity = "0";
        errorOverlay?.classList.add("hidden");
        const showVideo = () => {
          if (isStale()) return;
          thumb.classList.add("hidden");
          video.style.opacity = "1";
          errorOverlay?.classList.add("hidden");
        };
        let recoveryAttempted = false;
        video.oncanplay = showVideo;
        video.onplaying = showVideo;
        video.onloadedmetadata = showVideo;
        video.onerror = () => {
          if (isStale()) return;
          if (logicalIndex !== this.currentIndex) {
            thumb.classList.remove("hidden");
            video.style.opacity = "0";
            errorOverlay?.classList.add("hidden");
            return;
          }
          if (recoveryAttempted) {
            showError();
            return;
          }
          recoveryAttempted = true;
          const variantAlt = Array.isArray(item.variants) ? item.variants.map((v) => sanitizeHttpUrl(v.url)).find((u) => Boolean(u) && u !== video.src) : "";
          const rawPreview = item.previewUrl || "";
          const isVideoPreview = Boolean(rawPreview) && !/\.(?:jpe?g|png|webp|gif|avif)(?:$|\?)/i.test(rawPreview);
          const previewAlt = isVideoPreview ? sanitizeHttpUrl(rawPreview) : "";
          const altUrl = variantAlt || (previewAlt && previewAlt !== video.src ? previewAlt : "");
          if (altUrl) {
            video.src = altUrl;
            video.play().catch(() => {
            });
            return;
          }
          this.clearRecoveryTimer();
          if (this.pool.supportsLazyDetails()) {
            this.activeRecoveryTimer = setTimeout(() => {
              this.activeRecoveryTimer = null;
              if (!this.isOpen || this.currentIndex !== logicalIndex || isStale()) return;
              void this.pool.loadDetails(item, { force: true }).then((refreshed) => {
                if (!this.isOpen || this.currentIndex !== logicalIndex || isStale()) return;
                const nextUrl = sanitizeHttpUrl(refreshed.url);
                if (!nextUrl) {
                  showError();
                  return;
                }
                video.src = nextUrl;
                video.load();
                video.play().catch(() => {
                });
              }).catch(() => {
                if (!isStale()) showError();
              });
            }, 500);
            return;
          }
          this.activeRecoveryTimer = setTimeout(() => {
            this.activeRecoveryTimer = null;
            if (!this.isOpen || this.currentIndex !== logicalIndex || isStale()) return;
            video.load();
            video.play().catch(() => {
            });
          }, 500);
        };
      }
      const loadPromise = this.pool.loadDetails(item, { force: forceReload });
      let resolvedItem = item;
      try {
        resolvedItem = await loadPromise;
      } catch {
        if (isStale()) return;
        if (logicalIndex === this.currentIndex) {
          showError();
          this.playCurrent();
        }
        return;
      }
      if (isStale()) return;
      const safeVideoUrl = sanitizeHttpUrl(resolvedItem.url);
      if (!safeVideoUrl) {
        if (logicalIndex === this.currentIndex) {
          showError();
          this.playCurrent();
        }
        return;
      }
      if (video.src !== safeVideoUrl || forceReload) video.src = safeVideoUrl;
      if (logicalIndex === this.currentIndex) {
        this.playCurrent();
        this.scheduleNeighborLoad(this.currentIndex - 1, this.currentIndex + 1);
      }
    }
    pauseAll() {
      const list = this.pool.getDataPool();
      if (list.length && this.currentIndex >= 0 && this.currentIndex < list.length) {
        const currentItem = list[this.currentIndex];
        const currentVideo = this.getCurrentVideo();
        if (currentVideo && currentVideo.duration && !currentVideo.paused) {
          ProgressManager.getInstance().saveProgress(String(currentItem.id), currentVideo.currentTime, currentVideo.duration, true);
        }
      }
      this.vl.getNodes().forEach((n) => n.querySelector(".tm-video")?.pause());
    }
    unloadAllVideos() {
      this.vl.getNodes().forEach((n) => {
        const v = n.querySelector(".tm-video");
        if (v) {
          v.pause();
          v.removeAttribute("src");
          try {
            v.load();
          } catch {
          }
          v.removeAttribute("data-index");
        }
        n.querySelector(".tm-thumb")?.classList.add("hidden");
        n.style.backgroundImage = "none";
      });
    }
    updateActionButtons() {
      const item = this.pool.getDataPool()[this.currentIndex];
      const bookmarkBtn = this.uiLayer?.querySelector("#tm-bookmark-btn");
      if (bookmarkBtn && item) bookmarkBtn.classList.toggle("active", this.bookmarks.has(String(item.id)));
      const commentBtn = this.uiLayer?.querySelector("#tm-comment-btn");
      if (commentBtn) commentBtn.classList.toggle("is-hidden", !this.pool.getCapabilities().comments);
    }
    playCurrent() {
      const list = this.pool.getDataPool();
      if (!list.length) return;
      const item = list[this.currentIndex];
      const videoId = String(item.id);
      const cleanName = this.getCleanBloggerName(item.authorDisplayName || (item.tweet_account !== "loading" ? item.tweet_account : "") || "");
      if (this.authorText) this.authorText.textContent = cleanName;
      const hasRealTitle = Boolean(item.title && item.title !== "Loading...");
      const resolvedTitle = hasRealTitle ? item.title : item.isDetailsLoaded ? "" : t("loadingText");
      this.titleText.textContent = resolvedTitle;
      this.titleText.style.display = resolvedTitle ? "" : "none";
      if (this.tagsEl) {
        const tags = Array.isArray(item.tags) ? item.tags.filter(Boolean).slice(0, 3) : [];
        if (tags.length > 0) {
          this.tagsEl.innerHTML = tags.map((tag) => `<span class="tm-tag-pill">#${escapeHtml(tag)}</span>`).join("");
          this.tagsEl.classList.remove("is-hidden");
        } else {
          this.tagsEl.innerHTML = "";
          this.tagsEl.classList.add("is-hidden");
        }
      }
      this.updateCountUI();
      this.updateActionButtons();
      this.commentDrawer.updateCountBadge(item);
      const video = this.getCurrentVideo();
      this.controls.applyAudioStateToVideo(video);
      const savedItem = ProgressManager.getInstance().getProgressItem(videoId);
      const startTime = this.pendingStartTime || (savedItem ? savedItem.time : 0) || 0;
      if (startTime > 0) {
        const duration = video.duration || item.duration || (savedItem ? savedItem.duration : 0) || 0;
        this.controls.updateProgressDisplay(startTime, duration);
      }
      if (startTime > 0 && item.url && video.src === sanitizeHttpUrl(item.url)) {
        this.pendingStartTime = 0;
        if (video.readyState >= 1) video.currentTime = startTime;
        else video.addEventListener("loadedmetadata", () => {
          video.currentTime = startTime;
        }, { once: true });
      }
      if (video.getAttribute("src")) {
        video.play().catch((e) => console.log("Autoplay prevented", e));
      }
      const authorBtn = this.uiLayer.querySelector("#tm-author-btn");
      if (authorBtn) {
        authorBtn.classList.remove("is-hidden");
        const btnText = authorBtn.querySelector(".txt");
        if (btnText) btnText.textContent = cleanName || t("authorFallback");
        authorBtn.onclick = (e) => {
          e.stopPropagation();
          void this.authorPanel.open();
        };
      }
      video.onleavepictureinpicture = () => {
        if (video.getAttribute("data-index") !== this.currentIndex.toString()) return;
        if (this.isOpen && !video.paused) video.play().catch(() => {
        });
      };
      this.controls.clearHighlightMarkers();
      video.ontimeupdate = () => {
        if (video.getAttribute("data-index") !== this.currentIndex.toString() || !video.duration) return;
        this.controls.updateProgressDisplay(video.currentTime, video.duration);
        ProgressManager.getInstance().saveProgress(videoId, video.currentTime, video.duration, false);
      };
      video.onended = () => {
        if (video.getAttribute("data-index") !== this.currentIndex.toString()) return;
        if (!this.loop) this.navigate(1);
      };
    }
    schedulePreload() {
      this.clearPreloadTimer();
      const list = this.pool.getDataPool();
      if (!list.length) return;
      const checkAndPreload = () => {
        const video = this.getCurrentVideo();
        if (!video) return;
        let bufferedAhead = 0;
        const time = video.currentTime;
        for (let i = 0; i < video.buffered.length; i++) {
          const start = video.buffered.start(i);
          const end = video.buffered.end(i);
          if (time >= start && time <= end) {
            bufferedAhead = end - time;
            break;
          }
        }
        if (video.readyState >= 3 || bufferedAhead >= 6 || video.ended) {
          const nextIdx = this.currentIndex + 1;
          if (nextIdx < list.length) void this.preloadNode(nextIdx);
        } else {
          this.preloadTimer = setTimeout(checkAndPreload, 1500);
        }
      };
      this.preloadTimer = setTimeout(checkAndPreload, 2e3);
    }
    async preloadNode(logicalIndex) {
      const list = this.pool.getDataPool();
      if (logicalIndex < 0 || logicalIndex >= list.length) return;
      const video = this.vl.getNode(logicalIndex).querySelector(".tm-video");
      const resolvedItem = await this.pool.loadDetails(list[logicalIndex]);
      if (video.getAttribute("data-index") === logicalIndex.toString() && logicalIndex !== this.currentIndex) {
        video.preload = "auto";
        const safeVideoUrl = sanitizeHttpUrl(resolvedItem.url);
        if (safeVideoUrl && video.src !== safeVideoUrl) video.src = safeVideoUrl;
      }
    }
    getCurrentVideo() {
      return this.vl.getNode(this.currentIndex).querySelector(".tm-video");
    }
    togglePlayCurrent() {
      const node = this.vl.getNode(this.currentIndex);
      const errorOverlay = node.querySelector(".tm-error-overlay");
      if (errorOverlay && !errorOverlay.classList.contains("hidden")) {
        void this.loadNode(this.currentIndex, true);
        return;
      }
      const video = this.getCurrentVideo();
      if (video.paused) {
        video.play().catch((e) => console.log("Play prevented", e));
        this.controls.showCenterPlayPauseIcon(false);
      } else {
        video.pause();
        this.controls.showCenterPlayPauseIcon(true);
      }
    }
    updateCountUI() {
      const list = this.pool.getDataPool();
      const countSpan = this.uiLayer.querySelector("#tm-count");
      if (countSpan) countSpan.textContent = `${this.currentIndex + 1} / ${list.length}${this.pool.hasMoreData() ? "+" : ""}`;
    }
    getCleanBloggerName(name) {
      return name ? name.replace(/的视频(空间)?$/g, "").trim() : "";
    }
    bindVolumeLease() {
      this.volumeLease.attachLifecycleListeners({
        isOpen: () => this.isOpen,
        isActivelyPlayingAudible: () => !this.controls.getIsMuted() && !this.getCurrentVideo().paused,
        applyDefaultMute: () => this.controls.setMuted(true, false)
      });
      const syncAudible = () => {
        if (this.isOpen && !this.controls.getIsMuted()) this.volumeLease.recordAudible();
      };
      this.vl.getNodes().forEach((n) => {
        const v = n.querySelector(".tm-video");
        v?.addEventListener("play", syncAudible);
        v?.addEventListener("pause", syncAudible);
      });
    }
  }
  class CardPreview {
    constructor() {
      this.hoverVideo = null;
      this.hoverCard = null;
    }
    clearActiveHoverVideo() {
      if (this.hoverVideo) {
        this.hoverVideo.pause();
        this.hoverVideo.removeAttribute("src");
        this.hoverVideo.load();
        this.hoverVideo.remove();
        this.hoverVideo = null;
      }
      if (this.hoverCard) {
        this.hoverCard.classList.remove("hover-playing", "auto-playing-no1", "video-playing");
        this.hoverCard = null;
      }
    }
    async playNo1AutoVideo(item, loadDetails) {
      const grid = document.getElementById("grid-container");
      if (!grid) return;
      this.clearActiveHoverVideo();
      const card = grid.querySelector('.media-card[data-index="0"]');
      if (!card || !item) return;
      await this.attachPreviewVideo(card, item, loadDetails, ["hover-playing", "auto-playing-no1"], "card-hover-video no1-auto-video");
    }
    bindGridEvents(gridContainer, host) {
      gridContainer.addEventListener("click", (e) => {
        const card = e.target.closest(".media-card");
        if (!card) return;
        const chk = card.querySelector(".bookmark-select-chk");
        if (chk && !chk.classList.contains("is-hidden")) {
          if (e.target !== chk) {
            chk.checked = !chk.checked;
          }
          return;
        }
        const indexAttr = card.getAttribute("data-index");
        if (!indexAttr) return;
        const index = parseInt(indexAttr, 10);
        let startTime = 0;
        if (index === 0 && this.hoverCard === card && this.hoverVideo) {
          startTime = this.hoverVideo.currentTime;
        }
        this.clearActiveHoverVideo();
        host.onOpenPlayer(index, startTime);
      });
      gridContainer.addEventListener("mouseenter", async (e) => {
        const card = e.target.closest(".media-card");
        if (!card || card === this.hoverCard) return;
        this.clearActiveHoverVideo();
        const indexAttr = card.getAttribute("data-index");
        if (!indexAttr) return;
        const item = host.getItem(parseInt(indexAttr, 10));
        if (!item) return;
        await this.attachPreviewVideo(card, item, host.loadDetails, ["hover-playing"], "card-hover-video");
      }, true);
      gridContainer.addEventListener("mouseleave", (e) => {
        const card = e.target.closest(".media-card");
        if (card && card === this.hoverCard) this.clearActiveHoverVideo();
      }, true);
      let touchTimer = null;
      let touchStartY = 0;
      let touchScrolled = false;
      gridContainer.addEventListener("touchstart", (e) => {
        const card = e.target.closest(".media-card");
        if (!card) return;
        touchScrolled = false;
        touchStartY = e.touches[0].clientY;
        touchTimer = setTimeout(() => {
          if (!touchScrolled) {
            const indexAttr = card.getAttribute("data-index");
            if (!indexAttr) return;
            const item = host.getItem(parseInt(indexAttr, 10));
            if (!item) return;
            this.clearActiveHoverVideo();
            void this.attachPreviewVideo(card, item, host.loadDetails, ["hover-playing"], "card-hover-video");
          }
        }, 450);
      }, { passive: true });
      gridContainer.addEventListener("touchmove", (e) => {
        if (Math.abs(e.touches[0].clientY - touchStartY) > 10) {
          touchScrolled = true;
          if (touchTimer) {
            clearTimeout(touchTimer);
            touchTimer = null;
          }
        }
      }, { passive: true });
      gridContainer.addEventListener("touchend", (e) => {
        if (touchTimer) {
          clearTimeout(touchTimer);
          touchTimer = null;
        }
        if (this.hoverCard) {
          const card = e.target.closest(".media-card");
          if (card && card === this.hoverCard) {
            const indexAttr = card.getAttribute("data-index");
            if (indexAttr) {
              const index = parseInt(indexAttr, 10);
              const startTime = this.hoverVideo ? this.hoverVideo.currentTime : 0;
              this.clearActiveHoverVideo();
              host.onOpenPlayer(index, startTime);
            }
          } else {
            this.clearActiveHoverVideo();
          }
          e.preventDefault();
        } else if (!touchScrolled) {
          const card = e.target.closest(".media-card");
          if (!card) return;
          const chk = card.querySelector(".bookmark-select-chk");
          if (chk && !chk.classList.contains("is-hidden")) {
            if (e.target !== chk) chk.checked = !chk.checked;
            e.preventDefault();
            return;
          }
          const indexAttr = card.getAttribute("data-index");
          if (indexAttr) {
            host.onOpenPlayer(parseInt(indexAttr, 10), 0);
            e.preventDefault();
          }
        }
      }, { passive: false });
      gridContainer.addEventListener("touchcancel", () => {
        if (touchTimer) {
          clearTimeout(touchTimer);
          touchTimer = null;
        }
        this.clearActiveHoverVideo();
      }, { passive: true });
    }
    async attachPreviewVideo(card, item, loadDetails, cardClasses, videoClass) {
      this.hoverCard = card;
      card.classList.add(...cardClasses);
      const rawPreview = item.previewUrl || "";
      const isVideoPreview = rawPreview && !/\.(?:jpe?g|png|webp|gif|avif)(?:$|\?)/i.test(rawPreview);
      let videoUrl = sanitizeHttpUrl((isVideoPreview ? rawPreview : "") || item.url || card.dataset.videoUrl || "");
      if (!videoUrl) {
        try {
          const resolved = await loadDetails(item);
          videoUrl = sanitizeHttpUrl(resolved?.url || "");
          if (videoUrl) {
            card.setAttribute("data-video-url", videoUrl);
          }
        } catch (err) {
          console.warn("Failed to resolve video URL on preview:", err);
        }
      }
      if (!videoUrl || card !== this.hoverCard) {
        if (card === this.hoverCard) this.clearActiveHoverVideo();
        return;
      }
      const video = document.createElement("video");
      video.className = videoClass;
      video.src = videoUrl;
      video.muted = true;
      video.autoplay = true;
      video.loop = true;
      video.playsInline = true;
      video.preload = "auto";
      const onPlay = () => {
        card.classList.add("video-playing");
      };
      const onError = () => {
        if (this.hoverVideo === video) {
          this.clearActiveHoverVideo();
        } else {
          video.remove();
        }
      };
      video.addEventListener("playing", onPlay, { once: true });
      video.addEventListener("timeupdate", onPlay, { once: true });
      video.addEventListener("error", onError, { once: true });
      card.appendChild(video);
      this.hoverVideo = video;
      video.play().catch(() => {
      });
    }
  }
  const REPO_RAW_BASE = "https://raw.githubusercontent.com/Chris-C1108/X-Flow";
  function parseSemVer(version) {
    const raw = String(version || "").replace(/^v/i, "").trim();
    const [core, ...preParts] = raw.split("-");
    const prerelease = preParts.length > 0 ? preParts.join("-") : "";
    const coreNums = core.split(".").map((n) => parseInt(n, 10) || 0);
    while (coreNums.length < 3) coreNums.push(0);
    return {
      core: [coreNums[0], coreNums[1], coreNums[2]],
      prerelease: prerelease ? prerelease.split(".") : []
    };
  }
  function compareSemVer(v1, v2) {
    const r1 = parseSemVer(v1);
    const r2 = parseSemVer(v2);
    for (let i = 0; i < 3; i += 1) {
      if (r1.core[i] > r2.core[i]) return 1;
      if (r1.core[i] < r2.core[i]) return -1;
    }
    if (r1.prerelease.length === 0 && r2.prerelease.length > 0) return 1;
    if (r1.prerelease.length > 0 && r2.prerelease.length === 0) return -1;
    if (r1.prerelease.length > 0 && r2.prerelease.length > 0) {
      const len = Math.max(r1.prerelease.length, r2.prerelease.length);
      for (let i = 0; i < len; i += 1) {
        const p1 = r1.prerelease[i];
        const p2 = r2.prerelease[i];
        if (p1 === void 0) return -1;
        if (p2 === void 0) return 1;
        const n1 = /^\d+$/.test(p1) ? parseInt(p1, 10) : null;
        const n2 = /^\d+$/.test(p2) ? parseInt(p2, 10) : null;
        if (n1 !== null && n2 !== null) {
          if (n1 > n2) return 1;
          if (n1 < n2) return -1;
        } else if (n1 !== null && n2 === null) {
          return -1;
        } else if (n1 === null && n2 !== null) {
          return 1;
        } else {
          const cmp = p1.localeCompare(p2);
          if (cmp !== 0) return cmp > 0 ? 1 : -1;
        }
      }
    }
    return 0;
  }
  function getUpdateChannel(version = getScriptVersion()) {
    return String(version || "").includes("-") ? "dev" : "master";
  }
  function getMetaUrl(version = getScriptVersion()) {
    return `${REPO_RAW_BASE}/${getUpdateChannel(version)}/dist/userscript/x-flow.meta.js`;
  }
  function getDownloadUrl(version = getScriptVersion()) {
    return `${REPO_RAW_BASE}/${getUpdateChannel(version)}/dist/userscript/x-flow.user.js`;
  }
  function extractMetaVersion(metaText) {
    const match = String(metaText || "").match(/^\s*\/\/\s*@version\s+([^\s\r\n]+)/m);
    return match ? match[1].trim() : null;
  }
  async function checkForUpdates(currentVersion = getScriptVersion(), httpRequest = (opts) => userscriptAdapter.http.request(opts)) {
    const channel = getUpdateChannel(currentVersion);
    const metaUrl = getMetaUrl(currentVersion);
    const downloadUrl = getDownloadUrl(currentVersion);
    try {
      const res = await httpRequest({
        method: "GET",
        url: metaUrl,
        headers: { "Cache-Control": "no-cache" },
        responseType: "text",
        timeoutMs: 8e3
      });
      if (res.status >= 400) {
        return {
          ok: false,
          channel,
          currentVersion,
          latestVersion: null,
          hasUpdate: false,
          metaUrl,
          downloadUrl,
          error: `HTTP ${res.status}`
        };
      }
      const rawText = typeof res.text === "string" && res.text ? res.text : String(res.data || "");
      const latestVersion = extractMetaVersion(rawText);
      if (!latestVersion) {
        return {
          ok: false,
          channel,
          currentVersion,
          latestVersion: null,
          hasUpdate: false,
          metaUrl,
          downloadUrl,
          error: "MISSING_VERSION_HEADER"
        };
      }
      return {
        ok: true,
        channel,
        currentVersion,
        latestVersion,
        hasUpdate: compareSemVer(latestVersion, currentVersion) > 0,
        metaUrl,
        downloadUrl
      };
    } catch (err) {
      return {
        ok: false,
        channel,
        currentVersion,
        latestVersion: null,
        hasUpdate: false,
        metaUrl,
        downloadUrl,
        error: err instanceof Error ? err.message : String(err)
      };
    }
  }
  class FilterBar {
    constructor(host) {
      this.globalEventsBound = false;
      this.host = host;
    }
    renderStandardPanel(panel, filters, activeParams) {
      const extraGroups = filters.slice(2);
      const toggleBtn = document.getElementById("filter-toggle-btn");
      if (extraGroups.length === 0) {
        toggleBtn?.classList.add("is-hidden");
        panel.innerHTML = "";
        return;
      }
      toggleBtn?.classList.remove("is-hidden");
      const rowsHtml = extraGroups.map((group) => {
        const activeId = activeParams[group.id] || group.options[0]?.id;
        const optionsHtml = group.options.map((opt) => {
          const isActive = opt.id === activeId;
          return `<button type="button" class="filter-option-btn ${isActive ? "active" : ""}" data-filter-group="${escapeHtml(group.id)}" data-filter-value="${escapeHtml(opt.id)}">${escapeHtml(tLabel(opt.label))}</button>`;
        }).join("");
        return `
                <div class="filter-row">
                    <div class="filter-row-title">${escapeHtml(getGroupTitle(group))}</div>
                    <div class="filter-row-options">
                        ${optionsHtml}
                    </div>
                </div>
            `;
      }).join("");
      panel.innerHTML = `<div class="filter-rows-container">${rowsHtml}</div>`;
    }
    bindDomEvents(rootElement) {
      const appLayout = rootElement?.querySelector(".app-layout");
      const sidebarToggleBtn = document.getElementById("sidebar-toggle-btn");
      sidebarToggleBtn?.addEventListener("click", () => {
        if (!appLayout) return;
        const collapsed = appLayout.classList.toggle("sidebar-collapsed");
        sidebarToggleBtn.setAttribute("aria-expanded", (!collapsed).toString());
        sidebarToggleBtn.setAttribute("aria-label", collapsed ? t("expandSidebar") : t("collapseSidebar"));
        sidebarToggleBtn.setAttribute("title", collapsed ? t("expandSidebar") : t("collapseSidebar"));
      });
      const rangeBtn = document.getElementById("mobile-range-btn");
      const rangeDropdown = document.getElementById("range-dropdown");
      const sortBtn = document.getElementById("mobile-sort-btn");
      const sortDropdown = document.getElementById("sort-dropdown");
      document.querySelectorAll(".site-switch-wrap:not(.lang-switch-wrap)").forEach((wrap) => {
        wrap.querySelector(".site-switch-btn")?.addEventListener("click", (e) => {
          e.stopPropagation();
          const isActive = wrap.classList.contains("active");
          this.closeAllDropdowns({ excludeRange: true });
          if (!isActive) wrap.classList.add("active");
        });
        wrap.querySelector(".site-switch-dropdown")?.addEventListener("click", (e) => {
          const anchor = e.target.closest("a.site-dd-item");
          if (!anchor) return;
          e.preventDefault();
          e.stopPropagation();
          openExternalTab(anchor.href);
          this.closeAllDropdowns();
        });
      });
      document.querySelectorAll(".lang-switch-wrap").forEach((wrap) => {
        wrap.querySelector(".site-switch-btn")?.addEventListener("click", (e) => {
          e.stopPropagation();
          const isActive = wrap.classList.contains("active");
          this.closeAllDropdowns({ excludeRange: true });
          if (!isActive) wrap.classList.add("active");
        });
        wrap.addEventListener("click", (e) => {
          const langBtn = e.target.closest("[data-lang]");
          if (!langBtn) return;
          e.stopPropagation();
          const selectedLang = langBtn.dataset.lang;
          if (selectedLang) {
            setLang(selectedLang);
            this.host.onLanguageChanged();
          }
        });
      });
      rangeBtn?.addEventListener("click", (e) => {
        e.stopPropagation();
        const isOpen = rangeDropdown?.classList.contains("open");
        this.closeAllDropdowns();
        if (!isOpen) {
          rangeDropdown?.classList.add("open");
          rangeBtn.setAttribute("aria-expanded", "true");
        }
      });
      sortBtn?.addEventListener("click", (e) => {
        e.stopPropagation();
        const isOpen = sortDropdown?.classList.contains("open");
        this.closeAllDropdowns();
        if (!isOpen) {
          sortDropdown?.classList.add("open");
          sortBtn.setAttribute("aria-expanded", "true");
        }
      });
      const filterToggleBtn = document.getElementById("filter-toggle-btn");
      const filterExpandPanel = document.getElementById("filter-expand-panel");
      filterToggleBtn?.addEventListener("click", (e) => {
        e.stopPropagation();
        const isOpen = !filterExpandPanel?.classList.toggle("hidden");
        filterToggleBtn.classList.toggle("active", isOpen);
      });
      document.getElementById("my-bookmarks-btn")?.addEventListener("click", (e) => {
        e.stopPropagation();
        this.host.onOpenBookmarks();
      });
      const versionBtn = document.getElementById("xflow-version-btn");
      versionBtn?.addEventListener("click", (e) => {
        e.stopPropagation();
        if (versionBtn.dataset.checking === "1") return;
        versionBtn.dataset.checking = "1";
        const label = versionBtn.querySelector(".sidebar-version-label");
        const defaultLabel = () => `v${getScriptVersion()} \xB7 ${t("checkUpdate")}`;
        if (label) label.textContent = t("checkingUpdate");
        void checkForUpdates().then((res) => {
          versionBtn.dataset.checking = "0";
          if (!res.ok) {
            if (label) label.textContent = t("updateCheckFailed");
            setTimeout(() => {
              if (label) label.textContent = defaultLabel();
            }, 2500);
            return;
          }
          if (res.hasUpdate && res.latestVersion) {
            if (label) label.textContent = defaultLabel();
            showConfirmModal(
              t("updateAvailableTitle"),
              tFormat("updateAvailableMessage", { version: res.latestVersion }),
              () => openExternalTab(res.downloadUrl)
            );
          } else {
            if (label) label.textContent = `v${res.currentVersion} \xB7 ${t("upToDate")}`;
            setTimeout(() => {
              if (label) label.textContent = defaultLabel();
            }, 2500);
          }
        });
      });
      this.ensureGlobalListeners();
    }
    syncFiltersUI(filters, activeParams) {
      Object.entries(activeParams).forEach(([groupId, activeValue]) => {
        document.querySelectorAll(`.nav-item[data-filter-group="${groupId}"]`).forEach((n) => {
          n.classList.toggle("active", n.dataset.filterValue === activeValue);
        });
        document.querySelectorAll(`.mobile-dd-item[data-filter-group="${groupId}"]`).forEach((n) => {
          n.classList.toggle("active", n.dataset.filterValue === activeValue);
        });
        document.querySelectorAll(`.sort-btn[data-filter-group="${groupId}"]`).forEach((n) => {
          n.classList.toggle("active", n.dataset.filterValue === activeValue);
        });
        document.querySelectorAll(`.extra-filter-dropdown[data-group-id="${groupId}"] .site-dd-item`).forEach((n) => {
          n.classList.toggle("active", n.dataset.filterValue === activeValue);
        });
        const dropdownBtn = document.querySelector(`.extra-filter-dropdown[data-group-id="${groupId}"] .site-switch-btn span`);
        if (dropdownBtn) {
          const group = filters.find((g) => g.id === groupId);
          const activeOpt = group?.options.find((o) => o.id === activeValue);
          if (group && activeOpt) {
            dropdownBtn.textContent = `${getGroupTitle(group)}: ${tLabel(activeOpt.label)}`;
          }
        }
      });
    }
    updateSectionTitle(filters, currentQuery) {
      const el = document.getElementById("section-title");
      if (!el) return;
      const labels = [];
      filters.forEach((group) => {
        const val = currentQuery[group.id];
        const opt = group.options.find((o) => o.id === val) || group.options[0];
        if (opt) {
          labels.push(tLabel(opt.label));
        }
      });
      el.textContent = labels.join(" \xB7 ");
    }
    closeAllDropdowns(options) {
      if (!options?.excludeRange) {
        document.getElementById("range-dropdown")?.classList.remove("open");
        document.getElementById("mobile-range-btn")?.setAttribute("aria-expanded", "false");
      }
      document.getElementById("sort-dropdown")?.classList.remove("open");
      document.getElementById("mobile-sort-btn")?.setAttribute("aria-expanded", "false");
      document.querySelectorAll(".site-switch-wrap").forEach((w) => w.classList.remove("active"));
      document.querySelectorAll(".filter-dd-wrap").forEach((d) => d.classList.remove("active"));
    }
    ensureGlobalListeners() {
      if (this.globalEventsBound) return;
      this.globalEventsBound = true;
      document.addEventListener("click", () => this.closeAllDropdowns());
      document.addEventListener("click", async (e) => {
        const target = e.target;
        const bSiteBtn = target.closest("[data-bookmark-site]");
        if (bSiteBtn) {
          e.stopPropagation();
          await this.host.onBookmarkSiteSelected(bSiteBtn.dataset.bookmarkSite);
          return;
        }
        const bSortBtn = target.closest("[data-bookmark-sort]");
        if (bSortBtn) {
          e.stopPropagation();
          await this.host.onBookmarkSortSelected(bSortBtn.dataset.bookmarkSort);
          return;
        }
        const filterItem = target.closest("[data-filter-group][data-filter-value]");
        if (filterItem) {
          e.stopPropagation();
          const groupId = filterItem.dataset.filterGroup;
          const value = filterItem.dataset.filterValue;
          this.closeAllDropdowns();
          const currentQuery = this.host.getCurrentQuery();
          this.syncFiltersUI(this.host.getActiveFilters(), Object.assign({}, currentQuery, { [groupId]: value }));
          await this.host.onFilterSelected(groupId, value);
        }
      });
    }
  }
  class BookmarksView {
    constructor(host) {
      this.isActive = false;
      this.filterSite = "all";
      this.sort = "recent";
      this.includeDownloaded = true;
      this.globalEventsBound = false;
      this.host = host;
      subscribeStorage(STORAGE_KEYS.BOOKMARKS_V2, (_newList, _oldList, remote) => {
        if (remote && this.isActive) {
          this.host.onRefreshRequested();
        }
      });
      subscribeStorage(STORAGE_KEYS.DOWNLOADED, (_newDownloaded, _oldDownloaded, remote) => {
        if (remote && this.isActive) {
          this.host.onRefreshRequested();
        }
      });
    }
    ensureGlobalListeners() {
      if (this.globalEventsBound) return;
      this.globalEventsBound = true;
      document.addEventListener("change", (e) => {
        const chk = e.target;
        if (chk.id === "bookmark-include-downloaded-chk") {
          this.includeDownloaded = chk.checked;
          this.host.onRefreshRequested();
        }
      });
      document.addEventListener("click", async (e) => {
        const target = e.target;
        const selectAllBtn = target.closest("#bookmark-select-all-btn");
        if (selectAllBtn) {
          e.stopPropagation();
          document.querySelectorAll(".media-card").forEach((card) => {
            let chk = card.querySelector(".bookmark-select-chk");
            if (!chk) {
              chk = document.createElement("input");
              chk.type = "checkbox";
              chk.className = "bookmark-select-chk";
              chk.checked = true;
              card.appendChild(chk);
            } else {
              chk.checked = true;
              chk.classList.remove("is-hidden");
            }
          });
          selectAllBtn.classList.add("is-hidden");
          document.getElementById("bookmark-copy-links-btn")?.classList.remove("is-hidden");
          document.getElementById("bookmark-cancel-select-btn")?.classList.remove("is-hidden");
          return;
        }
        const cancelBtn = target.closest("#bookmark-cancel-select-btn");
        if (cancelBtn) {
          e.stopPropagation();
          document.querySelectorAll(".bookmark-select-chk").forEach((chk) => chk.classList.add("is-hidden"));
          cancelBtn.classList.add("is-hidden");
          document.getElementById("bookmark-copy-links-btn")?.classList.add("is-hidden");
          document.getElementById("bookmark-select-all-btn")?.classList.remove("is-hidden");
          return;
        }
        const copyBtn = target.closest("#bookmark-copy-links-btn");
        if (copyBtn) {
          e.stopPropagation();
          const selectedIds =  new Set();
          document.querySelectorAll(".media-card").forEach((card) => {
            const chk = card.querySelector(".bookmark-select-chk");
            if (chk && chk.checked) {
              const idx = card.getAttribute("data-index");
              if (idx !== null) selectedIds.add(idx);
            }
          });
          const list = this.host.getDataPool();
          const links = [];
          const copiedIds = [];
          selectedIds.forEach((idxStr) => {
            const item = list[parseInt(idxStr, 10)];
            if (item) {
              const link = item.originalUrl || item.url || "";
              if (link) links.push(link);
              copiedIds.push(item.id);
            }
          });
          if (links.length === 0) return;
          try {
            const copied = await copyToClipboard(links.join("\n"));
            if (!copied) throw new Error("Clipboard copy failed");
            const originalText = copyBtn.textContent;
            copyBtn.textContent = t("copied");
            copyBtn.classList.add("is-copied");
            setTimeout(() => {
              copyBtn.textContent = originalText;
              copyBtn.classList.remove("is-copied");
            }, 1500);
            showConfirmModal(
              t("markDownloadedTitle"),
              tFormat("markDownloadedMessage", { count: links.length }),
              () => {
                const downloaded = new Set(loadGM(STORAGE_KEYS.DOWNLOADED, []));
                copiedIds.forEach((id) => downloaded.add(id));
                saveGM(STORAGE_KEYS.DOWNLOADED, Array.from(downloaded));
                this.host.onRefreshRequested();
              }
            );
          } catch (err) {
            console.error("Failed to copy links:", err);
          }
        }
      });
    }
    renderFilterPanel(panel) {
      const sites = [
        { id: "all", label: t("all") },
        ...SITE_REGISTRY.map((site) => ({
          id: site.key,
          label: site.nameI18nKey ? t(site.nameI18nKey) : site.name
        }))
      ];
      const sitesHtml = sites.map((opt) => {
        const isActive = opt.id === this.filterSite;
        return `<button type="button" class="filter-option-btn ${isActive ? "active" : ""}" data-bookmark-site="${escapeHtml(opt.id)}">${escapeHtml(opt.label)}</button>`;
      }).join("");
      const sorts = [
        { id: "recent", label: t("sortRecentBookmark") },
        { id: "oldest", label: t("sortOldestBookmark") },
        { id: "views", label: t("mostViews") },
        { id: "duration", label: t("longest") }
      ];
      const sortsHtml = sorts.map((opt) => {
        const isActive = opt.id === this.sort;
        return `<button type="button" class="filter-option-btn ${isActive ? "active" : ""}" data-bookmark-sort="${escapeHtml(opt.id)}">${escapeHtml(opt.label)}</button>`;
      }).join("");
      panel.innerHTML = `
            <div class="filter-rows-container">
                <div class="filter-row">
                    <div class="filter-row-title">${escapeHtml(t("filter_category"))}</div>
                    <div class="filter-row-options">${sitesHtml}</div>
                </div>
                <div class="filter-row">
                    <div class="filter-row-title">${escapeHtml(t("filter_sort"))}</div>
                    <div class="filter-row-options">${sortsHtml}</div>
                </div>
                <div class="filter-row">
                    <div class="filter-row-title">${escapeHtml(t("batchActions"))}</div>
                    <div class="filter-row-options filter-row-options--batch">
                        <label class="bookmark-chk-label">
                            <input type="checkbox" class="bookmark-chk-input" id="bookmark-include-downloaded-chk" ${this.includeDownloaded ? "checked" : ""}>
                            ${escapeHtml(t("includeDownloaded"))}
                        </label>
                        <button type="button" class="bookmark-copy-btn" id="bookmark-select-all-btn">${escapeHtml(t("selectAll"))}</button>
                        <button type="button" class="bookmark-copy-btn is-hidden" id="bookmark-copy-links-btn">${escapeHtml(t("copyLinks"))}</button>
                        <button type="button" class="bookmark-copy-btn bookmark-copy-btn--secondary is-hidden" id="bookmark-cancel-select-btn">${escapeHtml(t("cancel"))}</button>
                    </div>
                </div>
            </div>
        `;
      document.getElementById("filter-toggle-btn")?.classList.remove("is-hidden");
    }
    buildViewData() {
      const bookmarks = loadGM(STORAGE_KEYS.BOOKMARKS_V2, []);
      let filtered = bookmarks;
      if (this.filterSite !== "all") {
        filtered = bookmarks.filter((b) => normalizeBookmarkSiteKey(b.currentRankingSite) === this.filterSite);
      }
      if (!this.includeDownloaded) {
        const downloaded = new Set(loadGM(STORAGE_KEYS.DOWNLOADED, []));
        filtered = filtered.filter((b) => !downloaded.has(b.id));
      }
      if (this.sort === "recent") {
        filtered.sort((a, b) => b.bookmarkTime - a.bookmarkTime);
      } else if (this.sort === "oldest") {
        filtered.sort((a, b) => a.bookmarkTime - b.bookmarkTime);
      } else if (this.sort === "views") {
        filtered.sort((a, b) => (b.pv || 0) - (a.pv || 0));
      } else if (this.sort === "duration") {
        filtered.sort((a, b) => (b.duration || 0) - (a.duration || 0));
      }
      const videos = filtered.map((b) => ({
        id: b.id,
        url_cd: b.url_cd || "",
        thumbnail: b.thumbnail || "",
        title: b.tweetTitle || "",
        tweet_account: b.authorId || "",
        favorite: 0,
        pv: b.pv || 0,
        duration: b.duration || 0,
        url: b.url || "",
        siteKey: normalizeBookmarkSiteKey(b.currentRankingSite) || void 0,
        isDetailsLoaded: !!b.url,
        originalUrl: b.videoUrl
      }));
      const siteDef = SITE_REGISTRY.find((s) => s.key === this.filterSite);
      const siteLabel = this.filterSite === "all" ? t("allSites") : siteDef ? siteDef.nameI18nKey ? t(siteDef.nameI18nKey) : siteDef.name : this.filterSite.toUpperCase();
      const sortLabel = this.sort === "recent" ? t("sortRecentBookmark") : this.sort === "oldest" ? t("sortOldestBookmark") : this.sort === "views" ? t("mostViews") : t("longest");
      return { videos, siteLabel, sortLabel };
    }
  }
  class Layout {
    constructor() {
      this.rootElement = null;
      this.pool = new PoolManager();
      this.player = new TikTokMode(this.pool);
      this.cardPreview = new CardPreview();
      this.bookmarksView = new BookmarksView({
        getDataPool: () => this.pool.getDataPool(),
        onRefreshRequested: () => this.loadBookmarksData()
      });
      this.filterBar = new FilterBar({
        getActiveFilters: () => this.getActiveFilters(),
        getCurrentQuery: () => this.pool.getCurrentQuery(),
        isBookmarksView: () => this.bookmarksView.isActive,
        onFilterSelected: async (groupId, value) => {
          const primaryGroupId = this.getActiveFilters()[0]?.id || "range";
          if (this.bookmarksView.isActive && (groupId === primaryGroupId || groupId === "range")) {
            this.bookmarksView.isActive = false;
            this.pool.clearCustomDataPool();
            this.createPageStructure();
            this.bindEvents();
          }
          await this.applyFilters({ [groupId]: value });
        },
        onBookmarkSiteSelected: async (site) => {
          await this.applyFilters({ bookmarkSite: site });
        },
        onBookmarkSortSelected: async (sort) => {
          await this.applyFilters({ bookmarkSort: sort });
        },
        onOpenBookmarks: () => this.switchToBookmarksView(),
        onLanguageChanged: () => {
          this.createPageStructure();
          this.bindEvents();
          this.player.retranslateUI();
          this.renderAll();
        }
      });
    }
    init(root) {
      this.rootElement = root;
      if (this.rootElement) {
        this.rootElement.className = this.pool.getApiClient().getIsAnime() ? "theme-anime" : "theme-real";
      }
      this.createPageStructure();
      this.bindEvents();
      this.player.init();
      this.player.onClose(() => {
        if (this.bookmarksView.isActive) {
          this.loadBookmarksData();
        } else {
          this.playNo1AutoVideo();
        }
      });
      this.player.onLibraryClick(() => {
        this.switchToBookmarksView();
      });
      this.bindDetailLoaderListener();
      void this.loadInitialData();
    }
    getActiveFilters() {
      return this.pool.getFilterGroups();
    }
    bindDetailLoaderListener() {
      this.pool.onDetailLoaded((item) => {
        const grid = document.getElementById("grid-container");
        if (!grid) return;
        const cards = grid.querySelectorAll(".media-card");
        for (const card of cards) {
          const indexAttr = card.getAttribute("data-index");
          if (!indexAttr) continue;
          const index = parseInt(indexAttr, 10);
          const poolItem = this.bookmarksView.isActive ? this.pool.getCustomDataPool()?.[index] : this.pool.getDataPool()[index];
          if (poolItem && poolItem.id === item.id) {
            const safeUrl = sanitizeHttpUrl(item.url);
            if (safeUrl) card.setAttribute("data-video-url", safeUrl);
            const authorEl = card.querySelector(".card-author");
            if (authorEl) {
              authorEl.textContent = this.getCleanBloggerName(item.authorDisplayName || item.tweet_account || "");
            }
            let titleEl = card.querySelector(".card-title");
            if (!titleEl && item.title) {
              titleEl = document.createElement("div");
              titleEl.className = "card-title";
              const infoEl = card.querySelector(".card-info");
              if (infoEl) {
                const statsEl = infoEl.querySelector(".card-stats");
                if (statsEl) infoEl.insertBefore(titleEl, statsEl);
                else infoEl.appendChild(titleEl);
              }
            }
            if (titleEl && item.title) {
              titleEl.textContent = item.title;
            }
            break;
          }
        }
      });
    }
    createPageStructure() {
      if (!this.rootElement) return;
      const filters = this.getActiveFilters();
      const activeParams = this.pool.getCurrentQuery();
      this.rootElement.innerHTML = `
            <div class="noise-overlay"></div>
            <div class="app-layout">
                ${Components.getSidebarHTML(filters, activeParams, this.bookmarksView.isActive)}
                <main class="main-container" id="main-scroll">
                    ${Components.getTopBarHTML(this.pool.getApiClient().getIsAnime(), filters, activeParams)}
                    <div class="content-pad">
                        <div class="filter-section-container">
                            <div class="filter-header-row">
                                <h2 class="section-title" id="section-title"></h2>
                                <button type="button" class="filter-toggle-btn ${filters.length > 2 ? "" : "is-hidden"}" id="filter-toggle-btn" aria-label="Toggle Filters">
                                    <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M10 18v-6L3 5V3h18v2l-7 7v6l-4 2z"/></svg>
                                    <span>${escapeHtml(t("filter"))}</span>
                                </button>
                            </div>
                            <div class="filter-expand-panel hidden" id="filter-expand-panel"></div>
                        </div>
                        <div class="media-grid" id="grid-container">
                            ${this.generateSkeletons()}
                        </div>
                    </div>
                </main>
            </div>
        `;
      this.renderFilterPanel();
      this.filterBar.updateSectionTitle(filters, activeParams);
      const toggleBtn = document.getElementById("filter-toggle-btn");
      if (toggleBtn) {
        toggleBtn.classList.toggle("is-hidden", filters.length === 0);
      }
    }
    renderFilterPanel() {
      const panel = document.getElementById("filter-expand-panel");
      if (!panel) return;
      if (this.bookmarksView.isActive) {
        this.bookmarksView.renderFilterPanel(panel);
        return;
      }
      this.filterBar.renderStandardPanel(panel, this.getActiveFilters(), this.pool.getCurrentQuery());
    }
    generateSkeletons() {
      return Array(6).fill(0).map(() => `
            <div class="media-card media-card--skeleton">
                <div class="skeleton-pulse"></div>
            </div>
        `).join("");
    }
    async applyFilters(partial, opts) {
      this.pool.stopPrefetching();
      if (this.bookmarksView.isActive) {
        if (partial.bookmarkSite !== void 0) {
          this.bookmarksView.filterSite = partial.bookmarkSite;
        }
        if (partial.bookmarkSort !== void 0) {
          this.bookmarksView.sort = partial.bookmarkSort;
        }
        this.loadBookmarksData();
        return;
      }
      const willHitCache = this.pool.hasFreshCache(partial);
      if (!willHitCache) {
        const grid = document.getElementById("grid-container");
        if (grid) grid.innerHTML = this.generateSkeletons();
      }
      if (opts?.channelSwitch && partial.isAnimeOnly !== void 0) {
        if (this.rootElement) {
          this.rootElement.className = partial.isAnimeOnly ? "theme-anime" : "theme-real";
        }
        this.createPageStructure();
        this.bindEvents();
      }
      try {
        const result = await this.pool.loadInitialData(partial);
        this.filterBar.syncFiltersUI(this.getActiveFilters(), this.pool.getCurrentQuery());
        if (this.pool.getDataPool().length === 0) {
          this.renderEmptyState();
        } else {
          this.renderAll();
        }
        log(`applyFilters: ${willHitCache ? "Cache HIT \u26A1" : "Fetched"} (fromCache=${result.fromCache})`);
      } catch (error) {
        console.error("Failed to apply filters:", error);
        this.renderErrorState();
      }
      this.schedulePreloads();
    }
    schedulePreloads() {
      const q = this.pool.getCurrentQuery();
      const filters = this.getActiveFilters();
      const primaryGroup = filters.find((g) => g.type === "range" || g.id === "range" || g.id === "category") || filters[0];
      const primaryKey = primaryGroup?.id || "range";
      const options = primaryGroup ? primaryGroup.options.map((o) => o.id) : ["daily", "weekly", "monthly", "all"];
      const currentPrimaryValue = q[primaryKey] ?? q.range;
      const nextPrimaryValue = options.find((opt) => opt !== currentPrimaryValue);
      const sameChannelOtherPrimary = nextPrimaryValue ? {
        ...q,
        [primaryKey]: nextPrimaryValue,
        perPage: q.perPage ?? 50
      } : null;
      const supportsAnimeChannel = this.pool.getCapabilities().animeChannel;
      const otherChannel = supportsAnimeChannel ? {
        ...q,
        isAnimeOnly: !q.isAnimeOnly,
        perPage: q.perPage ?? 50
      } : null;
      if (!sameChannelOtherPrimary && !otherChannel) return;
      setTimeout(() => {
        const p1 = sameChannelOtherPrimary ? this.pool.preload(sameChannelOtherPrimary) : Promise.resolve();
        if (otherChannel) {
          void p1.then(() => this.pool.preload(otherChannel));
        }
      }, 1500);
    }
    bindEvents() {
      this.filterBar.bindDomEvents(this.rootElement);
      this.bookmarksView.ensureGlobalListeners();
      const mainContainer = document.getElementById("main-scroll");
      if (mainContainer) {
        let isFetching = false;
        let lastScrollTop = 0;
        mainContainer.addEventListener("scroll", () => {
          const scrollTop = mainContainer.scrollTop;
          const scrollHeight = mainContainer.scrollHeight;
          const clientHeight = mainContainer.clientHeight;
          if (scrollTop > lastScrollTop && !isFetching) {
            const threshold = Math.min(scrollHeight * 0.3, 800);
            if (scrollTop + clientHeight >= scrollHeight - threshold) {
              isFetching = true;
              void this.loadMoreData().finally(() => {
                isFetching = false;
              });
            }
          }
          lastScrollTop = scrollTop;
        }, { passive: true });
      }
      const gridContainer = document.getElementById("grid-container");
      if (gridContainer) {
        this.cardPreview.bindGridEvents(gridContainer, {
          getItem: (index) => (this.bookmarksView.isActive ? this.pool.getCustomDataPool()?.[index] : this.pool.getDataPool()[index]) ?? null,
          loadDetails: (item) => this.pool.loadDetails(item),
          onOpenPlayer: (index, startTime) => this.player.openModal(index, startTime)
        });
      }
    }
    async loadInitialData() {
      try {
        const filters = this.getActiveFilters();
        const defaultParams = {};
        filters.forEach((group) => {
          if (group.options && group.options.length > 0) {
            defaultParams[group.id] = group.options[0].id;
          }
        });
        await this.pool.loadInitialData(defaultParams);
        this.filterBar.syncFiltersUI(filters, this.pool.getCurrentQuery());
        if (this.pool.getDataPool().length === 0) {
          this.renderEmptyState();
        } else {
          this.renderAll();
        }
        this.schedulePreloads();
      } catch (error) {
        console.error("Failed to load initial data:", error);
        this.renderErrorState();
      }
    }
    async loadMoreData() {
      try {
        const prevLength = this.pool.getDataPool().length;
        this.pool.stopPrefetching();
        const newData = await this.pool.fetchNextPage();
        if (newData && newData.length > 0) {
          this.renderGrid(true);
          this.scheduleHomepagePrefetch(prevLength);
        } else if (this.pool.getDataPool().length === 0) {
          this.renderEmptyState();
        }
      } catch (error) {
        console.error("Failed to load more data:", error);
        this.appendRetryBlock();
      }
    }
    loadBookmarksData() {
      const { videos, siteLabel, sortLabel } = this.bookmarksView.buildViewData();
      this.pool.setCustomDataPool(videos);
      const el = document.getElementById("section-title");
      if (el) {
        el.innerHTML = `${escapeHtml(t("myBookmarks"))} \xB7 ${escapeHtml(siteLabel)} \xB7 ${escapeHtml(sortLabel)} <button type="button" class="back-to-rankings-btn" id="back-to-rankings-btn">${escapeHtml(t("backToRankings"))}</button>`;
        document.getElementById("back-to-rankings-btn")?.addEventListener("click", (ev) => {
          ev.stopPropagation();
          this.bookmarksView.isActive = false;
          this.pool.clearCustomDataPool();
          this.createPageStructure();
          this.bindEvents();
          void this.loadInitialData();
        });
      }
      this.renderFilterPanel();
      if (videos.length === 0) {
        this.renderEmptyState();
      } else {
        this.renderGrid(false);
        this.playNo1AutoVideo();
      }
    }
    renderAll() {
      this.filterBar.updateSectionTitle(this.getActiveFilters(), this.pool.getCurrentQuery());
      this.renderGrid(false);
      this.playNo1AutoVideo();
      this.scheduleHomepagePrefetch(0);
    }
    renderEmptyState() {
      if (!this.bookmarksView.isActive) {
        this.filterBar.updateSectionTitle(this.getActiveFilters(), this.pool.getCurrentQuery());
      }
      const container = document.getElementById("grid-container");
      if (container) {
        container.innerHTML = `
                <div class="empty-state">
                    <svg viewBox="0 0 24 24" fill="var(--text-400)"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/></svg>
                    <h3>${escapeHtml(t("emptyTitle"))}</h3>
                    <p>${t("emptyDesc")}</p>
                </div>
            `;
      }
    }
    renderErrorState() {
      this.filterBar.updateSectionTitle(this.getActiveFilters(), this.pool.getCurrentQuery());
      const container = document.getElementById("grid-container");
      if (container) {
        container.innerHTML = `
                <div class="empty-state">
                    <svg viewBox="0 0 24 24" fill="var(--accent-primary)"><path d="M11 15h2v2h-2zm0-8h2v6h-2zm.99-5C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8z"/></svg>
                    <h3>${escapeHtml(t("errorTitle"))}</h3>
                    <p class="empty-state-desc">${escapeHtml(t("errorDesc"))}</p>
                    <button type="button" class="retry-btn" id="tm-retry-connect-btn">${escapeHtml(t("retryConnect"))}</button>
                </div>
            `;
        document.getElementById("tm-retry-connect-btn")?.addEventListener("click", () => {
          if (container) container.innerHTML = this.generateSkeletons();
          void this.loadInitialData();
        }, { once: true });
      }
    }
    appendRetryBlock() {
      const container = document.getElementById("grid-container");
      if (!container || document.getElementById("tm-retry-block")) return;
      container.insertAdjacentHTML("beforeend", `
            <div id="tm-retry-block" class="retry-block">
                <p class="retry-block-msg">${escapeHtml(t("loadError"))}</p>
                <button type="button" class="retry-btn" id="tm-retry-load">${escapeHtml(t("retry"))}</button>
            </div>
        `);
      document.getElementById("tm-retry-load")?.addEventListener("click", () => {
        document.getElementById("tm-retry-block")?.remove();
        void this.loadMoreData();
      });
    }
    switchToBookmarksView() {
      this.bookmarksView.isActive = true;
      this.createPageStructure();
      this.bindEvents();
      this.loadBookmarksData();
    }
    playNo1AutoVideo() {
      const item = (this.bookmarksView.isActive ? this.pool.getCustomDataPool()?.[0] : this.pool.getDataPool()[0]) ?? null;
      void this.cardPreview.playNo1AutoVideo(item, (v) => this.pool.loadDetails(v));
    }
    getCleanBloggerName(name) {
      return name ? name.replace(/的视频(空间)?$/g, "").trim() : "";
    }
    scheduleHomepagePrefetch(startIndex = 0) {
      this.pool.stopPrefetching();
      if (this.bookmarksView.isActive) return;
      setTimeout(() => {
        const playerModal = document.getElementById("tm-tiktok-modal");
        const isPlayerOpen = playerModal && (playerModal.classList.contains("active") || playerModal.style.display === "block");
        if (!isPlayerOpen && !this.bookmarksView.isActive) {
          void this.pool.startPrefetching(startIndex, 4, 1500);
        }
      }, 2500);
    }
    renderGrid(append = false) {
      const container = document.getElementById("grid-container");
      if (!container) return;
      const list = this.pool.getDataPool();
      let html = "";
      const startIndex = append ? container.children.length : 0;
      document.getElementById("tm-retry-block")?.remove();
      const downloadedSet = new Set(loadGM(STORAGE_KEYS.DOWNLOADED, []));
      for (let i = startIndex; i < list.length; i++) {
        const item = list[i];
        const rankNum = i + 1;
        const rankClass = rankNum === 1 ? "rank-1" : rankNum === 2 ? "rank-2" : rankNum === 3 ? "rank-3" : "";
        const isDownloaded = downloadedSet.has(item.id);
        const safeUrl = sanitizeHttpUrl(item.url);
        const safeThumb = sanitizeHttpUrl(item.thumbnail);
        html += `
            <div class="media-card" style="animation-delay: ${i % 20 * 0.05}s" data-index="${i}" ${safeUrl ? `data-video-url="${escapeHtml(safeUrl)}"` : ""} role="button" tabindex="0" aria-label="${escapeHtml(item.title || "Video card")}">
                <img src="${escapeHtml(safeThumb)}" alt="${escapeHtml(item.title || "Thumbnail")}" class="card-img" loading="lazy" referrerpolicy="no-referrer">
                <div class="card-overlay"></div>
                <div class="card-rank ${rankClass}">No.${rankNum}</div>
                ${isDownloaded ? `<div class="card-downloaded-badge">${escapeHtml(t("downloadedBadge"))}</div>` : ""}
                <div class="card-info">
                    <div class="card-author">${escapeHtml(this.getCleanBloggerName(item.authorDisplayName || item.tweet_account || ""))}</div>
                    ${item.title ? `<div class="card-title">${escapeHtml(item.title)}</div>` : ""}
                    <div class="card-stats">
                        <span class="stat"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54z"/></svg> ${formatCount(item.favorite)}</span>
                        ${item.commentCount ? `<span class="stat"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M21.99 4c0-1.1-.89-2-1.99-2H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h14l4 4-.01-18zM18 14H6v-2h12v2zm0-3H6V9h12v2zm0-3H6V6h12v2z"/></svg> ${formatCount(item.commentCount)}</span>` : ""}
                        <span class="stat"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5z"/></svg> ${formatCount(item.pv)}</span>
                    </div>
                </div>
            </div>`;
      }
      if (append) container.insertAdjacentHTML("beforeend", html);
      else container.innerHTML = html;
    }
  }
  const appCssText = ':root,#xflow-app-root{--bg-base: #0D0D12;--bg-surface: #151519;--bg-surface-hover: #1C1C22;--bg-glass: rgba(18, 18, 22, .7);--accent-primary: #e03e9d;--accent-primary: oklch(60% .18 330);--accent-subtle: rgba(224, 62, 157, .1);--accent-subtle: oklch(60% .18 330 / .1);--accent-cyan: #57b9cc;--accent-cyan: oklch(72% .1 220);--accent-cyan-subtle: rgba(87, 185, 204, .1);--accent-cyan-subtle: oklch(72% .1 220 / .1);--theme-accent: var(--accent-primary);--theme-accent-subtle: var(--accent-subtle);--text-100: #EBEBF0;--text-200: #C8C8D0;--text-300: #77778A;--text-400: #60607A;--font-display: "Inter", -apple-system, BlinkMacSystemFont, sans-serif;--font-body: "Manrope", -apple-system, BlinkMacSystemFont, sans-serif;--ease-smooth: cubic-bezier(.16, 1, .3, 1);--ease-micro: cubic-bezier(.25, .1, .25, 1);--ease-out: cubic-bezier(.23, 1, .32, 1);--ease-drawer: cubic-bezier(.32, .72, 0, 1);--shadow-float: 0 12px 32px rgba(0, 0, 0, .45);--blur-heavy: blur(20px) saturate(110%);--glass-bg: rgba(20, 20, 25, .45);--glass-bg-hover: rgba(40, 40, 45, .55);--glass-border: rgba(255, 255, 255, .1);--glass-blur: blur(16px);--shadow-sm: 0 4px 12px rgba(0, 0, 0, .25);--primary-red: #ff2c55;--z-base: 10;--z-controls: 20;--z-sidebar: 30;--z-popover: 40;--z-modal: 50;--z-toast: 60}html,body,body.xf-boot-body{background:#000;background-color:#000}body.xf-boot-body{margin:0;overflow:hidden;width:100vw;height:100vh;width:100dvw;height:100dvh}#xflow-app-root{background-color:var(--bg-base);color:var(--text-100);font-family:var(--font-body);overflow:hidden;-webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale;overscroll-behavior:none;-webkit-text-size-adjust:100%;touch-action:manipulation;height:100vh;width:100vw;height:100dvh;width:100dvw;position:fixed;inset:0;z-index:var(--z-base)}body>:not(#xflow-app-root):not(#xflow-splash):not(xflow-confirm-dialog):not(.xflow-confirm-overlay):not(#xflow-net-banner){display:none!important}:where(#xflow-app-root,#xflow-app-root *){margin:0;padding:0;box-sizing:border-box;-webkit-tap-highlight-color:transparent;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}:where(#xflow-app-root) *:focus-visible{outline:2px solid var(--theme-accent);outline-offset:2px}#xflow-app-root.theme-anime{--theme-accent: var(--accent-cyan);--theme-accent-subtle: var(--accent-cyan-subtle)}.is-hidden{display:none!important}html.tm-tiktok-open,body.tm-tiktok-open{overflow:hidden!important;touch-action:none!important;overscroll-behavior:none!important;height:100vh;height:100dvh!important;background:#000!important}.app-layout{display:flex;height:100vh;width:100vw;height:100dvh;width:100dvw;position:fixed;inset:0}.sidebar{width:280px;flex-shrink:0;background:var(--bg-surface);border-right:1px solid rgba(255,255,255,.03);display:flex;flex-direction:column;justify-content:space-between;padding:4vh 2vw;z-index:var(--z-sidebar);transition:width .24s var(--ease-out),padding .24s var(--ease-out);overflow:visible}.sidebar-head{display:flex;align-items:center;justify-content:space-between;margin-bottom:2.5rem;gap:12px}.sidebar-toggle-btn{width:34px;height:34px;border-radius:10px;border:1px solid rgba(255,255,255,.08);background:#ffffff08;color:var(--text-200);display:inline-flex;align-items:center;justify-content:center;cursor:pointer;transition:background .2s var(--ease-out),border-color .2s var(--ease-out),color .2s var(--ease-out),transform .15s var(--ease-out)}@media (hover: hover) and (pointer: fine){.sidebar-toggle-btn:hover{background:#ffffff0f;color:var(--text-100);border-color:#ffffff24}}.sidebar-toggle-btn:active{transform:scale(.97)}.sidebar-toggle-btn svg{transition:transform .24s var(--ease-out)}.brand{font-family:var(--font-display);font-size:1.5rem;font-weight:700;letter-spacing:-.02em;color:var(--text-100);display:flex;align-items:center;gap:8px;white-space:nowrap}.brand:after{content:"";display:block;width:6px;height:6px;background:var(--theme-accent);border-radius:50%;transition:background .25s var(--ease-out)}.app-layout.sidebar-collapsed .sidebar{width:88px;padding:3vh 10px}.app-layout.sidebar-collapsed .sidebar-toggle-btn svg{transform:rotate(180deg)}.app-layout.sidebar-collapsed .brand{justify-content:center;width:100%;gap:0}.app-layout.sidebar-collapsed .brand-text,.app-layout.sidebar-collapsed .brand:after,.app-layout.sidebar-collapsed .nav-title,.app-layout.sidebar-collapsed .nav-item-label,.app-layout.sidebar-collapsed .sidebar-version-label{display:none}.app-layout.sidebar-collapsed .nav-item{justify-content:center;padding:1rem .4rem}.app-layout.sidebar-collapsed .nav-item.active:before{display:none}.nav-group{margin-bottom:1.5rem;border:none;display:flex;flex-direction:column;flex:1;min-height:0;overflow:visible}.nav-title{font-size:.75rem;text-transform:uppercase;letter-spacing:2px;color:var(--text-400);margin-bottom:1rem;font-weight:600;padding-left:.5rem}.nav-items-scroll{flex:1;overflow-y:auto;overflow-x:hidden;padding-right:4px;display:flex;flex-direction:column;gap:4px;touch-action:pan-y;overscroll-behavior-y:contain;-ms-overflow-style:none;scrollbar-width:none}.nav-items-scroll::-webkit-scrollbar{width:0;display:none}.nav-item{display:flex;align-items:center;gap:12px;padding:1.25rem 1.5rem;border-radius:12px;color:var(--text-200);font-weight:500;font-size:.95rem;cursor:pointer;transition:background-color .2s var(--ease-out),color .2s var(--ease-out),transform .15s var(--ease-out);position:relative;overflow:hidden;border:none;background:transparent;outline:none}.nav-item svg{width:20px;height:20px;fill:currentColor;opacity:.6;transition:opacity .2s var(--ease-out),fill .2s var(--ease-out)}@media (hover: hover) and (pointer: fine){.nav-item:hover{background:#ffffff08;color:var(--text-100)}.nav-item:hover svg{opacity:1}}.nav-item.active{background:var(--theme-accent-subtle);color:var(--theme-accent);box-shadow:none;font-weight:600}.nav-item.active svg{fill:var(--theme-accent);opacity:1}.nav-item:active{transform:scale(.97)}.nav-item.active:before{content:"";position:absolute;left:0;top:25%;bottom:25%;width:3px;background:var(--theme-accent);border-radius:0 3px 3px 0;transition:background .25s var(--ease-out)}.sidebar-divider{height:1px;background:#ffffff0f;margin:12px 16px}.main-container{flex:1;overflow-y:auto;overflow-x:hidden;position:relative;scroll-behavior:smooth;touch-action:pan-y;overscroll-behavior-x:none}.topbar{position:sticky;top:0;z-index:var(--z-popover);padding:calc(env(safe-area-inset-top,0px) + 1.5vh) 4vw 1.5vh;background:transparent;display:flex;justify-content:space-between;align-items:center;width:100%;max-width:100%;box-sizing:border-box}.content-pad{padding:0 4vw 4rem}.pulse-wave{position:absolute;inset:0;z-index:-1;opacity:0;background:radial-gradient(ellipse at top center,var(--theme-accent) 0%,transparent 60%);transform:scale(.95);pointer-events:none;transition:background .25s var(--ease-out)}.pulse-wave.pulse-anim{animation:channelPulse .4s var(--ease-out)}@keyframes channelPulse{0%{opacity:.15;transform:scale(1)}to{opacity:0;transform:scale(1.03)}}.channel-switch{display:none}.channel-slider{position:absolute;top:3px;bottom:3px;left:3px;width:calc(50% - 3px);border-radius:99px;background:var(--theme-accent);transition:transform .3s var(--ease-out),background .25s var(--ease-out);z-index:1}.channel-btn{position:relative;z-index:2;flex:1;padding:8px 0;text-align:center;border-radius:99px;cursor:pointer;font-size:.875rem;font-family:var(--font-body);font-weight:600;color:var(--text-300);border:none;background:transparent;transition:color .25s var(--ease-out);outline:none}.channel-btn.active{color:#fff}.topbar-left{display:flex;gap:8px;align-items:center;flex:1;justify-content:flex-start;pointer-events:auto}.topbar-center{display:flex;align-items:center;gap:8px;justify-content:center;flex:1;pointer-events:auto}.sort-filters{display:flex;gap:8px;align-items:center;flex:1;justify-content:flex-end;pointer-events:auto}.sort-btn{background:var(--bg-glass);backdrop-filter:var(--blur-heavy);-webkit-backdrop-filter:var(--blur-heavy);border:1px solid rgba(255,255,255,.06);color:var(--text-200);padding:8px 16px;border-radius:10px;font-family:var(--font-body);font-size:.875rem;font-weight:500;cursor:pointer;transition:background .2s var(--ease-out),border-color .2s var(--ease-out),color .2s var(--ease-out),transform .15s var(--ease-out);display:flex;align-items:center;gap:6px}@media (hover: hover) and (pointer: fine){.sort-btn:hover{border-color:#ffffff1f;background:#ffffff0a}}.sort-btn.active{border-color:var(--theme-accent);color:var(--theme-accent);background:var(--theme-accent-subtle)}.sort-btn:active{transform:scale(.97)}.mobile-switches-row,.mobile-nav{display:none}.mobile-menu-btn-wrap{position:relative;display:none}.mobile-circle-btn{width:36px;height:36px;border-radius:50%;background:#ffffff14;backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);border:1px solid rgba(255,255,255,.06);color:#fff;display:flex;align-items:center;justify-content:center;cursor:pointer;transition:background .2s var(--ease-out),border-color .2s var(--ease-out),transform .15s var(--ease-out)}@media (hover: hover) and (pointer: fine){.mobile-circle-btn:hover{background:#ffffff1f;border-color:#ffffff1a}}.mobile-circle-btn:active{transform:scale(.96)}.mobile-dropdown{position:absolute;top:calc(100% + 8px);min-width:160px;background:#141418f2;backdrop-filter:blur(20px) saturate(120%);-webkit-backdrop-filter:blur(20px) saturate(120%);border:1px solid rgba(255,255,255,.06);border-radius:14px;padding:6px;opacity:0;visibility:hidden;transform:translateY(-8px) scale(.95);transition:opacity .25s var(--ease-smooth),visibility .25s var(--ease-smooth),transform .25s var(--ease-smooth);z-index:var(--z-popover);box-shadow:0 8px 32px #00000080}.mobile-dropdown.open{opacity:1;visibility:visible;transform:translateY(0) scale(1)}#range-dropdown{left:0;transform-origin:top left}#sort-dropdown{right:0;transform-origin:top right;max-height:70vh;max-height:70dvh;overflow-y:auto}.mobile-dd-group-title{font-size:11px;color:var(--text-400);padding:8px 16px 4px;font-weight:700;text-transform:uppercase;letter-spacing:.5px}.mobile-dd-item{display:block;width:100%;padding:10px 14px;border:none;background:transparent;color:var(--text-200);font-family:var(--font-body);font-size:.875rem;font-weight:500;text-align:left;border-radius:10px;cursor:pointer;transition:background .2s var(--ease-out),color .2s var(--ease-out),transform .15s var(--ease-out)}@media (hover: hover) and (pointer: fine){.mobile-dd-item:hover{background:#ffffff0a;color:var(--text-100)}}.mobile-dd-item:active{transform:scale(.97)}.mobile-dd-item.active{color:var(--theme-accent);background:var(--theme-accent-subtle);font-weight:600}.site-switch-wrap{position:relative;display:inline-block;pointer-events:auto}.site-switch-btn{display:flex;align-items:center;gap:6px;background:#ffffff14;border:1px solid var(--glass-border);border-radius:999px;padding:0 14px;height:36px;box-sizing:border-box;font-size:13px;font-weight:600;color:#fff;cursor:pointer;transition:background .2s ease,border-color .2s ease;font-family:var(--font-body)}.site-switch-btn:hover{background:#ffffff26;border-color:#ffffff4d}.site-switch-btn svg{transition:transform .2s ease}.site-switch-wrap.active .site-switch-btn svg{transform:rotate(180deg)}.site-switch-btn.lang-icon-btn{padding:0;border-radius:50%;width:36px;height:36px;display:inline-flex;align-items:center;justify-content:center}.site-switch-btn.lang-icon-btn .switch-icon{margin:0}.site-switch-dropdown{position:absolute;top:calc(100% + 8px);left:50%;transform:translate(-50%) scale(.95);opacity:0;pointer-events:none;width:140px;background:#141418f5;backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px);border:1px solid var(--glass-border);border-radius:12px;padding:6px 0;box-shadow:0 10px 30px #00000080;z-index:var(--z-popover);transition:opacity .2s var(--ease-smooth),transform .2s var(--ease-smooth);transform-origin:top center;display:flex;flex-direction:column}.site-switch-wrap.active .site-switch-dropdown{opacity:1;pointer-events:auto;transform:translate(-50%) scale(1)}.site-dd-item{display:block;width:100%;padding:10px 16px;font-size:13px;font-weight:500;color:var(--text-200);text-decoration:none;text-align:center;transition:background .2s,color .2s;box-sizing:border-box;background:transparent;border:none;outline:none;cursor:pointer}.site-dd-item:hover{background:#ffffff0f;color:#fff}.site-dd-item.active{color:var(--theme-accent);font-weight:700;background:var(--theme-accent-subtle)}.app-layout.in-bookmarks-view .topbar-center .channel-switch,.app-layout.in-bookmarks-view .topbar-center .mobile-switches-row,.app-layout.in-bookmarks-view .sort-filters{display:none}.sidebar-version-btn{margin-top:8px;font-size:12px;color:var(--text-300)}.noise-overlay{display:none}.empty-state{grid-column:1 / -1;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:4rem 2rem;color:var(--text-300);text-align:center}.empty-state svg{width:64px;height:64px;margin-bottom:1rem;opacity:.5}.empty-state h3{font-family:var(--font-display);font-size:1.5rem;margin-bottom:.5rem;color:var(--text-200)}.empty-state-desc{margin-bottom:1.5rem}.retry-block{grid-column:1 / -1;padding:2rem;text-align:center}.retry-block-msg{color:var(--text-300);margin-bottom:1rem;font-size:.9rem}.retry-btn{background:var(--bg-surface);color:var(--text-100);border:1px solid rgba(255,255,255,.06);padding:10px 24px;border-radius:99px;font-weight:600;cursor:pointer;transition:background .2s var(--ease-out),border-color .2s var(--ease-out),transform .15s var(--ease-out)}@media (hover: hover) and (pointer: fine){.retry-btn:hover{background:var(--bg-surface-hover);border-color:#ffffff1f;transform:scale(1.02)}}.retry-btn:active{transform:scale(.97)}.hero-carousel{position:relative;width:100%;height:52vh;min-height:400px;margin-bottom:4vh;overflow:hidden;border-radius:2rem}.hc-track{display:flex;width:600%;height:100%;transition:transform .55s var(--ease-smooth);will-change:transform}.hc-card{flex:0 0 calc(100% / 6);height:100%;position:relative;cursor:pointer;overflow:hidden;user-select:none}.hc-clone{pointer-events:none}.hc-card-bg{position:absolute;inset:0;background-size:cover;background-position:center 20%;opacity:0;transition:opacity .3s var(--ease-out),transform .4s var(--ease-out);z-index:0}@media (hover: hover) and (pointer: fine){.hc-card:hover .hc-card-bg{transform:scale(1.04)}}.hc-card-overlay{position:absolute;inset:-1px;background:linear-gradient(135deg,rgba(0,0,0,.55) 0%,transparent 50%),linear-gradient(to top,rgba(0,0,0,.9) 0%,rgba(0,0,0,.3) 55%,transparent 100%);z-index:1;isolation:isolate;contain:paint}.hc-skeleton,.skeleton-pulse{position:relative;overflow:hidden;background:#ffffff08;z-index:0}.hc-skeleton{position:absolute;inset:0}.skeleton-pulse{width:100%;height:100%;aspect-ratio:9/16;border-radius:1.5rem}.hc-skeleton:after,.skeleton-pulse:after{content:"";position:absolute;inset:0;transform:translate(-100%);background:linear-gradient(90deg,transparent,rgba(255,255,255,.05) 30%,rgba(255,255,255,.12) 50%,rgba(255,255,255,.05) 70%,transparent);animation:tm-shimmer 1.8s infinite}@keyframes tm-shimmer{to{transform:translate(100%)}}.hc-badge{position:absolute;top:1.2rem;left:1.2rem;z-index:3;display:flex;align-items:center;gap:6px;background:#00000073;backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);border:1px solid rgba(255,255,255,.1);border-radius:10px;padding:6px 12px}.hc-badge-icon{font-size:1rem;line-height:1}.hc-badge-label{font-family:var(--font-display);font-size:.9rem;font-weight:700;color:#fff;letter-spacing:.02em}.hc-badge-en{font-family:var(--font-body);font-size:.72rem;font-weight:500;color:#ffffff80;letter-spacing:.06em;text-transform:uppercase}.hc-badge-rank{font-family:var(--font-display);font-size:.85rem;font-weight:800;color:var(--theme-accent);margin-left:4px;padding-left:10px;border-left:1px solid rgba(255,255,255,.2)}.hc-rank-num{position:absolute;top:1rem;right:1.5rem;font-family:var(--font-display);font-size:4rem;font-weight:800;background:linear-gradient(135deg,#ffd70059,#daa52040,#b8860b33);-webkit-background-clip:text;-webkit-text-fill-color:transparent;background-clip:text;-webkit-text-stroke:1px rgba(255,215,0,.15);filter:drop-shadow(0 0 8px rgba(255,200,0,.12));z-index:2;line-height:1;letter-spacing:-.04em;pointer-events:none;transition:opacity .2s var(--ease-out)}.hc-rank-num.switching{animation:rankPulse .3s var(--ease-out)}@keyframes rankPulse{0%{opacity:1;transform:scale(1)}30%{opacity:0;transform:scale(.85)}70%{opacity:0;transform:scale(1.15)}to{opacity:1;transform:scale(1)}}.hc-card-content{position:absolute;bottom:0;left:0;right:0;padding:2rem 1.5rem;z-index:3;display:flex;flex-direction:column;gap:.75rem}.hc-title{font-family:var(--font-display);font-size:1.25rem;font-weight:600;line-height:1.35;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;letter-spacing:-.01em;color:#fff;min-height:2.4em}.hc-meta{display:flex;align-items:center;gap:1.2rem}.hc-stat{display:flex;align-items:center;gap:5px;font-size:.8rem;font-weight:600;color:#ffffffbf}.hc-stat svg{width:14px;height:14px;fill:var(--theme-accent);flex-shrink:0;transition:fill .25s var(--ease-out)}.hc-play-btn{width:44px;height:44px;border-radius:50%;background:var(--theme-accent);display:flex;align-items:center;justify-content:center;transition:transform .2s var(--ease-out),box-shadow .2s var(--ease-out);box-shadow:0 0 20px -4px var(--theme-accent);align-self:flex-end;margin-top:-4.5rem}@media (hover: hover) and (pointer: fine){.hc-card:hover .hc-play-btn{transform:scale(1.12);box-shadow:0 0 32px -2px var(--theme-accent)}}.hc-play-btn:active{transform:scale(.96)}.hc-play-btn svg{width:20px;height:20px;fill:#fff;margin-left:2px}.hc-indicators{position:absolute;bottom:1rem;left:50%;transform:translate(-50%);z-index:var(--z-base);display:flex;gap:6px;align-items:center}.hc-dot{width:6px;height:6px;border-radius:99px;background:#ffffff4d;border:none;cursor:pointer;padding:0;transition:width .25s var(--ease-out),background .25s var(--ease-out),box-shadow .25s var(--ease-out)}.hc-dot.active{width:22px;background:var(--theme-accent);box-shadow:0 0 8px var(--theme-accent)}.hc-arrow{position:absolute;top:50%;transform:translateY(-50%);z-index:var(--z-base);width:36px;height:36px;border-radius:50%;background:#0006;backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);border:1px solid rgba(255,255,255,.1);color:#fff;cursor:pointer;display:flex;align-items:center;justify-content:center;transition:background .2s var(--ease-out),border-color .2s var(--ease-out),opacity .2s var(--ease-out),transform .15s var(--ease-out);opacity:0}.hero-carousel:hover .hc-arrow{opacity:1}@media (hover: hover) and (pointer: fine){.hc-arrow:hover{background:#000000a6;border-color:#fff3;transform:translateY(-50%) scale(1.08)}}.hc-arrow:active{transform:translateY(-50%) scale(.96)}.hc-arrow svg{width:20px;height:20px;fill:#fff}.hc-arrow-left{left:.75rem}.hc-arrow-right{right:.75rem}.hc-card+.hc-card{border-left:1px solid rgba(255,255,255,.05)}.hc-card-video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:0;opacity:0;transition:opacity .3s var(--ease-out);pointer-events:none}.hc-card-video.playing{opacity:1;z-index:0}.card-hover-video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:5;border-radius:inherit;background:#000;opacity:0;transition:opacity .25s var(--ease-out);pointer-events:none}.media-card.hover-playing.video-playing .card-hover-video{opacity:1}.media-card.hover-playing.video-playing .card-img{opacity:.2}.media-card.hover-playing .card-overlay{opacity:.5}.media-card .card-rank,.media-card .card-info,.media-card .card-play-icon{z-index:6}.section-title{font-family:var(--font-display);font-size:1.5rem;font-weight:600;margin-bottom:2vh;display:flex;align-items:center;justify-content:space-between;letter-spacing:-.01em}.media-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:2vw}.media-card{position:relative;border-radius:1rem;overflow:hidden;aspect-ratio:9/16;cursor:pointer;background:transparent;opacity:1;animation:cardRise .4s var(--ease-out) backwards;transition:transform .2s var(--ease-out),box-shadow .2s var(--ease-out);border:none;-webkit-user-select:none;-webkit-touch-callout:none;user-select:none}.media-card--skeleton{border-radius:1.5rem;cursor:default;animation:none;opacity:1;transform:none}.media-card.sinking{animation:cardSink .2s var(--ease-out) forwards}.media-card:active{transform:translateY(0) scale(.97);transition:transform .1s var(--ease-out)}@keyframes cardRise{0%{opacity:0;transform:translateY(15px)}to{opacity:1;transform:translateY(0)}}@keyframes cardSink{to{opacity:0;transform:translateY(12px) scale(.97)}}.card-img{width:100%;height:100%;object-fit:cover;transition:transform .4s var(--ease-out)}@media (hover: hover) and (pointer: fine){.media-card:hover .card-img{transform:scale(1.03)}}.card-overlay{position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.2) 0%,transparent 40%,rgba(0,0,0,.9) 100%);transition:opacity .25s var(--ease-out)}.card-rank{position:absolute;top:12px;left:12px;background:#00000080;backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);padding:4px 10px;border-radius:8px;font-family:var(--font-display);font-weight:600;font-size:.8rem;color:var(--text-200)}.rank-1{color:#d4b96a}.rank-2{color:#a8a8b0}.rank-3{color:#b08050}.card-info{position:absolute;bottom:0;left:0;right:0;padding:16px;transform:translateY(4px);transition:transform .25s var(--ease-out)}.card-author{font-size:.85rem;font-weight:700;color:#fff;margin-bottom:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.card-title{font-size:.75rem;font-weight:500;line-height:1.3;color:var(--text-200);display:-webkit-box;-webkit-line-clamp:2;line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;margin-bottom:6px;overflow-wrap:break-word;word-break:break-all}.card-stats{display:flex;gap:12px;font-size:.75rem;color:var(--text-300);font-weight:500;opacity:.8;transition:opacity .25s var(--ease-out)}.card-play-icon{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%) scale(.9);width:44px;height:44px;border-radius:50%;background:#0006;backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;opacity:0;transition:opacity .25s var(--ease-out),transform .25s var(--ease-out)}.card-play-icon svg{width:18px;height:18px;fill:#fff;margin-left:2px}@media (hover: hover) and (pointer: fine){.media-card:hover .card-info{transform:translateY(0)}.media-card:hover .card-stats{opacity:1}.media-card:hover .card-play-icon{opacity:1;transform:translate(-50%,-50%) scale(1)}}#tm-tiktok-modal{position:fixed;inset:0;z-index:var(--z-modal);display:none;background:#000;color:#fff;font-family:-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,sans-serif;-webkit-user-select:none;user-select:none;touch-action:pan-x;overflow-anchor:none;contain:layout size style;height:100dvh;opacity:0;transform:scale(.96);transition:opacity .2s cubic-bezier(.3,0,.8,.15),transform .2s cubic-bezier(.3,0,.8,.15)}#tm-tiktok-modal.active{display:block;opacity:1;transform:scale(1);transition:opacity .32s var(--ease-out),transform .32s var(--ease-out)}.vl-container{position:absolute;inset:0;overflow:hidden;touch-action:pan-x;background:#000;z-index:var(--z-base);overflow-anchor:none;contain:layout size style;height:100dvh}.tm-ui-layer{position:absolute;inset:0;z-index:var(--z-controls);pointer-events:none}.tm-video-stage{position:absolute;inset:0;overflow:hidden;background:#000 center center / cover no-repeat;transform:translateY(100%);transition:transform .35s var(--ease-smooth);z-index:1}.tm-video-stage:before{content:"";position:absolute;inset:0;background:inherit;filter:blur(18px) brightness(.4);transform:scale(1.08)}.tm-video-stage:after{content:"";position:absolute;top:0;left:0;right:0;height:100px;background:linear-gradient(to bottom,rgba(0,0,0,.5) 0%,rgba(0,0,0,.2) 40%,transparent 100%);pointer-events:none;z-index:3;transition:opacity .28s var(--ease-out)}.tm-thumb,.tm-video{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;background:#000}.tm-thumb{z-index:2;opacity:1;transition:opacity .2s var(--ease-out)}.tm-thumb.hidden{opacity:0}.tm-video{z-index:1;opacity:0;will-change:opacity;transition:opacity .25s var(--ease-out)}.tm-video.visible{opacity:1}.tm-video::-webkit-media-controls,.tm-video::-webkit-media-controls-enclosure{display:none!important}@keyframes tm-slide-out-up{0%{transform:translateY(0);opacity:1}to{transform:translateY(-100%);opacity:0}}@keyframes tm-slide-in-up{0%{transform:translateY(100%);opacity:0}to{transform:translateY(0);opacity:1}}@keyframes tm-slide-out-down{0%{transform:translateY(0);opacity:1}to{transform:translateY(100%);opacity:0}}@keyframes tm-slide-in-down{0%{transform:translateY(-100%);opacity:0}to{transform:translateY(0);opacity:1}}@keyframes tm-spin{to{transform:rotate(360deg)}}@keyframes tm-modal-in{0%{opacity:0;transform:scale(.92)}to{opacity:1;transform:scale(1)}}.tm-video-stage.slide-out-up{animation:tm-slide-out-up .28s ease-out forwards}.tm-video-stage.slide-in-up{animation:tm-slide-in-up .28s ease-out forwards}.tm-video-stage.slide-out-down{animation:tm-slide-out-down .28s ease-out forwards}.tm-video-stage.slide-in-down{animation:tm-slide-in-down .28s ease-out forwards}.tm-topbar{position:absolute;top:0;left:0;right:0;z-index:var(--z-controls);display:flex;align-items:center;justify-content:space-between;padding:calc(env(safe-area-inset-top) + 12px) 14px 12px;pointer-events:auto}.tm-pill{background:var(--glass-bg);backdrop-filter:var(--glass-blur);-webkit-backdrop-filter:var(--glass-blur);border:1px solid var(--glass-border);border-radius:999px;padding:8px 14px;font-size:13px;font-weight:600;box-shadow:var(--shadow-sm);letter-spacing:.5px}.tm-top-actions{display:flex;gap:10px}.tm-btn{width:40px;height:40px;border:none;border-radius:50%;background:var(--glass-bg);backdrop-filter:var(--glass-blur);-webkit-backdrop-filter:var(--glass-blur);border:1px solid var(--glass-border);color:#fff;display:flex;align-items:center;justify-content:center;cursor:pointer;transition:background .2s var(--ease-out),border-color .2s var(--ease-out),transform .15s var(--ease-out);box-shadow:var(--shadow-sm)}.tm-btn svg{width:22px;height:22px;fill:#fff;transition:transform .15s var(--ease-out)}@media (hover: hover) and (pointer: fine){.tm-btn:hover{background:var(--glass-bg-hover);transform:scale(1.05);border-color:#ffffff26}}.tm-btn:active{transform:scale(.96)}.tm-btn.tm-back-playlist-btn{width:auto;height:auto;display:inline-flex;font-size:12px;padding:4px 10px;background:#ffffff1a;border-radius:12px;margin-right:8px;align-items:center;color:#fff;font-family:var(--font-body);font-weight:600}.tm-info{position:absolute;left:14px;right:76px;bottom:84px;z-index:var(--z-controls);pointer-events:auto;display:flex;flex-direction:column;gap:4px;text-shadow:0 1px 4px rgba(0,0,0,.8)}.tm-author-name{font-size:15px;font-weight:700;color:#fff;letter-spacing:.3px}.tm-title{font-size:14px;line-height:1.35;font-weight:500;color:#ffffffe6;max-height:2.8em;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;text-overflow:ellipsis;word-break:break-all}.tm-tags{display:flex;flex-wrap:wrap;gap:6px;margin-top:2px}.tm-tag-pill{font-size:12px;line-height:1.2;font-weight:500;color:#ffffffe0;background:#ffffff24;backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);border:1px solid rgba(255,255,255,.12);border-radius:999px;padding:3px 8px;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.tm-actions{position:absolute;right:12px;bottom:84px;z-index:var(--z-controls);display:flex;flex-direction:column;gap:20px;pointer-events:auto}.tm-action{display:flex;flex-direction:column;align-items:center;gap:6px;cursor:pointer;background:transparent;border:none;padding:0;outline:none}.tm-action .icon{width:46px;height:46px;border-radius:50%;background:var(--glass-bg);backdrop-filter:var(--glass-blur);-webkit-backdrop-filter:var(--glass-blur);border:1px solid var(--glass-border);display:flex;align-items:center;justify-content:center;transition:background .2s var(--ease-out),border-color .2s var(--ease-out),transform .15s var(--ease-out),color .2s var(--ease-out);box-shadow:var(--shadow-sm);color:#fff}@media (hover: hover) and (pointer: fine){.tm-action:hover .icon{background:var(--glass-bg-hover);transform:scale(1.08);border-color:#fff3}}.tm-action:active .icon{transform:scale(.96)}.tm-action .icon svg{width:24px;height:24px;fill:currentColor;transition:transform .25s var(--ease-out),fill .25s var(--ease-out)}.tm-action .txt{font-size:13px;color:#ffffffe6;font-weight:600;text-shadow:0 1px 3px rgba(0,0,0,.8);transition:color .3s;display:block;max-width:68px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;text-align:center}.tm-action.like.active .icon{border-color:#ff2c5566;background:#ff2c5526;color:var(--primary-red)}.tm-action.like.active .icon svg{animation:tm-heart-beat .5s cubic-bezier(.175,.885,.32,1.275)}@keyframes tm-heart-beat{0%{transform:scale(1)}20%{transform:scale(1.3)}40%{transform:scale(.9)}60%{transform:scale(1.15)}to{transform:scale(1)}}.tm-action.bookmark.active .icon{border-color:#00c8dc4d;background:#00c8dc1a;color:#60d0d8}.tm-action.author .icon{background:#50b4ff1f;border-color:#50b4ff33}.tm-action.author:hover .icon{background:#50b4ff33}.tm-action.comment .icon{background:#a0a0ff1f;border-color:#a0a0ff33}.tm-action.comment:hover .icon{background:#a0a0ff33}.tm-volume-wrap{position:absolute;bottom:58px;right:16px;z-index:25;display:flex;align-items:center;gap:10px;pointer-events:auto}.tm-vol-btn{width:40px;height:40px;box-sizing:border-box;padding:0;border-radius:9999px;border:1px solid rgba(255,255,255,.12);background:#ffffff14;backdrop-filter:var(--glass-blur);-webkit-backdrop-filter:var(--glass-blur);color:#ffffffb3;box-shadow:none;outline:none;position:relative;overflow:visible;-webkit-tap-highlight-color:transparent;touch-action:manipulation;display:flex;align-items:center;justify-content:center;cursor:pointer;transition:background-color .15s ease,border-color .15s ease,color .15s ease,transform .15s var(--ease-smooth),box-shadow .15s ease}@media (hover: hover) and (pointer: fine){.tm-vol-btn:not(.is-muted):hover{background:#ffffff24;border-color:#ffffff38;color:#fff;transform:scale(1.04)}}.tm-vol-btn:not(.is-muted):active{background:#fff3;transform:scale(.95)}.tm-vol-btn svg{width:18px;height:18px;fill:none;stroke:currentColor;pointer-events:none;transition:stroke .15s ease,color .15s ease}.tm-vol-btn svg path[fill=currentColor]{fill:currentColor}.tm-vol-btn.is-muted{background-color:#ff3b30;border-color:#ff3b30e6;color:#fff;box-shadow:0 0 0 1px #ff3b3080,0 0 8px #ff3b308c;overflow:visible}@media (hover: hover) and (pointer: fine){.tm-vol-btn.is-muted:hover{background-color:#ff453a;border-color:#ff453a;color:#fff;box-shadow:0 0 0 1.5px #ff453a99,0 0 10px #ff453ab3;transform:scale(1.04)}}.tm-vol-btn.is-muted:active{background-color:#d70015;border-color:#d70015;color:#fff;box-shadow:0 0 0 1px #d7001599,0 0 6px #d7001599;transform:scale(.95)}.tm-vol-btn.is-muted svg{color:#fff;stroke:#fff}.tm-vol-btn.is-muted svg path{stroke:#fff}.tm-vol-btn.is-muted svg path[fill=currentColor]{fill:#fff}.tm-vol-slider-wrap{width:80px;height:6px;background:#fff3;border-radius:4px;cursor:pointer;position:relative;overflow:hidden;transition:height .15s ease;box-shadow:inset 0 1px 3px #0000004d}.tm-vol-slider-wrap:hover{height:8px}.tm-vol-fill{height:100%;background:#fff;border-radius:4px;width:0%;pointer-events:none;transition:width .1s linear}.tm-progress-wrap{position:absolute;left:14px;right:14px;bottom:calc(env(safe-area-inset-bottom) + 20px);z-index:25;display:flex;align-items:center;gap:12px;pointer-events:auto;cursor:pointer;padding:10px 0;outline:none}.tm-progress-wrap:before{content:"";position:absolute;left:-14px;right:-14px;bottom:-24px;height:160px;background:linear-gradient(to top,rgba(0,0,0,.85) 0%,rgba(0,0,0,.4) 50%,transparent 100%);z-index:-1;pointer-events:none;transition:height .3s ease,opacity .28s var(--ease-out)}.tm-progress{position:relative;flex:1;height:4px;background:#ffffff40;border-radius:4px;transition:height .15s var(--ease-smooth)}.tm-progress-fill{position:absolute;left:0;top:0;bottom:0;width:0%;background:#fff;border-radius:inherit}.tm-progress-fill:after{content:"";position:absolute;right:-8px;top:50%;width:16px;height:16px;border-radius:50%;background:#fff;transform:translateY(-50%) scale(0);transition:transform .25s var(--ease-smooth);pointer-events:none;box-shadow:0 0 10px #0000004d}.tm-time{font-size:13px;font-weight:600;min-width:80px;text-align:right;color:#fffffff2;font-variant-numeric:tabular-nums;text-shadow:0 1px 3px rgba(0,0,0,.8)}.tm-progress-wrap:hover .tm-progress,.tm-progress-wrap.dragging .tm-progress{height:8px;background:#fff6}.tm-progress-wrap:hover .tm-progress-fill:after,.tm-progress-wrap.dragging .tm-progress-fill:after{transform:translateY(-50%) scale(1)}.tm-loading,.tm-error,.tm-center-icon,.tm-speed-tip{position:absolute;z-index:var(--z-sidebar)}.tm-loading{left:50%;top:50%;transform:translate(-50%,-50%);text-align:center;pointer-events:none}.tm-loading .spinner{width:40px;height:40px;border-radius:50%;border:3px solid rgba(255,255,255,.12);border-top-color:var(--primary-red);animation:tm-spin .8s linear infinite;margin:0 auto 12px}.tm-center-icon{left:50%;top:50%;transform:translate(-50%,-50%) scale(.8);width:74px;height:74px;border-radius:50%;background:#00000073;backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);display:none;align-items:center;justify-content:center;pointer-events:none}.tm-center-icon.show{display:flex;animation:tm-pop-icon .5s cubic-bezier(.175,.885,.32,1.275) forwards}.tm-center-icon svg{width:36px;height:36px;fill:#fff}@keyframes tm-pop-icon{0%{opacity:0;transform:translate(-50%,-50%) scale(.85)}to{opacity:1;transform:translate(-50%,-50%) scale(1)}}.tm-speed-tip{top:calc(env(safe-area-inset-top) + 62px);left:50%;transform:translate(-50%);display:none;background:#0000008c;backdrop-filter:blur(8px);border-radius:999px;padding:8px 14px;font-size:13px;font-weight:600;pointer-events:none}.tm-speed-tip.show{display:block;animation:tm-fade-in .3s ease forwards}@keyframes tm-fade-in{0%{opacity:0}to{opacity:1}}.tm-settings{position:absolute;top:calc(env(safe-area-inset-top) + 58px);right:14px;z-index:var(--z-popover);width:220px;display:none;background:#141414f2;backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px);border:1px solid var(--glass-border);border-radius:16px;overflow:hidden;box-shadow:0 12px 40px #00000080;transform-origin:top right}.tm-settings.active{display:block;animation:tm-modal-in .25s var(--ease-smooth) forwards}.tm-setting-item{display:flex;justify-content:space-between;align-items:center;padding:14px 16px;font-size:14px;font-weight:500;border-bottom:1px solid rgba(255,255,255,.06);cursor:pointer;transition:background .2s}.tm-setting-item:hover{background:#ffffff0f}.tm-switch{width:44px;height:26px;border-radius:999px;background:#fff3;position:relative;transition:background .3s var(--ease-smooth)}.tm-switch:after{content:"";position:absolute;top:3px;left:3px;width:20px;height:20px;border-radius:50%;background:#fff;box-shadow:0 2px 4px #0003;transition:transform .3s var(--ease-smooth)}.tm-setting-item.active .tm-switch{background:var(--theme-accent)}.tm-setting-item.active .tm-switch:after{transform:translate(18px)}.tm-speed-panel{position:absolute;top:calc(env(safe-area-inset-top) + 58px);right:60px;z-index:var(--z-popover);display:none;background:#141414f2;backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px);border:1px solid var(--glass-border);border-radius:14px;overflow:hidden;box-shadow:0 12px 40px #00000080;pointer-events:auto;transform-origin:top right}.tm-speed-panel.active{display:block;animation:tm-modal-in .2s var(--ease-smooth) forwards}.tm-speed-option{display:block;width:100%;padding:12px 24px;border:none;background:transparent;color:var(--text-200);font-family:var(--font-body);font-size:14px;font-weight:600;text-align:center;cursor:pointer;transition:background .2s var(--ease-out),color .2s var(--ease-out),transform .15s var(--ease-out)}@media (hover: hover) and (pointer: fine){.tm-speed-option:hover{background:#ffffff0f;color:#fff}}.tm-speed-option:active{transform:scale(.97)}.tm-speed-option.active{color:var(--theme-accent);background:var(--theme-accent-subtle)}.tm-speed-option+.tm-speed-option{border-top:1px solid rgba(255,255,255,.06)}.tm-speed-btn{min-width:40px}.tm-doubletap-feedback{position:absolute;top:50%;z-index:var(--z-sidebar);display:flex;align-items:center;gap:6px;padding:10px 18px;border-radius:999px;background:#0000008c;backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);font-size:14px;font-weight:600;color:#fff;pointer-events:none;opacity:0}.tm-doubletap-feedback.left{left:15%;transform:translate(-50%,-50%);animation:tm-doubletap-pop-left .6s cubic-bezier(.34,1.56,.64,1) forwards}.tm-doubletap-feedback.right{right:15%;transform:translate(50%,-50%);animation:tm-doubletap-pop-right .6s cubic-bezier(.34,1.56,.64,1) forwards}.tm-doubletap-feedback svg{width:18px;height:18px;fill:#fff}@keyframes tm-doubletap-pop-left{0%{opacity:0;transform:translate(-50%,-50%) scale(.7)}30%{opacity:1;transform:translate(-50%,-50%) scale(1.05)}to{opacity:0;transform:translate(-50%,-50%) scale(1)}}@keyframes tm-doubletap-pop-right{0%{opacity:0;transform:translate(50%,-50%) scale(.7)}30%{opacity:1;transform:translate(50%,-50%) scale(1.05)}to{opacity:0;transform:translate(50%,-50%) scale(1)}}.tm-highlight-marker{position:absolute;top:50%;width:6px;height:6px;border-radius:50%;background:var(--theme-accent);transform:translate(-50%,-50%);pointer-events:none;box-shadow:0 0 6px var(--theme-accent);z-index:5;opacity:.85;transition:opacity .3s ease}.tm-swipe-mask{position:absolute;inset:0;z-index:5;cursor:pointer;pointer-events:auto}.tm-gesture-speed-tip{position:absolute;top:calc(env(safe-area-inset-top) + 64px);left:50%;transform:translate(-50%) scale(.95);background:#0009;backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);border:1px solid rgba(255,255,255,.1);color:#fff;padding:8px 18px;border-radius:99px;font-size:13px;font-weight:700;pointer-events:none;opacity:0;z-index:var(--z-modal);transition:opacity .25s var(--ease-smooth),transform .25s var(--ease-smooth)}.tm-gesture-speed-tip.show{opacity:1;transform:translate(-50%) scale(1)}.tm-gesture-scrub-overlay{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%) scale(.9);background:#0d0d12d9;backdrop-filter:blur(20px);-webkit-backdrop-filter:blur(20px);border:1px solid rgba(255,255,255,.08);border-radius:16px;padding:18px 32px;box-shadow:0 24px 60px #000000a6;opacity:0;pointer-events:none;z-index:var(--z-modal);transition:opacity .2s var(--ease-smooth),transform .2s var(--ease-smooth)}.tm-gesture-scrub-overlay.show{opacity:1;transform:translate(-50%,-50%) scale(1)}.tm-gesture-scrub-overlay .scrub-time{font-family:var(--font-body);font-size:18px;font-weight:700;letter-spacing:.5px;color:#fff;font-variant-numeric:tabular-nums}.tm-gesture-step-feedback{position:absolute;top:50%;z-index:var(--z-sidebar);display:flex;align-items:center;gap:6px;padding:12px 20px;border-radius:999px;background:#0009;backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);font-size:14px;font-weight:700;color:#fff;pointer-events:none;opacity:0}.tm-gesture-step-feedback.left{left:15%;transform:translate(-50%,-50%);animation:tm-doubletap-pop-left .6s var(--ease-smooth) forwards}.tm-gesture-step-feedback.right{right:15%;transform:translate(50%,-50%);animation:tm-doubletap-pop-right .6s var(--ease-smooth) forwards}.tm-error-overlay{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;background:#0d0d12d9;color:var(--text-200);z-index:5;font-family:var(--font-display);gap:12px;padding:20px;text-align:center}.tm-error-overlay svg{width:48px;height:48px;color:var(--text-400)}.tm-error-overlay span{font-size:1rem;font-weight:500;letter-spacing:.5px}.tm-error-overlay .tm-error-retry-hint{margin-top:4px;padding:6px 16px;border-radius:999px;background:var(--glass-bg);border:1px solid var(--glass-border);color:#fff;font-size:.85rem;font-weight:600}.tm-error-overlay.hidden{display:none}#tm-tiktok-modal.tm-idle .tm-topbar,#tm-tiktok-modal.tm-idle .tm-actions,#tm-tiktok-modal.tm-idle .tm-volume-wrap,#tm-tiktok-modal.tm-idle .tm-info,#tm-tiktok-modal.tm-idle .tm-video-stage:after,#tm-tiktok-modal.tm-idle .tm-progress-wrap:before{opacity:0;pointer-events:none;transition:opacity .28s var(--ease-out)}#tm-tiktok-modal.tm-idle .tm-volume-wrap.is-muted{opacity:.92;pointer-events:auto}#tm-tiktok-modal.tm-idle .tm-volume-wrap.is-muted .tm-vol-slider-wrap{opacity:0;pointer-events:none}#tm-tiktok-modal.tm-idle .tm-progress-wrap{bottom:0;left:0;right:0;padding:0;transition:all .28s var(--ease-out)}#tm-tiktok-modal.tm-idle .tm-progress{height:2px;background:#ffffff1a;border-radius:0;transition:all .28s var(--ease-out)}#tm-tiktok-modal.tm-idle .tm-progress-fill{border-radius:0}#tm-tiktok-modal.tm-idle .tm-progress-fill:after{transform:translateY(-50%) scale(0)}#tm-tiktok-modal.tm-idle .tm-time{display:none}.filter-section-container{margin-bottom:1.5rem;display:flex;flex-direction:column;width:100%;max-width:100%;box-sizing:border-box}.filter-header-row{display:flex;align-items:center;justify-content:space-between;width:100%}.filter-header-row .section-title{margin-bottom:0}.filter-toggle-btn{display:inline-flex;align-items:center;gap:6px;background:#ffffff08;border:1px solid rgba(255,255,255,.08);border-radius:999px;padding:8px 16px;font-size:13px;font-weight:600;color:var(--text-200);cursor:pointer;transition:background .2s var(--ease-out),border-color .2s var(--ease-out),color .2s var(--ease-out),transform .15s var(--ease-out);font-family:var(--font-body);outline:none}@media (hover: hover) and (pointer: fine){.filter-toggle-btn:hover{background:#ffffff0f;border-color:#ffffff24}}.filter-toggle-btn.active{background:var(--theme-accent-subtle);border-color:var(--theme-accent);color:var(--theme-accent)}.filter-toggle-btn:active{transform:scale(.97)}.filter-expand-panel{width:100%;max-height:500px;opacity:1;overflow:hidden;transition:max-height .32s var(--ease-drawer),opacity .24s var(--ease-out)}.filter-expand-panel.hidden{max-height:0;opacity:0;display:block;pointer-events:none}.filter-rows-container{display:flex;flex-direction:column;gap:8px;padding:16px 20px;background:#14141899;backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px);border:1px solid var(--glass-border);border-radius:16px;margin-top:12px;box-shadow:0 10px 40px #0006}.filter-row{display:flex;align-items:flex-start;gap:16px;padding:8px 0;border-bottom:1px solid rgba(255,255,255,.05)}.filter-row:last-child{border-bottom:none}.filter-row-title{font-size:.8rem;font-weight:700;text-transform:uppercase;letter-spacing:1px;color:var(--text-400);min-width:80px;padding-top:6px;flex-shrink:0}.filter-row-options{display:flex;flex-wrap:wrap;gap:8px;flex:1}.filter-row-options--batch{align-items:center;gap:16px}.filter-option-btn{display:inline-flex;align-items:center;padding:6px 12px;font-size:13px;font-weight:500;color:var(--text-200);background:#ffffff08;border:1px solid rgba(255,255,255,.06);border-radius:999px;cursor:pointer;transition:background .2s var(--ease-out),border-color .2s var(--ease-out),color .2s var(--ease-out),transform .15s var(--ease-out);outline:none}@media (hover: hover) and (pointer: fine){.filter-option-btn:hover{background:#ffffff14;border-color:#ffffff26;color:#fff}}.filter-option-btn.active{color:var(--theme-accent);font-weight:600;background:var(--theme-accent-subtle);border-color:var(--theme-accent)}.filter-option-btn:active{transform:scale(.97)}.bookmark-chk-label{display:inline-flex;align-items:center;gap:6px;cursor:pointer;font-size:13px;color:var(--text-300)}.bookmark-chk-input{accent-color:var(--theme-accent);width:14px;height:14px;cursor:pointer}.bookmark-copy-btn{display:inline-flex;align-items:center;gap:6px;background:var(--theme-accent-subtle);border:1px solid var(--theme-accent);border-radius:999px;padding:6px 14px;font-size:12px;font-weight:600;color:var(--theme-accent);cursor:pointer;font-family:var(--font-body);outline:none;transition:background .2s,color .2s,border-color .2s}.bookmark-copy-btn--secondary{background:#ffffff14;border-color:#ffffff26;color:var(--text-200)}.bookmark-copy-btn.is-copied{background:#2ed57326;border-color:#2ed573;color:#2ed573}.bookmark-select-chk{position:absolute;top:12px;left:12px;z-index:7;width:18px;height:18px;accent-color:var(--theme-accent);cursor:pointer}.tm-comment-panel{position:absolute;bottom:var(--keyboard-height, 0px);left:0;right:0;height:60vh;max-height:calc(100dvh - var(--keyboard-height, 0px));background:#141418fa;border-top-left-radius:16px;border-top-right-radius:16px;z-index:var(--z-modal);transform:translateY(100%);visibility:hidden;transition:transform .2s cubic-bezier(.3,0,.8,.15),bottom .18s ease-out,visibility .2s;display:flex;flex-direction:column;box-shadow:0 -4px 20px #00000080;pointer-events:none}.tm-comment-panel.active{transform:translateY(0);visibility:visible;pointer-events:auto;transition:transform .35s var(--ease-drawer),bottom .18s ease-out,visibility .35s}.tm-comment-header{display:flex;justify-content:space-between;align-items:center;padding:16px 20px;border-bottom:1px solid rgba(255,255,255,.06);font-weight:600;font-size:15px}.tm-comment-close{background:none;border:none;color:#fff;cursor:pointer;padding:4px;display:flex;align-items:center;opacity:.8;transition:opacity .2s}.tm-comment-close:hover{opacity:1}.tm-comment-close svg{width:22px;height:22px;fill:currentColor}.tm-comment-body{flex:0 1 auto;max-height:100%;overflow-y:auto;overflow-x:hidden;touch-action:pan-y;overscroll-behavior-y:contain;padding:16px 20px;display:flex;flex-direction:column;gap:16px}.tm-comment-item{display:flex;flex-direction:column;gap:6px;padding-bottom:12px;border-bottom:1px solid rgba(255,255,255,.04)}.tm-comment-item:last-child{border-bottom:none}.tm-comment-item--new{background:#ffffff0d;padding:8px;border-radius:6px}.tm-comment-time{font-size:11px;color:var(--text-400)}.tm-comment-content{font-size:13px;color:var(--text-100);line-height:1.5;word-break:break-all}.tm-comment-footer{padding:12px 20px calc(env(safe-area-inset-bottom) + 12px);border-top:1px solid rgba(255,255,255,.06);display:flex;gap:12px;background:#141418}.tm-comment-input{flex:1;background:#ffffff0f;border:1px solid rgba(255,255,255,.1);border-radius:8px;padding:10px 14px;color:#fff;font-size:16px;outline:none;transform:translateZ(0);transition:border-color .2s}.tm-comment-input:focus{border-color:var(--theme-accent)}.tm-comment-send{background:var(--theme-accent);color:#fff;border:none;border-radius:8px;padding:0 16px;font-weight:600;cursor:pointer;opacity:.9;transition:opacity .2s,transform .2s}.tm-comment-send:hover{opacity:1}.tm-comment-send:active{transform:scale(.95)}.tm-comment-send:disabled{background:#ffffff1a;color:#ffffff4d;cursor:not-allowed;transform:none}.tm-comment-empty{text-align:center;color:var(--text-400);padding:30px 0;font-size:13px}.tm-comment-loading{display:flex;justify-content:center;padding:30px 0}.tm-comment-loading .spinner{width:24px;height:24px;border:2px solid rgba(255,255,255,.1);border-top-color:var(--theme-accent);border-radius:50%;animation:tm-spin .8s linear infinite}.tm-author-panel{position:absolute;top:0;bottom:0;right:0;width:380px;background:#121216f5;backdrop-filter:blur(20px);-webkit-backdrop-filter:blur(20px);border-left:1px solid var(--glass-border);z-index:var(--z-modal);transform:translate(100%);visibility:hidden;transition:transform .2s cubic-bezier(.3,0,.8,.15),visibility .2s;display:flex;flex-direction:column;box-shadow:-4px 0 20px #00000080;pointer-events:none}.tm-author-panel.active{transform:translate(0);visibility:visible;pointer-events:auto;transition:transform .35s var(--ease-drawer),visibility .35s}.tm-author-header{display:flex;justify-content:space-between;align-items:center;padding:18px 20px;border-bottom:1px solid rgba(255,255,255,.06)}.tm-author-title{font-weight:700;font-size:16px;color:#fff}.tm-author-close{background:none;border:none;color:#fff;cursor:pointer;padding:4px;display:flex;align-items:center;opacity:.8;transition:opacity .15s var(--ease-out)}.tm-author-close:hover{opacity:1}.tm-author-close svg{width:22px;height:22px;fill:currentColor}.tm-author-profile{padding:20px;display:flex;flex-direction:column;gap:14px;border-bottom:1px solid rgba(255,255,255,.06)}.tm-author-profile-top{display:flex;align-items:center;gap:16px}.tm-author-avatar-big{width:56px;height:56px;border-radius:50%;overflow:hidden;flex-shrink:0;background:#ffffff1a;border:2px solid var(--theme-accent);display:flex;align-items:center;justify-content:center;font-size:24px;font-weight:700;color:#fff;text-transform:uppercase}.tm-author-avatar-img{width:100%;height:100%;object-fit:cover;display:block}.tm-author-info-text{display:flex;flex-direction:column;gap:4px}.tm-author-name-big{font-size:16px;font-weight:700;color:#fff}.tm-author-handle-big{font-size:13px;color:var(--text-400)}.tm-author-external-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;background:var(--theme-accent);color:#fff;border:none;border-radius:8px;padding:10px 16px;font-size:13px;font-weight:700;cursor:pointer;text-decoration:none;transition:background .15s var(--ease-out),opacity .15s var(--ease-out),transform .15s var(--ease-out);text-align:center}.tm-author-external-icon{display:inline-block;vertical-align:middle;margin-right:4px}@media (hover: hover) and (pointer: fine){.tm-author-external-btn:hover{opacity:.95}}.tm-author-external-btn:active{transform:scale(.97)}.tm-author-batch-row{display:flex;align-items:center;justify-content:space-between;padding:12px 20px;border-bottom:1px solid rgba(255,255,255,.06);background:#ffffff03}.tm-author-batch-actions{display:flex;align-items:center;gap:8px}.tm-author-select-chk{position:absolute;top:4px;left:4px;z-index:3;width:16px;height:16px;accent-color:var(--theme-accent);cursor:pointer}.tm-author-videos-grid{flex:1;overflow-y:auto;overflow-x:hidden;touch-action:pan-y;overscroll-behavior-y:contain;padding:16px;display:grid;grid-template-columns:repeat(3,1fr);gap:8px;min-height:0}.tm-author-video-card{position:relative;display:block;width:100%;height:0;padding-bottom:177.78%;border-radius:6px;overflow:hidden;cursor:pointer;border:1px solid rgba(255,255,255,.08);background:#0000004d;transition:transform .2s var(--ease-out),border-color .2s var(--ease-out);box-sizing:border-box}@media (hover: hover) and (pointer: fine){.tm-author-video-card:hover{transform:scale(1.03);border-color:var(--theme-accent)}}.tm-author-video-card:active{transform:scale(.97)}.tm-author-video-card img{position:absolute;top:0;left:0;width:100%;height:100%;object-fit:cover;display:block}.tm-author-video-card .duration{position:absolute;bottom:4px;right:4px;background:#0009;padding:2px 4px;border-radius:3px;font-size:10px;font-weight:600;color:#fff}.card-downloaded-badge{position:absolute;top:12px;right:12px;background:#2ecc71d9;backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);padding:4px 10px;border-radius:8px;font-family:var(--font-body);font-weight:600;font-size:.75rem;color:#fff;display:inline-flex;align-items:center;z-index:6}.tm-downloaded-badge{position:absolute;top:4px;right:4px;background:#2ecc71d9;backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px);padding:2px 6px;border-radius:4px;font-size:10px;font-weight:600;color:#fff;display:inline-flex;align-items:center;gap:2px;z-index:2}.back-to-rankings-btn{display:inline-flex;align-items:center;background:#ffffff14;border:1px solid var(--glass-border);border-radius:8px;padding:6px 12px;font-size:13px;font-weight:600;color:#fff;cursor:pointer;transition:background .2s var(--ease-out),border-color .2s var(--ease-out),transform .15s var(--ease-out);margin-left:12px}@media (hover: hover) and (pointer: fine){.back-to-rankings-btn:hover{background:#ffffff26;border-color:#ffffff4d}}.back-to-rankings-btn:active{transform:scale(.97)}#xflow-net-banner{position:fixed;top:0;left:0;right:0;z-index:var(--z-toast);padding:calc(env(safe-area-inset-top,0px) + 10px) 16px 10px;background:linear-gradient(135deg,#ff3c50eb,#c8283ceb);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);color:#fff;font-family:-apple-system,BlinkMacSystemFont,sans-serif;font-size:13px;font-weight:500;text-align:center;line-height:1.6;box-shadow:0 4px 24px #0000004d;transform:translateY(-100%);will-change:transform;animation:xf-banner-in .4s cubic-bezier(.16,1,.3,1) forwards}.xflow-net-banner-inner{max-width:480px;margin:0 auto}.xflow-net-banner-title{font-weight:700}.xflow-net-banner-desc{opacity:.85}.xflow-net-banner-close{position:absolute;top:50%;right:12px;transform:translateY(-50%);background:#fff3;border:none;color:#fff;width:24px;height:24px;border-radius:50%;cursor:pointer;display:flex;align-items:center;justify-content:center;font-size:14px;line-height:1;transition:background .2s}#xflow-net-banner.hiding{transform:translateY(-100%);transition:transform .3s cubic-bezier(.4,0,1,1)}@keyframes xf-banner-in{0%{transform:translateY(-100%)}to{transform:translateY(0)}}#xflow-splash{will-change:opacity,transform;transition:opacity .6s cubic-bezier(.16,1,.3,1),transform .6s cubic-bezier(.16,1,.3,1)}#xflow-splash.xflow-splash-hiding{opacity:0;transform:scale(1.04);pointer-events:none}@media (max-width: 1024px){.hc-title{font-size:1.1rem}}@media (max-width: 768px){.app-layout{flex-direction:column}.sidebar{display:none}.topbar{padding:calc(env(safe-area-inset-top,0px) + 12px) 16px 12px;background:#0d0d12d1;backdrop-filter:blur(20px) saturate(120%);-webkit-backdrop-filter:blur(20px) saturate(120%);border-bottom:1px solid rgba(255,255,255,.05);justify-content:space-between}.topbar-left,.sort-filters{display:none}.topbar-center{flex:1;display:flex;flex-direction:row;justify-content:space-between;align-items:center;width:100%;position:relative;padding:0;gap:0}.mobile-menu-btn-wrap{display:block}.mobile-switches-row{display:flex;gap:8px;justify-content:center;align-items:center;margin:0;width:auto;flex:1}#range-menu-wrap,#sort-menu-wrap{position:relative;left:0;right:0;top:0;transform:none;display:flex;align-items:center}.channel-switch{display:flex;position:relative;background:#ffffff0d;backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);border:1px solid rgba(255,255,255,.08);border-radius:99px;padding:3px;width:140px;height:36px;box-sizing:border-box;align-items:center}.content-pad{padding:1rem 1.2rem 6rem}.hero-carousel{height:56vw;min-height:260px;border-radius:16px;margin-bottom:1.5rem}.hc-title{font-size:1rem}.hc-badge{padding:4px 9px}.hc-rank-num{font-size:3rem}.hc-arrow{display:none}.media-grid{grid-template-columns:repeat(2,1fr);gap:1rem}.card-title{font-size:.8rem}.card-stats{font-size:.7rem}.mobile-nav{display:flex;position:fixed;bottom:0;left:0;right:0;background:#0d0d12e6;backdrop-filter:var(--blur-heavy);-webkit-backdrop-filter:var(--blur-heavy);border-top:1px solid rgba(255,255,255,.04);padding:12px 24px calc(env(safe-area-inset-bottom) + 12px);justify-content:space-between;z-index:var(--z-sidebar)}.m-nav-item{display:flex;flex-direction:column;align-items:center;gap:4px;color:var(--text-400);font-size:.65rem;font-weight:600}.m-nav-item svg{width:24px;height:24px;fill:currentColor;transition:transform .25s var(--ease-smooth)}.m-nav-item.active{color:var(--theme-accent)}.m-nav-item.active svg{transform:translateY(-1px)}.tm-btn{width:36px;height:36px}.tm-action .icon{width:44px;height:44px}.tm-action .txt{font-size:12px}.tm-actions{bottom:calc(env(safe-area-inset-bottom) + 120px);right:12px;gap:16px}.tm-info{bottom:calc(env(safe-area-inset-bottom) + 64px);left:14px;right:70px;gap:2px}.tm-author-name{font-size:14px}.tm-title{font-size:13px}.tm-volume-wrap{display:flex;right:12px;bottom:calc(env(safe-area-inset-bottom) + 60px);gap:0}.tm-vol-slider-wrap{display:none}.tm-vol-btn{width:44px;height:44px}.tm-vol-btn svg{width:22px;height:22px}.tm-progress-wrap{bottom:calc(env(safe-area-inset-bottom) + 16px);padding:12px 0}.tm-pill{font-size:12px;padding:6px 12px}.tm-author-panel{width:100%;height:100%;inset:0;border-left:none;border-top:none;border-radius:0;transform:translate(100%)}.tm-author-panel.active{transform:translate(0)}.tm-author-videos-grid{grid-template-columns:repeat(3,1fr)}.filter-row{flex-direction:column;gap:8px;padding:8px 0}.filter-row-title{min-width:auto;padding-top:0}.filter-toggle-btn span{display:none}.filter-toggle-btn{padding:0;border-radius:50%;width:34px;height:34px;align-items:center;justify-content:center;flex-shrink:0}}@media (prefers-reduced-motion: reduce){#tm-tiktok-modal,#tm-tiktok-modal.active,.filter-expand-panel{transition:opacity .15s ease-out;transform:none;animation:none}.mobile-dropdown,.mobile-dropdown.open{transition:opacity .15s ease-out,visibility .15s ease-out;transform:none;animation:none}.site-switch-dropdown,.site-switch-wrap.active .site-switch-dropdown{transition:opacity .15s ease-out;transform:translate(-50%);animation:none}.tm-comment-panel,.tm-author-panel{opacity:0;visibility:hidden;pointer-events:none;transform:none;transition:opacity .15s ease-out,visibility .15s ease-out;animation:none}.tm-comment-panel.active,.tm-author-panel.active{opacity:1;visibility:visible;pointer-events:auto;transform:none;transition:opacity .15s ease-out,visibility .15s ease-out;animation:none}.media-card{opacity:1}.media-card,.hc-card,.retry-btn,.nav-item,.sort-btn,.mobile-circle-btn,.tm-btn,.tm-action .icon,.tm-vol-btn,.back-to-rankings-btn,.filter-toggle-btn,.filter-option-btn{transition:opacity .1s ease-out;transform:none;animation:none!important}}';
  const _Sandbox = class _Sandbox2 {
    constructor() {
      this.appRoot = null;
    }
    static getInstance() {
      if (!_Sandbox2._instance) {
        _Sandbox2._instance = new _Sandbox2();
      }
      return _Sandbox2._instance;
    }
    async unregisterHostServiceWorkers() {
      if (typeof navigator === "undefined" || !navigator.serviceWorker) return;
      try {
        const registrations = await navigator.serviceWorker.getRegistrations();
        for (const reg of registrations) {
          const success = await reg.unregister();
          if (success) {
            log("Sandbox: Unregistered host Service Worker successfully");
          }
        }
      } catch (err) {
        console.warn("X-Flow: Failed to clean host Service Workers", err);
      }
    }
    async initialize() {
      if (this.appRoot) return;
      void this.unregisterHostServiceWorkers();
      try {
        try {
          const OriginalURL = window.URL;
          window.URL = new Proxy(OriginalURL, {
            construct(target, args) {
              if (args.length > 1 && (args[1] === null || args[1] === void 0)) {
                return new target(args[0]);
              }
              return new target(...args);
            }
          });
        } catch (_) {
        }
        const styleTarget = document.head || document.documentElement;
        if (styleTarget && !document.querySelector('meta[name="referrer"]')) {
          const mr = document.createElement("meta");
          mr.name = "referrer";
          mr.content = "no-referrer";
          styleTarget.appendChild(mr);
        }
        document.querySelectorAll('style[data-xflow-app="1"]').forEach((el) => el.remove());
        const style = document.createElement("style");
        style.setAttribute("data-xflow-app", "1");
        style.textContent = appCssText;
        styleTarget?.appendChild(style);
        const fontFrag = document.createDocumentFragment();
        const preconnect1 = document.createElement("link");
        preconnect1.rel = "preconnect";
        preconnect1.href = "https://fonts.googleapis.com";
        fontFrag.appendChild(preconnect1);
        const preconnect2 = document.createElement("link");
        preconnect2.rel = "preconnect";
        preconnect2.href = "https://fonts.gstatic.com";
        preconnect2.crossOrigin = "";
        fontFrag.appendChild(preconnect2);
        const fontLink = document.createElement("link");
        fontLink.rel = "stylesheet";
        fontLink.href = "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Manrope:wght@400;500;600;700&family=Syne:wght@500;700;800&display=swap";
        fontLink.media = "print";
        fontLink.onload = function() {
          this.media = "all";
        };
        fontFrag.appendChild(fontLink);
        styleTarget?.appendChild(fontFrag);
        this.splashProgress(30);
        this.splashProgress(60);
        this.appRoot = this.ensureAppRoot();
        this.appRoot.dataset.xflowState = "booting";
        log("Sandbox: document.open() clean slate ready");
        const layout = new Layout();
        layout.init(this.appRoot);
        setTimeout(() => {
          void this.checkNetworkInBackground();
        }, 3e3);
        this.splashProgress(100);
        this.appRoot.dataset.xflowState = "ready";
        perfMark("xf:sandbox-ready");
        perfMeasure("xf:boot-duration", "xf:early-boot", "xf:sandbox-ready");
      } catch (e) {
        console.error("X-Flow Sandbox init error:", e);
        this.appRoot = this.appRoot || document.getElementById("xflow-app-root");
        if (this.appRoot) this.appRoot.dataset.xflowState = "failed";
      } finally {
        await this.hideSplash();
      }
    }
    ensureAppRoot() {
      let body = document.body;
      if (!body && document.documentElement) {
        body = document.createElement("body");
        document.documentElement.appendChild(body);
      }
      body?.classList.add("xf-boot-body");
      const existingRoot = document.getElementById("xflow-app-root");
      if (existingRoot && existingRoot.nodeType === 1) {
        return existingRoot;
      }
      log("Sandbox: appRoot missing after document.write() \u2014 rebuilding shell");
      if (body) {
        const preservedIds =  new Set(["xflow-splash", "xflow-net-banner"]);
        Array.from(body.children).forEach((child) => {
          const tag = child.tagName?.toLowerCase();
          if (!preservedIds.has(child.id) && tag !== "xflow-confirm-dialog") {
            child.remove();
          }
        });
      }
      const rebuiltRoot = document.createElement("div");
      rebuiltRoot.id = "xflow-app-root";
      body?.prepend(rebuiltRoot);
      return rebuiltRoot;
    }
    splashProgress(pct) {
      const bar = document.getElementById("xflow-splash-bar");
      if (bar) bar.style.width = pct + "%";
    }
    hideSplash() {
      return new Promise((resolve) => {
        const splash = document.getElementById("xflow-splash");
        if (!splash) {
          resolve();
          return;
        }
        setTimeout(() => {
          splash.classList.add("xflow-splash-hiding");
          setTimeout(() => {
            splash.remove();
            resolve();
          }, 600);
        }, 200);
      });
    }
    async checkNetworkInBackground() {
      try {
        const TIMEOUT = _Sandbox2.PROBE_TIMEOUT;
        const probeImage = () => {
          return new Promise((resolve) => {
            const img = new Image();
            const timer = setTimeout(() => resolve(false), TIMEOUT);
            img.onload = () => {
              clearTimeout(timer);
              resolve(true);
            };
            img.onerror = () => {
              clearTimeout(timer);
              resolve(true);
            };
            img.src = "https://pbs.twimg.com/profile_images/1/normal.jpg?" + Date.now();
          });
        };
        const probeVideo = () => {
          return new Promise((resolve) => {
            const timer = setTimeout(() => resolve(false), TIMEOUT);
            const gmXhr = typeof GM_xmlhttpRequest === "function" ? GM_xmlhttpRequest : typeof GM !== "undefined" && GM && typeof GM.xmlHttpRequest === "function" ? GM.xmlHttpRequest.bind(GM) : null;
            if (!gmXhr) {
              clearTimeout(timer);
              resolve(false);
              return;
            }
            try {
              gmXhr({
                method: "HEAD",
                url: "https://video.twimg.com/ext_tw_video/1/pu/vid/avc1/270x480/probe.mp4?" + Date.now(),
                timeout: TIMEOUT,
                onload: () => {
                  clearTimeout(timer);
                  resolve(true);
                },
                onerror: () => {
                  clearTimeout(timer);
                  resolve(false);
                },
                ontimeout: () => {
                  clearTimeout(timer);
                  resolve(false);
                }
              });
            } catch {
              clearTimeout(timer);
              resolve(false);
            }
          });
        };
        const [imgOk, videoOk] = await Promise.all([probeImage(), probeVideo()]);
        if (imgOk && videoOk) {
          log("Network check: OK");
          return;
        }
        log(`Network check failed: image=${imgOk}, video=${videoOk}`);
        this.showNetworkBanner();
      } catch (error) {
        console.error("X-Flow network check error:", error);
      }
    }
    showNetworkBanner() {
      if (document.getElementById("xflow-net-banner")) return;
      const banner = document.createElement("div");
      banner.id = "xflow-net-banner";
      banner.innerHTML = [
        '<div class="xflow-net-banner-inner">',
        `<span class="xflow-net-banner-title">${escapeHtml(t("netBannerTitle"))}</span>`,
        "<br>",
        `<span class="xflow-net-banner-desc">${escapeHtml(t("netBannerDesc"))}</span>`,
        "</div>",
        '<button type="button" id="xflow-net-banner-close" class="xflow-net-banner-close">\u2715</button>'
      ].join("");
      document.body.appendChild(banner);
      const closeBanner = () => {
        banner.classList.add("hiding");
        setTimeout(() => banner.remove(), 350);
      };
      document.getElementById("xflow-net-banner-close")?.addEventListener("click", closeBanner);
      setTimeout(() => {
        if (banner.parentElement) {
          closeBanner();
        }
      }, 15e3);
    }
  };
  _Sandbox.PROBE_TIMEOUT = 4e3;
  let Sandbox = _Sandbox;
  const _clearEarlyBootArtifacts = () => {
    document.getElementById("xflow-preboot-banner-style")?.remove();
    document.getElementById("xflow-preboot-veil-style")?.remove();
  };
  const _CF_CHALLENGE_SELECTOR = '#challenge-form,#cf-challenge-running,#challenge-running,#challenge-stage,#turnstile-wrapper,.cf-browser-verification,input[name="cf_chl_tk"],form[action*="__cf_chl_"],script[src*="/cdn-cgi/challenge-platform/"],script[src*="challenges.cloudflare.com/turnstile"]';
  const _isCloudflareChallenge = () => {
    const title = String(document.title || "").trim();
    return Boolean(
      window._cf_chl_opt || title === "Just a moment..." || title === "\u8BF7\u7A0D\u5019..." || title === "Attention Required! | Cloudflare" || title === "Checking your browser..." || typeof document.querySelector === "function" && document.querySelector(_CF_CHALLENGE_SELECTOR)
    );
  };
  const _appRoot = document.getElementById("xflow-app-root");
  const _appHealthy = !!_appRoot?.querySelector(".app-layout") && _appRoot?.dataset.xflowState === "ready";
  const _hasInitFlag = !!window.__XFLOW_INIT__;
  const _isBooting = _hasInitFlag && (_appRoot?.dataset.xflowState === "booting" || !!document.getElementById("xflow-splash"));
  if (_hasInitFlag && (_appHealthy || _isBooting)) {
    if (_appHealthy) {
      _clearEarlyBootArtifacts();
      console.info("X-Flow: duplicate bootstrap detected, app already healthy");
    } else {
      console.info("X-Flow: duplicate bootstrap detected while booting, skipping");
    }
  } else {
    const _isXiaoHuangNiao = window.location.hostname.includes("xiaohuangniao.me");
    if (_isXiaoHuangNiao) {
      console.info("X-Flow: Running on xiaohuangniao.me, aborting takeover.");
      _clearEarlyBootArtifacts();
      const root = document.documentElement;
      if (root) {
        root.style.background = "";
        root.style.overflow = "";
      }
      throw new Error("X-Flow: Aborted on xiaohuangniao.me");
    }
    if (_isCloudflareChallenge()) {
      console.warn("X-Flow: Cloudflare challenge page detected, aborting takeover.");
      _clearEarlyBootArtifacts();
      const root = document.documentElement;
      if (root) {
        root.style.background = "";
        root.style.overflow = "";
      }
      throw new Error("X-Flow: Aborted due to Cloudflare challenge");
    }
    window.__XFLOW_INIT__ = true;
    if (window.self !== window.top) throw new Error("X-Flow: abort in iframe");
    try {
      const root = document.documentElement;
      if (root && !document.getElementById("xflow-preboot-veil-style")) {
        root.style.background = "#000";
        root.style.overflow = "hidden";
        const veilStyle = document.createElement("style");
        veilStyle.id = "xflow-preboot-veil-style";
        veilStyle.textContent = 'html,body{background:#000!important;}html::before{content:"";position:fixed;inset:0;z-index:2147483647;background:#000;pointer-events:none;}';
        (document.head || root).appendChild(veilStyle);
      }
    } catch (_) {
    }
    try {
      window.onerror = () => true;
    } catch (_) {
    }
    window.addEventListener("unhandledrejection", (e) => {
      e.preventDefault();
    });
    window.addEventListener("error", (e) => {
      e.preventDefault();
      e.stopImmediatePropagation();
    }, true);
    try {
      window.location.replace = () => {
      };
    } catch (_) {
    }
    try {
      window.location.assign = () => {
      };
    } catch (_) {
    }
    try {
      window.location.reload = () => {
      };
    } catch (_) {
    }
    try {
      window.history.pushState = () => {
      };
    } catch (_) {
    }
    try {
      window.history.replaceState = () => {
      };
    } catch (_) {
    }
    try {
      window.__XFLOW_ORIG_OPEN__ = typeof window.open === "function" ? window.open.bind(window) : null;
    } catch (_) {
    }
    try {
      window.open = () => null;
    } catch (_) {
    }
    const _noop = () => {
    };
    try {
      const _sentinelTimerId = window.setTimeout(_noop, 0);
      if (typeof _sentinelTimerId === "number" && _sentinelTimerId > 0) {
        const _startId = Math.max(1, _sentinelTimerId - 500);
        for (let i = _startId; i < _sentinelTimerId; i++) {
          window.clearTimeout(i);
          window.clearInterval(i);
        }
        window.clearTimeout(_sentinelTimerId);
      }
    } catch (_) {
    }
    const _origRAF = typeof window.requestAnimationFrame === "function" ? window.requestAnimationFrame.bind(window) : null;
    try {
      window.requestAnimationFrame = () => 0;
    } catch (_) {
    }
    window.__XFLOW_ORIGIN__ = window.location.origin;
    window.__XFLOW_IS_ANIME__ = window.location.hostname.includes("anime");
    const _isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) || typeof navigator.maxTouchPoints === "number" && navigator.maxTouchPoints > 0;
    initI18n();
    perfMark("xf:early-boot");
    const _htmlContent = [
      "<head>",
      '<meta charset="utf-8">',
      '<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover">',
      '<meta name="theme-color" content="#000000">',
      '<meta name="referrer" content="no-referrer">',
      `<meta http-equiv="Content-Security-Policy" content="default-src 'self' 'unsafe-inline' data: blob:; script-src 'self' 'unsafe-inline' 'unsafe-eval'; frame-src 'none'; connect-src 'self' ${window.location.origin} https://video.twimg.com https://pbs.twimg.com https://x.com https://twitter.com https://raw.githubusercontent.com https://fonts.googleapis.com https://fonts.gstatic.com; img-src 'self' ${window.location.origin} https: data: blob:; media-src 'self' ${window.location.origin} https: blob:; style-src 'self' 'unsafe-inline' ${window.location.origin} https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; object-src 'none'; base-uri 'self' ${window.location.origin};">`,
      "<title>X-Flow</title>",
      '<style id="xflow-boot-style">',
      "html,body,body.xf-boot-body{margin:0;overflow:hidden;width:100dvw;height:100dvh;background:#000;}",
      "#xflow-app-root{width:100%;height:100%;background:var(--bg-base,#0D0D12);color:var(--text-100,#fff);overflow:hidden;position:relative;}",
      "#xflow-splash{position:fixed;inset:0;z-index:2147483647;background:linear-gradient(160deg,#0D0D12 0%,#131320 40%,#0D0D12 100%);display:flex;flex-direction:column;align-items:center;justify-content:center;font-family:-apple-system,BlinkMacSystemFont,sans-serif;color:#fff;transition:opacity 0.6s cubic-bezier(0.16,1,0.3,1),transform 0.6s cubic-bezier(0.16,1,0.3,1);will-change:opacity,transform;}",
      ".xf-splash-orb{position:absolute;width:260px;height:260px;border-radius:50%;background:radial-gradient(circle,rgba(130,80,255,0.15) 0%,transparent 70%);filter:blur(60px);pointer-events:none;animation:xf-glow 3s ease-in-out infinite alternate;}",
      ".xf-splash-logo{position:relative;filter:drop-shadow(0 0 24px rgba(130,80,255,0.4));animation:xf-float 2.5s ease-in-out infinite;}",
      ".xf-splash-brand{margin-top:24px;font-size:28px;font-weight:800;letter-spacing:2px;background:linear-gradient(135deg,#fff 0%,rgba(255,255,255,0.6) 100%);-webkit-background-clip:text;-webkit-text-fill-color:transparent;background-clip:text;}",
      ".xf-splash-tagline{margin-top:8px;font-size:12px;letter-spacing:4px;color:rgba(255,255,255,0.35);text-transform:uppercase;}",
      "#xflow-splash-status{margin-top:40px;font-size:13px;color:rgba(255,255,255,0.5);letter-spacing:1px;}",
      ".xf-splash-track{margin-top:16px;width:180px;height:2px;background:rgba(255,255,255,0.08);border-radius:2px;overflow:hidden;}",
      "#xflow-splash-bar{width:0%;height:100%;border-radius:2px;background:linear-gradient(90deg,#00F0FF,#8B5CF6,#FF1053);transition:width 0.4s cubic-bezier(0.16,1,0.3,1);}",
      "@keyframes xf-float{0%,100%{transform:translateY(0)}50%{transform:translateY(-8px)}}",
      "@keyframes xf-glow{0%{opacity:0.6;transform:scale(0.9)}100%{opacity:1;transform:scale(1.1)}}",
      "</style>",
      "</head>",
      '<body class="xf-boot-body">',
      '<div id="xflow-app-root"></div>',
      '<div id="xflow-splash">',
      '<div class="xf-splash-orb"></div>',
      '<svg class="xf-splash-logo" viewBox="0 0 24 24" width="56" height="56" fill="url(#splash-grad)">',
      '<defs><linearGradient id="splash-grad" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#00F0FF"/><stop offset="100%" stop-color="#FF1053"/></linearGradient></defs>',
      '<path d="M12 2L2 22h20L12 2zm0 6l6 12H6l6-12z"/>',
      "</svg>",
      '<div class="xf-splash-brand">X-FLOW</div>',
      `<div class="xf-splash-tagline">${escapeHtml(t("splashTagline"))}</div>`,
      `<div id="xflow-splash-status">${escapeHtml(t("splashInit"))}</div>`,
      '<div class="xf-splash-track">',
      '<div id="xflow-splash-bar"></div>',
      "</div>",
      "</div>",
      "</body>"
    ].join("");
    const _writeCleanInnerHtml = () => {
      const rootEl = document.documentElement;
      if (!rootEl) return false;
      if (document.readyState !== "complete") {
        try {
          window.stop();
        } catch (_) {
        }
      }
      rootEl.innerHTML = _htmlContent;
      return true;
    };
    const _applyCleanSlate = (onReady) => {
      if (_isMobile) {
        if (_writeCleanInnerHtml()) {
          onReady();
          return;
        }
        let applied = false;
        let docObserver = null;
        let pollTimer = null;
        let stopPollTimer = null;
        const cleanupWaiters = () => {
          docObserver?.disconnect();
          docObserver = null;
          if (pollTimer !== null) {
            clearInterval(pollTimer);
            pollTimer = null;
          }
          if (stopPollTimer !== null) {
            clearTimeout(stopPollTimer);
            stopPollTimer = null;
          }
        };
        const applyOnce = () => {
          if (applied) return false;
          if (_writeCleanInnerHtml()) {
            applied = true;
            cleanupWaiters();
            onReady();
            return true;
          }
          return false;
        };
        try {
          docObserver = new MutationObserver(() => {
            applyOnce();
          });
          docObserver.observe(document, { childList: true });
        } catch (_) {
        }
        try {
          pollTimer = setInterval(() => {
            applyOnce();
          }, 20);
          stopPollTimer = setTimeout(() => {
            if (pollTimer !== null) {
              clearInterval(pollTimer);
              pollTimer = null;
            }
          }, 3e3);
        } catch (_) {
        }
        try {
          window.addEventListener("DOMContentLoaded", () => {
            applyOnce();
          }, { once: true });
        } catch (_) {
        }
        return;
      }
      try {
        document.open();
        document.write('<!DOCTYPE html><html lang="zh-CN">' + _htmlContent + "</html>");
        document.close();
      } catch (_) {
      }
      if (!document.getElementById("xflow-app-root")) {
        _writeCleanInnerHtml();
      }
      onReady();
    };
    try {
      if (_origRAF) window.requestAnimationFrame = _origRAF;
    } catch (_) {
    }
    try {
      window.onerror = (msg) => {
        if (typeof msg === "string" && (msg.includes("React") || msg.includes("#418") || msg.includes("hydrat") || msg.includes("Minified") || msg.includes("__next") || msg.includes("NEXT"))) {
          return true;
        }
        return false;
      };
    } catch (_) {
    }
    try {
      const _origCreate = document.createElement.bind(document);
      document.createElement = function(tag, options) {
        const el = _origCreate(tag, options);
        if (String(tag).toLowerCase() === "iframe") {
          el.setAttribute("sandbox", "allow-scripts allow-same-origin");
        }
        return el;
      };
    } catch (_) {
    }
    try {
      const _observeTarget = document.documentElement || document;
      new MutationObserver((mutations) => {
        if (!document.querySelector('meta[name="referrer"]')) {
          const mr = document.createElement("meta");
          mr.name = "referrer";
          mr.content = "no-referrer";
          if (document.head) document.head.appendChild(mr);
        }
        for (const m of mutations) {
          for (const node of m.addedNodes) {
            if (node.tagName === "IFRAME") {
              const iframe = node;
              if (!iframe.hasAttribute("sandbox") || iframe.getAttribute("sandbox").includes("allow-top-navigation")) {
                iframe.setAttribute("sandbox", "allow-scripts allow-same-origin");
              }
            }
          }
        }
      }).observe(_observeTarget, { childList: true, subtree: true });
    } catch (_) {
    }
    console.log("X-Flow v6 Pro: 3-layer defense active \u2014 clean slate");
    const _removeSplash = () => {
      document.getElementById("xflow-splash")?.remove();
    };
    let _xflowInitStartedAt = Date.now();
    const _bootSandbox = (instance) => {
      _xflowInitStartedAt = Date.now();
      initI18n();
      void instance.initialize().then(() => {
        window.dispatchEvent(new Event("xflow:booted"));
        _clearEarlyBootArtifacts();
      }).catch((error) => {
        console.error("X-Flow: fatal init error", error);
        const appRoot = document.getElementById("xflow-app-root");
        if (appRoot) appRoot.dataset.xflowState = "failed";
        _removeSplash();
        _clearEarlyBootArtifacts();
      });
    };
    _applyCleanSlate(() => {
      _bootSandbox(Sandbox.getInstance());
    });
    const _verifyAndRecover = () => {
      const appRoot = document.getElementById("xflow-app-root");
      const hasAppStyle = !!document.querySelector('style[data-xflow-app="1"]');
      const splash = document.getElementById("xflow-splash");
      if (splash) {
        const splashAge = Date.now() - _xflowInitStartedAt;
        if (appRoot?.dataset.xflowState === "booting" && splashAge < 4e3) return;
        console.warn("X-Flow: splash stuck beyond boot window \u2014 force removing");
        splash.remove();
      }
      const shellReady = !!appRoot?.querySelector(".app-layout") && !!appRoot?.querySelector("#main-scroll");
      if (shellReady && appRoot?.dataset.xflowState === "ready" && hasAppStyle) {
        if (document.body) {
          const allowedIds =  new Set(["xflow-app-root", "xflow-splash", "xflow-net-banner"]);
          Array.from(document.body.children).forEach((child) => {
            const tag = child.tagName?.toLowerCase();
            if (!allowedIds.has(child.id) && tag !== "xflow-confirm-dialog" && !child.classList?.contains("xflow-confirm-overlay")) {
              child.remove();
            }
          });
        }
        return;
      }
      console.warn(`X-Flow: app shell unhealthy (state=${appRoot?.dataset.xflowState ?? "missing"}, style=${hasAppStyle}) \u2014 re-injecting!`);
      let body = document.body;
      if (!body && document.documentElement) {
        body = document.createElement("body");
        document.documentElement.appendChild(body);
      }
      if (body) {
        body.innerHTML = "";
        body.classList.add("xf-boot-body");
      }
      const newRoot = document.createElement("div");
      newRoot.id = "xflow-app-root";
      newRoot.dataset.xflowState = "recovering";
      body?.appendChild(newRoot);
      const headTarget = document.head || document.documentElement;
      if (headTarget && !document.querySelector('meta[name="theme-color"]')) {
        const mt = document.createElement("meta");
        mt.name = "theme-color";
        mt.content = "#000000";
        headTarget.appendChild(mt);
      }
      if (headTarget && !document.querySelector('meta[name="referrer"]')) {
        const mr = document.createElement("meta");
        mr.name = "referrer";
        mr.content = "no-referrer";
        headTarget.appendChild(mr);
      }
      if (headTarget && !document.querySelector('meta[http-equiv="Content-Security-Policy"]')) {
        const csp = document.createElement("meta");
        csp.httpEquiv = "Content-Security-Policy";
        csp.content = `default-src 'self' 'unsafe-inline' data: blob:; script-src 'self' 'unsafe-inline' 'unsafe-eval'; frame-src 'none'; connect-src 'self' ${window.location.origin} https://video.twimg.com https://pbs.twimg.com https://x.com https://twitter.com https://raw.githubusercontent.com https://fonts.googleapis.com https://fonts.gstatic.com; img-src 'self' ${window.location.origin} https: data: blob:; media-src 'self' ${window.location.origin} https: blob:; style-src 'self' 'unsafe-inline' ${window.location.origin} https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; object-src 'none'; base-uri 'self' ${window.location.origin};`;
        headTarget.appendChild(csp);
      }
      Sandbox._instance = null;
      const freshSandbox = Sandbox.getInstance();
      _bootSandbox(freshSandbox);
    };
    if (_isMobile) {
      window.addEventListener("DOMContentLoaded", _verifyAndRecover, { once: true });
      window.addEventListener("load", _verifyAndRecover, { once: true });
      setTimeout(_verifyAndRecover, 1500);
    }
    setTimeout(_verifyAndRecover, 3e3);
    setTimeout(_verifyAndRecover, 6e3);
    setTimeout(() => {
      try {
        window.onerror = null;
      } catch (_) {
      }
    }, 1e4);
  }
})();

