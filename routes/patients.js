
const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, '../data/patients.json');

// Helper functions
const getPatients = () => JSON.parse(fs.readFileSync(filePath, 'utf8'));
const savePatients = (data) => fs.writeFileSync(filePath, JSON.stringify(data, null, 2));

// GET all patients
router.get('/', (req, res) => {
    const patients = getPatients();
    res.json(patients);
});

// GET single patient by ID
router.get('/:id', (req, res) => {
    const patients = getPatients();
    const patient = patients.find(p => p.patientId === req.params.id);
    if (!patient) return res.status(404).json({ message: 'Patient not found' });
    res.json(patient);
});

// ADD new patient
router.post('/add', (req, res) => {
    const patients = getPatients();
    const { patientId, name, nic, dob, address, caseHistory } = req.body;

    // Check if patient already exists
    const exists = patients.find(p => p.patientId === patientId);
    if (exists) return res.status(400).json({ message: 'Patient ID already exists' });

    // Calculate age from dob
    const birthDate = new Date(dob);
    const today = new Date();
    const age = today.getFullYear() - birthDate.getFullYear();

    const newPatient = {
        patientId,
        name,
        nic,
        dob,
        age,
        address,
        caseHistory: caseHistory || []
    };

    patients.push(newPatient);
    savePatients(patients);
    res.status(201).json({ message: 'Patient added successfully', patient: newPatient });
});

// UPDATE address
router.put('/update-address/:id', (req, res) => {
    const patients = getPatients();
    const { newAddress } = req.body;

    const index = patients.findIndex(p => p.patientId === req.params.id);
    if (index === -1) return res.status(404).json({ message: 'Patient not found' });

    patients[index].address = newAddress;
    savePatients(patients);
    res.json({ message: 'Address updated successfully', patient: patients[index] });
});

// UPDATE age manually (for testing cron job)
router.put('/update-age/:id', (req, res) => {
    const patients = getPatients();

    const index = patients.findIndex(p => p.patientId === req.params.id);
    if (index === -1) return res.status(404).json({ message: 'Patient not found' });

    const dob = new Date(patients[index].dob);
    const today = new Date();
    const age = today.getFullYear() - dob.getFullYear();

    patients[index].age = age;
    savePatients(patients);
    res.json({ message: 'Age updated successfully', patient: patients[index] });
});

// DELETE patient
router.delete('/delete/:id', (req, res) => {
    let patients = getPatients();
    const index = patients.findIndex(p => p.patientId === req.params.id);
    if (index === -1) return res.status(404).json({ message: 'Patient not found' });

    patients = patients.filter(p => p.patientId !== req.params.id);
    savePatients(patients);
    res.json({ message: 'Patient deleted successfully' });
});

module.exports = router;