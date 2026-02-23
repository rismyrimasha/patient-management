const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, '../data/appointments.json');
const patientFilePath = path.join(__dirname, '../data/patients.json');

// Helper functions
const getAppointments = () => JSON.parse(fs.readFileSync(filePath, 'utf8'));
const saveAppointments = (data) => fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
const getPatients = () => JSON.parse(fs.readFileSync(patientFilePath, 'utf8'));

// GET all appointments
router.get('/', (req, res) => {
    const appointments = getAppointments();
    res.json(appointments);
});

// GET single appointment by ID
router.get('/:id', (req, res) => {
    const appointments = getAppointments();
    const appointment = appointments.find(a => a.appointmentId === req.params.id);
    if (!appointment) return res.status(404).json({ message: 'Appointment not found' });
    res.json(appointment);
});

// BOOK new appointment
router.post('/book', (req, res) => {
    const appointments = getAppointments();
    const patients = getPatients();
    const { appointmentId, patientId, date, time, doctorName } = req.body;

    // Check if patient exists
    const patient = patients.find(p => p.patientId === patientId);
    if (!patient) return res.status(404).json({ message: 'Patient not found' });

    // Check doctor availability
    const conflict = appointments.find(a => 
        a.doctorName === doctorName && 
        a.date === date && 
        a.time === time &&
        a.status !== 'cancelled'
    );
    if (conflict) return res.status(400).json({ 
        message: `Dr. ${doctorName} is not available on ${date} at ${time}` 
    });

    const newAppointment = {
        appointmentId,
        patientId,
        patientName: patient.name,
        date,
        time,
        doctorName,
        status: 'active'
    };

    appointments.push(newAppointment);
    saveAppointments(appointments);
    res.status(201).json({ message: 'Appointment booked successfully', appointment: newAppointment });
});

// CHECK doctor availability
router.get('/check-availability/:doctorName', (req, res) => {
    const appointments = getAppointments();
    const { date } = req.query;

    if (!date) return res.status(400).json({ message: 'Please provide a date as query parameter' });

    const doctorAppointments = appointments.filter(a => 
        a.doctorName === req.params.doctorName && 
        a.date === date &&
        a.status !== 'cancelled'
    );

    if (doctorAppointments.length === 0) {
        return res.json({ message: `Dr. ${req.params.doctorName} is fully available on ${date}` });
    }

    const bookedTimes = doctorAppointments.map(a => a.time);
    res.json({ 
        message: `Dr. ${req.params.doctorName} is booked at these times on ${date}`,
        bookedTimes 
    });
});

// CANCEL appointment
router.put('/cancel/:id', (req, res) => {
    const appointments = getAppointments();

    const index = appointments.findIndex(a => a.appointmentId === req.params.id);
    if (index === -1) return res.status(404).json({ message: 'Appointment not found' });

    if (appointments[index].status === 'cancelled') {
        return res.status(400).json({ message: 'Appointment is already cancelled' });
    }

    appointments[index].status = 'cancelled';
    saveAppointments(appointments);
    res.json({ message: 'Appointment cancelled successfully', appointment: appointments[index] });
});

// DELETE appointment
router.delete('/delete/:id', (req, res) => {
    let appointments = getAppointments();
    const index = appointments.findIndex(a => a.appointmentId === req.params.id);
    if (index === -1) return res.status(404).json({ message: 'Appointment not found' });

    appointments = appointments.filter(a => a.appointmentId !== req.params.id);
    saveAppointments(appointments);
    res.json({ message: 'Appointment deleted successfully' });
});

module.exports = router;