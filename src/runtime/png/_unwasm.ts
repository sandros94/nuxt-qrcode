/// <reference types="./wasm" />

// Nitro 2 can externalize Takumi's loader in dev. Give unwasm the actual module import.
export { default } from '@takumi-rs/wasm/takumi_wasm_bg.wasm?module'
