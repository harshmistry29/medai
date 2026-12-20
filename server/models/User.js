const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: {
        type: String,
        minlength: 8,
        select: false,
        required: function passwordRequired() {
            return !this.googleId && !this.facebookId;
        }
    },
    role: { type: String, enum: ['patient', 'doctor', 'admin'], default: 'patient' },
    authProvider: { type: String, enum: ['local', 'google', 'facebook'], default: 'local' },
    googleId: { type: String, unique: true, sparse: true },
    facebookId: { type: String, unique: true, sparse: true },
    emailVerified: { type: Boolean, default: false },
    avatar: { type: String, default: '' },
    phone: { type: String, default: '' },
    medicalHistory: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'DiagnosticLog'
    }]
}, { timestamps: true });

userSchema.pre('save', async function () {
    if (!this.password || !this.isModified('password')) return;
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
});

userSchema.methods.comparePassword = function (candidatePassword) {
    if (!this.password || !candidatePassword) return Promise.resolve(false);
    return bcrypt.compare(candidatePassword, this.password);
};

module.exports = mongoose.model('User', userSchema);
