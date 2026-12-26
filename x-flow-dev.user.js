// ==UserScript==
// @name         X-Flow (Dev Loader)
// @namespace    xflow.loadingi.local
// @version      8.0.0-dev
// @description  Dev loader for X-Flow. Real-time loads the local build from dist directory.
// @author       Chris_C
// @match        *://pektino.com/*
// @match        *://*.pektino.com/*
// @match        *://x-ero-anime.com/*
// @match        *://*.x-ero-anime.com/*
// @match        *://truvaze.com/*
// @match        *://*.truvaze.com/*
// @match        *://twitter-ero-video-ranking.com/*
// @match        *://*.twitter-ero-video-ranking.com/*
// @match        *://twihub.net/*
// @match        *://*.twihub.net/*
// @match        *://twihub.link/*
// @match        *://*.twihub.link/*
// @match        *://twikeep.com/*
// @match        *://*.twikeep.com/*
// @match        *://twiidol.com/*
// @match        *://*.twiidol.com/*
// @match        *://twiigle.com/*
// @match        *://*.twiigle.com/*
// @match        *://monsnode.com/*
// @match        *://*.monsnode.com/*
// @match        *://twivideo.net/*
// @match        *://*.twivideo.net/*
// @match        *://xiaohuangniao.me/*
// @match        *://*.xiaohuangniao.me/*
// @match        *://twidouga.net/*
// @match        *://*.twidouga.net/*
// @match        *://javtwi.com/*
// @match        *://*.javtwi.com/*
// @match        *://xhotvideo.com/*
// @match        *://*.xhotvideo.com/*
// @match        *://uraaka-times.com/*
// @match        *://*.uraaka-times.com/*
// @match        *://twixive.net/*
// @match        *://*.twixive.net/*
// @connect      pektino.com
// @connect      x-ero-anime.com
// @connect      video.twimg.com
// @connect      pbs.twimg.com
// @connect      truvaze.com
// @connect      twitter-ero-video-ranking.com
// @connect      twihub.net
// @connect      twihub.link
// @connect      twixive.net
// @connect      data.twixive.net
// @connect      api.twixive.net
// @connect      *
// @grant        GM_xmlhttpRequest
// @grant        GM_setValue
// @grant        GM_getValue
// @grant        GM_deleteValue
// @grant        GM_setClipboard
// @grant        GM_openInTab
// @grant        GM_addValueChangeListener
// @grant        GM_removeValueChangeListener
// @run-at       document-start
// @noframes     true
// @require      file:///Users/chen/My_Disk/coding_2026/X-Flow/dist/userscript/x-flow.user.js
// ==/UserScript==

// 开发调试说明：
// 1. 本地产物直连：将上方 @require 修改为本机仓库 dist/userscript/x-flow.user.js 的 file:// 绝对路径（macOS/Windows 通用）；
// 2. 热更新调试：运行 `npm run dev` 后直接安装终端输出的 http://localhost:5173/ 开发脚本，无需手动维护此文件。
console.log('[X-Flow] Dev Loader active.');
