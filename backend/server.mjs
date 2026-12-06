// Identify the Atlas server and database user's credentials.
import "dotenv/config";

// Import Express to create the HTTP server and register its routes.
import express, { request, response } from "express";

// Import the official driver so this server can communicate with MongoDB.
import { MongoClient, ObjectId } from "mongodb";
import { act, startTransition } from "react";
// const uri = process.env.MONGODB_URI;

// // Create one MongoDB client for this Express server to reuse.
// const client = new MongoClient(uri);

const uri = process.env.MONGODB_URI;

// Create one MongoDB client for this Express server to reuse.
const client = new MongoClient(uri);

// Select the database containing our collections; this does not insert data.
const database = client.db("hcdd411_triptroop");

function isNonblankText(value) {
  return typeof value === "string" && value.trimEnd() !== "";
}

function isPositiveInteger(value) {
  return Number.isInteger(value) && value >= 1;
}

// Stores next unused ID
async function reserveId(counterName) {
  const field = counterFields[counterName];

  const counterFields = {
    trips: "nextTripId",
    activities: "nextActivityId",
    members: "nextMemberId",
    message: "nextMessageId",
  };

  const counter = await database.collection("counters").findOneAndUpdate(
    { _id: counterName },
    { $inc: { [field]: 1 } },
    { returnDocument: "before" }
  );

  if (!counter || !Number.isInteger(counter[field])) {
    throw new Error("The " + counterName + " counter has not been created.");
  }

  return counter[field];
}

// Create the Express application.
const app = express();
app.use(express.json());

await client.connect();

const PORT = process.env.PORT || 3001;

// CRUD functions for trip
async function createTrip(trip) {
  trip._id = await reserveId("trips");
  await database.collection("trips").insertOne(trip);
  console.log("Created trip in Atlas:", trip._id);
  return trip;
}

async function updateTrip(id, changes) {
  const trip = await database.collection("trips").findOne({ _id: id });
  if (!trip) {
    return undefined;
  }

  // Update editable fields
  trip.name = changes.name;
  trip.destination = changes.destination;
  trip.startDate = changes.startDate;
  trip.endDate = changes.endDate;
  trip.budget = changes.budget;

  await database.collection.apply("trips").updateOne(
    { _id: id },
    {
      $set: {
        name: trip.name,
        destination: trip.destination,
        startDate: trip.startDate,
        endDate: trip.endDate,
        budget: trip.budget,
      },
    }
  );
  console.log("Updated trip in Atlas:", trip._id);
  return trip;
}

async function deleteTrip(id) {
  const trip = await database.collection("trips").findOne({ _id: id });

  if (!trip) {
    return undefined;
  }

  // Removes trips and any activities, members, and messages associtated with that ID
  await database.collection("trips").deleteOne({ _id: id });
  await database.collection("activities").deleteMany({ tripId: id });
  await database.collection("members").deleteMany({ tripId: id });
  await database.collection("messages").deleteMany({ tripId: id });

  console.log("Deleted trip from Atlas:", trip._id);
  return trip;
}

// CRUD functions for activity
async function createActivity (activity) {
  const trip = await database.collection("trips").findOne(
    { _id: activity.tripId }
  );

  if (!trip) {
    return undefined;
  }

  activity._id = await reserveId("acitivities");
  await database.collection("activities").insertOne(activity);
  console.log("Created activity in Atlas:", activity._id);
  return activity;
}

async function updateActivity(id, changes) {
  const activity = await database.collection("activities").findOne(
    { _id: id }
  );

  if (!activity) {
    return undefined;
  }

  // Update editable fields
  activity.name = changes.name;
  activity.date = changes.date;
  activity.time = changes.time;
  activity.location = changes.location;

  await database.collection("activities").updateOne(
    { _id: id },
    {
      $set: {
        name: activity.name,
        date: activity.date,
        time: activity.time,
        location: activity.location,
      },
    }
  );
  console.log("Updated activity in Atlas:", activity._id);
  return activity;
}

