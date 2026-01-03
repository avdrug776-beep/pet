import ChatPage from './pages/ChatPage'
import { EchoProvider } from './context/EchoContext'
import './App.css'

function App() {
  return (
    <EchoProvider>
      <div className="App">
        <ChatPage />
      </div>
    </EchoProvider>
  )
}

export default App
