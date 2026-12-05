import { useTranslation } from 'react-i18next'
import './Pin.css'

function Pin({ x, y, name, onRename, open, onToggle, autoFocus, onRemove }) {
  const { t } = useTranslation()
  return (
    <div
      className="pin"
      style={{ left: x, top: y }}
      onClick={onToggle}
      draggable={false}
      onDragStart={(e) => e.preventDefault()}
    >
      {open && <div className="pin-box" onClick={(e) => e.stopPropagation()}>
        <button className="remove-pin" onClick={onRemove} type="button">×</button>
        <input
          className="pin-name"
          value={name}
          autoFocus={autoFocus}
          onChange={(e) => onRename(e.target.value)}
          placeholder={t('map.default-pin-name')}
        />
      </div>}
      📍
    </div>
  )
}

export default Pin
