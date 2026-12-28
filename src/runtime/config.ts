import { mergeStyle } from './core/style'
import type { QRcodeOptions, QRcodeSettings } from './core/svg/render'

/** Executable defaults shared by Vue and Nitro through app.config.ts. */
export type QRcodeAppConfig = QRcodeOptions

export function resolveDefaults(runtime: QRcodeSettings, app?: QRcodeAppConfig): QRcodeOptions {
  return app ? mergeStyle(app, runtime) : runtime
}

declare module '@nuxt/schema' {
  interface AppConfigInput {
    qrcode?: QRcodeAppConfig
  }
  interface AppConfig {
    qrcode?: QRcodeAppConfig
  }
  interface SharedAppConfig {
    qrcode?: QRcodeAppConfig
  }
}
