import { Bot, InlineKeyboard } from 'grammy'
import dotenv from 'dotenv'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'

// Загружаем переменные окружения из .env файла
const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)
dotenv.config({ path: join(__dirname, '..', '.env') })

const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN

if (!BOT_TOKEN) {
  console.error('Ошибка: TELEGRAM_BOT_TOKEN не найден в переменных окружения!')
  console.error('Пожалуйста, добавьте TELEGRAM_BOT_TOKEN в файл .env')
  process.exit(1)
}

// Инициализируем бота
const bot = new Bot(BOT_TOKEN)

// Обработчик команды /start
bot.command('start', async (ctx) => {
  const message = 'Привет! Я Echo, твой духовный спутник. Нажми кнопку ниже, чтобы начать.'
  
  // Создаем Inline-кнопку с Web App
  const keyboard = new InlineKeyboard()
    .webApp('Запустить Echo', 'https://google.com')
  
  await ctx.reply(message, {
    reply_markup: keyboard
  })
})

// Обработчик ошибок
bot.catch((err) => {
  const ctx = err.ctx
  console.error(`Ошибка при обработке обновления ${ctx.update.update_id}:`)
  const e = err.error
  if (e instanceof Error) {
    console.error('Ошибка:', e.message)
  } else {
    console.error('Неизвестная ошибка:', e)
  }
})

// Запускаем бота
console.log('🤖 Бот Echo запущен и готов к работе!')
bot.start()

// Обработка завершения процесса
process.once('SIGINT', () => bot.stop())
process.once('SIGTERM', () => bot.stop())

