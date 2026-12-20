/* eslint-disable */
// Hyaline Level â€” Originkit

"use client"

// Delivered by Originkit Â· stack: framer
// Paste into a Framer code component. Property controls included.
"use client"

import { animate, cancelFrame, frame, useMotionValue, useReducedMotion } from "motion/react"
import type { Transition, ValueAnimationTransition } from "motion/react"
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react"
import type {
    CSSProperties,
    FocusEvent as ReactFocusEvent,
    KeyboardEvent as ReactKeyboardEvent,
    PointerEvent as ReactPointerEvent,
} from "react"

/*
 * HyalineLevel â€” a stepped slider on a near-black track whose fill is a
 * pane of clear glass with a denser glass bead at its end for a thumb; ticks
 * mark every step, and while you drag a word above the thumb rides along
 * and rolls to the next step's name.
 *
 * At rest the two ends are captioned (Low â€¦ High); the track's dot grid
 * shows through the pane and the bead, the same dots in the same places,
 * and the bead hides the tick under it. Grab the thumb or the track and the
 * captions give way to the current step's name; cross into the next step
 * and the name rolls, up as the value rises and down as it falls. Let go
 * and the bead settles onto the nearest tick. Cover â†’ Solid makes the fill
 * one colour and the bead a light key instead.
 *
 * The glass sibling of EbonyGauge (same port, same motion), and one of four
 * glass blocks with the same ground, dots and glass (with VitreousBrim,
 * SeleniteChips and CharcoalShuttle). The track, ticks, labels and timing
 * are the clip's; see below.
 *
 * Built after the stepped slider in "Recording 2026-10-29 113321.mp4" (a
 * 922Ã—288 screen recording of a design-tool control sheet, spec'd
 * "160 Ã— 20 pt Â· r 4"), measured frame by frame at 30 fps:
 * - Track 160Ã—20 pt, radius 4; 3.5 px per pt, as the stepper and segmented
 *   control in the same sheet (558Ã—69 px in the steady shot).
 * - Thumb 12Ã—16 pt at a 2 pt inset, radius 2; the fill runs from the left
 *   end to 2 pt past the thumb's right edge, so the thumb sits inset in it.
 *   The thumb hides the tick under it; while in use the sheet's dot grid
 *   shows on it, and at rest it is plain. Here the glass shows the track's
 *   own dots at all times, lined up with the grid.
 * - Six ticks, one per step, 4 pt tall and ~0.7 pt wide, centred on the
 *   track at the thumb's centre for each step (first 8 pt in from the end,
 *   28.8 pt apart); darker than the track on it, lighter on the fill.
 * - The thumb follows the drag continuously and comes to rest exactly on a
 *   tick (centre 307.5 px for a tick at 308). The name follows the nearest
 *   tick: each change lands one or two frames after the thumb crosses the
 *   midpoint between ticks (558 / 458 / 358 px for ticks 608 / 508 / 408 â€¦
 *   on the way down).
 * - The name: 10.5 pt Inter Medium (cap 7.7 pt, as the stepper's numeral),
 *   baseline 8.6 pt above the track, centred on the thumb. Falling, the new
 *   name drops in from above while the old sinks out (High â†’ Medium at
 *   7.03 s, settled by 7.10 s); rising, the reverse. As agreed for the
 *   stepper it travels 1.2 cap heights with a 1.5 pt blur on the same
 *   0.18 s ease-out cubic, so the roll reads.
 * - End captions at the track's 2 pt inset, a much paler grey than the
 *   name. On release the name fades where it is (~70 ms), then the captions
 *   fade in (~70 ms).
 *
 * A black page, a near-black track with faint dots, and the
 * sheet's green fill and white thumb become glass: a tint strongest at the
 * top, a band of light across the top, a darker foot and a rim bright along
 * the top, laid once over the fill and twice over the bead, which also
 * casts a soft shadow. The ticks are faint on the track and brighter under
 * the glass; the name is near-white and the captions muted grey. Every one
 * of those is a colour on the panel, so a pale page is a matter of picking
 * them. Drawn
 * rather than filtered: a backdrop-filter would blur the same thing at a
 * per-frame cost and step its edges under a transform.
 *
 * Smooth through every tick: a drag does no React work at all. The names are
 * one vertical wheel scrolled by a motion value, each name's fade and blur
 * written from its distance to the wheel's position every frame, so a step
 * change is an animation, not a re-render (re-rendering on each step cost a
 * 30â€“50 ms frame per tick, read as the thumb catching on the ticks). The
 * grab and release fades are set on the elements directly, and the thumb
 * eases onto the pointer through one continuous per-frame follow rather
 * than a tween restarted on every pointer move.
 *
 * How it is built: one SVG for the track, dots, ticks, fill and thumb. The
 * track, dots and ticks are drawn once on the screen's pixel grid (device
 * pixel ratio Ã— any canvas zoom); the pane's width and the bead's position
 * are written straight from one motion value each frame, the fill's ticks
 * are fixed and clipped to the fill, and the bead's dots are the track's
 * lattice, one image, clipped to it. Nothing is laid
 * out per frame and nothing runs at rest. The pointer is mapped back
 * through Placement (offsets, any canvas zoom), so the thumb lands
 * under it; the track is an ARIA slider with arrow keys.
 */

// ---------------------------------------------------------------- constants

