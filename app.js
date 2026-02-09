const express = require('express');
const path = require('path');
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const nodemailer = require('nodemailer');
const session = require('express-session');
const multer = require('multer');
const upload = multer();
require('dotenv').config(); // Load environment variables from .env file

const app = express();
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(session({
  secret: process.env.SESSION_SECRET || 'fallbackSecretForDevelopment',
  resave: false,
  saveUninitialized: true,
  cookie: { secure: false }
}));

mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/hostelportal', {});

// --- Models ---
const User = require('./models/User');
const Complaint = require('./models/Complaint'); // Must have 'type' and 'details'

// --- Registration with OTP ---
app.post('/register', async (req, res) => {
  try {
    const { name, email, password, role } = req.body;
    const otp = Math.floor(100000 + Math.random() * 900000);
    req.session.pendingUser = { name, email, password, role, otp };

    let transporter = nodemailer.createTransporter({
      service: 'gmail',
      auth: {
        user: process.env.GMAIL_USER,
        pass: process.env.GMAIL_PASS
      }
    });

    await transporter.sendMail({
      from: process.env.FROM_EMAIL || 'Hostel Portal <noreply@example.com>',
      to: email,
      subject: 'OTP for Email Verification',
      text: `Your OTP is: ${otp}`
    });

    res.redirect('/otp_verification.html');
  } catch (e) {
    res.status(500).send('Error: ' + e.message);
  }
});

// --- OTP Verification ---
app.post('/verify-otp', async (req, res) => {
  const entered_otp = req.body && req.body.entered_otp ? req.body.entered_otp : '';
  if (!req.session.pendingUser) return res.status(400).send('No registration pending.');
  if (entered_otp.trim() === String(req.session.pendingUser.otp).trim()) {
    const { name, email, password, role } = req.session.pendingUser;
    const hash = await bcrypt.hash(password, 10);

    try {
      const newUser = new User({ name, email, password: hash, role });
      await newUser.save();
      req.session.pendingUser = null;
      res.sendFile(path.join(__dirname, 'public', 'registration_success.html'));
    } catch (err) {
      res.status(500).send('Database error: ' + err.message);
    }
  } else {
    res.status(403).send('Invalid OTP. Please try again.');
  }
});

// --- Login ---
app.post('/login', async (req, res) => {
  const { email, password } = req.body;
  try {
    const user = await User.findOne({ email });
    if (!user) return res.status(401).send('Invalid email or password.');
    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.status(401).send('Invalid email or password.');
    req.session.user = { email: user.email, name: user.name, id: user._id, role: user.role };
    if (user.role === "admin") {
      return res.redirect('/admin_dashboard.html');
    } else {
      return res.redirect('/complain_lodging.html');
    }
  } catch (err) {
    res.status(500).send('Server error: ' + err.message);
  }
});


// --- Lodge Complaint (uses multer for FormData) ---
app.post('/complain', upload.none(), async (req, res) => {
  if (!req.session.user) return res.status(401).send('Not logged in');
  const hostel = req.body?.hostel || '';
  const room = req.body?.room || '';
  const type = req.body?.type || '';
  const details = req.body?.details || '';
  if (!hostel || !room || !type || !details)
    return res.status(400).send('Missing one or more required fields!');
  const complaint = new Complaint({
    user: req.session.user.id,
    hostel,
    room,
    type,
    details,
    status: "pending" // <-- Explicitly save pending status
  });
  await complaint.save();
  res.send('Complaint submitted.');
});


// --- List complaints for logged-in user ---
app.get('/my_complaints', async (req, res) => {
  if (!req.session.user) return res.status(401).send('Not logged in');
  const complaints = await Complaint.find({ user: req.session.user.id }).sort({ createdAt: -1 });
  res.json(complaints);
});

// --- List ALL complaints with user name (for /all_complaints.html) ---
app.get('/all_complaints', async (req, res) => {
  if (!req.session.user) return res.status(401).json([]);
  const complaints = await Complaint.find({})
    .sort({ createdAt: -1 })
    .populate({ path: 'user', select: 'name' });
  const result = complaints.map(c => ({
    _id: c._id,
    createdAt: c.createdAt,
    hostel: c.hostel,
    room: c.room,
    type: c.type,
    details: c.details,
    status: c.status,
    userName: c.user?.name || 'Unknown',
    upvoteCount: c.upvotes ? c.upvotes.length : 0,
    userUpvoted: req.session.user && req.session.user.role === "student"
      ? c.upvotes.map(uid => uid.toString()).includes(req.session.user.id.toString())
      : false
  }));
  res.json(result);
});

const Notice = require('./models/Notice');

// Get latest notice (for homepage and display)
app.get('/notice', async (req, res) => {
  // Get the latest message (only one notice)
  const notice = await Notice.findOne().sort({updatedAt: -1});
  res.json(notice ? { message: notice.message } : { message: '' });
});

// Admin-only route to update/add a notice

// GET latest notice (for homepage and admin dashboard)
app.get('/notice', async (req, res) => {
  const notice = await Notice.findOne().sort({updatedAt: -1});
  res.json(notice ? {
    message: notice.message,
    updatedAt: notice.updatedAt
  } : { message: '', updatedAt: null });
});

