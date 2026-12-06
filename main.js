const express = require('express')
const app = express()
const port = 8080   
const path = require('path')
app.use(express.urlencoded())

const users = []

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

app.get('/home.html', (req, res) => {
    if (users.length == 0) {
        res.sendFile(path.join(__dirname, 'home.html'))
    }
    else {
        var latestUser = users[users.length - 1]
        if (latestUser.loggedin == true) {
            if (isAdmin(latestUser.username)) {
                res.sendFile(path.join(__dirname, 'home_admin.html'))
            }
            else {
                res.sendFile(path.join(__dirname, 'home_student.html'))
            }
        }
        else {
            res.sendFile(path.join(__dirname, 'home.html'))
        }
        }})
        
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
app.listen(port, () =>
console.log(`Example app listening at http://localhost:${port}/home.html`))