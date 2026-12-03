import './Pin.css'

function Pin({ x, y }) {
  return (
    <div className="pin" style={{ left: x, top: y }}>
      📍
    </div>
  )
}

export default Pin