async function deleteActivity(id) {
  const activity = await database.collection("activities").findOne(
    { _id: id }
  );

  if (!activity) {
    return undefined;
  }

  await database.collection("activities").deleteOne({ _id: id });
  console.log("Deleted activity from Atlas:", activity._id);
  return activity;
}

// CRUD functions for members
async function createMember(member) {
  const trip = await database.collection("trips").findOne(
    { _id: member.tripId }
  );

  if (!trip) {
    return undefined;
  }

  member._id = await reserveId("members");
  await database.collection("members").insertOne(member);
  console.log("Created member in Atlas:", member._id);
  return member;
}

async function updateMember(id, changes) {
  const member = await database.collection("members").findOne({ _id: id });

  if (!member) {
    return undefined;
  }

  // Update editable fields
  member.name = changes.name;
  member.email = changes.email;

  await database.collection("members").updateOne(
    { _id: id },
    { $set: { name: member.name, email: member.email } }
  );
  console.log("Updated member in Atals:", member._id);
  return member;
}

async function deleteMember(id) {
  const member = await database.collection("members").findOne({ _id: id });

  if (!member) {
    return undefined;
  }

  await database.collection("members").deleteOne({ _id: id });
  console.log("Deleted member from Atlas:", member._id);
  return member;
}

async function createMessage(message) {
  const trip = await database.collection("trips").findOne(
    { _id: message.tripId }
  );

  if (!trip) {
    return undefined;
  }

  const sender = await database.collection("members").findOne(
    { _id: message.senderId, tripId: message.tripId }
  );

  if (!sender) {
    return null;
  }

  message._id = await reserveId("messages");
  await database.collection("messages").insertOne(message);
  console.log("Created messsage in Atlas:", message._id);
  return message;
}

async function updateMessage(id, changes) {
  const message = await database.collection("messages").findOne({ _id: id });

  if (!message) {
    return undefined;
  }

  // Update editable fields
  message.message = changes.message;

  await database.collection("messages").updateOne(
    { _id: id },
    { $set: { message: message.message } }
  );
  console.log("Updated message in Atlas:", message._id);
  return message;
}

async function deleteMessage(id) {
  const message = await database.collection("messages").findOne({ _id: id });

  if (!message) {
    return undefined;
  }

  await database.collection("messages").deleteOne({ _id: id });
  console.log("Deleted message from Atlas:", message._id);
  return message;
}

