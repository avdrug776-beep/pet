import { createContext, useContext, useState, useEffect } from 'react'
import { getOrCreateUser, updateUserData } from '../services/supabase'

const EchoContext = createContext()

export function useEcho() {
  const context = useContext(EchoContext)
  if (!context) {
    throw new Error('useEcho must be used within EchoProvider')
  }
  return context
}

// Функция для получения имитации Telegram ID (в реальном приложении это будет из Telegram Web App API)
function getTelegramId() {
  // Пока используем localStorage для хранения имитации ID
  let telegramId = localStorage.getItem('echo_telegram_id')
  if (!telegramId) {
    telegramId = `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    localStorage.setItem('echo_telegram_id', telegramId)
  }
  return telegramId
}

export function EchoProvider({ children }) {
  const [bondLevel, setBondLevel] = useState(0)
  const [mood, setMood] = useState('neutral')
  const [isLoading, setIsLoading] = useState(true)
  const [telegramId] = useState(() => getTelegramId())

  // Загружаем данные пользователя при инициализации
  useEffect(() => {
    const loadUserData = async () => {
      try {
        const userData = await getOrCreateUser(telegramId)
        
        if (userData) {
          setBondLevel(userData.bond_level || 0)
          setMood(userData.mood || 'neutral')
        }
      } catch (error) {
        console.error('Error loading user data:', error)
      } finally {
        setIsLoading(false)
      }
    }

    loadUserData()
  }, [telegramId])

  // Сохраняем bondLevel и mood в Supabase при изменении
  useEffect(() => {
    if (!isLoading) {
      const saveData = async () => {
        try {
          await updateUserData(telegramId, {
            bond_level: bondLevel,
            mood: mood
          })
        } catch (error) {
          console.error('Error saving user data:', error)
        }
      }

      // Дебаунс для избежания слишком частых запросов
      const timeoutId = setTimeout(saveData, 500)
      return () => clearTimeout(timeoutId)
    }
  }, [bondLevel, mood, telegramId, isLoading])

  const increaseBondLevel = () => {
    setBondLevel(prev => {
      const newLevel = Math.min(prev + 1, 100)
      
      // Обновляем настроение в зависимости от уровня связи
      setMood(currentMood => {
        if (newLevel >= 30) {
          return 'happy'
        } else if (newLevel >= 10) {
          return 'interested'
        }
        return currentMood // Оставляем текущее настроение, если уровень < 10
      })
      
      return newLevel
    })
  }

  return (
    <EchoContext.Provider value={{ bondLevel, mood, increaseBondLevel, isLoading, telegramId }}>
      {children}
    </EchoContext.Provider>
  )
}

