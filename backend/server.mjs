// Identify the Atlas server and database user's credentials.
import "dotenv/config";

// Import Express to create the HTTP server and register its routes.
import express from "express";

// Import the official driver so this server can communicate with MongoDB.
import { MongoClient } from "mongodb";
const uri = process.env.MONGODB_URI;

// Create one MongoDB client for this Express server to reuse.
const client = new MongoClient(uri);

// Select the database containing our collections; this does not insert data.
const database = client.db("hcdd411_triptroop");

function isNonblankText(value) {
  return typeof value === "string" && value.trim() !== "";
}

function isPositiveInteger(value) {
  return Number.isInteger(value) && value >= 1;
}

// Stores next unused ID
async function reserveId(counterName) {
  const counterFields = {
    trips: "nextTripId",
    activities: "nextActivityId",
    members: "nextMemberId",
    messages: "nextMessageId",
  };

  const field = counterFields[counterName];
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


// CRUD functions for trip
async function createTrip(trip) {
  trip._id = await reserveId("trips");
  await database.collection("trips").insertOne(trip);
  console.log("Created trip in Atlas:", trip._id);
  return trip;
}

// PATCH changes only the supplied fields, keeping the other fields intact.
async function updateTrip(id, changes) {
  const trip = await database.collection("trips").findOne({ _id: id });
  if (!trip) return undefined;

  const updatedTrip = { ...trip, ...changes };
  const error = validateTrip(updatedTrip);
  if (error) return { validationError: error };

  const result = await database.collection("trips").findOneAndUpdate(
    { _id: id }, { $set: changes }, { returnDocument: "after" }
  );
  return result || undefined;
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

  activity._id = await reserveId("activities");
  await database.collection("activities").insertOne(activity);
  console.log("Created activity in Atlas:", activity._id);
  return activity;
}

async function updateActivity(id, tripId, changes) {
  const activity = await database.collection("activities").findOne(
    { _id: id, tripId }
  );

  if (!activity) {
    return undefined;
  }

  await database.collection("activities").updateOne({ _id: id, tripId }, { $set: changes });
  console.log("Updated activity in Atlas:", activity._id);
  return { ...activity, ...changes };
}

async function deleteActivity(id, tripId) {
  const activity = await database.collection("activities").findOne(
    { _id: id, tripId }
  );

  if (!activity) {
    return undefined;
  }

  await database.collection("activities").deleteOne({ _id: id, tripId });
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

async function updateMember(id, tripId, changes) {
  const member = await database.collection("members").findOne({ _id: id, tripId });

  if (!member) {
    return undefined;
  }

  await database.collection("members").updateOne(
    { _id: id, tripId },
    { $set: changes }
  );
  console.log("Updated member in Atals:", member._id);
  return { ...member, ...changes };
}

async function deleteMember(id, tripId) {
  const member = await database.collection("members").findOne({ _id: id, tripId });

  if (!member) {
    return undefined;
  }

  await database.collection("members").deleteOne({ _id: id, tripId });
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
app.get("/trips", (request, response) => {
  database.collection("trips")
  .find({})
  .toArray()
  .then((trips) => {
    response.status(200);
    response.json(trips);
  })
  .catch((error) => {
    console.error("Could not read trips in Atlas:", error.message);
    response.status(500);
    response.json({ error: "Internal Server Error" });
  });
});

// GET one trip
app.get("/trips/:id", async (request, response) => {
    const id = Number(request.params.id);

    if (!isPositiveInteger(id)) {
      response.status(400)
      response.json({ error: "Trip id must be a positive integer."});
      return;
    }

    database.collection("trips").findOne({ _id: id })
    .then((trip) => {
      if (!trip) {
        response.status(404)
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

// Validate calendar dates and all editable trip fields.
const tripFields = ["name", "destination", "startDate", "endDate", "budget"];
function isDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + "T00:00:00Z");
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}
function validateTrip(trip) {
  if (!isNonblankText(trip.name)) return "Name must be nonblank text.";
  if (!isNonblankText(trip.destination)) return "Destination must be nonblank text.";
  if (!isDate(trip.startDate) || !isDate(trip.endDate)) return "Use valid dates (YYYY-MM-DD).";
  if (trip.endDate < trip.startDate) return "End date cannot be before start date.";
  if (!Number.isFinite(trip.budget) || trip.budget < 0) return "Budget must be a non-negative number.";
  return null;
}
function validBody(input) {
  return input && typeof input === "object" && !Array.isArray(input) &&
    Object.keys(input).length > 0 && Object.keys(input).every(key => tripFields.includes(key));
}

// POST creates a trip and reserves its numeric ID.
app.post("/trips", (request, response) => {
  const input = request.body;
  if (!validBody(input)) return response.status(400).json({ error: "Supply valid trip fields only." });
  const error = validateTrip(input);
  if (error) return response.status(400).json({ error });
  const trip = { ...input, name: input.name.trim(), destination: input.destination.trim() };
  createTrip(trip)
    .then(createdTrip => response.status(201).json(createdTrip))
    .catch(error => {
      console.error("Could not create trip:", error.message);
      response.status(500).json({ error: "Internal Server Error" });
    });
});

// PATCH accepts one or more editable fields, not the entire record.
app.patch("/trips/:id", (request, response) => {
  const id = Number(request.params.id);
  if (!isPositiveInteger(id)) return response.status(400).json({ error: "Trip id must be a positive integer." });
  const changes = request.body;
  if (!validBody(changes)) return response.status(400).json({ error: "Supply at least one editable trip field." });
  for (const field of ["name", "destination"]) {
    if (typeof changes[field] === "string") changes[field] = changes[field].trim();
  }
  updateTrip(id, changes)
    .then(updatedTrip => {
      if (!updatedTrip) return response.status(404).json({ error: "Trip not found." });
      if (updatedTrip.validationError) return response.status(400).json({ error: updatedTrip.validationError });
      response.status(200).json(updatedTrip);
    })
    .catch(error => {
      console.error("Could not update trip:", error.message);
      response.status(500).json({ error: "Internal Server Error" });
    });
});

app.delete("/trips/:id", (request, response) => {
  const id = Number(request.params.id);
  
  if (!isPositiveInteger(id)) {
    response.status(400);
    response.json({ error: "Trip id must be a positive integer." });
    return;
  }

  deleteTrip(id)
    .then((deletedTrip) => {
      if (!deletedTrip) {
        response.status(404);
        response.json({ error: "Trip not found." });
        return;
      }

      response.status(204);
      response.end();
    })
    .catch((error) => {
      console.log("Could not delete trip from Atlas:", error.message);
      response.status(500);
      response.json({ error: "Internal Server Error" });
    });
})

// GET all activities
app.get("/activities", (request, response) => {
  const filter = {};

  if (request.query.tripId !== undefined) {
    const tripId = Number(request.query.tripId)

    if (!isPositiveInteger(tripId)) {
      response.status(400);
      response.json({ error: "tripId must be a positive integer." });
      return;
    }

    filter.tripId = tripId;
  }

  database.collection("activities")
    .find(filter)
    .toArray()
    .then((activities) => {
      response.status(200);
      response.json(activities);
    })
    .catch((error) => {
      console.error("Could not read activities in Atlas:", error.message);
      response.status(500);
      response.json({ error: "Internal Server Error" });
    });
})

app.get("/activities/:id", (request, response) => {
  const id = Number(request.params.id);

  if (!isPositiveInteger(id)) {
    response.status(400);
    response.json({ error: "Activity id must be a positive integer." });
    return;
  }

  database.collection("activities")
    .findOne({ _id: id })
    .then((activity) => {
      if (!activity) {
        response.status(404);
        response.json({ error: "Activity not found." });
        return;
      }

      response.status(200);
      response.json(activity);
    })
    .catch((error) => {
      console.error("Could not read activity in Atlas:", error.message);
      response.status(500);
      response.json({ error: "Internal Server Error" });
    });
});

app.post("/activities", (request, response) => {
  const input = request.body;
  const fields = ["tripId", "name", "date", "time", "location", "description"];
  if (!input || typeof input !== "object" || Array.isArray(input) ||
      Object.keys(input).some(key => !fields.includes(key)) ||
      !isPositiveInteger(input.tripId) || !isNonblankText(input.name) || !isDate(input.date) ||
      ["time", "location", "description"].some(key => input[key] !== undefined && typeof input[key] !== "string")) {
    return response.status(400).json({ error: "Supply a tripId, name, valid date, and optional activity details." });
  }

  const activity = {
    tripId: input.tripId,
    name: input.name.trim(),
    date: input.date,
    time: (input.time || "").trim(),
    location: (input.location || "").trim(),
    description: (input.description || "").trim()
  };
  createActivity(activity)
    .then(created => {
      if (!created) return response.status(404).json({ error: "Trip not found." });
      response.status(201).json(created);
    })
    .catch(error => {
      console.error("Could not create activity:", error.message);
      response.status(500).json({ error: "Internal Server Error" });
    });
});

app.patch("/activities/:id", (request, response) => {
  const id = Number(request.params.id);
  const tripId = Number(request.query.tripId);
  const changes = request.body;
  const fields = ["name", "date", "time", "location", "description"];
  if (!isPositiveInteger(id) || !isPositiveInteger(tripId)) {
    return response.status(400).json({ error: "Activity id and tripId must be positive integers." });
  }
  if (!changes || typeof changes !== "object" || Array.isArray(changes) ||
      Object.keys(changes).length === 0 || Object.keys(changes).some(key => !fields.includes(key)) ||
      (changes.name !== undefined && !isNonblankText(changes.name)) ||
      (changes.date !== undefined && !isDate(changes.date)) ||
      ["time", "location", "description"].some(key => changes[key] !== undefined && typeof changes[key] !== "string")) {
    return response.status(400).json({ error: "Supply valid activity fields only." });
  }
  for (const field of fields) {
    if (typeof changes[field] === "string") changes[field] = changes[field].trim();
  }

  updateActivity(id, tripId, changes)
    .then(updated => {
      if (!updated) return response.status(404).json({ error: "Activity not found for this trip." });
      response.status(200).json(updated);
    })
    .catch(error => {
      console.error("Could not update activity:", error.message);
      response.status(500).json({ error: "Internal Server Error" });
    });
});

app.delete("/activities/:id", (request, response) => {
  const id = Number(request.params.id);
  const tripId = Number(request.query.tripId);
  if (!isPositiveInteger(id) || !isPositiveInteger(tripId)) {
    return response.status(400).json({ error: "Activity id and tripId must be positive integers." });
  }

  deleteActivity(id, tripId)
    .then(deleted => {
      if (!deleted) return response.status(404).json({ error: "Activity not found for this trip." });
      response.status(204).end();
    })
    .catch(error => {
      console.error("Could not delete activity:", error.message);
      response.status(500).json({ error: "Internal Server Error" });
    });
});

app.get("/members", (request, response) => {
  const tripId = Number(request.query.tripId);
  if (!isPositiveInteger(tripId)) {
    return response.status(400).json({ error: "tripId must be a positive integer." });
  }

  database.collection("members")
    .find({ tripId })
    .sort({ name: 1, _id: 1 })
    .toArray()
    .then(members => response.status(200).json(members))
    .catch(error => {
      console.error("Could not read trip members in Atlas:", error.message);
      response.status(500).json({ error: "Internal Server Error" });
    });
});

app.post("/members", (request, response) => {
  const input = request.body;
  if (!input || typeof input !== "object" || Array.isArray(input) ||
      Object.keys(input).some(key => !["tripId", "name", "email"].includes(key)) ||
      !isPositiveInteger(input.tripId) || !isNonblankText(input.name) ||
      (input.email !== undefined && typeof input.email !== "string")) {
    return response.status(400).json({ error: "Supply a tripId, nonblank name, and optional email." });
  }

  createMember({
    tripId: input.tripId,
    name: input.name.trim(),
    email: (input.email || "").trim()
  })
    .then(created => {
      if (!created) return response.status(404).json({ error: "Trip not found." });
      response.status(201).json(created);
    })
    .catch(error => {
      console.error("Could not create trip member:", error.message);
      response.status(500).json({ error: "Internal Server Error" });
    });
});

app.patch("/members/:id", (request, response) => {
  const id = Number(request.params.id);
  const tripId = Number(request.query.tripId);
  const changes = request.body;
  const fields = ["name", "email"];
  if (!isPositiveInteger(id) || !isPositiveInteger(tripId)) {
    return response.status(400).json({ error: "Member id and tripId must be positive integers." });
  }
  if (!changes || typeof changes !== "object" || Array.isArray(changes) ||
      Object.keys(changes).length === 0 || Object.keys(changes).some(key => !fields.includes(key)) ||
      (changes.name !== undefined && !isNonblankText(changes.name)) ||
      (changes.email !== undefined && typeof changes.email !== "string")) {
    return response.status(400).json({ error: "Supply valid member fields only." });
  }
  for (const field of fields) {
    if (typeof changes[field] === "string") changes[field] = changes[field].trim();
  }

  updateMember(id, tripId, changes)
    .then(updated => {
      if (!updated) return response.status(404).json({ error: "Member not found for this trip." });
      response.status(200).json(updated);
    })
    .catch(error => {
      console.error("Could not update trip member:", error.message);
      response.status(500).json({ error: "Internal Server Error" });
    });
});

app.delete("/members/:id", (request, response) => {
  const id = Number(request.params.id);
  const tripId = Number(request.query.tripId);
  if (!isPositiveInteger(id) || !isPositiveInteger(tripId)) {
    return response.status(400).json({ error: "Member id and tripId must be positive integers." });
  }

  deleteMember(id, tripId)
    .then(deleted => {
      if (!deleted) return response.status(404).json({ error: "Member not found for this trip." });
      response.status(204).end();
    })
    .catch(error => {
      console.error("Could not delete trip member:", error.message);
      response.status(500).json({ error: "Internal Server Error" });
    });
});

app.get("/messages", (request, response) => {
  const tripId = Number(request.query.tripId);
  if (!isPositiveInteger(tripId)) {
    return response.status(400).json({ error: "tripId must be a positive integer." });
  }

  database.collection("messages")
    .find({ tripId })
    .sort({ createdAt: 1, _id: 1 })
    .toArray()
    .then(messages => response.status(200).json(messages))
    .catch(error => {
      console.error("Could not read trip messages in Atlas:", error.message);
      response.status(500).json({ error: "Internal Server Error" });
    });
});

app.post("/messages", (request, response) => {
  const { tripId, senderId, message } = request.body || {};
  if (!isPositiveInteger(tripId) || !isPositiveInteger(senderId) ||
      typeof message !== "string" || message.trim() === "" ||
      Object.keys(request.body || {}).some(key => !["tripId", "senderId", "message"].includes(key))) {
    return response.status(400).json({ error: "Supply a tripId, senderId, and nonblank message only." });
  }

  createMessage({ tripId, senderId, message: message.trim(), createdAt: new Date().toISOString() })
    .then(created => {
      if (!created) return response.status(404).json({ error: "Trip not found or sender is not a trip member." });
      response.status(201).json(created);
    })
    .catch(error => {
      console.error("Could not create trip message:", error.message);
      response.status(500).json({ error: "Internal Server Error" });
    });
});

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
      console.log("Trip Troop server running at http://127.0.0.1:3000");
    });
  })
  .catch((error) => {
    // A connection failure reaches .catch(); do not start a server that cannot save.
    // Report the error type without displaying the private connection string.
    console.error("server.mjs: Atlas connection failed (" + error.name + ").");
    process.exitCode = 1;
  });