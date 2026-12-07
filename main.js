const express = require('express')
const session = require('express-session')
const { MongoClient } = require('mongodb')
const app = express()
const port = 8080
const path = require('path')
const fs = require('fs')
const { randomBytes } = require('crypto')

app.use(express.urlencoded({ extended: true }))
app.use(express.json())

// session management - keeps a user logged in across pages
app.use(session({
    secret: process.env.SESSION_SECRET || randomBytes(32).toString('hex'),
    resave: false,
    saveUninitialized: false
}))

const client = new MongoClient('mongodb://localhost:27017')
var public_html = path.join(__dirname, 'public_html')
// Gradescope may extract the HTML and CSS beside main.js.
if (!fs.existsSync(public_html)) {
    public_html = __dirname
}

/*
 * Databases used:
 *   "login"      -> collection "users"  (every account: students and admins)
 *   "courses"    -> collection "courses"
 *   "enrollment" -> collection "enrollment"  (one document per enrollment)
 */

// ------------------- user module functions -------------------

// verifyUser: returns true if a username + password match an account
async function verifyUser(username, password) {
    const db = client.db('login')
    const user = await db.collection('users').findOne({ username: username, password: password })
    if (user != null) {
        return true
    }
    return false
}

// duplicateUsername: returns true if the username is already taken
async function duplicateUsername(username) {
    const db = client.db('login')
    const user = await db.collection('users').findOne({ username: username })
    if (user != null) {
        return true
    }
    return false
}

// isAdmin: returns true if the account has the admin role
async function isAdmin(username) {
    const db = client.db('login')
    const user = await db.collection('users').findOne({ username: username })
    if (user != null && user.role == 'admin') {
        return true
    }
    return false
}

// isAStudent: returns true if the account has the student role
async function isAStudent(username) {
    const db = client.db('login')
    const user = await db.collection('users').findOne({ username: username })
    if (user != null && user.role == 'student') {
        return true
    }
    return false
}

// createUser: adds a new account to the users collection
async function createUser(username, password, role) {
    const db = client.db('login')
    await db.collection('users').insertOne({
        username: username,
        password: password,
        role: role
    })
}

// ------------------- course module functions -------------------

// doesCourseExist: returns true if a course with that ID exists
async function doesCourseExist(id) {
    const db = client.db('courses')
    const course = await db.collection('courses').findOne({ ID: id })
    if (course != null) {
        return true
    }
    return false
}

// isDuplicateCourse: returns true if a course with the same ID or name exists
async function isDuplicateCourse(id, name) {
    const db = client.db('courses')
    const course = await db.collection('courses').findOne({ $or: [{ ID: id }, { Name: name }] })
    if (course != null) {
        return true
    }
    return false
}

// createCourse: adds a new course
async function createCourse(name, id) {
    const db = client.db('courses')
    await db.collection('courses').insertOne({ ID: id, Name: name })
}

// removeCourse: deletes a course and removes all its enrollments
async function removeCourse(id) {
    const db = client.db('courses')
    const result = await db.collection('courses').deleteOne({ ID: id })
    if (result.deletedCount == 1) {
        // also remove any enrollments for that course
        const enrollDb = client.db('enrollment')
        await enrollDb.collection('enrollment').deleteMany({ ID: id })
        return true
    }
    return false
}

// getAllCourses: returns every course
async function getAllCourses() {
    const db = client.db('courses')
    return await db.collection('courses').find({}).toArray()
}

// ------------------- enrollment module functions -------------------

// duplicateEnrollments: returns true if the student is already in that course
async function duplicateEnrollments(username, id) {
    const db = client.db('enrollment')
    const enrollment = await db.collection('enrollment').findOne({ Username: username, ID: id })
    if (enrollment != null) {
        return true
    }
    return false
}

// enrollStudent: adds one enrollment document
async function enrollStudent(username, id) {
    const db = client.db('enrollment')
    await db.collection('enrollment').insertOne({ Username: username, ID: id })
}

// unenrollStudent: removes one enrollment document, returns true if it existed
async function unenrollStudent(username, id) {
    const db = client.db('enrollment')
    const result = await db.collection('enrollment').deleteOne({ Username: username, ID: id })
    if (result.deletedCount == 1) {
        return true
    }
    return false
}

