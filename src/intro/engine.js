// Tanıtım videosunun zaman çizelgesi. Her sahne için bir GSAP timeline kurulur;
// sahnenin süresi seslendirmenin süresine (D) göre ölçeklenir ve olaylar
// anlatımdaki kelimelere (cue) bağlanır. Sahne, hem ses hem animasyon bitince sona erer.
import { gsap } from 'gsap'
import { MotionPathPlugin } from 'gsap/MotionPathPlugin'
import { SCENES } from './narration.js'
import {
  BELT_TRAYS, DISHES4, HERO, HERO_CONSUMPTION, SNAPSHOTS, TRAYS_TOP, TRAY_SPAWN_X, SCAN_LEFT,
  ANALYZED_COUNT, scanDist, compCenter,
} from './demoData.js'

gsap.registerPlugin(MotionPathPlugin)

const TAIL = 0.6 // her sahnenin sonundaki nefes payı (sn)
const CLEAR = 'opacity,transform,visibility,height,width,color,backgroundColor,fillOpacity,strokeDashoffset,stroke-dashoffset,clipPath'
const fmt1 = (v) => v.toLocaleString('tr-TR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
const fmtInt = (v) => Math.round(v).toLocaleString('tr-TR')

export function createEngine(root, { onSubtitle = () => {}, onScene = () => {} } = {}) {
  const q = gsap.utils.selector(root)
  const one = (s) => root.querySelector(s)
  const st = { dist: 0 }

  // --- bant ve tepsiler: tek bir "bant mesafesi" değerinden türetilir ---
  const belt = one('.iv-belt-surface')
  const rollers = q('.iv-roller')
  const trays = q('.iv-tray').map((n) => ({ n, o: Number(n.dataset.o) }))
  const tick = () => {
    belt.style.backgroundPositionX = `${st.dist.toFixed(1)}px`
    for (const t of trays) {
      const x = TRAY_SPAWN_X + st.dist - t.o
      t.n.style.transform = `translate3d(${x.toFixed(1)}px,0,0)`
      t.n.style.visibility = x < -360 || x > 1180 ? 'hidden' : 'visible'
    }
    const rot = (st.dist / 13) * 57.2958
    for (const r of rollers) r.style.transform = `rotate(${rot.toFixed(1)}deg)`
  }
  gsap.ticker.add(tick)
  // Sekme arka plana düşse bile animasyon gerçek zamanda ilerlesin (ses gerçek zamanda akar).
  gsap.ticker.lagSmoothing(0)

  // --- yönetim paneli değerleri ---
  const pv = { ...SNAPSHOTS[0] }
  const vEl = Object.fromEntries(q('[data-v]').map((n) => [n.dataset.v, n]))
  const barEl = Object.fromEntries(q('[data-bar]').map((n) => [n.dataset.bar, n]))
  const renderPanel = () => {
    vEl.total.textContent = fmt1(pv.total)
    vEl.trays.textContent = fmtInt(pv.trays)
    vEl.cons.textContent = Math.round(pv.cons)
    for (const d of DISHES4) {
      vEl[`w-${d.id}`].textContent = fmt1(pv[`w_${d.id}`])
      vEl[`c-${d.id}`].textContent = Math.round(pv[`c_${d.id}`])
      barEl[d.id].style.width = `${pv[`c_${d.id}`].toFixed(2)}%`
    }
  }

  const posOf = (node, ax = 0.5, ay = 0.5) => {
    let x = 0
    let y = 0
    let n = node
    while (n && n !== root) {
      x += n.offsetLeft
      y += n.offsetTop
      n = n.offsetParent
    }
    return { x: x + node.offsetWidth * ax, y: y + node.offsetHeight * ay }
  }

  // --- yardımcılar ---
  const packets = q('.iv-packet')
  let pk = 0
  const fly = (tl, from, to, color, at, dur = 0.95) => {
    const p = packets[pk++ % packets.length]
    tl.set(p, { x: from.x, y: from.y, opacity: 1, scale: 1, color, backgroundColor: color }, at)
    tl.to(p, {
      motionPath: { path: [from, { x: (from.x + to.x) / 2, y: Math.min(from.y, to.y) - 160 }, to], curviness: 1.3 },
      duration: dur,
      ease: 'power2.inOut',
    }, at)
    tl.to(p, { opacity: 0, scale: 2.2, duration: 0.3, ease: 'power2.out' }, at + dur)
    return at + dur
  }
  const glow = (tl, targets, at) => tl.fromTo(targets, { opacity: 1 }, { opacity: 0, duration: 1.1, ease: 'power2.out' }, at)
  const setStep = (tl, n, at) => tl.call(() => applyStep(n), null, at)
  const applyStep = (n) => q('.iv-step').forEach((s) => {
    const i = Number(s.dataset.step)
    s.classList.toggle('active', i === n)
    s.classList.toggle('done', i < n)
  })
  const revealFeed = (tl, k, at) => tl.fromTo(one(`[data-feed="${k}"]`), { height: 0, opacity: 0 }, { height: 52, opacity: 1, duration: 0.55, ease: 'power3.out' }, at)

  // sık kullanılan öğeler
  const E = {
    dim: one('.iv-dim'),
    title: one('.iv-title'),
    titleMark: one('.iv-title .iv-mark'),
    titleLetters: q('.iv-title .iv-word span'),
    titleTag: one('.iv-title .iv-title-tag'),
    titleQ: one('.iv-title .iv-title-q'),
    problems: q('.iv-problem'),
    cam: one('.iv-cam'),
    camLed: one('.iv-cam-led'),
    beam: one('.iv-beam'),
    flash: one('.iv-flash'),
    viewfinder: one('.iv-viewfinder'),
    caminfo: one('.iv-caminfo'),
    caminfoTotal: one('.iv-caminfo-total'),
    totalG: one('.iv-total-g'),
    totalC: one('.iv-total-c'),
    steps: one('.iv-steps'),
    menu: one('.iv-menu'),
    menuHl: q('.iv-menu-item .hl'),
    panel: one('.iv-panel'),
    kpiGlow: q('.iv-kpi .iv-glow'),
    insight: one('.iv-insight'),
    opt: one('.iv-opt'),
    outro: one('.iv-outro'),
    queue: one('.iv-queue'),
    qnums: q('.iv-qnum'),
    camId: one('.iv-caminfo-id'),
    camCount: one('.iv-caminfo-count'),
  }
  const setQueue = (k, state) => {
    const row = one(`[data-q="${k}"]`)
    const badge = one(`[data-qnum="${k}"]`)
    for (const n of [row, badge]) {
      n.classList.toggle('active', state === 'active')
      n.classList.toggle('done', state === 'done')
    }
  }
  const setCamInfo = (tray) => {
    E.camId.textContent = tray.id
    E.camCount.textContent = `${tray.k + 1} / ${ANALYZED_COUNT}`
    E.totalG.textContent = tray.totalG
    E.totalC.textContent = tray.cons
  }
  const heroEl = one('.iv-tray[data-hero="1"]')
  const H = {
    grid: heroEl.querySelector('.iv-grid'),
    sweep: heroEl.querySelector('.iv-sweep'),
    segs: [...heroEl.querySelectorAll('.iv-seg')],
    boxes: [...heroEl.querySelectorAll('.iv-box')],
    labels: [...heroEl.querySelectorAll('.iv-label')],
    amts: [...heroEl.querySelectorAll('.iv-label-amt')],
    pct: [...heroEl.querySelectorAll('.iv-amt-pct')],
    g: [...heroEl.querySelectorAll('.iv-amt-g')],
    bars: [...heroEl.querySelectorAll('.iv-amt-bar i')],
    tag: heroEl.querySelector('.iv-mini-tag'),
  }
  const rowDot = (id) => one(`[data-row="${id}"] .iv-row-dot`)
  const rowGlow = (id) => one(`[data-row="${id}"] .iv-glow`)
  const menuItem = (id) => one(`[data-menu="${id}"]`)

  // --- sahneler ---
  const B = {
    intro(tl, D, cue) {
      tl.fromTo(E.dim, { opacity: 1 }, { opacity: 0.72, duration: 2.6, ease: 'power2.out' }, 0)
      tl.fromTo(E.title, { opacity: 0 }, { opacity: 1, duration: 0.01 }, 0.3)
      tl.fromTo(E.titleMark, { scale: 0.3, rotate: -40, opacity: 0 }, { scale: 1, rotate: 0, opacity: 1, duration: 1.2, ease: 'back.out(1.7)' }, 0.4)
      tl.fromTo(E.titleLetters, { yPercent: 110, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.8, stagger: 0.07, ease: 'power3.out' }, 0.75)
      tl.fromTo(E.titleTag, { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9, ease: 'power2.out' }, 1.5)
      tl.fromTo(E.titleQ, { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9, ease: 'power2.out' }, Math.max(2.2, cue('Peki')))
      tl.to(E.title, { opacity: 0, y: -26, duration: 0.6, ease: 'power2.in' }, D + TAIL - 0.6)
    },

    problem(tl, D, cue) {
      tl.to(E.dim, { opacity: 0.5, duration: 1.6, ease: 'power1.out' }, 0)
      tl.to(st, { dist: 300, duration: D + TAIL, ease: 'power1.in' }, 0)
      ;['Gerçek', 'Üstelik', 'Ölçülmeyen'].forEach((w, i) => {
        tl.fromTo(E.problems[i], { opacity: 0, x: 70 }, { opacity: 1, x: 0, duration: 0.8, ease: 'power3.out' }, Math.max(0.4, cue(w)))
      })
      tl.fromTo(E.problems[2], { boxShadow: '0 0 0 0 rgba(240,90,70,0)' }, { boxShadow: '0 0 0 2px rgba(240,110,80,.55)', duration: 0.5, yoyo: true, repeat: 1 }, cue('yönetilemiyor'))
    },

    camera(tl, D, cue) {
      tl.to(E.dim, { opacity: 0, duration: 1.4, ease: 'power2.inOut' }, 0)
      tl.to(E.problems, { opacity: 0, x: 50, duration: 0.6, stagger: 0.08, ease: 'power2.in' }, 0)
      tl.to(st, { dist: scanDist(0), duration: D + TAIL, ease: 'power1.out' }, 0)
      tl.fromTo(E.cam, { y: -440, opacity: 1 }, { y: 0, opacity: 1, duration: 1.8, ease: 'power3.out' }, 0.4)
      tl.fromTo(E.camLed, { opacity: 0 }, { opacity: 1, duration: 0.15, repeat: 3, yoyo: true }, 2.1)
      tl.set(E.camLed, { opacity: 1 }, 2.8)
      tl.fromTo(E.beam, { opacity: 0 }, { opacity: 0.4, duration: 0.9 }, 2.3)
      const tB = Math.max(2.4, cue('Bandın') - 0.3)
      tl.fromTo(E.steps, { opacity: 0, y: -14 }, { opacity: 1, y: 0, duration: 0.7, ease: 'power2.out' }, tB)
      setStep(tl, 1, tB + 0.2)
      tl.fromTo(E.panel, { opacity: 0, x: 680 }, { opacity: 1, x: 0, duration: 1.3, ease: 'power3.out' }, Math.max(tB + 1, cue('görüntülüyor') - 1))
    },

    detect(tl, D, cue) {
      setStep(tl, 2, 0)
      tl.fromTo(E.viewfinder, { opacity: 0, scale: 1.14 }, { opacity: 1, scale: 1, duration: 0.6, ease: 'power3.out' }, 0)
      tl.to(E.beam, { opacity: 0.9, duration: 0.3 }, 0.1)
      tl.fromTo(E.flash, { opacity: 0.7 }, { opacity: 0, duration: 0.6, ease: 'power2.out' }, 0.35)
      tl.fromTo(E.caminfo, { opacity: 0, x: -14 }, { opacity: 1, x: 0, duration: 0.5 }, 0.3)
      tl.fromTo(H.grid, { opacity: 0 }, { opacity: 0.9, duration: 0.6 }, 0.5)
      tl.fromTo(H.sweep, { y: -4, opacity: 1 }, { y: 204, duration: 1.3, ease: 'sine.inOut', repeat: 1, yoyo: true }, 0.5)
      tl.to(H.sweep, { opacity: 0, duration: 0.3 }, 3.1)
      tl.to(E.beam, { opacity: 0.55, duration: 0.8 }, 2.2)

      const tSeg = Math.max(1.0, cue('kabı') - 0.2)
      tl.fromTo(H.segs, { strokeDashoffset: 1, fillOpacity: 0 }, { strokeDashoffset: 0, duration: 0.9, stagger: 0.22, ease: 'power2.inOut' }, tSeg)
      tl.to(H.segs, { fillOpacity: 1, duration: 0.5, stagger: 0.22 }, tSeg + 0.6)
      tl.fromTo(H.boxes, { opacity: 0, scale: 1.25, transformOrigin: '50% 50%' }, { opacity: 1, scale: 1, duration: 0.45, stagger: 0.22, ease: 'power3.out' }, tSeg + 0.3)

      const tMenu = cue('menüsüyle')
      tl.fromTo(E.menu, { opacity: 0, x: -40 }, { opacity: 1, x: 0, duration: 0.7, ease: 'power3.out' }, Math.max(tSeg + 0.4, tMenu - 0.9))
      tl.fromTo(E.menuHl, { opacity: 0 }, { opacity: 1, duration: 0.14, stagger: { each: 0.11, yoyo: true, repeat: 1 } }, tMenu)

      ;['güveç,', 'pilav,', 'fasulye ve', 'çorba.'].forEach((w, i) => {
        const at = cue(w) - 0.1
        const d = DISHES4[i]
        tl.fromTo(H.labels[i], { opacity: 0, y: H.labels[i].classList.contains('up') ? 14 : -14, scale: 0.82, xPercent: -50 }, { opacity: 1, y: 0, scale: 1, xPercent: -50, duration: 0.5, ease: 'back.out(2)' }, at)
        const mi = menuItem(d.id)
        tl.fromTo(mi.querySelector('.iv-menu-check'), { opacity: 0, scale: 0.3 }, { opacity: 1, scale: 1, duration: 0.35, ease: 'back.out(2.5)' }, at)
        tl.fromTo(mi.querySelector('.match'), { opacity: 0 }, { opacity: 1, duration: 0.4 }, at)
      })
      tl.to(H.grid, { opacity: 0.3, duration: 0.8 }, D)
    },

    measure(tl, D, cue) {
      setStep(tl, 3, 0)
      tl.to(H.grid, { opacity: 0.75, duration: 0.4 }, 0)
      tl.to(E.beam, { opacity: 0.85, duration: 0.3 }, 0)
      tl.fromTo(H.sweep, { y: -4, opacity: 1 }, { y: 204, duration: 1.3, ease: 'sine.inOut' }, 0.15)
      tl.to(H.sweep, { opacity: 0, duration: 0.25 }, 1.45)
      tl.to(E.beam, { opacity: 0.55, duration: 0.6 }, 1.5)
      const tA = Math.max(0.5, cue('kalan miktarı') - 0.3)
      HERO.items.forEach((it, i) => {
        const at = tA + i * 0.4
        tl.fromTo(H.amts[i], { height: 0 }, { height: 44, duration: 0.45, ease: 'power2.out' }, at)
        const o = { v: 0 }
        tl.to(o, {
          v: it.pct,
          duration: 1.2,
          ease: 'power2.out',
          onUpdate: () => {
            H.pct[i].textContent = Math.round(o.v)
            H.g[i].textContent = Math.round((o.v * it.portion) / 100)
          },
        }, at + 0.1)
        tl.fromTo(H.bars[i], { width: '0%' }, { width: `${it.pct}%`, duration: 1.2, ease: 'power2.out' }, at + 0.1)
      })
      const tC = Math.max(tA + 2, cue('Böylece'))
      tl.fromTo(E.caminfoTotal, { height: 0, opacity: 0 }, { height: 30, opacity: 1, duration: 0.5, ease: 'power2.out' }, tC)
      const tot = { g: 0, c: 0 }
      tl.to(tot, {
        g: HERO.totalG,
        c: HERO_CONSUMPTION,
        duration: 1.3,
        ease: 'power2.out',
        onUpdate: () => {
          E.totalG.textContent = Math.round(tot.g)
          E.totalC.textContent = Math.round(tot.c)
        },
      }, tC + 0.1)
      tl.to(H.labels, { scale: 1.07, xPercent: -50, duration: 0.22, yoyo: true, repeat: 1, stagger: 0.09, ease: 'power1.inOut' }, cue('gram gram'))
    },

    panel(tl, D, cue) {
      setStep(tl, 4, 0)
      // 1) kahraman tepsinin sonuçları panele uçar
      let arrive = 0
      HERO.items.forEach((it, i) => {
        const c = compCenter(it.id)
        const end = fly(tl, { x: SCAN_LEFT + c.x, y: TRAYS_TOP + c.y }, posOf(rowDot(it.id)), it.color, 0.25 + i * 0.16)
        glow(tl, rowGlow(it.id), end)
        arrive = end
      })
      tl.to(pv, { ...SNAPSHOTS[1], duration: 1.1, ease: 'power2.out', onUpdate: renderPanel }, arrive - 0.3)
      glow(tl, E.kpiGlow, arrive - 0.2)
      revealFeed(tl, 0, arrive - 0.2)
      // 2) analiz katmanı temizlenir, tepsiye "analiz edildi" etiketi
      const tClean = arrive + 0.5
      tl.to([...H.labels], { opacity: 0, y: (i) => (H.labels[i].classList.contains('up') ? -10 : 10), xPercent: -50, duration: 0.45, stagger: 0.05 }, tClean)
      tl.to([...H.segs, ...H.boxes, H.grid], { opacity: 0, duration: 0.5 }, tClean)
      tl.to([E.viewfinder, E.caminfo, E.menu], { opacity: 0, duration: 0.5 }, tClean)
      tl.to(E.beam, { opacity: 0.4, duration: 0.5 }, tClean)
      tl.fromTo(H.tag, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.4 }, tClean + 0.3)

      // 3) tarama sırası belirir; 1. tepsi "tamamlandı"
      const tQ = tClean + 0.6
      tl.fromTo(E.queue, { opacity: 0, x: -36 }, { opacity: 1, x: 0, duration: 0.7, ease: 'power3.out' }, tQ)
      tl.fromTo(E.qnums, { opacity: 0, scale: 0.4 }, { opacity: 1, scale: 1, duration: 0.4, stagger: 0.1, ease: 'back.out(2.2)' }, tQ + 0.2)
      tl.call(() => setQueue(0, 'done'), null, tQ + 0.5)
    },

    // Bant tepsi tepsi ilerler: her tepsi kameranın altında durur, taranır, sonucu panele gider.
    sequence(tl, D, cue) {
      setStep(tl, 4, 0)
      const N = ANALYZED_COUNT - 1
      const t0 = 0.2
      const endT = D + TAIL - 1.2
      const per = (endT - t0) / N
      const move = Math.min(1.3, per * 0.38)
      const dwell = per - move
      const target = posOf(one('.iv-kpi[data-kpi="total"] .iv-kpi-value'))
      let t = t0
      for (let k = 1; k <= N; k++) {
        const tray = BELT_TRAYS.find((x) => x.k === k)
        const trayEl = one(`.iv-tray[data-k="${k}"]`)
        const boxes = trayEl.querySelectorAll('.iv-mini-box')
        const chips = trayEl.querySelectorAll('.iv-mini-chip')
        const grid = trayEl.querySelector('.iv-grid')
        const sweep = trayEl.querySelector('.iv-sweep')
        tl.call(() => setQueue(k, 'active'), null, t)
        tl.to(st, { dist: scanDist(k), duration: move, ease: 'power2.inOut' }, t)
        const ts = t + move // tepsi kameranın altında
        tl.call(() => setCamInfo(tray), null, ts - 0.15)
        if (k === 1) tl.to(E.caminfo, { opacity: 1, duration: 0.4 }, ts - 0.2)
        tl.fromTo(E.viewfinder, { opacity: 0, scale: 1.1 }, { opacity: 1, scale: 1, duration: 0.3, ease: 'power3.out' }, ts - 0.12)
        tl.fromTo(E.beam, { opacity: 0.95 }, { opacity: 0.5, duration: 0.7 }, ts)
        tl.fromTo(E.flash, { opacity: 0.55 }, { opacity: 0, duration: 0.4 }, ts)
        tl.fromTo(grid, { opacity: 0 }, { opacity: 0.85, duration: 0.25 }, ts + 0.05)
        const sweepDur = Math.min(0.8, dwell * 0.35)
        tl.fromTo(sweep, { y: -4, opacity: 1 }, { y: 204, duration: sweepDur, ease: 'sine.inOut' }, ts + 0.05)
        tl.to(sweep, { opacity: 0, duration: 0.15 }, ts + 0.05 + sweepDur)
        tl.fromTo(boxes, { opacity: 0, scale: 1.2, transformOrigin: '50% 50%' }, { opacity: 1, scale: 1, duration: 0.3, stagger: 0.07 }, ts + 0.2)
        tl.fromTo(chips, { opacity: 0, scale: 0.6, xPercent: -50, yPercent: -50 }, { opacity: 1, scale: 1, xPercent: -50, yPercent: -50, duration: 0.3, stagger: 0.08, ease: 'back.out(2)' }, ts + 0.3)
        const tDone = ts + dwell * 0.55
        tl.call(() => setQueue(k, 'done'), null, tDone)
        tl.fromTo(trayEl.querySelector('.iv-mini-tag'), { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.35 }, tDone)
        const end = fly(tl, { x: SCAN_LEFT + 150, y: TRAYS_TOP + 100 }, target, '#5fd4ff', tDone, 0.75)
        tl.to(pv, { ...SNAPSHOTS[k + 1], duration: 0.7, ease: 'power2.out', onUpdate: renderPanel }, end - 0.1)
        glow(tl, E.kpiGlow, end - 0.1)
        tray.items.forEach((it) => it.pct > 0 && glow(tl, rowGlow(it.id), end))
        revealFeed(tl, k, end - 0.1)
        const tLeave = ts + dwell - 0.25
        tl.to([...chips, grid], { opacity: 0, duration: 0.25 }, tLeave)
        tl.to(boxes, { opacity: 0.22, duration: 0.25 }, tLeave)
        tl.to(E.viewfinder, { opacity: 0, duration: 0.25 }, tLeave)
        t = ts + dwell
      }
      // son tepsiden sonra bant hızlanarak akmaya devam eder
      const rest = D + TAIL - t
      tl.to(st, { dist: scanDist(N) + 320, duration: rest, ease: 'power1.in' }, t)
      tl.to(E.caminfo, { opacity: 0, duration: 0.5 }, t)
      tl.fromTo(E.insight, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.7, ease: 'power3.out' }, Math.min(cue('Yönetim artık'), D - 0.5))
      this._beltV = (2 * 320) / Math.max(0.5, rest)
    },

    optimize(tl, D, cue) {
      setStep(tl, 5, 0)
      tl.to(E.queue, { opacity: 0, x: -30, duration: 0.6, ease: 'power2.in' }, 0)
      const v = this._beltV || 150
      tl.to(st, { dist: `+=${v * 1.6}`, duration: 3.2, ease: 'power1.out' }, 0)
      tl.to(E.dim, { opacity: 0.84, duration: 1.1, ease: 'power2.inOut' }, 0)
      tl.to(E.beam, { opacity: 0.12, duration: 1 }, 0)
      tl.fromTo(E.opt, { opacity: 0, y: 44, scale: 0.97 }, { opacity: 1, y: 0, scale: 1, duration: 1, ease: 'power3.out' }, 0.3)
      const tF = Math.max(1.2, cue('talebini') - 0.4)
      tl.fromTo(q('.iv-fc-actual'), { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1.6, ease: 'power2.inOut' }, tF)
      tl.fromTo(q('.iv-fc-dots circle'), { opacity: 0, scale: 0, transformOrigin: '50% 50%' }, { opacity: 1, scale: 1, duration: 0.25, stagger: 0.1 }, tF + 0.2)
      tl.fromTo(one('#iv-fc-reveal rect'), { attr: { width: 0 } }, { attr: { width: 1000 }, duration: 1.2, ease: 'power2.out' }, tF + 1.6)
      tl.fromTo(q('.iv-fc-note'), { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.5 }, tF + 2.4)
      const tB = Math.max(tF + 1.4, cue('hangi yemekten') - 0.3)
      tl.fromTo(q('.iv-opt-bar.today i'), { scaleX: 0 }, { scaleX: 1, duration: 0.8, stagger: 0.12, ease: 'power3.out' }, tB)
      tl.fromTo(q('.iv-opt-bar.rec i'), { scaleX: 0 }, { scaleX: 1, duration: 0.9, stagger: 0.12, ease: 'power3.out' }, tB + 0.5)
      tl.fromTo(q('.iv-opt-delta'), { opacity: 0, scale: 0.5 }, { opacity: 1, scale: 1, duration: 0.4, stagger: 0.12, ease: 'back.out(2.4)' }, tB + 1.1)
      tl.fromTo(q('.iv-opt-stat'), { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.6, stagger: 0.15, ease: 'power3.out' }, Math.max(tB + 1.6, cue('Üretim ihtiyaca') - 0.2))
    },

    outro(tl, D, cue) {
      tl.call(() => applyStep(6), null, 0)
      tl.to([E.opt, E.panel, E.steps], { opacity: 0, y: 24, duration: 0.7, stagger: 0.06, ease: 'power2.in' }, 0)
      tl.to(E.dim, { opacity: 0.93, duration: 1.2 }, 0.2)
      tl.fromTo(E.outro, { opacity: 0 }, { opacity: 1, duration: 0.01 }, 0.5)
      tl.fromTo(q('.iv-outro .iv-mark'), { scale: 0.3, rotate: -40, opacity: 0 }, { scale: 1, rotate: 0, opacity: 1, duration: 1.1, ease: 'back.out(1.7)' }, 0.5)
      tl.fromTo(q('.iv-outro .iv-word span'), { yPercent: 110, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.8, stagger: 0.07, ease: 'power3.out' }, 0.8)
      tl.fromTo(q('.iv-outro-line'), { y: 16, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8, ease: 'power2.out' }, Math.max(1.4, cue('Ölçülen')))
      tl.fromTo(q('.iv-pillar'), { y: 22, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, stagger: 0.18, ease: 'power3.out' }, Math.max(2.2, cue('Daha az') - 0.2))
      tl.fromTo(q('.iv-outro-foot'), { opacity: 0 }, { opacity: 1, duration: 1 }, D)
      tl.to({}, { duration: 1.8 }, D + TAIL)
    },
  }

  // --- yaşam döngüsü ---
  let current = null
  let abort = null
  let paused = false

  function reset() {
    current?.kill()
    current = null
    if (paused) {
      gsap.globalTimeline.resume()
      paused = false
    }
    gsap.killTweensOf(st)
    st.dist = 0
    const nodes = q('*').filter((n) => !n.closest('.iv-food'))
    gsap.killTweensOf(nodes)
    gsap.set(nodes, { clearProps: CLEAR })
    one('#iv-fc-reveal rect')?.setAttribute('width', '0')
    Object.assign(pv, SNAPSHOTS[0])
    renderPanel()
    H.pct.forEach((n) => (n.textContent = '0'))
    H.g.forEach((n) => (n.textContent = '0'))
    E.totalG.textContent = '0'
    E.totalC.textContent = '0'
    E.camId.textContent = HERO.id
    E.camCount.textContent = `1 / ${ANALYZED_COUNT}`
    for (let k = 0; k < ANALYZED_COUNT; k++) setQueue(k, 'wait')
    applyStep(0)
    onSubtitle('')
    tick()
  }

  async function run(narrator) {
    reset()
    let aborted = false
    const abortP = new Promise((r) => {
      abort = () => {
        aborted = true
        r()
      }
    })
    for (const scene of SCENES) {
      if (aborted) return false
      const D = narrator.duration(scene)
      const tl = gsap.timeline({ paused: true })
      // Başlangıç durumları CSS'te tanımlı; fromTo'lar kurulum anında değil, sırası gelince çizilsin.
      const fromTo = tl.fromTo.bind(tl)
      tl.fromTo = (t, f, v, p) => fromTo(t, f, { immediateRender: false, ...v }, p)
      tl.to({}, { duration: D + TAIL }, 0)
      const cue = (word) => {
        const i = scene.text.indexOf(word)
        if (i < 0) console.warn(`[tanıtım] "${word}" metinde bulunamadı (${scene.id})`)
        return (D * Math.max(0, i)) / scene.text.length
      }
      B[scene.id].call(B, tl, D, cue)
      current = tl
      onScene(scene)
      const animDone = new Promise((r) => tl.eventCallback('onComplete', r))
      // Tarayıcı sesinde süre yalnızca tahmindir: konuşmanın gerçek konumuna göre
      // timeline hızını yumuşakça ayarla (ileride ise yavaşla, gerideyse hızlan).
      const onProgress = (frac) => {
        if (current !== tl) return
        const err = D * frac - tl.time()
        tl.timeScale(Math.min(2.5, Math.max(0.45, 1 + err * 0.8)))
      }
      const voiceDone = narrator.play(scene, onSubtitle, onProgress)
      tl.play(0)
      await Promise.race([Promise.all([animDone, voiceDone]), abortP])
    }
    onSubtitle('')
    return !aborted
  }

  return {
    run,
    reset,
    stop(narrator) {
      abort?.()
      narrator?.stop()
      reset()
    },
    pause(narrator) {
      if (paused) return
      paused = true
      gsap.globalTimeline.pause()
      narrator?.pause()
    },
    resume(narrator) {
      if (!paused) return
      paused = false
      gsap.globalTimeline.resume()
      narrator?.resume()
    },
    destroy() {
      abort?.()
      current?.kill()
      gsap.ticker.remove(tick)
      gsap.ticker.lagSmoothing(500, 33)
    },
  }
}
