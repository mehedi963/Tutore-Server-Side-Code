require('dotenv').config();
const express = require('express')
const cors = require('cors');
const app = express();
const jwt = require('jsonwebtoken');
const port = process.env.PORT || 3000;

const admin = require("firebase-admin");
const decoded = Buffer.from(process.env.FB_SERVICE_KEY, 'base64').toString('utf8')
const serviceAccount = JSON.parse(decoded);

const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});

//middleware
app.use(cors());
app.use(express.json());

//database connection


const uri = `mongodb+srv://${process.env.DB_USERS}:${process.env.DB_PASSWORD}@cluster0.7uorrhr.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0`;

// Create a MongoClient with a MongoClientOptions object to set the Stable API version
const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  }
});

//middleware jwt
const verifyFirebaseToken = async (req, res, next) => {
  const authHeader = req.headers?.authorization;
  console.log("auth header by req", authHeader);

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Unauthorized: No token provided' });
  }

  const idToken = authHeader.split(' ')[1];
  console.log("Token is ", idToken);

  try {
    const decodedToken = await admin.auth().verifyIdToken(idToken);
    //console.log("decoded token :", decodedToken);
    req.decodedToken = decodedToken;
    next();
  } catch (error) {
    return res.status(401).json({ message: 'Unauthorized: Invalid token from catch' });
  }
};

const verifyTokenEmail = (req, res, next) => {
  if (req.query.email !== req.decodedToken.email) {
    return res.send(403).message({ message: 'Forbidden Access' })
  }
  next();
}

const database = client.db('TutorDB')
const tutorialCollection = database.collection('tutors')
const bookTutorCollection = database.collection('bookTutors')

//await client.connect();


app.get('/tutors', async (req, res) => {
  const allTutorials = await tutorialCollection.find().toArray();
  
  res.send(allTutorials)
})

app.get('/popular', async(req,res)=>{
  const popular = await tutorialCollection.find().limit(6).toArray()

  res.send(popular)
})

app.get('/tutors/:id', async (req, res) => {
  const id = req.params.id
  const filter = { _id: new ObjectId(id) }
  const result = await tutorialCollection.findOne(filter)
  console.log(result);
  res.send(result)
})

//language
app.get('/tutor', async (req, res) => {
  const language = req.query.language;
  const query = {};
  if (language) {
    query.language = language;
  }
  const result = await tutorialCollection.find(query).limit(9).toArray()
  console.log(result);
  res.send(result);
})

//category
app.get('/find-tutor/:category', async (req, res) => {
  const lan = req.params.category
  console.log(lan);
  const result = await tutorialCollection.find({ language: lan }).toArray()
  console.log(result);
  res.send(result)
})


//save tutors data in database
app.post('/add-tutorial', async (req, res) => {
  const tutorialData = req.body
  const result = await tutorialCollection.insertOne(tutorialData)
  console.log(result);
  res.status(201).send({ ...result, message: "data added" })
})

//get a single tutor
app.get('/tutor/:id', async (req, res) => {
  const id = req.params.id
  const filter = { _id: new ObjectId(id) }
  const tutor = await tutorialCollection.findOne(filter)
  console.log(tutor);
  res.send(tutor)
})

//get my tutorials
app.get('/my-tutorials/:email', async (req, res) => {
  const email = req.params.email
  console.log(email);
  const filter = { email: email }
  const tutorials = await tutorialCollection.find(filter).toArray()
  console.log(tutorials);
  res.send(tutorials)
})

app.put('/updateTutor/:id', async (req, res) => {
  const id = req.params.id;
  console.log(id);
  const filter = { _id: new ObjectId(id) };
  const option = { upsert: true };
  const updatedData = req.body;
  const updateDB = {
    $set: updatedData
  }
  const result = await tutorialCollection.updateOne(filter, updateDB, option);
  console.log(result);
  res.send(result)
})


app.delete('/deleteTutor/:id', async (req, res) => {
  const id = req.params.id;
  const filter = { _id: new ObjectId(id) };
  const result = await tutorialCollection.deleteOne(filter)
  res.send(result)
})



//handle Book Tutor api
app.post('/place-book/:tutorId', async (req, res) => {
  const id = req.params.tutorId
  const bookData = req.body
  console.log(bookData);
  const result = await bookTutorCollection.insertOne(bookData)
  console.log(result);
  res.send(result)
})

//get my booked tutor
app.get('/my-book', verifyFirebaseToken, verifyTokenEmail, async (req, res) => {
  const email = req.query.email;
  const filter = { email: email }
  const allBookList = await bookTutorCollection.find(filter).toArray()
  res.send(allBookList);
})

//handle review
app.patch('/review/:tutorId', async (req, res) => {
  const id = req.params.tutorId
  const filter = { _id: new ObjectId(id) }

  const updateDoc = {
    $inc: {
      review: 1,
    }
  }
  const result = await tutorialCollection.updateOne(filter, updateDoc);
  console.log(result);
  res.send(result)
})


// Delete booking by ID
app.delete('/booking/:id', async (req, res) => {
    try {
        const id = req.params.id;
        const query = { _id: new ObjectId(id) };
        const result = await bookTutorCollection.deleteOne(query);

        if (result.deletedCount > 0) {
            res.send({ success: true, message: 'Booking deleted successfully', deletedCount: result.deletedCount });
        } else {
            res.status(404).send({ success: false, message: 'Booking not found' });
        }
    } catch (error) {
        console.error(error);
        res.status(500).send({ success: false, message: 'Failed to delete booking' });
    }
});




app.get('/', (req, res) => {

  res.send('Online-Tutor-Booking-Platform!')
})

app.listen(port, () => {
  console.log(`Online-Tutor-Booking-Platform listening on port ${port}`)
})