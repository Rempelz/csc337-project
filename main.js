const express = require('express')
const app = express()
const port = 8080   
const path = require('path')
// const {MongoClient,ObjectId} = require('mongodb')
app.use(express.urlencoded())

// for mongoDB, id use a users collection, course collection, and enrollments collection
const users = []
const courses = [{ID: "CSC 337", Name: "Web Development"},
                 {ID: "CSC 210", Name: "Software Development"},
                 {ID: "CSC 244", Name: "Discrete Mathematics II"},
                 {ID: "UNIV 301", Name: "General Education Porfolio"}]
const enrollments = []

function verifyUser(username, password) {
    for (var i = 0; i < users.length; i++) {
        if (users[i].username == username && users[i].password == password) {
            return true
        }
    }
    return false
}

function duplicateUsername(username) {
    for (var i = 0; i < users.length; i++) {
        if (users[i].username == username) {
            return true
        }
    }
    return false
}

function isAdmin(username) {
    for (var i = 0; i < users.length; i++) {
        if (users[i].username == username) {
            return users[i].role == 'admin'
        }
    }
    return false
}

function isLoggedin(username) {
    for (var i = 0; i < users.length; i++) {
        if (users[i].username == username) {
            return users[i].loggedin == true
        }
    }
    return false
}

function loginUser(username) {
    for (var i = 0; i < users.length; i++) {
        if (users[i].username == username) {
            users[i].loggedin = true
        }
    }
}

function logoutUser(username) {
    for (var i = 0; i < users.length; i++) {
        if (users[i].username == username) {
            users[i].loggedin = false
        }
    }
}

function isAStudent(username) {
    for (var i = 0; i < users.length; i++) {
        if (users[i].username == username && users[i].role == 'student') {
            return true
        }
    }
    return false
}

// enrollment functions

function doesCourseExist(id) {
    for (var i = 0; i < courses.length; i++) {
        if (courses[i].ID == id) {
            return true
        }
    }
    return false
}

function isDuplicateCourse(id, name) {
    for (var i = 0; i < courses.length; i++) {
        if (courses[i].ID == id || courses[i].Name == name) {
            return true
        }
    }
    return false
}

function duplicateEnrollments(username, id) {
    for (var i = 0; i < enrollments.length; i++) {
        if (enrollments[i].Username == username && enrollments[i].ID == id) {
            return true
        }
    }
    return false
}

function enrollStudent(username, id) {
    enrollments.push({Username: username, ID: id})
    console.log(enrollments)
}

function unenrollStudent(username, id) {
    for (var i = 0; i < enrollments.length; i++) {
        if (enrollments[i].Username == username && enrollments[i].ID == id) {
            enrollments.splice(i, 1)
            return true
        }
    }
    return false
}

// admin functions - can add courses, remove em, enroll a student, and
// unenroll a student

function createCourse(name, id) {
    courses.push({ID: id, Name: name})
}

function removeCourse(id) {
    for (var i = 0; i < courses.length; i++) {
        if (courses[i].ID == id) {
            courses.splice(i, 1)
            for (var j = 0; j < enrollments.length; j++) {
                if (enrollments[j].ID == id) {
                    unenrollStudent(enrollments[j].Username, id)
                    j -= 1
                }
            }
            return true
        }
    }
    return false
}

function getStudentCourses(username) {
    var studentCourses = []
    for (var i = 0; i < enrollments.length; i++) {
        if (enrollments[i].Username == username) {
            for (var j = 0; j < courses.length; j++) {
                if (courses[j].ID == enrollments[i].ID) {
                    studentCourses.push(courses[j])
                }
            }
        }
    }
    return studentCourses
}
function getStudentsFromClass(id) {
    var students = []
    for (var i = 0; i < enrollments.length; i++) {
        if (enrollments[i].ID == id) {
            students.push(enrollments[i].Username)
        }
    }
    return students
}

