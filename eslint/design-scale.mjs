// House design rules from "words that stop AI from building ugly UIs", checked on every class string.
const TYPE = /^-?!?text-(xs|sm|base|lg|\d?xl|body-sm|figure(-lg)?|clause|\[\d.*\])$/
const SPACE = /^!?-?(p[xytrblse]?|m[xytrblse]?|gap(-[xy])?|space-[xy]|inset(-[xy])?|top|right|bottom|left|start|end)-(\d+\.\d+|[3579]|1[13579]|\[\d.*\])$/
const ACCENT = /(marigold|accent-wash|accent-fg)/
const MOTION = /^(transition|transition-all|animate-(spin|ping|bounce))$/
const STATE = /(^|:)(aria-pressed|aria-selected|focus-visible|data-\[state=on\])$/

const messages = {
  type: '"{{cls}}" is off the type scale. Use one of four sizes on a 1.25 ratio: text-caption (12), text-body (15), text-heading (19), text-title (24).',
  space: '"{{cls}}" is off the 8 px grid. Use even steps (2 = 8 px, 4, 6, 8 …) or 1, the 4 px half-step for tight inner gaps.',
  motion: '"{{cls}}" animates more than the house allows. Motion is the button press and the checklist chevron, 150 ms ease-out: use transition-colors or transition-[background-color,border-color,color] with duration-150 ease-out, and a skeleton (animate-pulse) instead of a spinner.',
  accent: '"{{cls}}" paints the accent on something that is not an action. Marigold marks actions only: use <Button> (default variant) for the one primary action, prefix selected/focused state with aria-pressed:, aria-selected: or focus-visible:, and use fg-*/line tokens for everything else.',
}

const rule = {
  meta: { type: 'problem', messages, schema: [] },
  create(ctx) {
    const inUi = ctx.filename.includes('/components/ui/')
    const check = (node, text) => {
      for (const cls of text.split(/\s+/)) {
        const parts = cls.split(':')
        const util = parts.at(-1)
        const variants = parts.slice(0, -1).join(':')
        const id = TYPE.test(util) ? 'type' : SPACE.test(util) ? 'space' : MOTION.test(util) ? 'motion' : !inUi && ACCENT.test(util) && !STATE.test(variants) ? 'accent' : null
        if (id) ctx.report({ node, messageId: id, data: { cls } })
      }
    }
    return {
      Literal: (n) => typeof n.value === 'string' && check(n, n.value),
      TemplateElement: (n) => check(n, n.value.raw),
    }
  },
}

const house = { rules: { 'design-scale': rule } }
export default house