// GET all trips
app.get("/trips", async (request, response) => {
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

// GET one trip
app.get("/trips/:id", async (request, response) => {
    const id = request.params.id;

    if (!ObjectId.isValid(id)) {
      response.status(400)
      response.json({ error: "Trip id must be a valid ID."});
      return;
    }

    database.collection("trips").findOne({ _id: new ObjectId(id) })
    .then((trip) => {
      if (!trip) {
        response.status(400)
        response.json({ error: "Trip not found."});
        return;
      }

      response.status(200);
      response.json(trip);
    })
  .catch((error) => {
      console.error("Could not read trip in Atlas:", error.message);
      response.status(500);
      response.json({ error: "Internal Server Error" });
    });
});

// POST one trip
app.post("trips", (request, response) => {
  const input = request.body || {};

  if (typeof input.name !== "string" || !input.name.trim()) {
    response.status(400);
    response.json({ error: "Name must be nonblank text." });
    return;
  }

  if (typeof input.destination !== "string" || !input.destination.trim()) {
    response.status(400);
    response.json({ error: "Destination must be nonblank text." });
    return;
  }

  if (typeof input.startDate !== "string" || !input.startDate.trim()) {
    response.status(400);
    response.json({ error: "Start date must be nonblank text." });
    return;
  }

  if (typeof input.endDate !== "string" || !input.endDate.trim()) {
    response.status(400);
    response.json({ error: "End date must be nonblank text." });
    return;
  }

  if (!Number.isInteger(input.budget) || input.budget < 0) {
    response.status(400);
    response.json({ error: "Budget must be non-negative integer." });
    return;
  }

  const trip = {
    name: input.name,
    destination: input.destination,
    startDate: input.startDate,
    endDate: input.endDate,
    budget: input.budget,
  };

  createTrip(trip)
    .then((createdTrip) => {
      response.status(201);
      response.json(createdTrip);
    })
    .catch((error) => {
      console.error("Could not create trip in Atlas:", error.message);
      response.status(500);
      response.json({ error: "Internal Server Error"} );
    });
});

// PUT a trip
app.put("/trips/:id", (request, response) => {
  const id = request.params.id;

  if (!ObjectId.isValid(id)) {
    response.status(400);
    response.json({ error: "Trip id must be a valid ID."});
    return;
  }

  const changes = request.body || {};
  
  if (typeof input.name !== "string" || !input.name.trim()) {
    response.status(400);
    response.json({ error: "Name must be nonblank text." });
    return;
  }

  if (typeof input.destination !== "string" || !input.destination.trim()) {
    response.status(400);
    response.json({ error: "Destination must be nonblank text." });
    return;
  }

  if (typeof input.startDate !== "string" || !input.startDate.trim()) {
    response.status(400);
    response.json({ error: "Start date must be nonblank text." });
    return;
  }

  if (typeof input.endDate !== "string" || !input.endDate.trim()) {
    response.status(400);
    response.json({ error: "End date must be nonblank text." });
    return;
  }

  if (!Number.isInteger(input.budget) || input.budget < 0) {
    response.status(400);
    response.json({ error: "Budget must be non-negative integer." });
    return;
  }

  updateTrip(new ObjectId(id), changes)
    .then((updatedTrip) => {
      if (!updatedTrip) {
        response.status(400);
        response.json({ error: "Trip not found." });
        return;
      }

      response.status(200);
      response.json(updatedTrip);
    })
    .catch((error) => {
      console.log("Could not update trip in Atlas:", error.message);
      response.status(500);
      response.json({ error: "Internal Server Error" });
    });
})

app.delete("/trips/:id", (request, response) => {
  const id = request.params.id;
  
  if (!ObjectId.isValid(id)) {
    response.status(400);
    response.json({ error: "Trip id must be a valid ID." });
    return;
  }

  deleteTrip(new ObjectId(id))
    .then((deletedTrip) => {
      if (!deletedTrip) {
        response.status(400);
        response.json({ error: "Trip not found." });
        return;
      }

      response.status(200);
      response.end();
    })
    .catch((error) => {
      console.log("Could not delete trip from Atlas:", error.message);
      response.status(500);
      response.json({ error: "Internal Server Error" });
    });
})

// Keep this fallback after the supported routes.
app.use((request, response) => {
  // 404 means no route matched the HTTP method and URL path.
  response.status(404);
  response.json({ error: "Route not found." });
});

// Express uses four parameters to recognize an error-handling callback.
// This handles invalid incoming JSON before a route can read request.body.
app.use((error, request, response, next) => {
  // A malformed JSON request body is invalid client input, not a database failure.
  if (error.status === 400) {
    response.status(400);
    response.json({ error: "Request body must contain valid JSON." });
    // Stop so this request does not also receive the 500 response below.
    return;
  }

  // Report other unexpected Express failures with 500 and a JSON error.
  console.error("Express request failed:", error.message);
  response.status(500);
  response.json({ error: "Internal Server Error" });
});

// connect() returns a Promise; start Express only after Atlas accepts the connection.
client.connect()
  .then(() => {
    // app.listen() starts accepting local HTTP requests on port 3000.
    app.listen(3000, "127.0.0.1", () => {
      // This callback runs once the server is ready for requests.
      console.log("Product and review server running at http://127.0.0.1:3000");
    });
  })
  .catch((error) => {
    // A connection failure reaches .catch(); do not start a server that cannot save.
    // Report the error type without displaying the private connection string.
    console.error("server.mjs: Atlas connection failed (" + error.name + ").");
    process.exitCode = 1;
  });
