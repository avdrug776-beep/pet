import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn('Supabase credentials are missing. Please add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env file')
}

export const supabase = createClient(supabaseUrl || '', supabaseAnonKey || '')

/**
 * Получает данные пользователя из Supabase
 * @param {string} telegramId - ID пользователя Telegram (пока имитация)
 * @returns {Promise<Object|null>} Данные пользователя или null
 */
export async function getUserData(telegramId) {
  try {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('telegram_id', telegramId)
      .single()

    if (error && error.code !== 'PGRST116') { // PGRST116 = no rows returned
      console.error('Error fetching user data:', error)
      return null
    }

    return data
  } catch (error) {
    console.error('Error in getUserData:', error)
    return null
  }
}

/**
 * Создает нового пользователя в Supabase
 * @param {string} telegramId - ID пользователя Telegram
 * @param {number} bondLevel - Начальный уровень связи
 * @param {string} mood - Начальное настроение
 * @param {Array} chatHistory - Начальная история чата
 * @returns {Promise<Object|null>} Созданные данные пользователя или null
 */
export async function createUser(telegramId, bondLevel = 0, mood = 'neutral', chatHistory = []) {
  try {
    const { data, error } = await supabase
      .from('users')
      .insert([
        {
          telegram_id: telegramId,
          bond_level: bondLevel,
          mood: mood,
          chat_history: chatHistory,
          updated_at: new Date().toISOString()
        }
      ])
      .select()
      .single()

    if (error) {
      console.error('Error creating user:', error)
      return null
    }

    return data
  } catch (error) {
    console.error('Error in createUser:', error)
    return null
  }
}

/**
 * Обновляет данные пользователя в Supabase
 * @param {string} telegramId - ID пользователя Telegram
 * @param {Object} updates - Объект с полями для обновления
 * @returns {Promise<boolean>} Успешно ли обновление
 */
export async function updateUserData(telegramId, updates) {
  try {
    const { error } = await supabase
      .from('users')
      .update({
        ...updates,
        updated_at: new Date().toISOString()
      })
      .eq('telegram_id', telegramId)

    if (error) {
      console.error('Error updating user:', error)
      return false
    }

    return true
  } catch (error) {
    console.error('Error in updateUserData:', error)
    return false
  }
}

/**
 * Получает или создает пользователя (upsert)
 * @param {string} telegramId - ID пользователя Telegram
 * @returns {Promise<Object>} Данные пользователя
 */
export async function getOrCreateUser(telegramId) {
  let userData = await getUserData(telegramId)
  
  if (!userData) {
    userData = await createUser(telegramId)
  }
  
  return userData || {
    telegram_id: telegramId,
    bond_level: 0,
    mood: 'neutral',
    chat_history: []
  }
}

