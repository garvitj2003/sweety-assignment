import { Router } from 'express';
import prisma from '../db/prisma.js';
import { authenticate } from '../middleware/auth.js';
import { invalidateUserReportCache } from '../services/cache.js';
import {
  formatDateOnly,
  SLOT_ORDER,
  toUtcDate,
  validateReadingInput,
} from '../services/readingValidation.js';

const router = Router();

router.use(authenticate);

function serializeReading(r) {
  return {
    id: r.id,
    userId: r.userId,
    date: formatDateOnly(r.readingDate),
    slot: r.slot,
    value: r.value,
    createdAt: r.createdAt,
    updatedAt: r.updatedAt,
  };
}

// GET /api/readings?page=1&limit=20
router.get('/', async (req, res, next) => {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 20));
    const skip = (page - 1) * limit;

    const [total, items] = await Promise.all([
      prisma.reading.count({ where: { userId: req.user.id } }),
      prisma.reading.findMany({
        where: { userId: req.user.id },
        orderBy: [{ readingDate: 'desc' }, { id: 'desc' }],
        skip,
        take: limit,
      }),
    ]);

    const sorted = items
      .map(serializeReading)
      .sort((a, b) => {
        if (a.date !== b.date) return b.date.localeCompare(a.date);
        return (SLOT_ORDER.get(a.slot) ?? 99) - (SLOT_ORDER.get(b.slot) ?? 99);
      });

    return res.json({
      readings: sorted,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/readings
router.post('/', async (req, res, next) => {
  try {
    const { date, slot, value } = req.body || {};
    const timeZone = req.headers['x-timezone'] || req.body?.timeZone;
    const validationError = validateReadingInput({ date, slot, value, timeZone });
    if (validationError) {
      return res.status(400).json({ error: validationError });
    }

    const readingDate = toUtcDate(date);
    const existingForDay = await prisma.reading.findMany({
      where: { userId: req.user.id, readingDate },
    });

    if (existingForDay.some((r) => r.slot === slot)) {
      return res.status(409).json({
        error: `You already have an ${slot} reading for this date.`,
      });
    }

    if (existingForDay.length >= 4) {
      return res.status(400).json({
        error: 'You can add only 4 readings per day.',
      });
    }

    const created = await prisma.reading.create({
      data: {
        userId: req.user.id,
        readingDate,
        slot,
        value: Number(value),
      },
    });

    await invalidateUserReportCache(req.user.id);
    return res.status(201).json({ reading: serializeReading(created) });
  } catch (err) {
    return next(err);
  }
});

// PUT /api/readings/:id
router.put('/:id', async (req, res, next) => {
  try {
    const readingId = Number.parseInt(req.params.id, 10);
    if (!Number.isInteger(readingId) || readingId <= 0) {
      return res.status(400).json({ error: 'Invalid reading ID.' });
    }

    const existing = await prisma.reading.findUnique({ where: { id: readingId } });
    if (!existing || existing.userId !== req.user.id) {
      return res.status(404).json({ error: 'Reading not found.' });
    }

    const { date, slot, value } = req.body || {};
    const timeZone = req.headers['x-timezone'] || req.body?.timeZone;
    const validationError = validateReadingInput({ date, slot, value, timeZone });
    if (validationError) {
      return res.status(400).json({ error: validationError });
    }

    const readingDate = toUtcDate(date);
    const othersForDay = await prisma.reading.findMany({
      where: {
        userId: req.user.id,
        readingDate,
        NOT: { id: readingId },
      },
    });

    if (othersForDay.some((r) => r.slot === slot)) {
      return res.status(409).json({
        error: `You already have an ${slot} reading for this date.`,
      });
    }

    if (othersForDay.length >= 4) {
      return res.status(400).json({
        error: 'You can add only 4 readings per day.',
      });
    }

    const updated = await prisma.reading.update({
      where: { id: readingId },
      data: {
        readingDate,
        slot,
        value: Number(value),
      },
    });

    await invalidateUserReportCache(req.user.id);
    return res.json({ reading: serializeReading(updated) });
  } catch (err) {
    return next(err);
  }
});

// DELETE /api/readings/:id
router.delete('/:id', async (req, res, next) => {
  try {
    const readingId = Number.parseInt(req.params.id, 10);
    if (!Number.isInteger(readingId) || readingId <= 0) {
      return res.status(400).json({ error: 'Invalid reading ID.' });
    }

    const existing = await prisma.reading.findUnique({ where: { id: readingId } });
    if (!existing || existing.userId !== req.user.id) {
      return res.status(404).json({ error: 'Reading not found.' });
    }

    await prisma.reading.delete({ where: { id: readingId } });
    await invalidateUserReportCache(req.user.id);
    return res.json({ message: 'Reading deleted.' });
  } catch (err) {
    return next(err);
  }
});

export default router;
