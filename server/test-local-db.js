const mongoose = require('mongoose');
const localUri = 'mongodb://localhost:27017/medai';

console.log('Attempting local connection...');
mongoose.connect(localUri)
    .then(() => {
        console.log('SUCCESS: Local MongoDB is running');
        process.exit(0);
    })
    .catch(err => {
        console.error('FAILURE: Local MongoDB is NOT running:', err.message);
        process.exit(1);
    });
