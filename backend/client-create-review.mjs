// Build the review from arguments after the script filename.
// The server validates these fields and checks that the product exists.
const review = {
  // The first argument is the product's _id; convert it to a number.
  productId: Number(process.argv[2]),

  // The second argument supplies the rating; convert its text to a number.
  rating: Number(process.argv[3]),

  // The third argument supplies the review text.
  text: process.argv[4],
};

// fetch() sends the request to Express and returns a Promise.
fetch("http://127.0.0.1:3000/reviews", {
  // POST asks the server to create and save a new review.
  method: "POST",

  // Tell express.json() that the request body contains JSON text.
  headers: { "Content-Type": "application/json" },

  // Convert the review object to JSON text for the request body.
  body: JSON.stringify(review),
})
  .then((response) => {
    // This callback receives HTTP responses, including 400, 404, or 500 errors.
    // A successful creation returns 201 Created.
    console.log("POST /reviews status:", response.status);

    // Mark a non-success status as unsuccessful, then read its JSON message.
    if (!response.ok) {
      process.exitCode = 1;
    }

    // Return the Promise that parses the JSON response into a JavaScript value.
    return response.json();
  })
  .then((data) => {
    // Show the saved review and its numeric _id, or the server's error object.
    console.log("Server response:", data);
  })
  .catch((error) => {
    // .catch() runs if sending the request or parsing the response fails.
    console.error("POST /reviews request failed:", error.message);

    // Mark this client as unsuccessful without interrupting its callbacks.
    process.exitCode = 1;
  })
  .finally(() => {
    // .finally() runs after success or failure; it receives no response data.
    console.log("POST /reviews request finished.");
  });
