const express = require('express')
const cors = require('cors');
const app = express();
const port = process.env.PORT || 3000;
require('dotenv').config();
const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');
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

async function run() {

  try {
    const database = client.db('TutorDB')
    const tutorialCollection = database.collection('tutors')
    const bookTutorCollection = database.collection('bookTutors')
    // Connect the client to the server	(optional starting in v4.7)
    //await client.connect();



    app.get('/tutors', async (req, res) => {
      const allTutorials = await tutorialCollection.find().toArray();
      console.log(allTutorials);
      res.send(allTutorials)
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
    app.get('/find-tutor/:category', async(req,res)=>{
      const lan = req.params.category
      console.log(lan);
      const result = await tutorialCollection.find({language: lan}).toArray()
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

    //handle review
    app.patch('/review/:tutorId', async (req, res) => {
      const id = req.params.tutorId
      const filter = { _id: new ObjectId(id) }
      const email = req.body.email
      const tutors = await tutorialCollection.findOne(filter)
      //check the user already review the post
      const alreadyLiked = tutors?.review.includes(email)
      const updateDoc = alreadyLiked ? {
        $pull: {
          review: email
        }
      } : {
        $addToSet: {
          review: email
        }
      }
      await tutorialCollection.updateOne(filter, updateDoc);
      res.send({
        message: alreadyLiked ? "Disliked Successful" : "Like Successfully",
        review: !alreadyLiked
      })
      // console.log(result);
      // res.send(result)
    })


    app.get('/my-book/:email', async (req, res) => {
      const email = req.params.email;
      const filter = { email: email }
      const allBookList = await bookTutorCollection.find(filter).toArray()
      console.log(allBookList);
      res.send(allBookList);
    })


    // Send a ping to confirm a successful connection
    await client.db("admin").command({ ping: 1 });
    console.log("Pinged your deployment. You successfully connected to MongoDB!");
  } finally {
    // Ensures that the client will close when you finish/error
    //await client.close();
  }
}
run().catch(console.dir);




app.get('/', (req, res) => {
  res.send('Online-Tutor-Booking-Platform!')
})

app.listen(port, () => {
  console.log(`Online-Tutor-Booking-Platform listening on port ${port}`)
})