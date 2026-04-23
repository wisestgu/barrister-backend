import { Router } from 'express';

const router = Router();

router.post('/telegram', (req, res) => {
  console.log('📩 Telegram update received:');
  console.log(JSON.stringify(req.body, null, 2));

  res.sendStatus(200);
});

export default router;