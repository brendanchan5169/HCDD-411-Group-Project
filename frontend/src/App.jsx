// Import React and the hooks used to store data and load it when the page opens.
import React, { useEffect, useState } from "react";

// Display trips returned by the existing commerce server.
function App() {
  // Keep the trips so React can update the displayed list.
  const [trips, setTrips] = useState([]);
  // Keep each trip's reviews and any trip-specific review read errors.
  // TODO change these to use the other databses instead of reviews
  // const [reviewsByTripId, setReviewsByTripId] = useState({});
  // const [reviewErrorsByTripId, setReviewErrorsByTripId] = useState({});

  // Keep the request status and error message so the user can see what happened.
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  // Request the current trip list from the commerce server.
  function loadTrips() {
    // Show that the request is underway and clear an earlier read error.
    setLoading(true);
    setLoadError("");
    // TODO same change here as described above
    // setReviewsByTripId({});
    // setReviewErrorsByTripId({});

    // Remember whether the HTTP response reports success.
    let requestSucceeded = false;

    // Vite forwards /trips to the existing Express server on port 3000.
    // fetch() sends the GET request and returns a Promise, as in client-get.mjs.
    fetch("/api/trips", {
      // GET asks the server for data and does not send a request body.
      method: "GET",
    })
      .then((response) => {
        // .then() receives the HTTP response, including error statuses.
        console.log("GET /api/trips status:", response.status);
        requestSucceeded = response.ok;

        // response.json() returns a Promise for the parsed JSON response.
        return response.json();
      })
      .then((data) => {
        // An HTTP error does not reject fetch(), so check the status ourselves.
        if (!requestSucceeded) {
          throw new Error(data.error || "Could not load trips.");
        }

        // Show the trips returned by Express.
        console.log("Trips received:", data);

        // Store the returned array; React displays the updated trips.
        setTrips(data);

        // Load reviews for each trip using the existing GET /reviews route.
      //   return Promise.all(
      //     data.map((trip) =>
      //       fetch(`/reviews?tripId=${encodeURIComponent(trip._id)}`, {
      //         method: "GET",
      //       })
      //         .then((response) =>
      //           response.json().then((reviews) => {
      //             if (!response.ok) {
      //               throw new Error(reviews.error || "Could not load reviews.");
      //             }
      //             return { tripId: trip._id, reviews };
      //           })
      //         )
      //         .catch((error) => {
      //           console.error(
      //             `GET /reviews?tripId=${trip._id} request failed:`,
      //             error.message
      //           );
      //           return { tripId: trip._id, error: error.message };
      //         })
      //     )
      //   );
      // })
      // .then((results) => {
      //   if (!results) {
      //     return;
      //   }

      //   const reviews = {};
      //   const errors = {};
      //   results.forEach((result) => {
      //     if (result.error) {
      //       errors[result.tripId] = result.error;
      //     } else {
      //       reviews[result.tripId] = result.reviews;
      //     }
      //   });
      //   setReviewsByTripId(reviews);
      //   setReviewErrorsByTripId(errors);
      })
      .catch((error) => {
        // .catch() handles a failed trip request, parsing failure, or HTTP error.
        console.error("GET /api/trips request failed:", error.message);
        setLoadError(error.message);
      })
      .finally(() => {
        // .finally() runs after success or failure and ends the loading message.
        console.log("GET /api/trips request finished.");
        setLoading(false);
      });
  }

  // Run the first GET after React displays the component.
  useEffect(() => {
    loadTrips();
  }, []);

  // Make an empty list of JSX elements for the trip display.
  const tripItems = [];

  // Visit each trip returned by the server.
  trips.forEach((trip) => {
    // Add each trip and its reviews. React uses _id to identify the row.
    tripItems.push(
      <li key={trip._id}>
        <h3> {trip.name} — ${trip.price} </h3>
        <h3>Reviews</h3>
        {reviewErrorsByTripId[trip._id] ? (
          <p role="alert">
            Could not load reviews: {reviewErrorsByTripId[trip._id]}
          </p>
        ) : reviewsByTripId[trip._id]?.length > 0 ? (
          <ul className="reviews-list">
            {reviewsByTripId[trip._id].map((review) => (
              <li key={review._id}>
                <p>
                  <strong>Rating:</strong> {review.rating}/5
                </p>
                <p>{review.text}</p>
              </li>
            ))}
          </ul>
        ) : (
          <p>No reviews yet.</p>
        )}
      </li>
    );
  });

  // JSX describes the trips React will display.
  return (
    <main>
      <h1>Commerce Trips</h1>

      <section>
        <h2>Trips</h2>
        {/* Clicking this button requests the current trips again. */}
        <button type="button" onClick={loadTrips} disabled={loading}>
          Refresh trips
        </button>
        {/* Show the loading or error message before displaying the result. */}
        {loading && <p role="status">Loading trips...</p>}
        {loadError && <p role="alert">Could not load trips: {loadError}</p>}
        {!loading && !loadError && trips.length === 0 && <p>No trips found.</p>}
        {!loading && !loadError && trips.length > 0 && (
          <ul className="trip-list">
            {/* Insert the JSX items we built by visiting the trips. */}
            {tripItems}
          </ul>
        )}
      </section>
    </main>
  );
}

// Make App available to main.jsx so React can display it.
export default App;
