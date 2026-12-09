# Trip Troop backend

Follow the root README to install dependencies, configure `.env`, and start Express.

For existing data preserve counters and ensure each next ID exceeds every existing ID in its collection. The supplied counters.json assumes one record per collection.

## API examples

Base URL: `http://127.0.0.1:3000`. POST and PATCH use Content-Type: application/json. GET and DELETE have no request body.

### Trips

**POST /trips** — Create a trip.

Request: 
```json
{
  "name": "New York Weekend",
  "destination": "New York City",
  "startDate": "2027-03-12",
  "endDate": "2027-03-14",
  "budget": 500
}
```

Response: 201
```json
{
  "_id": 1,
  "name": "New York Weekend",
  "destination": "New York City",
  "startDate": "2027-03-12",
  "endDate": "2027-03-14",
  "budget": 500
}
```

**GET /trips** — List trips.

Request: No body.

Response: 200
```json
[
  {
    "_id": 1,
    "name": "New York Weekend",
    "destination": "New York City",
    "startDate": "2027-03-12",
    "endDate": "2027-03-14",
    "budget": 500
  }
]
```

**PATCH /trips/1** — Update a trip.

Request: 
```json
{
  "budget": 650
}
```

Response: 200
```json
{
  "_id": 1,
  "name": "New York Weekend",
  "destination": "New York City",
  "startDate": "2027-03-12",
  "endDate": "2027-03-14",
  "budget": 650
}
```

**DELETE /trips/1** — Delete a trip.

Request: No body.

Response: 204 (no body).

### Activities

**POST /trips/1/activities** — Create a activity.

Request: 
```json
{
  "name": "Visit Central Park",
  "date": "2027-03-13",
  "time": "10:00 AM",
  "location": "Central Park"
}
```

Response: 201
```json
{
  "_id": 10,
  "tripId": 1,
  "name": "Visit Central Park",
  "date": "2027-03-13",
  "time": "10:00 AM",
  "location": "Central Park"
}
```

**GET /trips/1/activities** — List activities.

Request: No body.

Response: 200
```json
[
  {
    "_id": 10,
    "tripId": 1,
    "name": "Visit Central Park",
    "date": "2027-03-13",
    "time": "10:00 AM",
    "location": "Central Park"
  }
]
```

**PATCH /trips/1/activities/10** — Update a activity.

Request: 
```json
{
  "time": "11:00 AM"
}
```

Response: 200
```json
{
  "_id": 10,
  "tripId": 1,
  "name": "Visit Central Park",
  "date": "2027-03-13",
  "time": "11:00 AM",
  "location": "Central Park"
}
```

**DELETE /trips/1/activities/10** — Delete a activity.

Request: No body.

Response: 204 (no body).

### Members

**POST /trips/1/members** — Create a member.

Request: 
```json
{
  "name": "Alex",
  "email": "alex@example.com"
}
```

Response: 201
```json
{
  "_id": 20,
  "tripId": 1,
  "name": "Alex",
  "email": "alex@example.com"
}
```

**GET /trips/1/members** — List members.

Request: No body.

Response: 200
```json
[
  {
    "_id": 20,
    "tripId": 1,
    "name": "Alex",
    "email": "alex@example.com"
  }
]
```

**PATCH /trips/1/members/20** — Update a member.

Request: 
```json
{
  "email": "alex123@example.com"
}
```

Response: 200
```json
{
  "_id": 20,
  "tripId": 1,
  "name": "Alex",
  "email": "alex123@example.com"
}
```

**DELETE /trips/1/members/20** — Delete a member.

Request: No body.

Response: 204 (no body).

### Messages

**POST /trips/1/messages** — Create a message.

Request: 
```json
{
  "senderId": 20,
  "message": "What time are we leaving on Friday?"
}
```

Response: 201
```json
{
  "_id": 30,
  "tripId": 1,
  "senderName": "Alex",
  "timestamp": "2027-03-10T15:30:00.000Z",
  "senderId": 20,
  "message": "What time are we leaving on Friday?"
}
```

**GET /trips/1/messages** — List messages.

Request: No body.

Response: 200
```json
[
  {
    "_id": 30,
    "tripId": 1,
    "senderName": "Alex",
    "timestamp": "2027-03-10T15:30:00.000Z",
    "senderId": 20,
    "message": "What time are we leaving on Friday?"
  }
]
```

**PATCH /trips/1/messages/30** — Update a message.

Request: 
```json
{
  "message": "Can we leave at 9 AM?"
}
```

Response: 200
```json
{
  "_id": 30,
  "tripId": 1,
  "senderName": "Alex",
  "timestamp": "2027-03-10T15:30:00.000Z",
  "senderId": 20,
  "message": "Can we leave at 9 AM?"
}
```

**DELETE /trips/1/messages/30** — Delete a message.

Request: No body.

Response: 204 (no body).

### Additional reads

- `GET /trips/1`: no request body; 200 with the trip object shown above.
- `GET /activities`: no request body; 200 with an array of activity objects shown above; optional `?tripId=1` filters by trip.
- `GET /activities/10`: no request body; 200 with the activity object shown above.

Invalid input returns 400, missing records return 404, and unexpected errors return 500 with a JSON error field. Deleting a trip removes associated activities, members and messages.