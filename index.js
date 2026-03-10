const express = require("express");
const cors = require("cors");
const jwt = require("jsonwebtoken");
const cookieParser = require("cookie-parser");
const { MongoClient, ServerApiVersion, ObjectId } = require("mongodb");
require("dotenv").config();
const port = process.env.PORT || 5000;
const app = express();

const cookieOptions = {
  httpOnly: true,
  secure: true,
  sameSite: process.env.NODE_ENV === "production" ? "none" : "strict",
};
app.use(
  cors({
    origin: [
      "http://localhost:5173",
      "https://group-task-master.web.app",
      "https://group-task-master.firebaseapp.com",
    ],
    credentials: true,
  })
);
app.use(express.json());
app.use(cookieParser());

const verifyToken = (req, res, next) => {
  const token = req.cookies.token;
  if (!token) {
    return res.status(401).send({ message: "Unauthorized Access" });
  }
  jwt.verify(token, process.env.ACCESS_TOKEN_SECRET, (err, decoded) => {
    if (err) {
      return res.status(401).send({ message: "Unauthorized Access" });
    }
    req.user = decoded;

    next();
  });
};

// const { MongoClient, ServerApiVersion, ObjectId } = require("mongodb");
const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASS}@cluster0.nt5xwaz.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0`;

// Create a MongoClient with a MongoClientOptions object to set the Stable API version
const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  },
});

async function run() {
  try {
    // Connect the client to the server	(optional starting in v4.7)
    // await client.connect();
    const assignmentCollection = client
      .db("assignmentDB")
      .collection("assignmentCollection");
    const submittedAssignmentCollection = client
      .db("assignmentDB")
      .collection("submittedAssignmentCollection");
    app.post("/create-assignment", async (req, res) => {
      const assignment = req.body;
      const result = await assignmentCollection.insertOne(assignment);
      res.send(result);
    });

    app.get("/assignment", async (req, res) => {
      let query={};
      if(req.query.difficulty==="hard")
        {
          query={difficulty:"hard"}
        }
      if(req.query.difficulty==="easy")
        {
          query={difficulty:"easy"}
        }
      if(req.query.difficulty==="medium")
        {
          query={difficulty:"medium"}
        }
      const result = await assignmentCollection.find(query).toArray();
      res.send(result);
    });

    app.get("/assignment/:id", async (req, res) => {
      const id = req.params.id;
      const query = { _id: new ObjectId(id) };
      const result = await assignmentCollection.findOne(query);
      res.send(result);
    });

    app.delete("/assignment/:id", async (req, res) => {
      const id = req.params.id;
      const query = { _id: new ObjectId(id) };
      const result = await assignmentCollection.deleteOne(query);
      res.send(result);
    });

    app.put("/assignment/:id", async (req, res) => {
      const id = req.params.id;
      const assignment = req.body;
      const filter = { _id: new ObjectId(id) };
      const options = { upsert: true };
      const updateDoc = {
        $set: {
          title: assignment.title,
          marks: assignment.marks,
          photo: assignment.photo,
          description: assignment.description,
          date: assignment.date,
          difficulty: assignment.difficulty,
        },
      };
      const result = await assignmentCollection.updateOne(
        filter,
        updateDoc,
        options
      );
      res.send(result);
    });
    //  submitted assignment api

    app.post("/submitted-assignment", async (req, res) => {
      const submittedAssignment = req.body;
      const result = await submittedAssignmentCollection.insertOne(
        submittedAssignment
      );
      res.send(result);
    });

    app.get("/submitted-assignment", async (req, res) => {
      let query = {};

      if (req.query.email) {
        query = { email: req.query.email };
      }
      if (req.query.status) {
        query = { status: req.query.status };
      }

      const result = await submittedAssignmentCollection.find(query).toArray();
      res.send(result);
    });

    app.patch("/submitted-assignment/:id", async (req, res) => {
      const id = req.params.id;
      const obtainedResult = req.body;
      const filter = { _id: new ObjectId(id) };
      const updateDoc = {
        $set: {
          obtainedMarks: obtainedResult.obtainedMarks,
          feedback: obtainedResult.feedback,
          status: obtainedResult.status,
        },
      };
      const result = await submittedAssignmentCollection.updateOne(
        filter,
        updateDoc
      );
      res.send(result);
    });

    // auth related api

    app.post("/jwt", async (req, res) => {
      const user = req.body;
      const token = jwt.sign(user, process.env.ACCESS_TOKEN_SECRET, {
        expiresIn: "1h",
      });

      res.cookie("token", token, cookieOptions).send({ success: true });
    });

    app.post("/logout", async (req, res) => {
      const user = req.body;
      res
        .clearCookie("token", { ...cookieOptions, maxAge: 0 })
        .send({ success: true });
    });

    // Send a ping to confirm a successful connection
    // await client.db("admin").command({ ping: 1 });
    console.log(
      "Pinged your deployment. You successfully connected to MongoDB!"
    );
  } finally {
    // Ensures that the client will close when you finish/error
    // await client.close();
  }
}
run().catch(console.dir);

app.get("/", (req, res) => {
  res.send("Online group assignment crud is running");
});

app.listen(port, () => {
  console.log(`online group assignment is running on port ${port}`);
});
