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

The `.env` file contains private database credentials and is excluded from version control. Group members must configure their own local `.env` file before running the backend. This is only applied to code from GitHub, not the extracted ZIP final submission.

## Application Features

Use the dashboard to create, view, edit and delete trips. Open a trip workspace to manage itinerary activities, group members and messages. The planned budget is part of the trip record. See backend/API-EXAMPLES.md for the API documentation checklist and examples; verify against the actual server before submitting.