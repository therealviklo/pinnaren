import './Pin.css'

function onClick() {
  alert("Test");
}

function Pin({ x, y }) {
  return (
    <div
      className="pin"
      style={{ left: x, top: y }}
      onClick={onClick}
      draggable={false}
      onDragStart={(e) => e.preventDefault()}
    >
      📍
    </div>
  )
}

export default Pin
