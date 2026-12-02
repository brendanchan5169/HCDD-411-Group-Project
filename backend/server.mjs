// Identify the Atlas server and database user's credentials.
import "dotenv/config";

// Import Express to create the HTTP server and register its routes.
import express from "express";

// Import the official driver so this server can communicate with MongoDB.
import { MongoClient } from "mongodb";
// const uri = process.env.MONGODB_URI;

// // Create one MongoDB client for this Express server to reuse.
// const client = new MongoClient(uri);

const uri = process.env.MONGODB_URI;

// Create one MongoDB client for this Express server to reuse.
const client = new MongoClient(uri);

// Select the database containing our collections; this does not insert data.
const database = client.db("hcdd411_triptroop");

// Create the Express application.
const app = express();
app.use(express.json());

await client.connect();

const PORT = process.env.PORT || 3001;

// GET all trips
app.get("/api/trips", async (request, response) => {
  try {
    const trips = await database
      .collection("trips")
      .find({})
      .toArray();

    response.status(200).json(trips);

  } catch (error) {
    response.status(500).json({
      error: "Failed to retrieve trips."
    });
  }
});

app.listen(PORT, () => {
  console.log(`Trip Troop server running on port ${PORT}`);
});
