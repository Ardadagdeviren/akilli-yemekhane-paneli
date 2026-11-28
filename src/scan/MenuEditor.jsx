import { useState } from 'react'
import { Plus, X } from 'lucide-react'
import { dishColor } from './scanApi.js'

const MAX_ITEMS = 12

export default function MenuEditor({ menu, onChange, disabled }) {
  const [draft, setDraft] = useState('')

  const add = () => {
    const name = draft.trim()
    if (!name || menu.length >= MAX_ITEMS) return
    if (!menu.some((m) => m.toLocaleLowerCase('tr') === name.toLocaleLowerCase('tr'))) onChange([...menu, name])
    setDraft('')
  }

  const onSubmit = (e) => {
    e.preventDefault()
    add()
  }

  return (
    <div className="menu-editor">
      <form className="menu-input" onSubmit={onSubmit}>
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Yemek adı yazın, ör. Mercimek Çorbası"
          maxLength={60}
          disabled={disabled || menu.length >= MAX_ITEMS}
          aria-label="Menüye yemek ekle"
        />
        <button type="submit" className="btn btn-primary" disabled={disabled || !draft.trim()}>
          <Plus size={16} aria-hidden /> Ekle
        </button>
      </form>
      {menu.length === 0 ? (
        <p className="menu-empty">Henüz yemek yok. Günün menüsünü tek tek yazın.</p>
      ) : (
        <ul className="menu-chips" aria-label="Günün menüsü">
          {menu.map((dish, i) => (
            <li key={dish} className="menu-chip" style={{ '--dish': dishColor(i) }}>
              <span className="chip-dot" aria-hidden />
              {dish}
              <button
                type="button"
                onClick={() => onChange(menu.filter((m) => m !== dish))}
                disabled={disabled}
                aria-label={`${dish} yemeğini kaldır`}
              >
                <X size={13} aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
