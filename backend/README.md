# Trip Troop backend
cd backend
npm install
npm run dev

From this folder, run `npm ci`, create `.env` from `.env.example`, write the Atlas URI, then run `npm run check` and `npm run dev`. The API listens on 127.0.0.1:3000.

Database: `hcdd411_triptroop`. Collections: `trips`, `activities`, `members`, `messages`, `counters`. Numeric `_id` values are reserved through the counters collection. For a fresh empty database, create counter documents with next IDs set to 1. For an existing database, preserve counters and ensure each next ID exceeds the highest stored ID. `counters.json` assumes one existing record per collection; do not import over existing counters.

## Implemented trip API

| Method | Route | Request | Successful response | Purpose |
|---|---|---|---|---|
| GET | /trips | None | 200, array of trips | List trips |
| GET | /trips/:id | None | 200, trip object | Read one trip |
| POST | /trips | All five editable fields | 201, new trip object | Create trip |
| PATCH | /trips/:id | One or more editable fields | 200, updated trip | Edit trip |
| DELETE | /trips/:id | None | 204, empty body | Delete trip and associated records |

POST example: `{"name":"New York Weekend","destination":"New York City","startDate":"2027-03-12","endDate":"2027-03-14","budget":500}`

Example response: `{"_id":2,"name":"New York Weekend","destination":"New York City","startDate":"2027-03-12","endDate":"2027-03-14","budget":500}`

PATCH example: `{"budget":650.50}`. The response is the same full trip object with the updated budget; other fields are retained. GET one returns the same object shape and GET all returns an array of such objects. DELETE returns no body. Invalid input returns 400, missing records return 404, unexpected database errors return 500, with a JSON `error` field.

Activity routes support `GET /activities?tripId=<id>`, `GET /activities/:id`, `POST /activities`, `PATCH /activities/:id?tripId=<id>`, and `DELETE /activities/:id?tripId=<id>`. Activity records support `name`, `date`, `time`, `location`, and `description`; updates/deletes are scoped to the supplied trip.

Members are available through `GET /members?tripId=<id>`. Use `POST /members` with `{"tripId":1,"name":"Alex","email":"alex@example.com"}`, `PATCH /members/:id?tripId=<id>` with `{"name":"Alex","email":"alex@example.com"}`, or `DELETE /members/:id?tripId=<id>`. Member updates/deletes are scoped to the supplied trip.

Trip workspace messages are available through `GET /messages?tripId=<id>`. Send a message with `POST /messages` and JSON `{"tripId":1,"senderId":1,"message":"Meet at the hotel lobby"}`. The sender must be a member of that trip; successful responses include the saved message and its `createdAt` timestamp.