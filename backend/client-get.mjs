// Read the complete Express URL from the first command-line argument.
// argv[0] is Node and argv[1] is this script, so argv[2] is our first input.
const url = process.argv[2];

// fetch() sends the request to Express and returns a Promise.
fetch(url, {
  // GET asks the server to return data; this request has no JSON body.
  method: "GET",
})
  .then((response) => {
    // This callback receives HTTP responses, including 400, 404, and 500.
    // An HTTP error status does not make fetch() reject its Promise.
    console.log("GET status:", response.status);

    // Fetch response.json() reads received JSON and returns a parsing Promise.
    // Express response.json(data), in server.mjs, sends JSON to the client.
    return response.json();
  })  
  .then((data) => {
    data.forEach((a_product) => {
    if (typeof a_product === "string") {
      console.log("Server response: product name:", a_product);
    } else {
      console.log("Server response: product:", a_product);

    if (a_product.reviews) {
      a_product.reviews.forEach((a_review) => {
        console.log("Server response: review:", a_review);
      });
    }} 
    });
  })
  .catch((error) => {
    // .catch() runs if the request fails or the response cannot be parsed.
    console.error("GET request failed:", error.message);
  })
  .finally(() => {
    // .finally() runs after success or failure; it receives no data.
    console.log("GET request finished.");
  });
