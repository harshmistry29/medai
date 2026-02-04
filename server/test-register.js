const axios = require('axios');

const testRegistration = async () => {
    try {
        const response = await axios.post('http://127.0.0.1:5000/api/auth/register', {
            name: 'Test User',
            email: `test${Date.now()}@example.com`,
            password: 'password123',
            role: 'patient'
        });
        console.log('SUCCESS: Registration works!', response.data);
    } catch (error) {
        console.error('FAILURE: Registration failed!', error.response?.data || error.message);
    }
};

testRegistration();
