/// <reference types="astro/client" />

interface ImportMetaEnv {
  readonly PORTFOLIO_DATA_MODE?: 'fixture' | 'local'
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
