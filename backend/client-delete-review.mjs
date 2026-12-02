// The first argument selects a review by its own _id, not by its productId.
// Convert the argument from text to a number for the request URL.
const id = Number(process.argv[2]);

// Reject a missing or invalid review ID before sending the request.
if (!Number.isInteger(id) || id < 1) {
  // Explain the problem; the else block keeps this client from sending a request.
  console.error("Supply a positive integer review ID.");

  // Mark the client as unsuccessful without ending the process immediately.
  process.exitCode = 1;
} else {
  // fetch() returns a Promise; the URL supplies request.params.id on the server.
  fetch("http://127.0.0.1:3000/reviews/" + id, {
    // DELETE asks the server to remove this review; no request body is needed.
    method: "DELETE",
  })
    .then((response) => {
      // This callback receives HTTP responses, including 404 or 500 errors.
      console.log("DELETE /reviews/" + id + " status:", response.status);

      // 204 No Content means success with an empty body; do not parse it as JSON.
      if (response.status === 204) {
        console.log("Review " + id + " deleted.");

        // Stop this callback; null tells the next callback there is no JSON body.
        return null;
      }

      // Mark a non-success status as unsuccessful while preserving its message.
      if (!response.ok) {
        process.exitCode = 1;
      }

      // The server's error response has JSON; return its parsing Promise.
      return response.json();
    })
    .then((data) => {
      // Show the server's JSON error only when the previous callback returned one.
      if (data !== null) {
        console.log("Server response:", data);
      }
    })
    .catch((error) => {
      // .catch() handles a failed request or a response that could not be parsed.
      console.error("DELETE /reviews/" + id + " request failed:", error.message);

      // Mark this client as unsuccessful without interrupting its callbacks.
      process.exitCode = 1;
    })
    .finally(() => {
      // .finally() runs after success or failure; it receives no response data.
      console.log("DELETE /reviews/" + id + " request finished.");
    });
}
