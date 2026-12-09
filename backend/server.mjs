// Identify the Atlas server and database user's credentials.
import "dotenv/config";

// Import Express to create the HTTP server and register its routes.
import express from "express";

// Import the official driver so this server can communicate with MongoDB.
import { MongoClient } from "mongodb";
const uri = process.env.MONGODB_URI;

// Create one MongoDB client
const client = new MongoClient(uri);

// Select the database containing our collections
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

  // Removes trips and any activities, members, and messages associated with that ID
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

// PATCH changes only the supplied activity fields within the selected trip.
async function updateActivity(tripId, id, changes) {
  const activity = await database.collection("activities").findOneAndUpdate(
    { _id: id, tripId: tripId },
    { $set: changes },
    { returnDocument: "after" }
  );

  if (!activity) {
    return undefined;
  }

  console.log("Updated activity in Atlas:", activity._id);
  return activity;
}

async function deleteActivity(tripId, id) {
  const activity = await database.collection("activities").findOneAndDelete(
    { _id: id, tripId: tripId }
  );

  if (!activity) {
    return undefined;
  }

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

// Update only supplied member fields within the selected trip.
async function updateMember(tripId, id, changes) {
  return await database.collection("members").findOneAndUpdate(
    { _id: id, tripId: tripId },
    { $set: changes },
    { returnDocument: "after" }
  );
}

// Keep previously sent messages as conversation history.
async function deleteMember(tripId, id) {
  return await database.collection("members").findOneAndDelete(
    { _id: id, tripId: tripId }
  );
}

// CRUD functions for messages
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

  message.senderName = sender.name;
  message.timestamp = new Date().toISOString();
  message._id = await reserveId("messages");
  await database.collection("messages").insertOne(message);
  console.log("Created message in Atlas:", message._id);
  return message;
}

async function updateMessage(tripId, id, changes) {
  return await database.collection("messages").findOneAndUpdate(
    { _id: id, tripId: tripId },
    { $set: changes },
    { returnDocument: "after" }
  );
}

async function deleteMessage(tripId, id) {
  return await database.collection("messages").findOneAndDelete(
    { _id: id, tripId: tripId }
  );
}

