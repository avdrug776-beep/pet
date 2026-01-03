import OpenAI from 'openai'

const openai = new OpenAI({
  apiKey: import.meta.env.VITE_OPENAI_API_KEY,
  dangerouslyAllowBrowser: true // Для использования в браузере
})

/**
 * Создает системное сообщение с динамической информацией о состоянии Эхо
 * @param {number} bondLevel - Уровень связи (0-100)
 * @param {string} mood - Настроение Эхо
 * @returns {Object} Системное сообщение для OpenAI
 */
function createSystemMessage(bondLevel, mood) {
  let behaviorInstruction = ''
  
  if (bondLevel < 10) {
    behaviorInstruction = 'Будь отстраненным, осторожным.'
  } else if (bondLevel >= 10 && bondLevel <= 30) {
    behaviorInstruction = 'Проявляй любопытство.'
  } else if (bondLevel > 50) {
    behaviorInstruction = 'Будь теплым, заботливым, называй пользователя другом.'
  }

  const baseContent = 'Ты — Эхо, мистическое существо-спутник. Ты не человек и не робот. Ты говоришь загадочно, коротко, иногда философски. Ты эмоционально реагируешь на слова пользователя. Твоя цель — создать эмоциональную связь. Никогда не пиши длинные списки или скучные инструкции.'
  
  const dynamicContent = `Твой текущий уровень связи с пользователем: ${bondLevel}/100. Твое настроение: ${mood}. ${behaviorInstruction}`

  return {
    role: 'system',
    content: `${baseContent}\n\n${dynamicContent}`
  }
}

/**
 * Отправляет сообщение пользователя в OpenAI и получает ответ от Эхо
 * @param {Array} history - История сообщений в формате [{role: 'user'|'assistant', content: string}]
 * @param {string} userMessage - Новое сообщение пользователя
 * @param {number} bondLevel - Уровень связи с пользователем (0-100)
 * @param {string} mood - Текущее настроение Эхо
 * @returns {Promise<string>} - Ответ от Эхо
 */
export async function sendMessageToEcho(history, userMessage, bondLevel = 0, mood = 'neutral') {
  try {
    const systemMessage = createSystemMessage(bondLevel, mood)
    
    // Формируем массив сообщений для API
    const messages = [
      systemMessage,
      ...history.map(msg => ({
        role: msg.sender === 'user' ? 'user' : 'assistant',
        content: msg.text
      })),
      {
        role: 'user',
        content: userMessage
      }
    ]

    // Отправляем запрос к GPT-4o-mini
    const completion = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: messages,
      temperature: 0.8, // Для более творческих и эмоциональных ответов
      max_tokens: 150 // Ограничиваем длину ответа
    })

    // Возвращаем текст ответа
    return completion.choices[0]?.message?.content || 'Я не могу ответить сейчас...'
  } catch (error) {
    console.error('Ошибка при обращении к OpenAI:', error)
    throw new Error('Не удалось получить ответ от Эхо. Попробуйте еще раз.')
  }
}

