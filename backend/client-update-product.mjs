// The first argument is the product's _id; convert it to a number.
const id = Number(process.argv[2]);

// The server should change only the price supplied by the second argument.
const changes = {
  // Command-line values are text, so convert the new price to a number.
  price: Number(process.argv[3]),
};

// Reject a missing or invalid ID before putting it into the request URL.
if (!Number.isInteger(id) || id < 1) {
  // Explain the problem; the else block keeps this client from sending a request.
  console.error("Supply a positive integer product ID.");

  // Mark the client as unsuccessful without ending the process immediately.
  process.exitCode = 1;
} else {
  // fetch() returns a Promise; the URL supplies request.params.id on the server.
  fetch("http://127.0.0.1:3000/products/" + id, {
    // PATCH asks the server to change the supplied field of this product.
    method: "PATCH",

    // Tell express.json() to parse the JSON request body.
    headers: { "Content-Type": "application/json" },

    // Convert the changes object to JSON text; the server validates the price.
    body: JSON.stringify(changes),
  })
    .then((response) => {
      // This callback receives HTTP responses, including 400, 404, or 500 errors.
      // A successful update returns 200 OK.
      console.log("PATCH /products/" + id + " status:", response.status);

      // Mark a non-success status as unsuccessful, then read its JSON message.
      if (!response.ok) {
        process.exitCode = 1;
      }

      // Return the Promise that parses the JSON response into a JavaScript value.
      return response.json();
    })
    .then((data) => {
      // Show the updated product or the server's JSON error object.
      console.log("Server response:", data);
    })
    .catch((error) => {
      // .catch() handles a failed request or a response that could not be parsed.
      console.error("PATCH /products/" + id + " request failed:", error.message);

      // Mark this client as unsuccessful without interrupting its callbacks.
      process.exitCode = 1;
    })
    .finally(() => {
      // .finally() runs after success or failure; it receives no response data.
      console.log("PATCH /products/" + id + " request finished.");
    });
}
