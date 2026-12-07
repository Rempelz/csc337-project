# UA Course System

A simplified university course management system inspired by UAccess.
Three interconnected modules:

- Users – register, login, logout, with two roles (student and admin)
- Courses – admins add and remove courses
- Enrollments – students enroll in and drop courses

Built with Node.js, Express, express-session, and MongoDB.

## Requirements
- Node.js
- MongoDB running locally at mongodb://localhost:27017

## How to run
1. npm install
2. Make sure MongoDB is running.
3. node main.js
4. Open http://localhost:8080/home.html

The GitHub copy keeps the HTML and CSS in `public_html`. For the flat
Gradescope submission, put those files beside `main.js` in `source.zip`.
The same run instructions apply to both layouts.

## Modules (MongoDB databases / collections)
- login database, users collection – all accounts
- courses database, courses collection – all courses
- enrollment database, enrollment collection – one document per enrollment
