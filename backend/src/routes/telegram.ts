import { Router } from 'express';

const router = Router();

router.post('/telegram', async (req, res) => {
  try {
    const message = req.body?.message;

    if (message?.text) {
      const chatId = message.chat.id;
      const userText = message.text;

      console.log("User said:", userText);

      // 👇 simple reply
      const reply = `You said: ${userText}`;

      // send message back to Telegram
      await fetch(`https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          chat_id: chatId,
          text: reply,
        }),
      });
    }

    res.sendStatus(200);
  } catch (err) {
    console.error("Telegram error:", err);
    res.sendStatus(500);
  }
});

export default router;