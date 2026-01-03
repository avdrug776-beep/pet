import { useState, useRef, useEffect } from 'react'
import { sendMessageToEcho } from '../services/ai'
import { useEcho } from '../context/EchoContext'
import { getUserData, updateUserData } from '../services/supabase'

function ChatPage() {
  const [messages, setMessages] = useState([])
  const [inputValue, setInputValue] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [isLoadingHistory, setIsLoadingHistory] = useState(true)
  const messagesEndRef = useRef(null)
  const { bondLevel, mood, increaseBondLevel, isLoading: isLoadingContext, telegramId } = useEcho()

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  // Загружаем историю чата при инициализации
  useEffect(() => {
    const loadChatHistory = async () => {
      if (isLoadingContext || !telegramId) return

      try {
        const userData = await getUserData(telegramId)
        
        if (userData && userData.chat_history && Array.isArray(userData.chat_history)) {
          // Восстанавливаем историю чата
          setMessages(userData.chat_history.map(msg => ({
            ...msg,
            timestamp: msg.timestamp ? new Date(msg.timestamp) : new Date()
          })))
        }
      } catch (error) {
        console.error('Error loading chat history:', error)
      } finally {
        setIsLoadingHistory(false)
      }
    }

    loadChatHistory()
  }, [telegramId, isLoadingContext])

  // Сохраняем историю чата в Supabase при изменении
  useEffect(() => {
    if (!isLoadingHistory && !isLoadingContext && telegramId && messages.length > 0) {
      const saveChatHistory = async () => {
        try {
          // Сохраняем только последние 50 сообщений для оптимизации
          const historyToSave = messages.slice(-50).map(msg => ({
            id: msg.id,
            text: msg.text,
            sender: msg.sender,
            timestamp: msg.timestamp instanceof Date ? msg.timestamp.toISOString() : msg.timestamp
          }))

          await updateUserData(telegramId, {
            chat_history: historyToSave
          })
        } catch (error) {
          console.error('Error saving chat history:', error)
        }
      }

      // Дебаунс для избежания слишком частых запросов
      const timeoutId = setTimeout(saveChatHistory, 1000)
      return () => clearTimeout(timeoutId)
    }
  }, [messages, telegramId, isLoadingHistory, isLoadingContext])

  const handleSendMessage = async () => {
    if (inputValue.trim() === '' || isLoading) return

    const userMessageText = inputValue.trim()
    
    // Добавляем сообщение пользователя
    const userMessage = {
      id: Date.now(),
      text: userMessageText,
      sender: 'user',
      timestamp: new Date()
    }

    setMessages(prev => [...prev, userMessage])
    setInputValue('')
    
    // Вычисляем новый уровень связи и настроение
    const newBondLevel = Math.min(bondLevel + 1, 100)
    let newMood = mood
    
    if (newBondLevel >= 10 && newBondLevel < 30) {
      newMood = 'interested'
    } else if (newBondLevel >= 30) {
      newMood = 'happy'
    }
    
    // Увеличиваем уровень связи
    increaseBondLevel()
    
    setIsLoading(true)

    try {
      // Получаем ответ от Эхо через AI (передаем новый bondLevel и mood)
      const response = await sendMessageToEcho(messages, userMessageText, newBondLevel, newMood)
      
      const petMessage = {
        id: Date.now() + 1,
        text: response,
        sender: 'pet',
        timestamp: new Date()
      }
      
      setMessages(prev => [...prev, petMessage])
    } catch (error) {
      // В случае ошибки показываем сообщение об ошибке
      const errorMessage = {
        id: Date.now() + 1,
        text: error.message || 'Произошла ошибка при получении ответа...',
        sender: 'pet',
        timestamp: new Date()
      }
      setMessages(prev => [...prev, errorMessage])
    } finally {
      setIsLoading(false)
    }
  }

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSendMessage()
    }
  }

  return (
    <div className="flex flex-col h-screen bg-gradient-to-b from-blue-50 to-purple-50">
      {/* Заголовок */}
      <header className="bg-white shadow-sm px-4 py-4 flex items-center justify-center">
        <h1 className="text-2xl font-bold text-gray-800">Echo</h1>
      </header>

      {/* Индикатор уровня связи */}
      <div className="px-4 py-3 bg-white/50">
        <div className="max-w-2xl mx-auto">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs font-medium text-gray-600">Уровень связи</span>
            <span className="text-xs font-bold text-gray-700">{bondLevel}/100</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2.5">
            <div
              className="bg-gradient-to-r from-purple-500 to-pink-500 h-2.5 rounded-full transition-all duration-500 ease-out"
              style={{ width: `${bondLevel}%` }}
            ></div>
          </div>
        </div>
      </div>

      {/* Аватар питомца */}
      <div className="flex justify-center items-center py-6 px-4">
        <div
          className={`w-32 h-32 rounded-full flex items-center justify-center shadow-lg transition-all duration-300 ${
            mood === 'neutral'
              ? 'bg-gradient-to-br from-blue-400 to-indigo-400 ring-4 ring-blue-300'
              : mood === 'interested'
              ? 'bg-gradient-to-br from-purple-400 to-pink-400 ring-4 ring-purple-300'
              : mood === 'happy'
              ? 'bg-gradient-to-br from-yellow-400 to-orange-400 ring-4 ring-yellow-300'
              : 'bg-gradient-to-br from-purple-400 to-pink-400 ring-4 ring-purple-300'
          }`}
        >
          <div className="w-24 h-24 rounded-full bg-white flex items-center justify-center">
            <span className="text-4xl">
              {mood === 'happy' ? '✨' : mood === 'interested' ? '🌟' : '🐾'}
            </span>
          </div>
        </div>
      </div>

      {/* Окно чата */}
      <div className="flex-1 overflow-y-auto px-4 pb-4">
        <div className="max-w-2xl mx-auto space-y-4">
          {isLoadingHistory ? (
            <div className="text-center text-gray-500 py-8">
              <p>Загрузка истории...</p>
            </div>
          ) : messages.length === 0 ? (
            <div className="text-center text-gray-500 py-8">
              <p>Начните общение с Echo...</p>
            </div>
          ) : (
            <>
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={`flex ${message.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[75%] rounded-2xl px-4 py-2 ${
                      message.sender === 'user'
                        ? 'bg-blue-500 text-white'
                        : 'bg-white text-gray-800 shadow-sm'
                    }`}
                  >
                    <p className="text-sm whitespace-pre-wrap break-words">
                      {message.text}
                    </p>
                  </div>
                </div>
              ))}
              {isLoading && (
                <div className="flex justify-start">
                  <div className="max-w-[75%] rounded-2xl px-4 py-2 bg-white text-gray-800 shadow-sm">
                    <div className="flex items-center gap-2">
                      <div className="flex gap-1">
                        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                      </div>
                      <span className="text-xs text-gray-500">Эхо думает...</span>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Поле ввода */}
      <div className="bg-white border-t border-gray-200 px-4 py-3">
        <div className="max-w-2xl mx-auto flex gap-2">
          <input
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Напишите сообщение..."
            className="flex-1 px-4 py-2 border border-gray-300 rounded-full focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
          <button
            onClick={handleSendMessage}
            disabled={inputValue.trim() === '' || isLoading}
            className="px-6 py-2 bg-blue-500 text-white rounded-full font-medium hover:bg-blue-600 active:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
          >
            {isLoading ? '...' : 'Отправить'}
          </button>
        </div>
      </div>
    </div>
  )
}

export default ChatPage

