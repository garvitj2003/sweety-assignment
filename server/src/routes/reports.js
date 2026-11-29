import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import { generateUserReports } from '../services/reportService.js';

const router = Router();

router.use(authenticate);

// GET /api/reports?date=YYYY-MM-DD
router.get('/', async (req, res, next) => {
  try {
    const report = await generateUserReports(req.user.id, req.query.date);
    return res.json(report);
  } catch (err) {
    if (err.statusCode === 400) {
      return res.status(400).json({ error: err.message });
    }
    return next(err);
  }
});

export default router;
