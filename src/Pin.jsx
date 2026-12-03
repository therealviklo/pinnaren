import './Pin.css'

function Pin({ x, y, open, onToggle }) {
  return (
    <div
      className="pin"
      style={{ left: x, top: y }}
      onClick={onToggle}
      draggable={false}
      onDragStart={(e) => e.preventDefault()}
    >
      {open && <div className="pin-box">
        Pin
      </div>}
      📍
    </div>
  )
}

export default Pin