app.get('/home.html', (req, res) => 
    res.sendFile(path.join(__dirname, 'home.html')))

app.post('/home.html', express.json(), (req, res) => {
    var query = req.body
    if (isLoggedin(query.username)) {
        if (isAdmin(query.username)) {
            res.sendFile(path.join(__dirname, 'home_admin.html'))
        }
        else {
            res.sendFile(path.join(__dirname, 'home_student.html'))
        }
    }
    else {
        res.sendFile(path.join(__dirname, 'home.html'))
    }
})
        
app.get('/style.css', (req, res) => 
    res.sendFile(path.join(__dirname, 'style.css')))
  
app.get('/login.html', (req, res) => 
    res.sendFile(path.join(__dirname, 'login.html')))

app.get('/create.html', (req, res) => 
    res.sendFile(path.join(__dirname, 'create.html')))

app.post('/create_action', (req, res) => {
    var query = req.body
    // check for duplicate users
    if (duplicateUsername(query.username)) {
        res.send('User already exists.')
    }
    else {
        users.push({'username':query.username, 'password':query.password, 'role':query.usertype, 
                    'loggedin': false})
        res.sendFile(path.join(__dirname, 'create_action.html'))
    }
})

app.post('/lgn_action', (req, res) => {
    var query = req.body
    if (verifyUser(query.username, query.password)) {
        if (isAdmin(query.username)) {
            loginUser(query.username)
            res.sendFile(path.join(__dirname, 'lgn_action_admin.html'))
        }
        else {
            loginUser(query.username)
            res.sendFile(path.join(__dirname, 'lgn_action.html'))
        }
    }
    else {
        res.sendFile(path.join(__dirname, 'lgn_action_failure.html'))
    }
})

app.post('/logout_action', express.json(), (req, res) => {
    var query = req.body
    logoutUser(query.username)
    res.sendFile(path.join(__dirname, 'logout.html'))
})

app.get('/enrolled_courses', (req, res) => {
    var query = req.query
    res.json(getStudentCourses(query.username))
})

app.get('/all_courses', (req, res) => {
    res.json(courses)
})

app.get('/enrolled_students', (req, res) => {
    var query = req.query
    res.json(getStudentsFromClass(query.ID))
})

app.post('/enrollment_action', (req, res) =>  {
    var query = req.body
    if (isAStudent(query.username)) {
        if (doesCourseExist(query.ID)) {
            if (duplicateEnrollments(query.username, query.ID) == false) {
                enrollStudent(query.username, query.ID)
                res.send('Enrolled successfully!')
            }
            else {
                res.send('Unable to enroll twice.')
            }
        }
        else {
            res.send('Please enter a valid course')
        }
    }
    else {
        res.send('Can only enroll students.')
    }
})

app.post('/unenrollment_action', (req, res) =>  {
    var query = req.body
    if (unenrollStudent(query.username, query.ID)) {
        res.send('Course removed!')
    }
    else {
        res.send('Must unenroll from an enrolled course.')
    }
})

app.get('/course_enrollment.html', (req, res) => 
    res.sendFile(path.join(__dirname, 'course_enrollment.html')))

// admin course_enrollemnt page

app.post('/create_course_action', (req, res) =>  {
    var query = req.body
    if (isDuplicateCourse(query.ID, query.Name)) {
        res.send('Course already present.')
    }
    else {
        createCourse(query.Name, query.ID)
        res.send('Course successfully added!')
    }
})

app.post('/remove_course_action', (req, res) =>  {
    var query = req.body
    if (removeCourse(query.ID)) {
        res.send('Course was removed.')
    }
    else {
        res.send('Must remove existing course.')
    }
})

app.get('/course_enrollment_admin.html', (req, res) => 
    res.sendFile(path.join(__dirname, 'course_enrollment_admin.html')))

app.listen(port, () =>
console.log(`Example app listening at http://localhost:${port}/home.html`))