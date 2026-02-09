# NIT Goa Hostel Complaint Management System

A comprehensive web application for managing hostel complaints at NIT Goa, allowing students to lodge complaints and administrators to manage and resolve them efficiently.

## Features

### Student Features
- **User Registration & Authentication**: Secure registration with email verification via OTP
- **Complaint Submission**: Students can submit detailed complaints about various hostel facilities
- **Complaint Tracking**: View status updates on submitted complaints
- **Upvoting System**: Students can upvote complaints to highlight priority issues

### Admin Features
- **Complaint Management**: View and update status of all complaints (pending, in progress, resolved)
- **Filtering System**: Filter complaints by hostel, facility type, and status
- **Notice Board**: Post announcements that are displayed on the homepage and sent via email
- **Email Notifications**: Automatic notifications to students when complaint status changes

### General Features
- **Responsive Design**: Works well on both desktop and mobile devices
- **Email Integration**: OTP verification and notification system using Gmail SMTP
- **Role-based Access Control**: Separate interfaces for students and administrators
- **Real-time Updates**: Live notice board and complaint status updates

## Technologies Used

- **Backend**: Node.js with Express.js
- **Database**: MongoDB with Mongoose ODM
- **Authentication**: Bcrypt for password hashing
- **Session Management**: Express-session
- **File Upload**: Multer for handling form data
- **Email Service**: Nodemailer with Gmail SMTP
- **Frontend**: HTML, CSS, JavaScript
- **Styling**: Custom CSS with responsive design

## Installation

1. Clone the repository:
```bash
git clone https://github.com/yourusername/hostelweb.git
cd hostelweb
```

2. Install dependencies:
```bash
npm install
```

3. Set up MongoDB:
   - Install MongoDB locally or use MongoDB Atlas
   - Update the connection string in `app.js` if using a remote database

4. Configure email settings:
   - Update the Gmail credentials in `app.js` (lines 20-21)
   - Use an app password for Gmail security

5. Start the application:
```bash
node app.js
```

6. Visit `http://localhost:3000` in your browser

## Configuration

Before running the application, you need to configure:

1. **Environment Variables**: Create a `.env` file based on `.env.example` with your configurations
2. **Database Connection**: Update the MongoDB URI in your `.env` file
3. **Email Credentials**: Add your Gmail credentials to the `.env` file (use app password, not regular password)
4. **Session Secret**: Set a strong session secret in your `.env` file

## Folder Structure

```
hostelweb/
├── app.js                 # Main application file
├── package.json           # Project dependencies
├── models/                # Database models
│   ├── user.js            # User schema
│   ├── complaint.js       # Complaint schema
│   └── notice.js          # Notice schema
└── public/                # Frontend files
    ├── home.html          # Homepage with notice board
    ├── login.html         # Login page
    ├── register.html      # Registration page
    ├── otp_verification.html # OTP verification page
    ├── complain_lodging.html # Complaint submission page
    ├── all_complaints.html # View all complaints
    ├── admin_dashboard.html # Admin interface
    ├── registration_success.html # Success page
    ├── logo.png           # Institution logo
    └── campus.jpg         # Campus image
```

## Usage

### For Students
1. Register using your institutional email
2. Verify your email using the OTP sent to your inbox
3. Log in and submit complaints about hostel facilities
4. Track the status of your complaints
5. Upvote other students' complaints to increase priority

### For Administrators
1. Log in with admin credentials
2. View all complaints in the admin dashboard
3. Filter complaints by hostel, facility, or status
4. Update complaint statuses as they are addressed
5. Post notices on the homepage notice board

## Security Features

- Passwords are hashed using bcrypt
- Session-based authentication
- Role-based access control
- Input validation and sanitization
- Secure email transmission with OTP verification

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Acknowledgments

- Built for NIT Goa hostel management
- Uses Express.js for efficient routing
- Integrates with MongoDB for reliable data storage
- Implements email notifications for better communication

## Support

For support, contact the development team or raise an issue in the GitHub repository.