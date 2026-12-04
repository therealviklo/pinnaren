import './Pin.css'

function Pin({ x, y, name, onRename, open, onToggle, autoFocus }) {
  return (
    <div
      className="pin"
      style={{ left: x, top: y }}
      onClick={onToggle}
      draggable={false}
      onDragStart={(e) => e.preventDefault()}
    >
      {open && <div className="pin-box" onClick={(e) => e.stopPropagation()}>
        <input
          className="pin-name"
          value={name}
          autoFocus={autoFocus}
          onChange={(e) => onRename(e.target.value)}
        />
      </div>}
      📍
    </div>
  )
}

export default Pin
