import { Router } from 'express';
import prisma from '../db/prisma.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { generateUserReports } from '../services/reportService.js';

const router = Router();

router.use(authenticate);
router.use(requireRole('doctor'));

// GET /api/doctor/patients
router.get('/patients', async (req, res, next) => {
  try {
    const assignments = await prisma.doctorPatient.findMany({
      where: { doctorId: req.user.id },
      include: {
        patient: {
          select: { id: true, name: true, email: true },
        },
      },
      orderBy: { assignedAt: 'desc' },
    });

    const patients = assignments.map((a) => ({
      ...a.patient,
      assignedAt: a.assignedAt,
    }));

    return res.json({ patients });
  } catch (err) {
    return next(err);
  }
});

// POST /api/doctor/patients { email }
router.post('/patients', async (req, res, next) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    if (!email) {
      return res.status(400).json({ error: 'Patient email is required.' });
    }

    const patient = await prisma.user.findUnique({ where: { email } });
    if (!patient || patient.role !== 'patient') {
      return res.status(404).json({ error: 'No patient found with that email.' });
    }

    const existing = await prisma.doctorPatient.findUnique({
      where: {
        doctorId_patientId: {
          doctorId: req.user.id,
          patientId: patient.id,
        },
      },
    });

    if (existing) {
      return res.status(409).json({ error: 'Patient is already assigned to you.' });
    }

    const assignment = await prisma.doctorPatient.create({
      data: {
        doctorId: req.user.id,
        patientId: patient.id,
      },
    });

    return res.status(201).json({
      patient: {
        id: patient.id,
        name: patient.name,
        email: patient.email,
        assignedAt: assignment.assignedAt,
      },
    });
  } catch (err) {
    return next(err);
  }
});

// DELETE /api/doctor/patients/:patientId
router.delete('/patients/:patientId', async (req, res, next) => {
  try {
    const patientId = Number.parseInt(req.params.patientId, 10);
    if (!Number.isInteger(patientId) || patientId <= 0) {
      return res.status(400).json({ error: 'Invalid patient ID.' });
    }

    const existing = await prisma.doctorPatient.findUnique({
      where: {
        doctorId_patientId: {
          doctorId: req.user.id,
          patientId,
        },
      },
    });

    if (!existing) {
      return res.status(404).json({ error: 'Patient assignment not found.' });
    }

    await prisma.doctorPatient.delete({
      where: {
        doctorId_patientId: {
          doctorId: req.user.id,
          patientId,
        },
      },
    });

    return res.json({ message: 'Patient unassigned.' });
  } catch (err) {
    return next(err);
  }
});

// GET /api/doctor/patients/:patientId/reports?date=YYYY-MM-DD
router.get('/patients/:patientId/reports', async (req, res, next) => {
  try {
    const patientId = Number.parseInt(req.params.patientId, 10);
    if (!Number.isInteger(patientId) || patientId <= 0) {
      return res.status(400).json({ error: 'Invalid patient ID.' });
    }

    const assignment = await prisma.doctorPatient.findUnique({
      where: {
        doctorId_patientId: {
          doctorId: req.user.id,
          patientId,
        },
      },
      include: {
        patient: {
          select: { id: true, name: true, email: true },
        },
      },
    });

    if (!assignment) {
      return res.status(403).json({ error: 'This patient is not assigned to you.' });
    }

    const report = await generateUserReports(patientId, req.query.date);
    return res.json({
      patient: assignment.patient,
      ...report,
    });
  } catch (err) {
    if (err.statusCode === 400) {
      return res.status(400).json({ error: err.message });
    }
    return next(err);
  }
});

export default router;
