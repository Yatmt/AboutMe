/**
 * G—02's plates can be dragged back into register. The buttons in the markup
 * are the source of truth; a drag only works out how many slots the plate
 * travelled and asks scripts/gate/scenes.ts to make the same move
 * (`gate:plate-move`), then lets go of the transform it borrowed.
 */
import { defineEffect, gsap, TIER } from '../kernel'
import { Draggable } from 'gsap/Draggable'
import { qa } from '../guards'

gsap.registerPlugin(Draggable)

export default defineEffect({
  id: 'gate-plates',
  minTier: TIER.MOBILE,
  when: () => !!document.querySelector('[data-plates]'),
  targets: '[data-plate]',

  run({ gsap }) {
    const host = document.querySelector<HTMLElement>('[data-plates]')
    if (!host) return
    const drags = qa('[data-plate]').flatMap((plate) =>
      Draggable.create(plate, {
        type: 'y',
        trigger: plate.querySelector('.plate-grip') ?? plate,
        bounds: host,
        zIndexBoost: true,
        onPress() { gsap.to(plate, { scale: 1.03, duration: 0.15 }) },
        onRelease() {
          const list = Array.from(host.querySelectorAll('[data-plate]'))
          const index = list.indexOf(plate)
          const pitch = (plate as HTMLElement).offsetHeight + 14
          const delta = Math.round(this.y / pitch)
          gsap.set(plate, { y: 0, scale: 1 })
          if (delta) host.dispatchEvent(new CustomEvent('gate:plate-move', { detail: { index, delta } }))
          else gsap.fromTo(plate, { y: this.y }, { y: 0, duration: 0.3, ease: 'back.out(2)' })
        },
      })
    )
    const onRegistered = () => gsap.fromTo(qa('[data-plate]'), { x: -6 }, { x: 0, duration: 0.5, stagger: 0.06, ease: 'power3.out' })
    window.addEventListener('gate:registered', onRegistered)
    return () => {
      drags.forEach((d) => d.kill())
      window.removeEventListener('gate:registered', onRegistered)
    }
  },
})
