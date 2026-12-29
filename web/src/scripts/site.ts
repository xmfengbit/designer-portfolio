function initNavigation(): void {
  const toggle = document.querySelector<HTMLButtonElement>('[data-nav-toggle]')
  const nav = document.querySelector<HTMLElement>('[data-site-nav]')
  if (!toggle || !nav) return

  const setOpen = (open: boolean) => {
    toggle.setAttribute('aria-expanded', String(open))
    nav.classList.toggle('is-open', open)
    toggle.textContent = open ? '关闭菜单' : '打开菜单'
  }

  toggle.addEventListener('click', () => {
    setOpen(toggle.getAttribute('aria-expanded') !== 'true')
  })

  nav.addEventListener('click', (event) => {
    if (event.target instanceof Element && event.target.closest('a')) setOpen(false)
  })

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
      setOpen(false)
      toggle.focus()
    }
  })
}

function initReveal(): void {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (reduced || !('IntersectionObserver' in window)) return
  const items = Array.from(document.querySelectorAll<HTMLElement>('.reveal'))
  if (items.length === 0) return
  document.documentElement.classList.add('js-motion')

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible')
          observer.unobserve(entry.target)
        }
      }
    },
    { rootMargin: '0px 0px -40px 0px', threshold: 0.05 },
  )

  for (const item of items) observer.observe(item)
  window.setTimeout(() => {
    for (const item of items) item.classList.add('is-visible')
  }, 1400)
}

function showMediaFallback(frame: HTMLElement, message: string): void {
  if (frame.querySelector('.media-fallback')) return
  const media = frame.querySelector<HTMLElement>('img, video')
  // 视频失败时移除关联的播放/暂停控件，避免留下无法操作的按钮
  if (media instanceof HTMLVideoElement) {
    const controls = document.querySelector<HTMLElement>(
      `[data-video-control="${CSS.escape(media.id)}"]`,
    )?.closest('.media-controls')
    controls?.remove()
  }
  media?.remove()

  const box = document.createElement('div')
  box.className = 'media-fallback'
  box.setAttribute('role', 'status')

  const text = document.createElement('p')
  text.textContent = message || '素材加载失败，请稍后重试。'
  box.append(text)

  const retry = document.createElement('button')
  retry.type = 'button'
  retry.className = 'btn'
  retry.textContent = '重新加载'
  retry.addEventListener('click', () => {
    window.location.reload()
  })
  box.append(retry)
  frame.append(box)
}

// 模块求值阶段即建立捕获阶段监听：HTML 中的预加载/懒加载图片可能在 DOMContentLoaded
// 与逐元素初始化之前就已触发 error，捕获阶段可接管这部分事件，且只作用于各自容器
document.addEventListener(
  'error',
  (event) => {
    const target = event.target
    if (
      !(target instanceof HTMLImageElement) &&
      !(target instanceof HTMLVideoElement) &&
      !(target instanceof HTMLSourceElement)
    ) {
      return
    }
    const frame = target.closest<HTMLElement>('[data-media-frame]')
    if (frame) showMediaFallback(frame, frame.dataset.fallbackText || '')
  },
  true,
)

function initMediaFallback(): void {
  const frames = document.querySelectorAll<HTMLElement>('[data-media-frame]')
  for (const frame of frames) {
    const message = frame.dataset.fallbackText || ''
    const fail = () => showMediaFallback(frame, message)
    const img = frame.querySelector<HTMLImageElement>('img')
    const video = frame.querySelector<HTMLVideoElement>('video')

    if (img) {
      // 先注册 error，再立即检查「监听建立前已经失败」的状态，避免事件丢失导致永不回退
      img.addEventListener('error', fail)
      const checkImageState = () => {
        // 只有已结束加载且 naturalWidth 为 0 才是失败；naturalWidth > 0 的图片绝不回退
        if (img.complete && img.naturalWidth === 0) fail()
      }
      checkImageState()
      // 懒加载图片在监听建立后才开始加载时由 error 捕获；load 后再复核一次缓存/预加载状态
      img.addEventListener('load', checkImageState)
    }

    if (video) {
      const sources = Array.from(video.querySelectorAll<HTMLSourceElement>('source'))
      const anySupported = sources.some((source) => {
        const mime = source.type || ''
        return !mime || video.canPlayType(mime) !== ''
      })
      if (!anySupported) {
        fail()
        continue
      }
      // <source> 的 error 事件不冒泡，必须逐个监听；同时监听 video 自身错误
      video.addEventListener('error', fail)
      for (const source of sources) {
        source.addEventListener('error', fail)
      }
      // 资源失败状态兜底：MediaError 或 NETWORK_NO_SOURCE（无可用资源）
      const checkResourceState = () => {
        if (video.error || video.networkState === HTMLMediaElement.NETWORK_NO_SOURCE) fail()
      }
      video.addEventListener('stalled', checkResourceState)
      video.addEventListener('suspend', checkResourceState)
      video.addEventListener('emptied', checkResourceState)
      video.addEventListener('loadedmetadata', checkResourceState)
      checkResourceState()
    }
  }
}

