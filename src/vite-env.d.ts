/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly BASE_URL: string;
}

declare const __CA_BUILD__: string;

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
