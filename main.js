const express = require('express')
const { MongoClient } = require("mongodb");
const app = express()
const port = 8080   
const path = require('path')
app.use(express.urlencoded())

const client = new MongoClient("mongodb://localhost:27017");
var public_html = path.join(__dirname, 'public_html')

// for mongoDB, id use a users collection, course collection, and enrollments collection
const users = []
const courses = [{ID: "CSC 337", Name: "Web Development"},
                 {ID: "CSC 210", Name: "Software Development"},
                 {ID: "CSC 244", Name: "Discrete Mathematics II"},
                 {ID: "UNIV 301", Name: "General Education Porfolio"}]
const enrollments = []

/*
 * Current Databases:
 *		"login": Collections - "users" for regular users, "admin" for admins
 *			To clear the database - in powershell type: mongosh --eval "use login" --eval "db.dropDatabase()"
 *
 */


/*
 * verifyUser(username, password): Checks both the users and admin collections to determine
 * if the user exists. Returns true if the user is already in either collection or false if
 * they don't exist yet.
 */
async function verifyUser(username, password) {
	const db = client.db("login");
	const userExists = await db.collection("users").findOne(
		{ username: username, password: password },
		{ projection: { _id: 1 } },
		);
	
	if (userExists !== null) {
		return true;
	}
	const adminExists = await db.collection("admin").findOne(
		{ username: username, password: password },
		{ projection: { _id: 1 } }
		);
	
	if (adminExists !== null) return true;
	
	return false;
	
	/*
    for (var i = 0; i < users.length; i++) {
        if (users[i].username == username && users[i].password == password) {
            return true
        }
    }
	return false
	*/
    
}

/*
 * isAdmin(username): Takes a username and returns if it exists within the
 * admin collection. True if it exists, false if there is no entry.
 */
async function isAdmin(username) {
	const db = client.db("login");
	const isAdmin = await db.collection("admin").findOne(
		{ username: username },
		{ projection: { _id: 1 } }
		);
	
	return isAdmin !== null;
	
	/*
    for (var i = 0; i < users.length; i++) {
        if (users[i].username == username) {
            return users[i].role == 'admin'
        }
    }
	return false;
	*/
}


async function getUser(username) {
	const db = client.db("login");
	return await db.collection("users").findOne({ username });
}


async function getAdmin(username) {
	const db = client.db("login");
	return await db.collection("admin").findOne({ username });
}


/*
 * isLoggedIn(username): Takes a username and returns if that user is logged in.
 * Checks both the admin and users collections to find the users flag, if the
 * user is not logged in, or the user dosn't exist, the function returns false.
 */
async function isLoggedin(username) {
	const db = client.db("login");
	const isLoggedAdmin = await getAdmin(username);
	const isLoggedUser = await getUser(username);
	
	// Skip checking for regular users if the account is an admin
	if (isLoggedAdmin && isLoggedAdmin.loggedin === true) {
		return true;
	} else if (isLoggedAdmin && isLoggedAdmin.loggedin === false) {
		return false;
	}
	
	// Handle checking the user, and the final false if the user isn't logged or doesn't exist
	if (isLoggedUser && isLoggedUser.loggedin === true) return true;
	return false;
	
	/*
    for (var i = 0; i < users.length; i++) {
        if (users[i].username == username) {
            return users[i].loggedin == true
        }
    }
    return false
	*/
}

/*
 * loginUser(username): Takes a username and flip the documents loggedin
 * flag to true. Account should be checked against isLoggedIn before calling
 * this function for saftey purposes.
 */
async function loginUser(username) {
	const db = client.db("login");

	let result = await db.collection("admin").updateOne(
		{ username },
		{ $set: { loggedin: true } }
	);
	if (result.matchedCount === 1) return true;

	result = await db.collection("users").updateOne(
		{ username },
		{ $set: { loggedin: true } }
	);
	return result.matchedCount === 1;

	/*
    for (var i = 0; i < users.length; i++) {
        if (users[i].username == username) {
            users[i].loggedin = true
        }
    }
	*/
}

/*
 * logoutUser(username): Takes a username and flip the documents loggedin
 * flag to false`. Account should be checked against isLoggedIn before calling
 * this function for saftey purposes.
 */
async function logoutUser(username) {
    const db = client.db("login");

	let result = await db.collection("admin").updateOne(
		{ username },
		{ $set: { loggedin: false } }
	);
	if (result.matchedCount === 1) return true;

	result = await db.collection("users").updateOne(
		{ username },
		{ $set: { loggedin: false } }
	);
	return result.matchedCount === 1;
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

app.get('/source.js', (req, res)=>res.sendFile(path.join(public_html, 'source.js')))

app.get('/home', (req, res) => {
    var query = req.query
    if (isLoggedin(query.username)) {
        if (isAdmin(query.username)) {
            res.sendFile(path.join(public_html, 'home_admin.html'))
        }
        else {
            res.sendFile(path.join(public_html, 'home_student.html'))
        }
    }
    else {
        res.sendFile(path.join(public_html, 'home.html'))
    }
})
        
app.get('/style.css', (req, res) => 
    res.sendFile(path.join(public_html, 'style.css')))
  
app.get('/login', (req, res) => 
    res.sendFile(path.join(public_html, 'login.html')))

app.get('/create', (req, res) => 
    res.sendFile(path.join(public_html, 'create_user.html')))

app.post('/create_action', async (req, res) => {
    var query = req.body;
	//console.log(`Username: ${query.username} password: ${query.password} type: ${query.usertype}`);
	const exists = await verifyUser(query.username, query.password);
	console.log(`Return from verifyUser: ${exists}`);
	const type = query.usertype;
	
    // check for duplicate users
    if (exists == true) {
        res.send('User already exists.')
    }
    else {
		const db = client.db("login");
		
		if (type == "admin") {
			const adminID = await db.collection("admin").insertOne({ username: query.username, password: query.password, role: type, loggedin: false });
			console.log(`Created Admin: ${query.username} with ID: ${adminID.insertedId}`);
		} else {
			const userID = await db.collection("users").insertOne({ username: query.username, password: query.password, role: type, loggedin: false });
			console.log(`Created User: ${query.username} with ID ${userID.insertedId}`);
		}
		
		//await users.push({'username':query.username, 'password':query.password, 'role':query.usertype, 
        //            'loggedin': false})
        res.sendFile(path.join(public_html, 'create_action.html'))
    }
})

app.post('/lgn_action', async (req, res) => {
    var query = req.body
	const logged = isLoggedin(query.username);
	console.log(`Logged status: ${logged}`);
    if (verifyUser(query.username, query.password) && logged == false) {
        if (isAdmin(query.username)) {
            await loginUser(query.username)
            res.sendFile(path.join(public_html, 'home_admin.html'))
        }
        else {
            await loginUser(query.username)
            res.sendFile(path.join(public_html, 'home.html'))
        }
    }
    else {
        res.sendFile(path.join(public_html, 'lgn_action_failure.html'))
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

app.get('/course_enrollment', (req, res) => 
    res.sendFile(path.join(public_html, 'course_enrollment.html')))

app.listen(port, () =>
console.log(`Example app listening at http://localhost:${port}/home.html`))