// getStudentCourses: returns the full course objects a student is enrolled in
async function getStudentCourses(username) {
    const db = client.db('enrollment')
    const myEnrollments = await db.collection('enrollment').find({ Username: username }).toArray()

    var studentCourses = []
    const coursesDb = client.db('courses')
    for (var i = 0; i < myEnrollments.length; i++) {
        const course = await coursesDb.collection('courses').findOne({ ID: myEnrollments[i].ID })
        if (course != null) {
            studentCourses.push(course)
        }
    }
    return studentCourses
}

// getStudentsFromClass: returns the usernames enrolled in a course
async function getStudentsFromClass(id) {
    const db = client.db('enrollment')
    const classEnrollments = await db.collection('enrollment').find({ ID: id }).toArray()

    var students = []
    for (var i = 0; i < classEnrollments.length; i++) {
        students.push(classEnrollments[i].Username)
    }
    return students
}

// ------------------- page routes -------------------

app.get('/style.css', (req, res) =>
    res.sendFile(path.join(public_html, 'style.css')))

app.get('/', (req, res) =>
    res.sendFile(path.join(public_html, 'home.html')))

app.get('/home.html', (req, res) =>
    res.sendFile(path.join(public_html, 'home.html')))

app.get('/login.html', (req, res) =>
    res.sendFile(path.join(public_html, 'login.html')))

app.get('/create.html', (req, res) =>
    res.sendFile(path.join(public_html, 'create.html')))

app.get('/course_enrollment.html', (req, res) => {
    // only logged-in students may open the student enrollment page
    if (req.session.username && req.session.role == 'student') {
        res.sendFile(path.join(public_html, 'course_enrollment.html'))
    }
    else {
        res.redirect('/login.html')
    }
})

app.get('/course_enrollment_admin.html', (req, res) => {
    // only logged-in admins may open the admin page (role safety)
    if (req.session.username && req.session.role == 'admin') {
        res.sendFile(path.join(public_html, 'course_enrollment_admin.html'))
    }
    else {
        res.redirect('/login.html')
    }
})

// ------------------- user actions -------------------

// register a new account
app.post('/create_action', async (req, res) => {
    var query = req.body
    if (typeof query.username !== 'string' || !query.username.trim() ||
        typeof query.password !== 'string' || !query.password ||
        !['student', 'admin'].includes(query.usertype)) {
        res.status(400).send('Enter a username, password, and valid account type.')
        return
    }
    if (await duplicateUsername(query.username)) {
        res.send('User already exists.')
    }
    else {
        await createUser(query.username, query.password, query.usertype)
        res.send('Account created! You can now <a href="/login.html">log in</a>.')
    }
})

// log in
app.post('/lgn_action', async (req, res) => {
    var query = req.body
    if (typeof query.username === 'string' && typeof query.password === 'string' &&
        await verifyUser(query.username, query.password)) {
        // store who is logged in for this session
        req.session.username = query.username
        if (await isAdmin(query.username)) {
            req.session.role = 'admin'
        }
        else {
            req.session.role = 'student'
        }

        if (req.session.role == 'admin') {
            res.redirect('/course_enrollment_admin.html')
        }
        else {
            res.redirect('/course_enrollment.html')
        }
    }
    else {
        res.send('Login failed. <a href="/login.html">Try again</a>.')
    }
})

// log out (new feature required by the TA)
app.post('/logout_action', (req, res) => {
    req.session.destroy(function () {
        res.redirect('/home.html')
    })
})

// tells the frontend who is logged in (used by the pages)
app.get('/whoami', (req, res) => {
    if (req.session.username) {
        res.json({ username: req.session.username, role: req.session.role })
    }
    else {
        res.json({ username: null, role: null })
    }
})

// ------------------- course + enrollment actions -------------------

// list all courses
app.get('/all_courses', async (req, res) => {
    res.json(await getAllCourses())
})

