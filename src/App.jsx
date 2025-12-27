import { useState } from 'react'
import TTSReader from './TTSReader'

function App() {
  const [count, setCount] = useState(0)

  return (
    <>
      <TTSReader />
    </>
  )
}

export default App
