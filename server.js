const express = require('express');
const cron = require('node-cron');
const fs = require('fs');
const path = require('path');

const patientRoutes = require('./routes/patients');
const appointmentRoutes = require('./routes/appointments');

const app = express();
app.use(express.json());

// Routes
app.use('/api/patients', patientRoutes);
app.use('/api/appointments', appointmentRoutes);

// Auto update age every year (runs on Jan 1st every year at midnight)
cron.schedule('0 0 1 1 *', () => {
    console.log('Running annual age update...');
    
    const filePath = path.join(__dirname, 'data/patients.json');
    const patients = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    
    const updated = patients.map(patient => {
        const dob = new Date(patient.dob);
        const today = new Date();
        const age = today.getFullYear() - dob.getFullYear();
        return { ...patient, age };
    });
    
    fs.writeFileSync(filePath, JSON.stringify(updated, null, 2));
    console.log('Ages updated successfully!');
});

// Start server
const PORT = 3000;
app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});