// GET all trips
app.get("/trips", (request, response) => {
  database.collection("trips")
  .find({})
  .sort({ startDate: 1 })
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
function validBody(input, fields = tripFields) {
  return input && typeof input === "object" && !Array.isArray(input) &&
    Object.keys(input).length > 0 && Object.keys(input).every(key => fields.includes(key));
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
    .sort({ date: 1, _id: 1 })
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

// Validate activity fields using the existing shared validation helpers.
const activityFields = ["name", "date", "time", "location"];

function validateActivity(input, partial = false) {
  if (!validBody(input, activityFields)) {
    return "Supply valid activity fields only.";
  }

  for (const field of ["name", "time", "location"]) {
    if ((!partial || Object.hasOwn(input, field)) && !isNonblankText(input[field])) {
      return field + " must be nonblank text.";
    }
  }

  if ((!partial || Object.hasOwn(input, "date")) && !isDate(input.date)) {
    return "Use a valid activity date (YYYY-MM-DD).";
  }

  return null;
}

// GET the itinerary of one trip.
app.get("/trips/:tripId/activities", (request, response) => {
  const tripId = Number(request.params.tripId);

  if (!isPositiveInteger(tripId)) {
    return response.status(400).json({ error: "Trip id must be a positive integer." });
  }

  database.collection("trips").findOne({ _id: tripId })
    .then((trip) => {
      if (!trip) return null;

      return database.collection("activities")
        .find({ tripId: tripId })
        .sort({ date: 1, _id: 1 })
        .toArray();
    })
    .then((activities) => {
      if (activities === null) {
        return response.status(404).json({ error: "Trip not found." });
      }
      response.status(200).json(activities);
    })
    .catch((error) => {
      console.error("Could not read itinerary:", error.message);
      response.status(500).json({ error: "Internal Server Error" });
    });
});

// POST creates an activity for an existing trip.
app.post("/trips/:tripId/activities", (request, response) => {
  const tripId = Number(request.params.tripId);
  const input = request.body;

  if (!isPositiveInteger(tripId)) {
    return response.status(400).json({ error: "Trip id must be a positive integer." });
  }

  const error = validateActivity(input);
  if (error) return response.status(400).json({ error });

  const activity = {
    tripId: tripId,
    name: input.name.trim(),
    date: input.date,
    time: input.time.trim(),
    location: input.location.trim()
  };

  createActivity(activity)
    .then((createdActivity) => {
      if (!createdActivity) {
        return response.status(404).json({ error: "Trip not found." });
      }
      response.status(201).json(createdActivity);
    })
    .catch((error) => {
      console.error("Could not create activity:", error.message);
      response.status(500).json({ error: "Internal Server Error" });
    });
});

// PATCH updates only the supplied editable fields of an activity.
app.patch("/trips/:tripId/activities/:id", (request, response) => {
  const tripId = Number(request.params.tripId);
  const id = Number(request.params.id);
  const input = request.body;

  if (!isPositiveInteger(tripId) || !isPositiveInteger(id)) {
    return response.status(400).json({ error: "Trip and activity IDs must be positive integers." });
  }

  const error = validateActivity(input, true);
  if (error) return response.status(400).json({ error });

  const changes = {};
  for (const field of activityFields) {
    if (Object.hasOwn(input, field)) {
      changes[field] = input[field].trim();
    }
  }

  updateActivity(tripId, id, changes)
    .then((updatedActivity) => {
      if (!updatedActivity) {
        return response.status(404).json({ error: "Activity not found." });
      }
      response.status(200).json(updatedActivity);
    })
    .catch((error) => {
      console.error("Could not update activity:", error.message);
      response.status(500).json({ error: "Internal Server Error" });
    });
});

// DELETE removes one activity from its trip.
app.delete("/trips/:tripId/activities/:id", (request, response) => {
  const tripId = Number(request.params.tripId);
  const id = Number(request.params.id);

  if (!isPositiveInteger(tripId) || !isPositiveInteger(id)) {
    return response.status(400).json({ error: "Trip and activity IDs must be positive integers." });
  }

  deleteActivity(tripId, id)
    .then((deletedActivity) => {
      if (!deletedActivity) {
        return response.status(404).json({ error: "Activity not found." });
      }
      response.status(204).end();
    })
    .catch((error) => {
      console.error("Could not delete activity:", error.message);
      response.status(500).json({ error: "Internal Server Error" });
    });
});

// Validate member fields for POST and PATCH.
const memberFields = ["name", "email"];
function validateMember(input, partial = false) {
  if (!validBody(input, memberFields)) return "Supply valid member fields only.";
  if ((!partial || Object.hasOwn(input, "name")) && !isNonblankText(input.name)) {
    return "Name must be nonblank text.";
  }
  if ((!partial || Object.hasOwn(input, "email")) &&
      (!isNonblankText(input.email) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email.trim()))) {
    return "Supply a valid email address.";
  }
  return null;
}

// GET members for one trip.
app.get("/trips/:tripId/members", (request, response) => {
  const tripId = Number(request.params.tripId);
  if (!isPositiveInteger(tripId)) return response.status(400).json({ error: "Trip id must be a positive integer." });
  database.collection("trips").findOne({ _id: tripId })
    .then(trip => {
      if (!trip) return null;
      return database.collection("members").find({ tripId }).sort({ name: 1, _id: 1 }).toArray();
    })
    .then(items => {
      if (items === null) return response.status(404).json({ error: "Trip not found." });
      response.status(200).json(items);
    })
    .catch(error => {
      console.error("Could not read members:", error.message);
      response.status(500).json({ error: "Internal Server Error" });
    });
});

// POST creates a member within an existing trip.
app.post("/trips/:tripId/members", (request, response) => {
  const tripId = Number(request.params.tripId);
  const input = request.body;
  if (!isPositiveInteger(tripId)) return response.status(400).json({ error: "Trip id must be a positive integer." });
  const error = validateMember(input);
  if (error) return response.status(400).json({ error });
  const item = { tripId, name: input.name.trim(), email: input.email.trim() };
  createMember(item)
    .then(created => {
      if (!created) return response.status(404).json({ error: "Trip not found." });
      response.status(201).json(created);
    })
    .catch(error => {
      console.error("Could not create member:", error.message);
      response.status(500).json({ error: "Internal Server Error" });
    });
});

// PATCH updates only editable member fields.
app.patch("/trips/:tripId/members/:id", (request, response) => {
  const tripId = Number(request.params.tripId);
  const id = Number(request.params.id);
  const input = request.body;
  if (!isPositiveInteger(tripId) || !isPositiveInteger(id)) {
    return response.status(400).json({ error: "IDs must be positive integers." });
  }
  const error = validateMember(input, true);
  if (error) return response.status(400).json({ error });
  const changes = {};
  for (const field of memberFields) {
    if (Object.hasOwn(input, field)) changes[field] = input[field].trim();
  }
  updateMember(tripId, id, changes)
    .then(updated => {
      if (!updated) return response.status(404).json({ error: "Member not found." });
      response.status(200).json(updated);
    })
    .catch(error => {
      console.error("Could not update member:", error.message);
      response.status(500).json({ error: "Internal Server Error" });
    });
});

// DELETE removes one member from its trip.
app.delete("/trips/:tripId/members/:id", (request, response) => {
  const tripId = Number(request.params.tripId);
  const id = Number(request.params.id);
  if (!isPositiveInteger(tripId) || !isPositiveInteger(id)) {
    return response.status(400).json({ error: "IDs must be positive integers." });
  }
  deleteMember(tripId, id)
    .then(deleted => {
      if (!deleted) return response.status(404).json({ error: "Member not found." });
      response.status(204).end();
    })
    .catch(error => {
      console.error("Could not delete member:", error.message);
      response.status(500).json({ error: "Internal Server Error" });
    });
});

// GET messages for one trip.
app.get("/trips/:tripId/messages", (request, response) => {
  const tripId = Number(request.params.tripId);
  if (!isPositiveInteger(tripId)) return response.status(400).json({ error: "Trip id must be a positive integer." });
  database.collection("trips").findOne({ _id: tripId })
    .then(trip => {
      if (!trip) return null;
      return database.collection("messages").find({ tripId }).sort({ timestamp: 1, _id: 1 }).toArray();
    })
    .then(items => {
      if (items === null) return response.status(404).json({ error: "Trip not found." });
      response.status(200).json(items);
    })
    .catch(error => {
      console.error("Could not read messages:", error.message);
      response.status(500).json({ error: "Internal Server Error" });
    });
});

// POST creates a message within an existing trip.
app.post("/trips/:tripId/messages", (request, response) => {
  const tripId = Number(request.params.tripId);
  const input = request.body;
  if (!isPositiveInteger(tripId)) return response.status(400).json({ error: "Trip id must be a positive integer." });
  if (!validBody(input, ["senderId", "message"]) ||
      !isPositiveInteger(input.senderId) || !isNonblankText(input.message)) {
    return response.status(400).json({ error: "Supply a valid senderId and nonblank message." });
  }
  const item = { tripId, senderId: input.senderId, message: input.message.trim() };
  createMessage(item)
    .then(created => {
      if (created === null) return response.status(404).json({ error: "Sender not found in this trip." });
      if (!created) return response.status(404).json({ error: "Trip not found." });
      response.status(201).json(created);
    })
    .catch(error => {
      console.error("Could not create message:", error.message);
      response.status(500).json({ error: "Internal Server Error" });
    });
});

// PATCH updates only editable message fields.
app.patch("/trips/:tripId/messages/:id", (request, response) => {
  const tripId = Number(request.params.tripId);
  const id = Number(request.params.id);
  const input = request.body;
  if (!isPositiveInteger(tripId) || !isPositiveInteger(id)) {
    return response.status(400).json({ error: "IDs must be positive integers." });
  }
  if (!validBody(input, ["message"]) || !isNonblankText(input.message)) {
    return response.status(400).json({ error: "Message must be nonblank text." });
  }
  const changes = { message: input.message.trim() };
  updateMessage(tripId, id, changes)
    .then(updated => {
      if (!updated) return response.status(404).json({ error: "Message not found." });
      response.status(200).json(updated);
    })
    .catch(error => {
      console.error("Could not update message:", error.message);
      response.status(500).json({ error: "Internal Server Error" });
    });
});

// DELETE removes one message from its trip.
app.delete("/trips/:tripId/messages/:id", (request, response) => {
  const tripId = Number(request.params.tripId);
  const id = Number(request.params.id);
  if (!isPositiveInteger(tripId) || !isPositiveInteger(id)) {
    return response.status(400).json({ error: "IDs must be positive integers." });
  }
  deleteMessage(tripId, id)
    .then(deleted => {
      if (!deleted) return response.status(404).json({ error: "Message not found." });
      response.status(204).end();
    })
    .catch(error => {
      console.error("Could not delete message:", error.message);
      response.status(500).json({ error: "Internal Server Error" });
    });
});

app.use((request, response) => {
  response.status(404);
  response.json({ error: "Route not found." });
});

app.use((error, request, response, next) => {
  if (error.status === 400) {
    response.status(400);
    response.json({ error: "Request body must contain valid JSON." });
    return;
  }

  console.error("Express request failed:", error.message);
  response.status(500);
  response.json({ error: "Internal Server Error" });
});

client.connect()
  .then(() => {
    app.listen(3000, "127.0.0.1", () => {
      console.log("Trip Troop server running at http://127.0.0.1:3000");
    });
  })
  .catch((error) => {
    console.error("server.mjs: Atlas connection failed (" + error.name + ").");
    process.exitCode = 1;
  });