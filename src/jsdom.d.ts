// @types/jsdom pulls the DOM lib into the whole program; src/mermaid/env.ts needs only this.
declare module 'jsdom' {
  export class JSDOM {
    constructor(html?: string)
    readonly window: import('dompurify').WindowLike & { CSSStyleSheet: unknown }
  }
}