function initVideoControls(): void {
  const videos = document.querySelectorAll<HTMLVideoElement>('video[data-portfolio-video]')
  for (const video of videos) {
    const button = document.querySelector<HTMLButtonElement>(
      `[data-video-control="${CSS.escape(video.id)}"]`,
    )
    const label = document.querySelector<HTMLElement>(
      `[data-video-status="${CSS.escape(video.id)}"]`,
    )

    const sync = () => {
      const playing = !video.paused && !video.ended
      if (button) {
        button.textContent = playing ? '暂停' : '播放'
        button.setAttribute('aria-label', playing ? `暂停视频：${video.dataset.videoTitle || ''}` : `播放视频：${video.dataset.videoTitle || ''}`)
        button.setAttribute('aria-pressed', String(playing))
      }
      if (label) label.textContent = playing ? '正在播放（静音）' : '已暂停（静音）'
    }

    button?.addEventListener('click', () => {
      if (video.paused) {
        void video.play().catch(() => {
          // 浏览器禁止自动播放时保持暂停，不影响页面其它内容
          sync()
        })
      } else {
        video.pause()
      }
    })

    video.addEventListener('play', sync)
    video.addEventListener('pause', sync)
    video.addEventListener('ended', sync)
    sync()

    if (video.dataset.autoplay === 'true') {
      video.muted = true
      void video.play().catch(() => sync())
    }
  }
}

function initLightbox(): void {
  const dialog = document.querySelector<HTMLDialogElement>('[data-lightbox]')
  if (!dialog) return
  const title = dialog.querySelector<HTMLElement>('[data-lightbox-title]')
  const caption = dialog.querySelector<HTMLElement>('[data-lightbox-caption]')
  const mediaBox = dialog.querySelector<HTMLElement>('[data-lightbox-media]')
  const closeButton = dialog.querySelector<HTMLButtonElement>('[data-lightbox-close]')
  let lastTrigger: HTMLElement | null = null

  const clearMedia = () => {
    if (mediaBox) mediaBox.replaceChildren()
  }

  closeButton?.addEventListener('click', () => dialog.close())
  dialog.addEventListener('close', () => {
    clearMedia()
    lastTrigger?.focus()
    lastTrigger = null
  })
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close()
  })

  document.querySelectorAll<HTMLButtonElement>('[data-lightbox-trigger]').forEach((trigger) => {
    trigger.addEventListener('click', () => {
      if (!mediaBox || !title || !caption) return
      lastTrigger = trigger
      const kind = trigger.dataset.kind || 'image'
      const src = trigger.dataset.src || ''
      const alt = trigger.dataset.alt || ''
      title.textContent = alt
      caption.textContent = trigger.dataset.caption || ''
      clearMedia()

      if (kind === 'video') {
        const video = document.createElement('video')
        video.src = src
        video.controls = true
        video.muted = true
        video.playsInline = true
        video.preload = 'metadata'
        if (trigger.dataset.poster) video.poster = trigger.dataset.poster
        video.addEventListener('error', () => {
          const fallback = document.createElement('p')
          fallback.textContent = '视频加载失败或格式不受支持。'
          mediaBox.replaceChildren(fallback)
        })
        mediaBox.append(video)
      } else {
        const img = document.createElement('img')
        img.src = src
        img.alt = alt
        if (trigger.dataset.srcset) img.srcset = trigger.dataset.srcset
        if (trigger.dataset.sizes) img.sizes = trigger.dataset.sizes
        img.addEventListener('error', () => {
          const fallback = document.createElement('p')
          fallback.textContent = '图片加载失败，请稍后重试。'
          mediaBox.replaceChildren(fallback)
        })
        mediaBox.append(img)
      }

      if (typeof dialog.showModal === 'function') {
        dialog.showModal()
        closeButton?.focus()
      }
    })
  })
}

function bootstrap(): void {
  initNavigation()
  initReveal()
  initMediaFallback()
  initVideoControls()
  initLightbox()
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap)
} else {
  bootstrap()
}
