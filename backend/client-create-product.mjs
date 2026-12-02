// Build the product from arguments after the script filename.
// The server checks these fields before saving the product.
const product = {
  // The first argument supplies the product name as text.
  name: process.argv[2],

  // The second argument supplies the price; convert its text to a number.
  price: Number(process.argv[3]),
};

// fetch() sends the request to Express and returns a Promise.
fetch("http://127.0.0.1:3000/products", {
  // POST asks the server to create and save a new product.
  method: "POST",

  // Tell express.json() that the request body contains JSON text.
  headers: { "Content-Type": "application/json" },

  // Convert the product object to JSON text for the request body.
  body: JSON.stringify(product),
})
  .then((response) => {
    // This callback receives HTTP responses, including 400 or 500 errors.
    // A successful creation returns 201 Created.
    console.log("POST /products status:", response.status);

    // ok is true for a 200–299 status; mark other responses as unsuccessful.
    // Keep reading the response so its JSON error message is still shown.
    if (!response.ok) {
      process.exitCode = 1;
    }

    // Return the Promise that parses the JSON response into a JavaScript value.
    return response.json();
  })
  .then((data) => {
    // Show the saved product and its numeric _id, or the server's error object.
    console.log("Server response:", data);
  })
  .catch((error) => {
    // .catch() runs if sending the request or parsing the response fails.
    console.error("POST /products request failed:", error.message);

    // Mark this client as unsuccessful without interrupting its callbacks.
    process.exitCode = 1;
  })
  .finally(() => {
    // .finally() runs after success or failure; it does not receive response data.
    console.log("POST /products request finished.");
  });