// courses the logged-in student is enrolled in
app.get('/enrolled_courses', async (req, res) => {
    if (req.session.username) {
        res.json(await getStudentCourses(req.session.username))
    }
    else {
        res.json([])
    }
})

// students enrolled in a given class (admin view)
app.get('/enrolled_students', async (req, res) => {
    if (!req.session.username || req.session.role != 'admin') {
        res.status(403).json({ error: 'Only admins can view course rosters.' })
        return
    }
    if (typeof req.query.ID !== 'string') {
        res.status(400).json({ error: 'Enter a course ID.' })
        return
    }
    res.json(await getStudentsFromClass(req.query.ID))
})

// student enrolls themselves in a course
app.post('/enrollment_action', async (req, res) => {
    // must be logged in as a student
    if (!req.session.username || req.session.role != 'student') {
        res.send('Can only enroll students.')
        return
    }
    var username = req.session.username
    var id = req.body.ID

    if (await doesCourseExist(id)) {
        if (await duplicateEnrollments(username, id) == false) {
            await enrollStudent(username, id)
            res.send('Enrolled successfully!')
        }
        else {
            res.send('Unable to enroll twice.')
        }
    }
    else {
        res.send('Please enter a valid course.')
    }
})

// student unenrolls themselves from a course
app.post('/unenrollment_action', async (req, res) => {
    if (!req.session.username || req.session.role != 'student') {
        res.send('Can only unenroll students.')
        return
    }
    var username = req.session.username
    var id = req.body.ID

    if (await unenrollStudent(username, id)) {
        res.send('Course removed!')
    }
    else {
        res.send('Must unenroll from an enrolled course.')
    }
})

// Admins can manage a student's enrollment without changing their own session.
app.post('/admin_enrollment_action', async (req, res) => {
    if (!req.session.username || req.session.role !== 'admin') {
        res.status(403).json({ message: 'Only admins can manage student enrollments.' })
        return
    }

    const body = req.body || {}
    if (typeof body.username !== 'string' || !body.username.trim() ||
        typeof body.ID !== 'string' || !body.ID.trim() ||
        (body.action !== 'enroll' && body.action !== 'drop')) {
        res.status(400).json({ message: 'Enter a student username and course ID.' })
        return
    }

    const id = body.ID.trim()
    try {
        if (!(await isAStudent(body.username))) {
            res.status(404).json({ message: 'Student username not found.' })
            return
        }
        if (!(await doesCourseExist(id))) {
            res.status(404).json({ message: 'Course ID not found.' })
            return
        }

        if (body.action === 'drop') {
            if (!(await unenrollStudent(body.username, id))) {
                res.status(404).json({ message: 'This student is not enrolled in the course.' })
                return
            }
            res.json({ message: 'Student dropped from the course.' })
            return
        }

        if (await duplicateEnrollments(body.username, id)) {
            res.status(409).json({ message: 'This student is already enrolled.' })
            return
        }
        await enrollStudent(body.username, id)
        res.json({ message: 'Student enrolled successfully.' })
    }
    catch (error) {
        console.error(error)
        res.status(500).json({ message: 'Could not update the enrollment. Check the roster and try again.' })
    }
})

// admin creates a course - students are blocked (role safety)
app.post('/create_course_action', async (req, res) => {
    if (!req.session.username || req.session.role != 'admin') {
        res.send('Only admins can add courses.')
        return
    }
    var query = req.body
    if (await isDuplicateCourse(query.ID, query.Name)) {
        res.send('Course already present.')
    }
    else {
        await createCourse(query.Name, query.ID)
        res.send('Course successfully added!')
    }
})

// admin removes a course - students are blocked (role safety)
app.post('/remove_course_action', async (req, res) => {
    if (!req.session.username || req.session.role != 'admin') {
        res.send('Only admins can remove courses.')
        return
    }
    var query = req.body
    if (await removeCourse(query.ID)) {
        res.send('Course was removed.')
    }
    else {
        res.send('Must remove an existing course.')
    }
})

// connect to the database, then start the server
async function start() {
    await client.connect()
    console.log('Connected to MongoDB.')
    app.listen(port, () =>
        console.log(`App listening at http://localhost:${port}/home.html`))
}

start()
