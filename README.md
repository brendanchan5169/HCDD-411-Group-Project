# Trip Troop

HCDD 411 - Group 12 Final Project

## Project Description

Trip Troop is a collaborative travel planning application designed to help groups organize trips, manage itineraries, track budgets, coordinate activities, and communicate with other trip members in one centralized application.

## Technologies

- JavaScript
- React
- Vite
- Node.js
- Express.js
- MongoDB Atlas
- Git and GitHub

## Project Structure

- `backend/` — Express server, API endpoints, and MongoDB database connection.
- `frontend/` — React user interface and Vite development server.

## Prerequisites

- Node.js version 24 or later
- npm
- Git
- Access to the group's MongoDB Atlas database

## Backend Setup

1. Open a terminal in the project root directory.
2. Navigate to the backend folder:

   `cd backend`

3. Install the required dependencies:

   `npm ci`

4. Create a `.env` file using `.env.example` as a template.
5. Set `MONGODB_URI` to the appropriate MongoDB connection string.
6. Test the database connection:

   `node check-connection.mjs`

7. Start the backend server:

   `npm run dev`

The backend runs at http://127.0.0.1:3000.

The application uses a MongoDB Atlas database named `hcdd411_triptroop` with the following collections:

- `trips` — Trip names, destinations, travel dates, and budgets.
- `activities` — Itinerary activities associated with trips.
- `members` — Group members associated with trips.
- `messages` — Group messages associated with trips and members.
- `counters` — Tracks the next available numeric ID for each collection.

If connecting to the group's existing MongoDB Atlas database, no additional initialization is necessary, provided the collections and counters already exist.

For a new database, create the database and collections using MongoDB Atlas or MongoDB Compass. Initialize the counters collection using the structure provided in `backend/counters.json`.

For empty collections, initialize each next ID to 1. The supplied counters.json uses 2 because it assumes an existing record with ID 1 in each collection.

Do not overwrite existing counters. Each counter must remain greater than every existing numeric ID in its corresponding collection.

## Frontend Setup

1. Open a separate terminal in the project root directory.
2. Navigate to the frontend folder:

   `cd frontend`

3. Install the required dependencies:

   `npm ci`

4. Start the frontend development server:

   `npm run dev`

5. Open http://127.0.0.1:5174 in a web browser.

Both the backend and frontend servers must remain running simultaneously.

## Environment Variables

The `.env` file contains private database credentials and is excluded from version control. Group members must configure their own local `.env` file before running the backend.

## Application Features

Use the dashboard to create, view, edit and delete trips. Open a trip workspace to manage itinerary activities, group members and messages. The planned budget is part of the trip record. See backend/README.md for the API documentation checklist and examples.

## Current Implementation

Trip Troop implements all four core CRUD operations (Create, Read, Update, and Delete) for trips, itinerary activities, group members, and group messages.

### Implemented Features

- Create, view, edit, and delete trips.
- Manage trip destinations, travel dates, and planned budgets.
- Automatically calculate trip duration.
- Create, view, edit, and delete itinerary activities.
- Add, view, edit, and remove group members.
- Send, view, edit, and delete group messages.
- Automatically associate messages with trip members and generate timestamps.
- Store application data persistently in MongoDB Atlas.
- Automatically assign unique numeric IDs using the counters collection.
- Remove associated activities, members, and messages when a trip is deleted.
- Provide a responsive React dashboard with reusable components and SVG icons.

### Testing

With the backend running, navigate to the backend directory and execute:

```bash
node test-trips.mjs
node test-workspace.mjs
```