import { renderSVG, toDataURL } from 'nuxt-qrcode/core'
import { useState } from 'preact/hooks'

export function App() {
  const [value, setValue] = useState('https://preactjs.com/')

  return (
    <main>
      <h1>QR code with Preact</h1>
      <label>
        Text or URL
        <input
          name="text"
          value={value}
          maxLength={256}
          onInput={(event) => setValue(event.currentTarget.value)}
        />
      </label>
      <p>
        {value ? (
          <img
            src={toDataURL(renderSVG(value))}
            alt={`QR code for ${value}`}
            width={256}
            height={256}
          />
        ) : (
          'Enter text or a URL to see a QR code.'
        )}
      </p>
    </main>
  )
}
