/// <reference types="vite/client" />

declare const GM_xmlhttpRequest: (options: any) => void;
declare const GM_getValue: (key: string, defaultValue?: any) => any;
declare const GM_setValue: (key: string, value: any) => void;
declare const GM_info: any;
declare const GM: any;

declare const GM_addValueChangeListener: (key: string, callback: (key: string, oldValue: any, newValue: any, remote: boolean) => void) => number;
declare const GM_removeValueChangeListener: (listenerId: number) => void;
declare const GM_deleteValue: (key: string) => void;
declare const GM_setClipboard: (data: string, info?: any) => void;
declare const GM_openInTab: (url: string, options?: any) => void;
declare const GM_addStyle: ((css: string) => void) | undefined;