// POST update/add a notice (admin-only)
app.post('/notice', async (req, res) => {
  if (!req.session.user || req.session.user.role !== 'admin') {
    return res.status(403).send('Only admin can update notices.');
  }
  const { message } = req.body;
  if (!message) return res.status(400).send('Notice message required.');
  let notice = await Notice.findOne();
  if (!notice) {
    notice = new Notice({ message });
  } else {
    notice.message = message;
    notice.updatedAt = Date.now();
  }
  await notice.save();

  // Send email to all students
  try {
    const students = await User.find({ role: "student" }, "email name");
    if (students.length > 0) {
      let transporter = nodemailer.createTransporter({
        service: 'gmail',
        auth: {
          user: process.env.GMAIL_USER,
          pass: process.env.GMAIL_PASS
        }
      });
      // Batch all recipients in BCC
      const emails = students.map(s => s.email).filter(e => !!e);
      await transporter.sendMail({
        from: process.env.FROM_EMAIL || 'Hostel Portal <noreply@example.com>',
        to: 'undisclosed-recipients:;',
        bcc: emails,
        subject: "New Hostel Notice Posted",
        text:
          `Dear Student,\n\n` +
          `A new notice has been posted on the Hostel Portal:\n\n` +
          `------------------------------------\n` +
          `${message}\n` +
          `------------------------------------\n\n` +
          `You can also view this notice anytime via the Hostel Portal homepage.\n\n` +
          `- Hostel Portal`
      });
    }
  } catch (e) {
    console.error("Bulk notice email error:", e);
    // Don't block notice update if email fails
  }

  res.send('Notice updated and emailed to all students.');
});



// Returns all complaints for admin (with id for status update)
app.get('/admin/complaints', async (req, res) => {
  const complaints = await Complaint.find({})
    .sort({ createdAt: -1 })
    .populate({ path: 'user', select: 'name' });

  const result = complaints.map(c => ({
    _id: c._id,
    createdAt: c.createdAt,
    hostel: c.hostel,
    room: c.room,
    type: c.type,
    details: c.details,
    status: c.status,
    userName: c.user?.name || 'Unknown',
    upvotes: c.upvotes || [], // Array of ObjectIds or empty array
    upvoteCount: c.upvotes ? c.upvotes.length : 0 // Integer count for convenience
  }));

  res.json(result);
});

// Update complaint status (admin only)
app.post('/admin/update_status', async (req, res) => {
  if (!req.session.user || req.session.user.role !== 'admin')
    return res.status(403).send('Only admin can update status');
  const { id, status } = req.body;
  if (!id || !['pending','in progress','resolved'].includes(status))
    return res.status(400).send('Invalid status or complaint id');
  // Find complaint to get user id
  const complaint = await Complaint.findById(id).populate('user');
  if (!complaint || !complaint.user) return res.status(404).send('Complaint/User not found');
  await Complaint.updateOne({ _id: id }, { status });

  // EMAIL NOTIFICATION TO USER
  try {
    let transporter = nodemailer.createTransporter({
      service: 'gmail',
      auth: {
        user: process.env.GMAIL_USER,
        pass: process.env.GMAIL_PASS
      }
    });

    await transporter.sendMail({
      from: process.env.FROM_EMAIL || 'Hostel Portal <noreply@example.com>',
      to: complaint.user.email,
      subject: `Hostel Complaint Update [${status}]`,
      text:
        `Dear ${complaint.user.name},\n\n` +
        `Your complaint (facility: ${complaint.type}, room: ${complaint.room}, details: ${complaint.details}) has been updated by the hostel admin.\n\n` +
        `New Status: ${status}\n\n` +
        `Thank you for helping us improve our hostel facilities.\n\n` +
        `- Hostel Portal`
    });
  } catch (e) {
    // You can log/handle failed emails here but do not block the update!
    console.error("Email error:",e);
  }

  res.send('Status updated and user notified.');
});

// Upvote/Unupvote a complaint (toggle)
app.post('/complaints/:id/upvote', async (req, res) => {
  if (!req.session.user || req.session.user.role !== "student")
    return res.status(403).send("Only students can upvote.");

  const complaintId = req.params.id;
  if (!complaintId) return res.status(400).send("No complaint ID specified.");
  const complaint = await Complaint.findById(complaintId);
  if (!complaint) return res.status(404).send("Complaint not found.");

  const userId = req.session.user.id.toString();
  // Compare as string!
  const already = complaint.upvotes.map(uid => uid.toString()).includes(userId);

  if (!already) {
    complaint.upvotes.push(req.session.user.id); // Add upvote only if not already present
    await complaint.save();
    return res.json({ upvotes: complaint.upvotes.length, upvoted: true });
  } else {
    // If you want to allow removing upvote, uncomment below:
    // complaint.upvotes = complaint.upvotes.filter(uid => uid.toString() !== userId);
    // await complaint.save();
    return res.json({ upvotes: complaint.upvotes.length, upvoted: true });
  }
});


app.listen(process.env.PORT || 3000, () => {
  console.log(`Server running at http://localhost:${process.env.PORT || 3000}`);
});