// The clip's frame. Lengths below are in pt, the clip's own spec unit.
const REF_W = 922
const REF_H = 288
const REF_ASPECT = REF_W / REF_H
const PT = 3.5 // clip px per pt at Scale 100 %
const CAP = 0.727 // Inter's cap height, in em
const NAME_FADE = 0.07 // s, the name fading out on release and the captions in after it
const KEY_SHOW = 900 // ms the name stays up after a keyboard step
const SHADOW = 0.35 // opacity of the soft shadow the glass casts on the fill
const SHADOW_DROP = 0.6 // pt the shadow sits below the thumb
const SHADOW_BLUR = 1 // pt, its blur
const MIN_ROLL = 0.6 // the wheel's names never sit closer than this many cap heights
// Hidden, yet still painted: an element going from opacity 0 to visible is
// rasterised on its first show, which cost a 20â€“40 ms frame on the first grab.
const HIDDEN = 0.001

const WEB_FONT = "Inter"
const WEB_FONT_CSS = "https://fonts.googleapis.com/css2?family=Inter:wght@100..900&display=swap"
const FALLBACK_STACK = '"Inter", "SF Pro Text", system-ui, sans-serif'

// ---------------------------------------------------------------- types

interface FontValue {
    fontFamily?: string
    fontWeight?: number | string
    fontStyle?: string
    letterSpacing?: string | number
}

export interface Ends {
    show: boolean
    start: string
    end: string
}

export interface Colors {
    track: string
    /** Hairline round the track, so it holds its edge on a black page. */
    edge: string
    /** The glass's tint, on the fill and the thumb. Keep it translucent; the dots show through. */
    glass: string
    /** The fill when Cover is Solid. */
    solid: string
    /** The thumb when Cover is Solid. */
    thumb: string
    /** Ticks on the track. */
    ticks: string
    /** Ticks on the fill. */
    fillTicks: string
    /** The end captions. */
    muted: string
    /** Grid dots on the track, seen through the glass as they are; transparent hides them. */
    dots: string
}

export interface Placement {
    x: number
    y: number
}

export interface Advanced {
    trackWidth: number
    trackHeight: number
    inset: number
    thumbWidth: number
    textSize: number
    nameGap: number
    tickHeight: number
    tickWidth: number
    dotPitch: number
    dotSize: number
    sheen: number
    rim: number
    rimWidth: number
    roll: number
    blur: number
    follow: number
}

export interface HyalineLevelProps {
    /** One name per step, left to right. */
    items?: string[]
    /** Which step it starts on, counting from 1. The panel row for 12 steps. */
    selected?: number
    /** Selected, as the panel shows it for 2â€¦11 steps (its range is 1 to that count). Used over `selected` when Items has that many. */
    selected2?: number
    selected3?: number
    selected4?: number
    selected5?: number
    selected6?: number
    selected7?: number
    selected8?: number
    selected9?: number
    selected10?: number
    selected11?: number
    /** The captions at the two ends, shown while the slider is at rest. */
    ends?: Partial<Ends>
    background?: string
    font?: FontValue
    /** The step's name above the thumb. */
    textColor?: string
    /** How big the slider draws in its frame. 100 % is the clip's framing. */
    scale?: number
    /** Track corner radius in pt; the fill shares it, the thumb takes it less the inset. */
    radius?: number
    /** The fill and thumb: clear glass over the dots, or solid colours (Colors â†’ Solid, Thumb). */
    cover?: "glass" | "solid"
    colors?: Partial<Colors>
    placement?: Partial<Placement>
    /** Drives the thumb settling onto a tick and the name's roll. */
    transition?: Transition
    advanced?: Partial<Advanced>
    /** Called with the step index (from 0) and its name (code use). */
    onChange?: (index: number, name: string) => void
    style?: CSSProperties
}

// ---------------------------------------------------------------- defaults

// The clip names four of its six steps (Low, Medium, High, Extra high on
// the second to fifth ticks); the outer two are named here to match.
const DEFAULT_ITEMS = ["Very low", "Low", "Medium", "High", "Extra high", "Max"]
const DEFAULT_SELECTED = 2
const DEFAULT_ENDS: Ends ={ show: true, start: "Low", end: "High" }
const DEFAULT_FONT: FontValue = { fontFamily: WEB_FONT, fontWeight: 500 }
const DEFAULT_COLORS: Colors = {
    track: "#121214",
    edge: "rgba(255, 255, 255, 0.08)",
    glass: "rgba(255, 255, 255, 0.14)",
    solid: "#3A3A3C",
    thumb: "#F4F4F5",
    ticks: "rgba(255, 255, 255, 0.24)",
    fillTicks: "rgba(255, 255, 255, 0.45)",
    muted: "#8E8E93",
    dots: "rgba(255, 255, 255, 0.12)",
}
const DEFAULT_PLACEMENT: Placement = { x: 0, y: 0 }

const DEFAULT_ADVANCED: Advanced = {
    trackWidth: 160,
    trackHeight: 20,
    inset: 2,
    thumbWidth: 12,
    textSize: 10.5,
    nameGap: 8.6,
    tickHeight: 4,
    tickWidth: 0.7,
    dotPitch: 2,
    dotSize: 0.3,
    sheen: 30,
    rim: 70,
    rimWidth: 0.35,
    roll: 120,
    blur: 1.5,
    follow: 16,
}

// easeOutCubic, as the stepper's roll; it also settles the thumb.
const DEFAULT_TRANSITION: Transition = { type: "tween", ease: [0.33, 1, 0.68, 1], duration: 0.18 }

// ---------------------------------------------------------------- helpers

// How many steps the slider draws for a given Items list (blank rows
// skipped, the defaults when fewer than two are left).
function itemCount(items: unknown): number {
    const named = Array.isArray(items) ? items.filter((s) => typeof s === "string" && s.trim()).length : 0
    return named >= 2 ? named : DEFAULT_ITEMS.length
}

// Selected is one row per step count, each a 1â€¦count stepper shown only
// while Items holds that many: a control's max cannot follow another control.
// Written out in full so the builder's Save defaults can still bake them.
const SELECTED_NOTE = "Which step it starts on, counting from the left."

const useIsoLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect

// The Font control may hand over a ready-made stack ("Inter", "Inter
// Placeholder", sans-serif); a bare name gets quoted.
function familyStack(family: string): string {
    if (family === WEB_FONT) return FALLBACK_STACK
    return /[",]/.test(family) ? `${family}, ${FALLBACK_STACK}` : `"${family}", ${FALLBACK_STACK}`
}

// The grid over the whole track, no padding: a square lattice whose pitch is
// a whole number of device pixels, so every gap is the same, with the slack
// split evenly between the two ends (half a gap to a gap each side). Dots
// the rounded corners cut off are left out. Each dot's top left, in px.
function gridDots(w: number, h: number, r: number, pitch: number, side: number, dev: number): [number, number][] {
    const p = Math.max(1, Math.round(pitch * dev))
    const s = Math.max(1, Math.round(side * dev))
    const W = Math.round(w * dev)
    const H = Math.round(h * dev)
    const nx = Math.floor((W - s) / p)
    const ny = Math.floor((H - s) / p)
    if (nx < 1 || ny < 1) return []
    const ox = Math.floor((W - (nx - 1) * p - s) / 2)
    const oy = Math.floor((H - (ny - 1) * p - s) / 2)
    const out: [number, number][] = []
    for (let j = 0; j < ny; j++) {
        for (let i = 0; i < nx; i++) {
            const x = (ox + i * p) / dev
            const y = (oy + j * p) / dev
            const ex = Math.max(0, r - Math.min(x + side / 2, w - x - side / 2))
            const ey = Math.max(0, r - Math.min(y + side / 2, h - y - side / 2))
            if (ex > 0 && ey > 0 && Math.hypot(ex, ey) > r - side) continue
            out.push([x, y])
        }
    }
    return out
}

// ---------------------------------------------------------------- component

/**
 * @framerSupportedLayoutWidth any
 * @framerSupportedLayoutHeight any
 * @framerIntrinsicWidth 922
 * @framerIntrinsicHeight 288
 */
function __OriginkitBase_HyalineLevel(props: HyalineLevelProps) {
    const {
        items: itemsProp = DEFAULT_ITEMS,
        ends = {"end":"High","show":true,"start":"Low"},
        background = "#000000",
        textColor = "#C4C4C4",
        font = {"variant":"Regular","fontSize":"16px","textAlign":"left","fontFamily":"Inter","fontWeight":500,"lineHeight":"1.5em","letterSpacing":"0em"},
        scale = 122,
        radius = 3,
        cover = "glass",
        colors = {"dots":"rgba(255, 255, 255, 0.12)","edge":"rgba(255, 255, 255, 0.08)","glass":"rgba(255, 255, 255, 0.14)","muted":"#8E8E93","solid":"#3A3A3C","thumb":"#F4F4F5","ticks":"rgba(255, 255, 255, 0.24)","track":"#121214","fillTicks":"rgba(255, 255, 255, 0.45)"},
        placement = {"x":0,"y":0,"tilt":0,"angle":0},
        transition = {"ease":[0.33,1,0.68,1],"mass":1,"type":"tween","damping":60,"duration":0.18,"stiffness":800},
        advanced = {"rim":70,"blur":1.5,"roll":120,"inset":2,"sheen":30,"follow":16,"dotSize":0.3,"nameGap":8.6,"dotPitch":2,"rimWidth":0.35,"textSize":10.5,"tickWidth":0.7,"thumbWidth":12,"tickHeight":4,"trackWidth":160,"trackHeight":20},
        onChange,
        style,
    } = props
    const named = (itemsProp ?? []).filter((s) => typeof s === "string" && s.trim())
    const items = named.length >= 2 ? named : DEFAULT_ITEMS
    const n = items.length
    const en = { ...DEFAULT_ENDS, ...ends }
    const col = { ...DEFAULT_COLORS, ...colors }
    // The panel shows one Selected row per step count, so its range always
    // ends at the last step; read the row that matches this count.
    const perCount = n >= 2 && n <= 11 ? props[`selected${n}` as `selected${2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11}`] : undefined
    const selected = typeof perCount === "number" ? perCount : props.selected ?? DEFAULT_SELECTED
    const selIdx = Math.min(n - 1, Math.max(0, Math.round(selected) - 1))
    const pl = { ...DEFAULT_PLACEMENT, ...placement }
    const adv = { ...DEFAULT_ADVANCED, ...advanced }
    const f = { ...DEFAULT_FONT, ...font }
    const reduced = !!useReducedMotion()
    const family =
        f.fontFamily && !/^(sans-serif|system-ui)$/i.test(String(f.fontFamily).trim()) ? String(f.fontFamily) : WEB_FONT
    // Prefixed, so another component on the page can never lend this one its clip.
    const uid = "hyaline" + useId().replace(/[^a-zA-Z0-9_-]/g, "")

    const rootRef = useRef<HTMLDivElement>(null)
    const [size, setSize] = useState({ w: REF_W, h: REF_H })
    const [dpr, setDpr] = useState(1)
    const [shown, setShown] = useState(1)
    const [focusRing, setFocusRing] = useState(false)

    const clampIdx = (i: number) => Math.min(n - 1, Math.max(0, Math.round(i)))
    // The step React knows about (aria, the resting state). While dragging
    // the live step is stepRef alone; React hears of it on release.
    const [step, setStep] = useState(selIdx)
    const stepRef = useRef(step)

    // ---------------------------------------------------------- frame

    const measureShown = () => {
        const root = rootRef.current
        if (!root || !root.offsetWidth) return
        const s = root.getBoundingClientRect().width / root.offsetWidth
        if (s > 0.05 && s < 20) setShown((q) => (Math.abs(q - s) > 0.004 ? s : q))
    }

    useIsoLayoutEffect(() => {
        const root = rootRef.current
        if (!root) return
        // Measure before the first paint. The host remounts the component
        // when some controls change (End Labels â†’ Show, Cover); waiting for
        // the observer drew one or two frames at the 922Ã—288 reference size,
        // zoomed and cropped, before it snapped back.
        const cs = getComputedStyle(root)
        const w0 = parseFloat(cs.width)
        const h0 = parseFloat(cs.height)
        if (w0 > 0 && h0 > 0) setSize((s) => (s.w === w0 && s.h === h0 ? s : { w: w0, h: h0 }))
        measureShown()
        const ro = new ResizeObserver((es) => {
            const r = es[0].contentRect
            if (r.width > 0 && r.height > 0) setSize((s) => (s.w === r.width && s.h === r.height ? s : { w: r.width, h: r.height }))
            measureShown()
        })
        ro.observe(root)
        return () => ro.disconnect()
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    useIsoLayoutEffect(() => {
        const upd = () => setDpr(Math.min(4, Math.max(1, window.devicePixelRatio || 1)))
        upd()
        window.addEventListener("resize", upd)
        return () => window.removeEventListener("resize", upd)
    }, [])

    // The default face comes from Google Fonts; Framer loads any other itself.
    useEffect(() => {
        if (family !== WEB_FONT || document.querySelector("link[data-hyaline-level-font]")) return
        const l = document.createElement("link")
        l.rel = "stylesheet"
        l.href = WEB_FONT_CSS
        l.dataset.hyalineLevelFont = "1"
        document.head.appendChild(l)
    }, [family])

    // ---------------------------------------------------------- geometry

    // One unit for the whole composition: the clip's frame, contained.
    const u = Math.min(size.h, size.w / REF_ASPECT) / REF_H
    const k = u * PT * Math.max(0.05, scale / 100) // layout px per pt
    const dev = dpr * shown // device px per layout px
    const snap = (v: number) => Math.round(v * dev) / dev
    const hair = (pt: number) => Math.max(1, Math.round(pt * k * dev)) / dev // never under one device px
    const px = (v: number) => `${(v * k).toFixed(3)}px`

    const th = snap(adv.trackHeight * k)
    const tw = snap(Math.max(adv.trackHeight * 2, adv.trackWidth) * k)
    const inset = snap(Math.min(adv.inset, adv.trackHeight / 3) * k)
    const thumbH = Math.max(0, th - 2 * inset)
    const thumbW = snap(Math.min(Math.max(1, adv.thumbWidth), adv.trackWidth / 3) * k)
    const trackR = Math.min(th / 2, Math.max(0, radius) * k)
    const thumbR = Math.min(thumbW / 2, thumbH / 2, Math.max(0, trackR - inset))
    // The thumb's centre for each step, in track px.
    const cMin = inset + thumbW / 2
    const cMax = tw - inset - thumbW / 2
    const stepX = (i: number) => cMin + (i * (cMax - cMin)) / Math.max(1, n - 1)
    const nearest = (c: number) => clampIdx(((c - cMin) / Math.max(1e-6, cMax - cMin)) * (n - 1))

    // The name above: cap top to the track's top, so the whole piece (name
    // and track) is centred in the frame rather than the track alone.
    const capH = CAP * adv.textSize * k
    const nameBase = adv.nameGap * k // baseline to track top
    const above = capH + nameBase
    const cx = snap(size.w / 2 + (pl.x / 100) * size.w)
    const cy = snap(size.h / 2 + (pl.y / 100) * size.h)
    const trackTop = snap(-th / 2 + above / 2)
    // A 2D translate only: no 3D layer to soften the type under zoom.
    const turn = `translate(${cx}px, ${cy}px)`

    // The name wheel: names stacked Roll apart; mPos is the step it shows.
    const spacing = Math.max(MIN_ROLL, adv.roll / 100) * capH
    const blurPx = reduced ? 0 : Math.max(0, adv.blur) * k

    // ---------------------------------------------------------- motion

    const mC = useMotionValue(stepX(step)) // the thumb's centre, track px
    const mPos = useMotionValue(step) // the wheel's position, in steps
    const live = useRef({ stepX, nearest, n, items, onChange, transition, reduced, adv, cMin, cMax })
    live.current = { stepX, nearest, n, items, onChange, transition, reduced, adv, cMin, cMax }
    const dragging = useRef(false)
    const keyTimer = useRef(0)
    const mounted = useRef(false)

    const trackRef = useRef<HTMLDivElement>(null)
    const endsRef = useRef<HTMLDivElement>(null)
    const nameRef = useRef<HTMLDivElement>(null)
    const wheelRef = useRef<HTMLDivElement>(null)
    const nameEls = useRef<(HTMLDivElement | null)[]>([])

    // Grab and release: the name up, the captions down, set on the elements
    // so it costs no render.
    const activeRef = useRef(false)
    const setActive = (on: boolean) => {
        if (activeRef.current === on) return
        activeRef.current = on
        const fade = (el: HTMLElement | SVGElement | null, show: boolean, delay: number) => {
            if (!el) return
            el.style.transition = live.current.reduced ? "none" : `opacity ${NAME_FADE}s linear ${show ? delay : 0}s`
            el.style.opacity = show ? "1" : String(HIDDEN)
        }
        fade(nameRef.current, on, 0)
        fade(endsRef.current, !on, NAME_FADE)
        if (trackRef.current) trackRef.current.style.cursor = on ? "grabbing" : "grab"
    }

    // A new step: roll the wheel, tell the page, keep aria current. No render.
    const toStep = (i: number) => {
        if (i === stepRef.current) return
        stepRef.current = i
        const L = live.current
        if (L.reduced) mPos.jump(i)
        else animate(mPos, i, L.transition as ValueAnimationTransition<number>)
        const el = trackRef.current
        if (el) {
            el.setAttribute("aria-valuenow", String(i))
            el.setAttribute("aria-valuetext", L.items[i] ?? "")
        }
        L.onChange?.(i, L.items[i])
    }
    const settleThumb = (i: number, instant = false) => {
        const L = live.current
        const to = L.stepX(i)
        if (instant || L.reduced) mC.jump(to)
        else animate(mC, to, L.transition as ValueAnimationTransition<number>)
    }

    // The panel's Selected: settle there.
    useEffect(() => {
        const i = selIdx
        if (!mounted.current) {
            stepRef.current = i
            mPos.jump(i)
            settleThumb(i, true)
        } else {
            toStep(i)
            setStep(i)
            settleThumb(i)
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [selIdx, n])
    useEffect(() => {
        mounted.current = true
        return () => window.clearTimeout(keyTimer.current)
    }, [])
    // A change of geometry moves the resting thumb with it.
    useIsoLayoutEffect(() => {
        if (!dragging.current && !mC.isAnimating()) mC.jump(stepX(stepRef.current))
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [tw, thumbW, inset, n])

    // While dragging, the step is the nearest tick.
    useEffect(
        () =>
            mC.on("change", (c) => {
                if (dragging.current) toStep(live.current.nearest(c))
            }),
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [mC]
    )

    // ---------------------------------------------------------- per frame

    const moveRefs = useRef<{ clip: SVGRectElement | null }>({ clip: null })
    // Every layer of the fill's pane, each with how far inside its edge it
    // sits (the rim's stroke runs half its width in).
    const paneRefs = useRef<({ el: SVGRectElement; d: number } | null)[]>([])
    // The thumb is drawn once at the track's left end and carried by one
    // group transform; its gradients are then never rebuilt as it moves
    // (writing each layer's x every frame cost a 50 ms frame on the first
    // drag). The dots inside it are the track's own lattice shifted back by
    // the bead's travel, so they stay put in track space, exactly over the
    // ones under the pane.
    const glassRef = useRef<SVGGElement | null>(null)
    const seeRef = useRef<SVGGElement | null>(null)
    const geo = useRef({ dev, thumbW, inset, tw, th, spacing, blurPx, textColor })
    geo.current = { dev, thumbW, inset, tw, th, spacing, blurPx, textColor }

    const drawThumb = useRef(() => {})
    drawThumb.current = () => {
        const g = geo.current
        const moving = mC.isAnimating() || dragging.current
        // On the pixel grid at rest; free while moving, so it glides smoothly.
        const sn = (v: number) => (moving ? v : Math.round(v * g.dev) / g.dev)
        const tx = sn(mC.get() - g.thumbW / 2)
        const fw = Math.min(g.tw, tx + g.thumbW + g.inset)
        for (const b of paneRefs.current) if (b) b.el.setAttribute("width", Math.max(0, fw - 2 * b.d).toFixed(3))
        moveRefs.current.clip?.setAttribute("width", fw.toFixed(3))
        glassRef.current?.setAttribute("transform", `translate(${tx.toFixed(3)} 0)`)
        seeRef.current?.setAttribute("transform", `translate(${(-tx).toFixed(3)} 0)`)
        if (nameRef.current) nameRef.current.style.transform = `translateX(${(tx + g.thumbW / 2).toFixed(3)}px)`
    }

    // The wheel: each name fades and blurs with its distance from the wheel's
    // position, so the one arriving sharpens as the one leaving goes.
    const drawWheel = useRef(() => {})
    drawWheel.current = () => {
        const g = geo.current
        const pos = mPos.get()
        if (wheelRef.current) wheelRef.current.style.transform = `translateY(${(-pos * g.spacing).toFixed(3)}px)`
        nameEls.current.forEach((el, i) => {
            if (!el) return
            const op = Math.max(0, 1 - Math.abs(i - pos))
            el.style.opacity = Math.max(HIDDEN, op).toFixed(3)
            // Blur as a text-shadow on clear glyphs: painted in place, where a
            // CSS filter would lift the name onto its own layer the first
            // time it rolls (an 18 ms frame on the first step).
            const b = op > 0.001 && op < 0.999 ? (1 - op) * g.blurPx : 0
            el.style.color = b > 0.05 ? "transparent" : ""
            el.style.textShadow = b > 0.05 ? `0 0 ${(2 * b).toFixed(2)}px ${g.textColor}` : "none"
        })
    }

    useEffect(() => {
        const thumb = () => drawThumb.current()
        const wheel = () => drawWheel.current()
        const kickT = () => frame.render(thumb)
        const kickW = () => frame.render(wheel)
        const offs = [mC.on("change", kickT), mC.on("animationComplete", kickT), mPos.on("change", kickW), mPos.on("animationComplete", kickW)]
        return () => {
            offs.forEach((off) => off())
            cancelFrame(thumb)
            cancelFrame(wheel)
        }
    }, [mC, mPos])
    useIsoLayoutEffect(() => {
        drawThumb.current()
        drawWheel.current()
    })

    // ---------------------------------------------------------- input

    // Pointer â†’ track px, through the canvas zoom and the offsets.
    const placeRef = useRef({ cx, trackLeft: -tw / 2 })
    placeRef.current = { cx, trackLeft: -tw / 2 }
    const rootBox = useRef({ left: 0, top: 0, s: 1 })
    const readRoot = () => {
        const root = rootRef.current
        if (!root || !root.offsetWidth) return
        const r = root.getBoundingClientRect()
        rootBox.current = { left: r.left, top: r.top, s: r.width / root.offsetWidth }
    }
    const toTrack = (clientX: number) => {
        const b = rootBox.current
        const P = placeRef.current
        return (clientX - b.left) / b.s - P.cx - P.trackLeft
    }

    // Follow, don't trail: one continuous exponential ease onto the pointer,
    // time-based so it is the same at any refresh rate. A tween restarted on
    // every pointer move gave the thumb a sawtooth speed.
    const target = useRef(0)
    const follower = useRef<((d: { delta: number }) => void) | null>(null)
    const stopFollow = () => {
        if (follower.current) cancelFrame(follower.current)
        follower.current = null
    }
    const followTo = (c: number) => {
        const L = live.current
        target.current = Math.min(L.cMax, Math.max(L.cMin, c))
        mC.stop()
        if (L.reduced || L.adv.follow <= 0) {
            mC.set(target.current)
            return
        }
        if (follower.current) return
        const tick = ({ delta }: { delta: number }) => {
            const tau = Math.max(1, live.current.adv.follow)
            const cur = mC.get()
            const d = target.current - cur
            const next = Math.abs(d) < 0.05 ? target.current : cur + d * (1 - Math.exp(-Math.min(delta, 50) / tau))
            mC.set(next)
            if (next === target.current && !dragging.current) stopFollow()
        }
        follower.current = tick
        frame.update(tick, true)
    }
    useEffect(() => stopFollow, [])

    const onDown = (e: ReactPointerEvent<HTMLDivElement>) => {
        if (e.pointerType === "mouse" && e.button !== 0) return
        e.preventDefault()
        readRoot()
        window.clearTimeout(keyTimer.current)
        dragging.current = true
        setActive(true)
        try {
            e.currentTarget.setPointerCapture(e.pointerId)
        } catch {
            // capture is best-effort
        }
        followTo(toTrack(e.clientX))
    }
    const onMove = (e: ReactPointerEvent<HTMLDivElement>) => {
        if (!dragging.current) return
        followTo(toTrack(e.clientX))
    }
    const onUp = () => {
        if (!dragging.current) return
        dragging.current = false
        stopFollow()
        const i = live.current.nearest(target.current)
        toStep(i)
        settleThumb(i)
        setActive(false)
        setStep(i)
    }

    const onKey = (e: ReactKeyboardEvent<HTMLDivElement>) => {
        let to = -1
        const cur = stepRef.current
        if (e.key === "ArrowRight" || e.key === "ArrowUp") to = Math.min(n - 1, cur + 1)
        else if (e.key === "ArrowLeft" || e.key === "ArrowDown") to = Math.max(0, cur - 1)
        else if (e.key === "Home") to = 0
        else if (e.key === "End") to = n - 1
        if (to < 0) return
        e.preventDefault()
        toStep(to)
        settleThumb(to)
        setActive(true)
        window.clearTimeout(keyTimer.current)
        keyTimer.current = window.setTimeout(() => {
            setActive(false)
            setStep(stepRef.current)
        }, KEY_SHOW)
    }
    const onFocus = (e: ReactFocusEvent<HTMLDivElement>) => {
        let visible = true
        try {
            visible = e.currentTarget.matches(":focus-visible")
        } catch {
            // older engines: treat every focus as visible
        }
        setFocusRing(visible)
    }

    // ---------------------------------------------------------- the drawn track

    const glass = cover !== "solid"
    const pitch = Math.max(0.5, adv.dotPitch) * k
    const dotSide = hair(Math.max(0, adv.dotSize))
    // The glass thumb shows the track's own dots, the same squares at the
    // same places, as the pane around it does. They are painted once
    // into an image the track's size (on geometry or colour changes only)
    // and shown through the moving thumb, one blit a frame; ~800 SVG rects
    // under a moving clip would repaint every frame.
    const [seeImg, setSeeImg] = useState("")
    // Before paint, so a switch to Glass (or a remount) never shows a bead without its dots.
    useIsoLayoutEffect(() => {
        const W = Math.round(tw * dev)
        const H = Math.round(th * dev)
        if (W < 1 || H < 1 || !glass) return
        const cv = document.createElement("canvas")
        cv.width = W
        cv.height = H
        const ctx = cv.getContext("2d")
        if (!ctx) return
        const s = Math.round(dotSide * dev)
        ctx.fillStyle = col.dots
        for (const [x, y] of gridDots(tw, th, trackR, pitch, dotSide, dev)) ctx.fillRect(Math.round(x * dev), Math.round(y * dev), s, s)
        setSeeImg(cv.toDataURL())
    }, [tw, th, trackR, pitch, dotSide, dev, col.dots, glass])
    const edgeW = hair(0.25)
    const tickW = hair(Math.max(0, adv.tickWidth))
    const tickH = snap(Math.min(adv.tickHeight, adv.trackHeight) * k)
    const clipId = `${uid}-fill`
    const thumbClipId = `${uid}-thumb`
    const id = (s: string) => `${uid}-${s}`
    const rimW = hair(Math.max(0, adv.rimWidth))
    const shadowDy = SHADOW_DROP * k
    const shadowBlur = SHADOW_BLUR * k

    const chrome = useMemo(() => {
        const lattice = gridDots(tw, th, trackR, pitch, dotSide, dev).map(([x, y], i) => (
            <rect key={i} x={x} y={y} width={dotSide} height={dotSide} />
        ))
        const tickY = snap(th / 2 - tickH / 2)
        const ticks = Array.from({ length: n }, (_, i) => {
            const x = Math.round((stepX(i) - tickW / 2) * dev) / dev
            return <rect key={i} x={x} y={tickY} width={tickW} height={tickH} rx={tickW / 2} />
        })
        // One layer of the fill's pane: from the track's left end, d inside its edge.
        const paneRect = (slot: number, d: number, extra: Record<string, string | number>) => (
            <rect
                ref={(el) => {
                    paneRefs.current[slot] = el ? { el, d } : null
                }}
                x={d}
                y={d}
                width={0}
                height={Math.max(0, th - 2 * d)}
                rx={Math.max(0, trackR - d)}
                ry={Math.max(0, trackR - d)}
                {...extra}
            />
        )
        // One layer of the thumb: a rect the thumb's size, d inside its edge,
        // in the glass group's own space (the thumb's left edge at 0).
        const glassRect = (d: number, extra: Record<string, string | number>) => (
            <rect
                x={d}
                y={inset + d}
                width={Math.max(0, thumbW - 2 * d)}
                height={Math.max(0, thumbH - 2 * d)}
                rx={Math.max(0, thumbR - d)}
                ry={Math.max(0, thumbR - d)}
                {...extra}
            />
        )
        const rim = adv.rim / 100
        return (
            <svg
                aria-hidden="true"
                width={tw}
                height={th}
                viewBox={`0 0 ${tw} ${th}`}
                shapeRendering="geometricPrecision"
                style={{ position: "absolute", left: 0, top: 0, display: "block", overflow: "visible", pointerEvents: "none" }}
            >
                <defs>
                    <clipPath id={clipId}>
                        <rect
                            ref={(el) => {
                                moveRefs.current.clip = el
                            }}
                            x={0}
                            y={0}
                            width={0}
                            height={th}
                            rx={trackR}
                            ry={trackR}
                        />
                    </clipPath>
                    <clipPath id={thumbClipId}>
                        <rect x={0} y={inset} width={thumbW} height={thumbH} rx={thumbR} ry={thumbR} />
                    </clipPath>
                    {/* The glass: the same four layers as the other glass blocks,
                        every gradient top to bottom in track space, so neither
                        the stretching pane nor the moving bead rebuilds them. */}
                    {/* Body: a clear tint, strongest at the top. */}
                    <linearGradient id={id("tint")} gradientUnits="userSpaceOnUse" x1={0} y1={0} x2={0} y2={th}>
                        <stop offset="0" stopColor={col.glass} />
                        <stop offset="1" stopColor={col.glass} stopOpacity={0.5} />
                    </linearGradient>
                    {/* Specular: a soft band of light across the top. */}
                    <linearGradient id={id("sheen")} gradientUnits="userSpaceOnUse" x1={0} y1={0} x2={0} y2={th}>
                        <stop offset="0" stopColor="#FFFFFF" stopOpacity={adv.sheen / 100} />
                        <stop offset="0.5" stopColor="#FFFFFF" stopOpacity={0} />
                    </linearGradient>
                    {/* Depth: the foot sits a little darker. */}
                    <linearGradient id={id("shade")} gradientUnits="userSpaceOnUse" x1={0} y1={0} x2={0} y2={th}>
                        <stop offset="0.55" stopColor="#000000" stopOpacity={0} />
                        <stop offset="1" stopColor="#000000" stopOpacity={0.22} />
                    </linearGradient>
                    {/* Rim: bright along the top, faint down the sides, catching again at the foot. */}
                    <linearGradient id={id("rim")} gradientUnits="userSpaceOnUse" x1={0} y1={0} x2={0} y2={th}>
                        <stop offset="0" stopColor="#FFFFFF" stopOpacity={rim} />
                        <stop offset="0.25" stopColor="#FFFFFF" stopOpacity={rim * 0.3} />
                        <stop offset="0.6" stopColor="#FFFFFF" stopOpacity={rim * 0.1} />
                        <stop offset="1" stopColor="#FFFFFF" stopOpacity={rim * 0.4} />
                    </linearGradient>
                    <filter id={id("shadow")} x="-60%" y="-60%" width="220%" height="220%">
                        <feGaussianBlur stdDeviation={(shadowBlur / 2).toFixed(3)} />
                    </filter>
                </defs>
                <rect x={0} y={0} width={tw} height={th} rx={trackR} ry={trackR} fill={col.track} />
                {/* Inside stroke: centred half a stroke in, so it never spills past the track. */}
                <rect
                    x={edgeW / 2}
                    y={edgeW / 2}
                    width={Math.max(0, tw - edgeW)}
                    height={Math.max(0, th - edgeW)}
                    rx={Math.max(0, trackR - edgeW / 2)}
                    fill="none"
                    stroke={col.edge}
                    strokeWidth={edgeW}
                />
                <g fill={col.dots}>{lattice}</g>
                <g fill={col.ticks}>{ticks}</g>
                {/* The fill: on glass a clear pane, the track, its dots and its
                    ticks showing through; solid, one colour over them. */}
                {glass ? (
                    <>
                        {paneRect(1, 0, { fill: `url(#${id("tint")})`, "data-part": "fill" })}
                        {paneRect(2, 0, { fill: `url(#${id("sheen")})` })}
                        {paneRect(3, 0, { fill: `url(#${id("shade")})` })}
                        {paneRect(4, rimW / 2, { fill: "none", stroke: `url(#${id("rim")})`, strokeWidth: rimW })}
                    </>
                ) : (
                    paneRect(0, 0, { fill: col.solid, "data-part": "fill" })
                )}
                <g fill={col.fillTicks} clipPath={`url(#${clipId})`}>
                    {ticks}
                </g>
                {/* The thumb, back to front, carried by one transform. */}
                <g
                    ref={(el) => {
                        glassRef.current = el
                    }}
                >
                    {glassRect(0, {
                        fill: "#000000",
                        opacity: SHADOW,
                        transform: `translate(0 ${shadowDy.toFixed(3)})`,
                        filter: `url(#${id("shadow")})`,
                    })}
                    {/* Its base hides the tick under it. On glass the track's dots
                        show through, the same squares at the same places, under
                        the pane's glass laid twice, so the bead reads denser than
                        the pane it sits in. */}
                    <rect data-part="thumb" x={0} y={inset} width={thumbW} height={thumbH} rx={thumbR} ry={thumbR} fill={glass ? col.track : col.thumb} />
                    {glass && (
                        <>
                            <g clipPath={`url(#${thumbClipId})`}>
                                <g ref={seeRef}>
                                    {seeImg && <image href={seeImg} x={0} y={0} width={tw} height={th} preserveAspectRatio="none" />}
                                </g>
                            </g>
                            {glassRect(0, { fill: `url(#${id("tint")})` })}
                            {glassRect(0, { fill: `url(#${id("tint")})` })}
                            {glassRect(0, { fill: `url(#${id("sheen")})` })}
                            {glassRect(0, { fill: `url(#${id("shade")})` })}
                            {glassRect(rimW / 2, { fill: "none", stroke: `url(#${id("rim")})`, strokeWidth: rimW })}
                        </>
                    )}
                </g>
            </svg>
        )
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [clipId, thumbClipId, uid, tw, th, inset, thumbW, thumbH, thumbR, trackR, pitch, dev, dotSide, seeImg, glass, k, edgeW, tickW, tickH, n, rimW, shadowDy, shadowBlur, adv.sheen, adv.rim, col.track, col.edge, col.solid, col.glass, col.thumb, col.ticks, col.fillTicks, col.dots])

    // ---------------------------------------------------------- render

    const typeFace: CSSProperties = {
        fontFamily: familyStack(family),
        fontWeight: f.fontWeight ?? 500,
        fontStyle: f.fontStyle,
        letterSpacing: f.letterSpacing,
        fontSize: px(adv.textSize),
        lineHeight: 1,
        whiteSpace: "nowrap",
        userSelect: "none",
        WebkitUserSelect: "none",
        pointerEvents: "none",
    }
    // A line box of 1em has Inter's caps centred in it; place it so the
    // baseline sits Name Gap above the track.
    const lineH = adv.textSize * k
    const lineTop = -nameBase - capH / 2 - lineH / 2

    return (
        <div
            ref={rootRef}
            onPointerEnter={measureShown}
            style={{
                position: "relative",
                width: "100%",
                height: "100%",
                aspectRatio: `${REF_W} / ${REF_H}`,
                overflow: "hidden",
                background,
                ...style,
            }}
        >
            <div
                style={{
                    position: "absolute",
                    left: 0,
                    top: 0,
                    width: 0,
                    height: 0,
                    transformOrigin: "0 0",
                    transform: turn,
                }}
            >
                <div
                    ref={trackRef}
                    role="slider"
                    tabIndex={0}
                    aria-label="Level"
                    aria-valuemin={0}
                    aria-valuemax={n - 1}
                    aria-valuenow={step}
                    aria-valuetext={items[step]}
                    onPointerDown={onDown}
                    onPointerMove={onMove}
                    onPointerUp={onUp}
                    onPointerCancel={onUp}
                    onLostPointerCapture={onUp}
                    onKeyDown={onKey}
                    onFocus={onFocus}
                    onBlur={() => setFocusRing(false)}
                    style={{
                        position: "absolute",
                        left: snap(-tw / 2),
                        top: trackTop,
                        width: tw,
                        height: th,
                        borderRadius: trackR,
                        boxShadow: focusRing ? `0 0 0 ${hair(0.6)}px ${textColor}` : "none",
                        outline: "none",
                        cursor: "grab",
                        // Vertical page scroll still works on touch; the drag is horizontal.
                        touchAction: "pan-y",
                        WebkitTapHighlightColor: "transparent",
                    }}
                >
                    {chrome}

                    {/* The end captions, at rest. */}
                    <div
                        ref={endsRef}
                        aria-hidden="true"
                        style={{
                            position: "absolute",
                            left: inset,
                            right: inset,
                            top: lineTop,
                            height: lineH,
                            display: en.show ? "flex" : "none",
                            justifyContent: "space-between",
                            color: col.muted,
                            opacity: 1,
                            ...typeFace,
                        }}
                    >
                        <span>{en.start}</span>
                        <span>{en.end}</span>
                    </div>

                    {/* The name wheel, riding over the thumb while active. Each
                        name sits in a zero-width flex box, which centres it on
                        the thumb without a transform of its own. */}
                    <div
                        ref={nameRef}
                        aria-hidden="true"
                        style={{ position: "absolute", left: 0, top: lineTop, width: 0, height: lineH, opacity: HIDDEN, color: textColor, ...typeFace }}
                    >
                        <div ref={wheelRef} style={{ position: "absolute", left: 0, top: 0, width: 0, height: lineH }}>
                            {items.map((name, i) => (
                                <div
                                    key={i}
                                    ref={(el) => {
                                        nameEls.current[i] = el
                                    }}
                                    style={{
                                        position: "absolute",
                                        left: 0,
                                        top: i * spacing,
                                        width: 0,
                                        height: lineH,
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "center",
                                    }}
                                >
                                    <span>{name}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}

// ---------------------------------------------------------------- controls

// Control order arranged in the builder.

const __originkitPresetProps = {
  "background": "#00000000",
  "placement": {
    "x": 0,
    "y": 0,
    "tilt": 0,
    "angle": 0
  }
};

export default function HyalineLevel(props: Record<string, unknown>) {
  return <__OriginkitBase_HyalineLevel {...({ ...__originkitPresetProps, ...props } as unknown as import("react").ComponentProps<typeof __OriginkitBase_HyalineLevel>)} />;
}


