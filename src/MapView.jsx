import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { useTranslation } from 'react-i18next'
import Pin from './Pin'
import './MapView.css'

const MIN_ZOOM = 0.1
const MAX_ZOOM = 8

function MapView({ image, onBack }) {
  const { t } = useTranslation()
  const viewportRef = useRef(null)
  const canvasRef = useRef(null)
  const dragRef = useRef(null)
  const [dragging, setDragging] = useState(false)
  const [size, setSize] = useState(null)
  const [zoom, setZoom] = useState(1)
  const zoomRef = useRef(1)
  const [pins, setPins] = useState([])
  const nextPinId = useRef(0)
  const [openPinId, setOpenPinId] = useState(null)
  const [newPinId, setNewPinId] = useState(null)

  useEffect(() => {
    const viewport = viewportRef.current
    const canvas = canvasRef.current

    // Zoom so that map point (x, y), in unzoomed image pixels, ends up at
    // client position (clientX, clientY).
    function zoomTo(newZoom, x, y, clientX, clientY) {
      newZoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, newZoom))
      const viewportRect = viewport.getBoundingClientRect()
      if (newZoom !== zoomRef.current) {
        zoomRef.current = newZoom
        flushSync(() => setZoom(newZoom)) // resize the canvas now so the scroll below isn't clamped
      }
      viewport.scrollLeft = canvas.offsetLeft + x * newZoom - (clientX - viewportRect.left)
      viewport.scrollTop = canvas.offsetTop + y * newZoom - (clientY - viewportRect.top)
    }

    function mapPoint(clientX, clientY) {
      const canvasRect = canvas.getBoundingClientRect()
      return {
        x: (clientX - canvasRect.left) / zoomRef.current,
        y: (clientY - canvasRect.top) / zoomRef.current,
      }
    }

    function handleWheel(e) {
      e.preventDefault()
      const delta = e.deltaY * (e.deltaMode === 1 ? 33 : 1) * (e.ctrlKey ? 10 : 1)
      const oldZoom = zoomRef.current
      const newZoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, oldZoom * Math.exp(-delta * 0.0015)))
      if (newZoom === oldZoom) return
      const { x, y } = mapPoint(e.clientX, e.clientY)
      zoomTo(newZoom, x, y, e.clientX, e.clientY)
    }

    let pinch = null

    function pinchInfo(touches) {
      const [a, b] = touches
      return {
        distance: Math.hypot(b.clientX - a.clientX, b.clientY - a.clientY),
        cx: (a.clientX + b.clientX) / 2,
        cy: (a.clientY + b.clientY) / 2,
      }
    }

    function handleTouchStart(e) {
      if (e.touches.length !== 2) {
        pinch = null
        return
      }
      e.preventDefault()
      const { distance, cx, cy } = pinchInfo(e.touches)
      pinch = { distance, zoom: zoomRef.current, ...mapPoint(cx, cy) }
    }

    function handleTouchMove(e) {
      if (!pinch || e.touches.length !== 2) return
      e.preventDefault()
      const { distance, cx, cy } = pinchInfo(e.touches)
      zoomTo(pinch.zoom * (distance / pinch.distance), pinch.x, pinch.y, cx, cy)
    }

    function handleTouchEnd(e) {
      if (e.touches.length < 2) pinch = null
    }

    viewport.addEventListener('wheel', handleWheel, { passive: false })
    viewport.addEventListener('touchstart', handleTouchStart, { passive: false })
    viewport.addEventListener('touchmove', handleTouchMove, { passive: false })
    viewport.addEventListener('touchend', handleTouchEnd)
    viewport.addEventListener('touchcancel', handleTouchEnd)
    return () => {
      viewport.removeEventListener('wheel', handleWheel)
      viewport.removeEventListener('touchstart', handleTouchStart)
      viewport.removeEventListener('touchmove', handleTouchMove)
      viewport.removeEventListener('touchend', handleTouchEnd)
      viewport.removeEventListener('touchcancel', handleTouchEnd)
    }
  }, [])

  // How many pixels you have to move the cursor before it treats it as a real drag
  const DRAG_THRESHOLD = 4

  function handlePointerDown(e) {
    if (e.button !== 0) return
    if (dragRef.current) {
      // Pinch
      if (e.pointerType === 'touch') dragRef.current = null
      return
    }
    const viewport = viewportRef.current
    dragRef.current = {
      pointerId: e.pointerId,
      touch: e.pointerType === 'touch',
      x: e.clientX,
      y: e.clientY,
      scrollLeft: viewport.scrollLeft,
      scrollTop: viewport.scrollTop,
      started: false,
    }
  }

  function handlePointerMove(e) {
    const drag = dragRef.current
    if (!drag || e.pointerId !== drag.pointerId) return
    setOpenPinId(null)
    if (!drag.started && !(e.buttons & 1)) {
      dragRef.current = null
      return
    }
    const viewport = viewportRef.current
    const dx = e.clientX - drag.x
    const dy = e.clientY - drag.y
    if (!drag.started) {
      if (Math.hypot(dx, dy) < DRAG_THRESHOLD) return
      if (drag.touch) {
        dragRef.current = null
        return
      }
      drag.started = true
      viewport.setPointerCapture(e.pointerId)
      setDragging(true)
    }
    viewport.scrollLeft = drag.scrollLeft - dx
    viewport.scrollTop = drag.scrollTop - dy
  }

  function handlePointerUp(e) {
    const drag = dragRef.current
    if (!drag || e.pointerId !== drag.pointerId) return
    dragRef.current = null
    if (drag.started) {
      viewportRef.current.releasePointerCapture(e.pointerId)
      setDragging(false)
      return
    }
    if (e.type !== 'pointerup' || e.target.closest('.pin')) return
    addPinAt(e.clientX, e.clientY)
  }

  function addPinAt(clientX, clientY) {
    const canvasRect = canvasRef.current.getBoundingClientRect()
    const x = (clientX - canvasRect.left) / zoomRef.current
    const y = (clientY - canvasRect.top) / zoomRef.current
    if (!size || x < 0 || y < 0 || x > size.width || y > size.height) return
    const id = nextPinId.current++
    setPins((pins) => [...pins, { id, x, y, name: '' }])
    setOpenPinId(id)
    setNewPinId(id)
  }

  function renamePin(id, name) {
    setPins((pins) => pins.map((p) => (p.id === id ? { ...p, name } : p)))
  }

  function togglePin(id) {
    setNewPinId(null)
    if (openPinId === id) {
      setOpenPinId(null);
    } else {
      setOpenPinId(id);
    }
  }

  function removePin(id) {
    setPins((pins) => pins.filter((p) => p.id !== id));
    if (openPinId === id) setOpenPinId(null);
    if (newPinId === id) setNewPinId(null);
  }

  return (
    <section className="map-view">
      <div
        ref={viewportRef}
        className={`map-viewport${dragging ? ' is-dragging' : ''}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onContextMenu={(e) => e.preventDefault()}
        onDragStart={(e) => e.preventDefault()}
      >
        <div
          ref={canvasRef}
          className="map-canvas"
          style={size ? { width: size.width * zoom, height: size.height * zoom } : undefined}
        >
          <div className="map-content" style={{ transform: `scale(${zoom})` }}>
            {image && (
              <img
                className="map-image"
                src={image.url}
                alt={image.name}
                draggable={false}
                onLoad={(e) => setSize({ width: e.target.naturalWidth, height: e.target.naturalHeight })}
              />
            )}
            {pins.map((pin) => (
              <Pin
                key={pin.id}
                x={pin.x}
                y={pin.y}
                name={pin.name}
                onRename={(name) => renamePin(pin.id, name)}
                open={openPinId === pin.id}
                onToggle={() => togglePin(pin.id)}
                autoFocus={pin.id === newPinId}
                onRemove={() => removePin(pin.id)}
              />
            ))}
          </div>
        </div>
      </div>

      <button type="button" className="map-back" onClick={onBack}>
        {t('map.back')}
      </button>
    </section>
  )
}

export default MapView
