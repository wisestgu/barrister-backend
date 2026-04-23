import { Router } from 'express';
import axios from 'axios';

const router = Router();

router.post('/telegram', async (req, res) => {
  try {
    console.log("🔥 TELEGRAM HIT"); // ADD THIS

    const message = req.body?.message;

    if (message?.text) {
      const chatId = message.chat.id;
      const userText = message.text;

      console.log("User said:", userText);

      const reply = `You said: ${userText}`;

      await axios.post(
        `https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`,
        {
          chat_id: chatId,
          text: reply,
        }
      );
    }

    res.sendStatus(200);
  } catch (err) {
    console.error("Telegram error:", err);
    res.sendStatus(500);
  }
});

export default router;