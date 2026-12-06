const express = require('express')
const app = express()
const port = 8080   
const path = require('path')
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

// enrollment functions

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

function createCourse() {

}

function removeCourse() {

}

app.get('/home.html', (req, res) => {
    var query = req.query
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
    if (verifyUser(query.username, query.password)) {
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

app.get('/enrolled_courses', (req, res) => 
    res.json(courses))

app.post('/enrollment_action', (req, res) =>  {
    var query = req.body
    if (duplicateEnrollments(query.username, query.ID)) {
        res.send('cant enroll twice.')
    }
    else {
        enrollStudent(query.username, query.ID)
        res.send('enrolled successfully!')
    }
})

app.post('/unenrollment_action', (req, res) =>  {
    var query = req.body
    if (unenrollStudent(query.username, query.ID)) {
        res.send('course removed!')
    }
    else {
        res.send('must unenroll from an enrolled course.')
    }
})

app.get('/course_enrollment.html', (req, res) => 
    res.sendFile(path.join(__dirname, 'course_enrollment.html')))

app.listen(port, () =>
console.log(`Example app listening at http://localhost:${port}/home.html`))